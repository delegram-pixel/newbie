import { randomBytes, randomInt } from "node:crypto";
import { Prisma, type BookingEvent, type InterviewBooking, type SlotHold } from "@prisma/client";
import { database, databaseTime, BookingError, lostHold, type Transaction } from "./db";
import { consentTerms, eventDurationMs, eventId, rescheduleCutoffMs, slotCount, slotTimes, type Confirmation, type Hold, type ManagedBooking, type Participant } from "./model";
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
    reference: booking.reference, email: booking.email, name: booking.name, topic: booking.topic,
    ...slotTimes(event.startsAt, booking.slotNumber),
    eventStartsAt: event.startsAt.toISOString(),
    eventEndsAt: new Date(event.startsAt.getTime() + eventDurationMs).toISOString(),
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
    if (!event?.startsAt || (!event.openedAt && !event.opensAt)) throw new BookingError("closed", "Registration has not opened.", 409);
    const key = { eventId_slotNumber: { eventId, slotNumber: number } };
    const now = await databaseTime(tx);
    if (event.closesAt && event.closesAt <= now) throw new BookingError("closed", "Registration has closed.", 409);
    const effectiveOpen = event.openedAt ?? (event.opensAt && event.opensAt <= now ? event.opensAt : null);
    if (!effectiveOpen) throw new BookingError("closed", "Registration has not opened.", 409);
    if (!event.openedAt) await tx.bookingEvent.update({ where: { id: eventId }, data: { openedAt: effectiveOpen } });
    const keyWhere = { eventId, slotNumber: number, cancelledAt: null };
    const booked = await tx.interviewBooking.findFirst({ where: keyWhere, select: { reference: true } });
    const held = await tx.slotHold.findUnique({ where: key });
    const blocked = await tx.slotBlock.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: number } } });
    const startsAt = new Date(slotTimes(event.startsAt, number).startsAt);
    if (held && held.expiresAt > now && held.sessionKey === session) return publicHold(held, now);
    if (blocked || booked || startsAt <= now || (held && held.expiresAt > now)) {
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
    const blockedEmail = await tx.blockedEmail.findUnique({ where: { email: participant.email } });
    if (blockedEmail) throw new BookingError("blocked", "This email address cannot be used to book an interview. Contact the event team.", 403);
    const now = await databaseTime(tx);
    const eventForCode = await tx.bookingEvent.findUnique({ where: { id: eventId } });
    if (eventForCode?.closesAt && eventForCode.closesAt <= now) throw new BookingError("closed", "Registration has closed.", 409);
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
    const duplicate = await tx.interviewBooking.findFirst({ where: { eventId, email: participant.email, cancelledAt: null } });
    if (duplicate) return { error: new BookingError("already_booked", "This verified email already has an interview. Check your original confirmation email.", 409) };
    const { email, firstName, lastName, phone, country, participantType, topic, accessibility, language, organisation, biography } = participant;
    const name = `${firstName} ${lastName}`.trim();
    const reference = "NP-" + randomBytes(8).toString("hex").toUpperCase();
    const booking = await tx.interviewBooking.create({
      data: {
        reference, eventId, slotNumber: hold.slotNumber, holdId: id, sessionKey: session,
        email, name, phone: phone || null, topic,
        profile: { firstName, lastName, participantType, country, accessibility, language, organisation, biography },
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
    lastHold ? db.interviewBooking.findFirst({ where: { holdId: lastHold, sessionKey: session, cancelledAt: null }, include: { slot: { include: { event: true } } } }) : null,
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
    WHERE reference = ${reference} AND "cancelledAt" IS NULL AND (${signed} OR "sessionKey" = ${session}) RETURNING reference`;
  if (!rows.length) throw new BookingError("missing", "Check the link in your confirmation email.", 404);
}

export type ManagedState = ManagedBooking & { slotNumber: number };

function authorizedBooking(reference: unknown, session: string | null, token: unknown) {
  if (typeof reference !== "string" || !/^NP-[A-F0-9]{16}$/.test(reference)) throw new BookingError("invalid", "Check the link in your confirmation email.");
  const signed = typeof token === "string" && equalSignature(token, sign("manage", reference));
  return { reference, signed, session };
}

async function ownedBooking(tx: Transaction, reference: string, signed: boolean, session: string | null) {
  const row = await tx.interviewBooking.findFirst({
    where: { reference, ...(signed ? {} : { sessionKey: session ?? "" }) },
    include: { slot: { include: { event: true } }, confirmationEmail: { select: { reference: true } } },
  });
  if (!row) throw new BookingError("missing", "Check the link in your confirmation email.", 404);
  if (row.cancelledAt) throw new BookingError("cancelled", "This booking has been cancelled.", 409);
  return row;
}

function managedState(row: InterviewBooking & { slot: { event: BookingEvent } }, now: Date): ManagedState {
  const event = row.slot.event;
  if (!event.startsAt) throw new Error("Missing locked event schedule");
  const startsAt = new Date(slotTimes(event.startsAt, row.slotNumber).startsAt);
  const open = Boolean(event.openedAt || (event.opensAt && event.opensAt <= now));
  return {
    ...confirmation(row, event),
    slotNumber: row.slotNumber,
    canReschedule: open && startsAt.getTime() - now.getTime() > rescheduleCutoffMs,
    canCancel: open && startsAt > now,
  };
}

export async function manageBooking(reference: unknown, session: string | null, token: unknown): Promise<ManagedState> {
  const auth = authorizedBooking(reference, session, token);
  if (!auth.signed && !auth.session) throw new BookingError("unauthorised", "Open the manage link in your confirmation email.", 403);
  const db = database();
  const [row, now] = await Promise.all([
    db.interviewBooking.findFirst({
      where: { reference: auth.reference, ...(auth.signed ? {} : { sessionKey: auth.session ?? "" }) },
      include: { slot: { include: { event: true } } },
    }),
    databaseTime(db),
  ]);
  if (!row) throw new BookingError("missing", "Check the link in your confirmation email.", 404);
  if (row.cancelledAt) throw new BookingError("cancelled", "This booking has been cancelled.", 409);
  return managedState(row, now);
}

export async function rescheduleBooking(reference: unknown, session: string | null, token: unknown, number: unknown): Promise<ManagedState> {
  const auth = authorizedBooking(reference, session, token);
  if (!auth.signed && !auth.session) throw new BookingError("unauthorised", "Open the manage link in your confirmation email.", 403);
  if (typeof number !== "number" || !Number.isInteger(number) || number < 1 || number > slotCount) {
    throw new BookingError("invalid", "Choose a time in the schedule.");
  }
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + auth.reference);
    const row = await ownedBooking(tx, auth.reference, auth.signed, auth.session);
    const event = row.slot.event;
    const now = await databaseTime(tx);
    if (!event.startsAt || !(event.openedAt || (event.opensAt && event.opensAt <= now))) throw new BookingError("closed", "Registration has not opened.", 409);
    await lockSlots(tx, [row.slotNumber, number]);
    const fresh = await ownedBooking(tx, auth.reference, auth.signed, auth.session);
    const currentStart = new Date(slotTimes(event.startsAt, fresh.slotNumber).startsAt);
    if (currentStart.getTime() - now.getTime() <= rescheduleCutoffMs) {
      throw new BookingError("cutoff", "Bookings can only be rescheduled until 48 hours before your interview.", 409);
    }
    if (number === fresh.slotNumber) return managedState(fresh, now);
    const newStart = new Date(slotTimes(event.startsAt, number).startsAt);
    if (newStart <= now) throw new BookingError("unavailable", "That time has passed. Choose another time.", 409);
    const clash = await tx.interviewBooking.findFirst({ where: { eventId, slotNumber: number, cancelledAt: null }, select: { reference: true } });
    const held = await tx.slotHold.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: number } } });
    const blocked = await tx.slotBlock.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: number } } });
    if (blocked || clash || (held && held.expiresAt > now)) throw new BookingError("unavailable", "Someone else has this time. Choose a nearby time.", 409);
    const updated = await tx.interviewBooking.update({
      where: { reference: fresh.reference }, data: { slotNumber: number, attendanceConfirmedAt: null },
      include: { slot: { include: { event: true } }, confirmationEmail: { select: { reference: true } } },
    });
    if (updated.confirmationEmail) {
      await tx.bookingNotice.create({ data: { reference: updated.reference, kind: "rescheduled", slotNumber: number } });
    }
    return managedState(updated, now);
  });
}

export async function cancelBooking(reference: unknown, session: string | null, token: unknown): Promise<{ cancelled: true }> {
  const auth = authorizedBooking(reference, session, token);
  if (!auth.signed && !auth.session) throw new BookingError("unauthorised", "Open the manage link in your confirmation email.", 403);
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + auth.reference);
    const row = await ownedBooking(tx, auth.reference, auth.signed, auth.session);
    const event = row.slot.event;
    const now = await databaseTime(tx);
    if (!event.startsAt || !(event.openedAt || (event.opensAt && event.opensAt <= now))) throw new BookingError("closed", "Registration has not opened.", 409);
    await lockSlots(tx, [row.slotNumber]);
    const fresh = await ownedBooking(tx, auth.reference, auth.signed, auth.session);
    const startsAt = new Date(slotTimes(event.startsAt, fresh.slotNumber).startsAt);
    if (startsAt <= now) throw new BookingError("cutoff", "This interview has already started and cannot be cancelled online.", 409);
    await tx.interviewBooking.update({ where: { reference: fresh.reference }, data: { cancelledAt: now, attendanceConfirmedAt: null } });
    if (fresh.confirmationEmail) {
      await tx.bookingNotice.create({ data: { reference: fresh.reference, kind: "cancelled", slotNumber: fresh.slotNumber } });
    }
    return { cancelled: true as const };
  });
}
