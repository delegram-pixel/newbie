import { randomBytes, randomInt } from "node:crypto";
import { Prisma, type BookingEvent, type InterviewBooking, type SlotHold } from "@prisma/client";
import { database, databaseTime, BookingError, lostHold, type Transaction } from "./db";
import { consentTerms, eventId, slotCount, slotTimes, type Confirmation, type Hold, type Participant } from "./model";
import { equalSignature, sign } from "./secrets";
import { readParticipant } from "./validation";

async function lock(tx: Transaction, key: string) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

async function lockSlots(tx: Transaction, numbers: number[]) {
  // Lock the current and requested slots in the same order in every transaction.
  await tx.$queryRaw`SELECT number FROM "InterviewSlot" WHERE "eventId" = ${eventId}
    AND number IN (${Prisma.join(numbers)}) ORDER BY number FOR UPDATE`;
}

function publicHold(row: SlotHold, now: Date): Hold {
  return { id: row.id, number: row.slotNumber, expiresAt: row.expiresAt.toISOString(), serverNow: now.toISOString() };
}

export function confirmation(booking: InterviewBooking, event: BookingEvent): Confirmation {
  if (!event.startsAt || !event.timeZone || !event.format) throw new Error("Missing locked event schedule");
  return {
    reference: booking.reference, email: booking.email, ...slotTimes(event.startsAt, booking.slotNumber),
    bookedAt: booking.bookedAt.toISOString(), timeZone: event.timeZone, format: event.format,
    attendanceConfirmed: Boolean(booking.attendanceConfirmedAt),
  };
}

export async function reserveSlot(session: string, number: unknown) {
  if (typeof number !== "number" || !Number.isInteger(number) || number < 1 || number > slotCount) {
    throw new BookingError("invalid", "Choose a time in the schedule.");
  }
  return database().$transaction(async tx => {
    await lock(tx, "session:" + session);
    const previous = await tx.slotHold.findUnique({ where: { sessionKey: session }, select: { slotNumber: true } });
    await lockSlots(tx, previous ? [previous.slotNumber, number] : [number]);
    const event = await tx.bookingEvent.findUnique({ where: { id: eventId } });
    if (!event?.openedAt || !event.startsAt) throw new BookingError("closed", "Registration has not opened.", 409);
    const key = { eventId_slotNumber: { eventId, slotNumber: number } };
    const booked = await tx.interviewBooking.findUnique({ where: key, select: { reference: true } });
    const held = await tx.slotHold.findUnique({ where: key });
    const now = await databaseTime(tx);
    const startsAt = new Date(slotTimes(event.startsAt, number).startsAt);
    if (held && held.expiresAt > now && held.sessionKey === session) return publicHold(held, now);
    if (booked || startsAt <= now || (held && held.expiresAt > now)) {
      throw new BookingError("unavailable", "Someone else has this time or it has passed. Choose a nearby time.", 409);
    }
    await tx.slotHold.deleteMany({ where: { OR: [{ sessionKey: session }, { eventId, slotNumber: number }] } });
    const row = await tx.slotHold.create({ data: {
      eventId, slotNumber: number, sessionKey: session,
      expiresAt: new Date(now.getTime() + 5 * 60_000),
    } });
    return publicHold(row, now);
  });
}

async function ownedHold(tx: Transaction, session: string, id: string) {
  const candidate = await tx.slotHold.findFirst({ where: { id, sessionKey: session }, select: { slotNumber: true } });
  if (!candidate) throw lostHold();
  await lockSlots(tx, [candidate.slotNumber]);
  const hold = await tx.slotHold.findFirst({ where: { id, sessionKey: session } });
  const now = await databaseTime(tx);
  if (!hold || hold.expiresAt <= now) throw lostHold();
  return { hold, now };
}

export async function prepareCode(session: string, id: string, input: unknown) {
  const participant = readParticipant(input);
  const code = randomInt(1_000_000).toString().padStart(6, "0");
  const hash = sign("code", id, participant.email, code);
  await database().$transaction(async tx => {
    await lock(tx, "session:" + session);
    const { hold, now } = await ownedHold(tx, session, id);
    if (hold.codeSentAt && now.getTime() - hold.codeSentAt.getTime() < 30_000) {
      throw new BookingError("wait", "Please wait 30 seconds before requesting another code.", 429);
    }
    const key = sign("mail-limit", participant.email);
    const allowed = await tx.$queryRaw<{ sends: number }[]>`
      INSERT INTO "EmailCodeLimit" (key, "windowStart", sends) VALUES (${key}, clock_timestamp(), 1)
      ON CONFLICT (key) DO UPDATE SET
        sends = CASE WHEN "EmailCodeLimit"."windowStart" <= clock_timestamp() - interval '15 minutes'
                     THEN 1 ELSE "EmailCodeLimit".sends + 1 END,
        "windowStart" = CASE WHEN "EmailCodeLimit"."windowStart" <= clock_timestamp() - interval '15 minutes'
                     THEN clock_timestamp() ELSE "EmailCodeLimit"."windowStart" END
      WHERE "EmailCodeLimit".sends < 5 OR "EmailCodeLimit"."windowStart" <= clock_timestamp() - interval '15 minutes'
      RETURNING sends`;
    if (!allowed.length) throw new BookingError("wait", "Too many codes have been requested for this address. Try again in 15 minutes.", 429);
    await tx.slotHold.update({ where: { id }, data: { draft: participant, codeHash: hash, codeSentAt: now, guesses: 0 } });
  });
  return { code, hash, email: participant.email };
}

export async function verifyCode(session: string, id: string, code: unknown): Promise<Confirmation> {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) throw new BookingError("invalid_code", "Enter the six-digit code from your email.");
  const result = await database().$transaction(async tx => {
    await lock(tx, "session:" + session);
    const existing = await tx.interviewBooking.findFirst({ where: { holdId: id, sessionKey: session }, include: { slot: { include: { event: true } } } });
    if (existing) return { booking: confirmation(existing, existing.slot.event) };
    const { hold } = await ownedHold(tx, session, id);
    if (!hold.codeHash || !hold.draft || !hold.codeSentAt) throw new BookingError("no_code", "Request an email code first.");
    if (hold.guesses >= 5) throw new BookingError("no_code", "Request a new code to try again.", 429);
    const participant = readParticipant(hold.draft);
    if (!equalSignature(hold.codeHash, sign("code", id, participant.email, code))) {
      await tx.slotHold.update({ where: { id }, data: { guesses: { increment: 1 } } });
      return { error: new BookingError("invalid_code", "That code did not match. Check the latest email and try again.") };
    }

    await lock(tx, "email:" + eventId + ":" + participant.email);
    // The clock is sampled after all potentially contended locks. Consuming the
    // hold and writing its booking and outbox row share the same commit.
    const consumed = await tx.$executeRaw`DELETE FROM "SlotHold" WHERE id = ${id}::uuid
      AND "sessionKey" = ${session} AND "expiresAt" > clock_timestamp()`;
    if (!consumed) throw lostHold();
    const duplicate = await tx.interviewBooking.findUnique({ where: { eventId_email: { eventId, email: participant.email } } });
    if (duplicate) return { error: new BookingError("already_booked", "This verified email already has an interview. Check your original confirmation email.", 409) };
    const { email, name, phone, topic, location, organisation, biography, profileUrl } = participant;
    const reference = "NP-" + randomBytes(8).toString("hex").toUpperCase();
    const booking = await tx.interviewBooking.create({
      data: {
        reference, eventId, slotNumber: hold.slotNumber, holdId: id, sessionKey: session,
        email, name, phone: phone || null, topic, profile: { location, organisation, biography, profileUrl },
        consents: { create: consentTerms.map(term => ({ ...term, acceptedAt: hold.codeSentAt! })) },
        confirmationEmail: { create: {} },
      },
      include: { slot: { include: { event: true } } },
    });
    return { booking: confirmation(booking, booking.slot.event) };
  });
  if (result.error) throw result.error;
  return result.booking;
}

export async function sessionState(session: string, lastHold: string | null) {
  if (!process.env.DATABASE_URL) return { hold: null, draft: null, codeSent: false, booking: null };
  const db = database();
  const [row, now, booked] = await Promise.all([
    db.slotHold.findUnique({ where: { sessionKey: session } }),
    databaseTime(db),
    lastHold ? db.interviewBooking.findFirst({ where: { holdId: lastHold, sessionKey: session }, include: { slot: { include: { event: true } } } }) : null,
  ]);
  const active = row && row.expiresAt > now ? row : null;
  return {
    hold: active ? publicHold(active, now) : null, draft: (active?.draft ?? null) as Participant | null,
    codeSent: Boolean(active?.codeHash), booking: booked ? confirmation(booked, booked.slot.event) : null,
  };
}

export async function confirmAttendance(reference: unknown, session: string | null, token: unknown) {
  if (typeof reference !== "string" || !/^NP-[A-F0-9]{16}$/.test(reference)) throw new BookingError("invalid", "Check the link in your confirmation email.");
  const signed = typeof token === "string" && equalSignature(token, sign("attendance", reference));
  if (!signed && !session) throw new BookingError("unauthorised", "Open the attendance link in your confirmation email.", 403);
  const rows = await database().$queryRaw<{ reference: string }[]>`
    UPDATE "InterviewBooking" SET "attendanceConfirmedAt" = coalesce("attendanceConfirmedAt", clock_timestamp())
    WHERE reference = ${reference} AND (${signed} OR "sessionKey" = ${session}) RETURNING reference`;
  if (!rows.length) throw new BookingError("missing", "Check the link in your confirmation email.", 404);
}
