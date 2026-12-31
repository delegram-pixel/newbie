import "server-only";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { recordAttemptHref } from "@/content/newbie-record-attempt";
import { database, databaseTime, BookingError, type Transaction } from "@/lib/booking/db";
import { eventId, slotCount, slotTimes } from "@/lib/booking/model";
import { audit, type AdminActor } from "./auth";
import { readEvent } from "./schedule";
import { bookingStatus, type SlotStatus } from "./types";

/** Public pages showing the event date revalidate on the next request. */
function revalidatePublicPages() {
  try {
    revalidatePath("/");
    revalidatePath(recordAttemptHref);
  } catch {
    // Outside a Next.js request (for example CLI scripts or tests).
  }
}

async function lock(tx: Transaction, key: string) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

async function lockSlots(tx: Transaction, numbers: number[]) {
  await tx.$queryRaw`SELECT number FROM "InterviewSlot" WHERE "eventId" = ${eventId}
    AND number IN (${Prisma.join(numbers)}) ORDER BY number FOR UPDATE`;
}

async function evidence(tx: Transaction, data: {
  slotNumber: number; reference?: string | null; type: string; actor: AdminActor; payload?: unknown;
}) {
  await tx.evidenceEvent.create({
    data: {
      eventId, slotNumber: data.slotNumber, reference: data.reference ?? null, type: data.type,
      actorId: data.actor.id, actorEmail: data.actor.email,
      payload: JSON.parse(JSON.stringify(data.payload ?? {})),
    },
  });
}

async function bookingOrThrow(tx: Transaction, reference: string) {
  const booking = await tx.interviewBooking.findUnique({ where: { reference } });
  if (!booking) throw new BookingError("missing", "That booking does not exist.", 404);
  if (booking.cancelledAt) throw new BookingError("cancelled", "That booking has been cancelled.", 409);
  return booking;
}

export async function updateParticipant(actor: AdminActor, reference: string, input: { name?: string; email?: string; phone?: string; notes?: string; tags?: string[]; topic?: string }) {
  const db = database();
  const before = await bookingOrThrow(db as unknown as Transaction, reference);
  if (input.email) {
    const email = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("invalid", "Enter a valid email address.");
    const clash = await db.interviewBooking.findFirst({ where: { eventId, email, cancelledAt: null, reference: { not: reference } } });
    if (clash) throw new BookingError("duplicate", "Another booking uses that email address.", 409);
  }
  const after = await db.interviewBooking.update({
    where: { reference },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone.trim() || null } : {}),
      ...(input.notes !== undefined ? { notes: input.notes.trim() || null } : {}),
      ...(input.tags !== undefined ? { tags: input.tags.map(tag => tag.trim()).filter(Boolean).slice(0, 20) } : {}),
      ...(input.topic !== undefined ? { topic: input.topic.trim() } : {}),
    },
  });
  await audit(actor, "participant_updated", reference, { name: before.name, email: before.email, phone: before.phone, notes: before.notes, tags: before.tags, topic: before.topic }, { name: after.name, email: after.email, phone: after.phone, notes: after.notes, tags: after.tags, topic: after.topic });
  return after;
}

export async function moveBooking(actor: AdminActor, reference: string, target: number, slotNotes?: string) {
  if (!Number.isInteger(target) || target < 1 || target > slotCount) throw new BookingError("invalid", "Choose a valid slot.");
  const result = await database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const event = await readEvent();
    if (!event.startsAt) throw new BookingError("closed", "Publish the schedule before moving bookings.", 409);
    const fromSlot = booking.slotNumber;
    if (target === fromSlot) return { moved: false, slotNumber: fromSlot };
    await lockSlots(tx, [fromSlot, target]);
    const now = await databaseTime(tx);
    const clash = await tx.interviewBooking.findFirst({ where: { eventId, slotNumber: target, cancelledAt: null }, select: { reference: true } });
    if (clash) throw new BookingError("unavailable", "That slot already has a booking.", 409);
    const held = await tx.slotHold.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: target } } });
    if (held && held.expiresAt > now) throw new BookingError("unavailable", "That slot is currently on hold by a visitor.", 409);
    const blocked = await tx.slotBlock.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: target } } });
    if (blocked) throw new BookingError("unavailable", "That slot is blocked.", 409);
    const targetStart = new Date(slotTimes(event.startsAt, target).startsAt);
    if (targetStart <= now) throw new BookingError("unavailable", "That slot has already passed.", 409);
    const updated = await tx.interviewBooking.update({
      where: { reference },
      data: {
        slotNumber: target, checkedInAt: null, actualStartAt: null, actualEndAt: null, noShowAt: null,
        attendanceConfirmedAt: null,
      },
    });
    await tx.slotHold.deleteMany({ where: { eventId, slotNumber: fromSlot } });
    await evidence(tx, { slotNumber: fromSlot, reference, type: "moved_out", actor, payload: { to: target, notes: slotNotes ?? null } });
    await evidence(tx, { slotNumber: target, reference, type: "moved_in", actor, payload: { from: fromSlot, notes: slotNotes ?? null } });
    return { moved: true, slotNumber: updated.slotNumber, from: fromSlot };
  });
  await audit(actor, "booking_moved", reference, { slotNumber: result.from ?? target }, { slotNumber: result.slotNumber });
  return result;
}

export async function cancelBookingAdmin(actor: AdminActor, reference: string, reason: string) {
  const result = await database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    await lockSlots(tx, [booking.slotNumber]);
    const updated = await tx.interviewBooking.update({
      where: { reference },
      data: { cancelledAt: now, attendanceConfirmedAt: null, noShowAt: null, checkedInAt: null, actualStartAt: null, actualEndAt: null },
    });
    await tx.slotHold.deleteMany({ where: { eventId, slotNumber: booking.slotNumber } });
    await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "cancelled_by_admin", actor, payload: { reason } });
    return { reference: updated.reference, slotNumber: updated.slotNumber, cancelledAt: now.toISOString() };
  });
  await audit(actor, "booking_cancelled", reference, { active: true }, { reason });
  return result;
}

export async function blockEmail(actor: AdminActor, email: string, reason: string) {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new BookingError("invalid", "Enter a valid email address.");
  await database().blockedEmail.upsert({ where: { email: normalized }, create: { email: normalized, reason: reason || null, createdBy: actor.email }, update: { reason: reason || null, createdBy: actor.email } });
  await audit(actor, "email_blocked", normalized, undefined, { reason });
}

export async function unblockEmail(actor: AdminActor, email: string) {
  const normalized = email.trim().toLowerCase();
  await database().blockedEmail.deleteMany({ where: { email: normalized } });
  await audit(actor, "email_unblocked", normalized);
}

export async function addParticipant(actor: AdminActor, input: {
  slotNumber: number; name: string; email: string; phone?: string; country?: string; topic?: string; notes?: string; source?: string;
}) {
  const name = input.name?.trim();
  if (!name) throw new BookingError("invalid", "Enter the participant's full name.");
  const email = input.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("invalid", "Enter a valid email address.");
  const topic = (input.topic || "").trim() || "Added by the event team";
  const result = await database().$transaction(async tx => {
    await lock(tx, "email:" + eventId + ":" + email);
    await lockSlots(tx, [input.slotNumber]);
    const event = await readEvent();
    if (!event.startsAt) throw new BookingError("closed", "Publish the schedule before adding participants.", 409);
    const blocked = await tx.slotBlock.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: input.slotNumber } } });
    if (blocked) throw new BookingError("unavailable", "That slot is blocked.", 409);
    const clash = await tx.interviewBooking.findFirst({ where: { eventId, slotNumber: input.slotNumber, cancelledAt: null } });
    if (clash) throw new BookingError("unavailable", "That slot already has a booking.", 409);
    const duplicate = await tx.interviewBooking.findFirst({ where: { eventId, email, cancelledAt: null } });
    if (duplicate) throw new BookingError("duplicate", "That email already has a booking. Move it instead.", 409);
    const blockedEmail = await tx.blockedEmail.findUnique({ where: { email } });
    if (blockedEmail) throw new BookingError("blocked", "That email is blocked.", 409);
    const now = await databaseTime(tx);
    const reference = "NP-" + randomBytesHex().toUpperCase();
    const holdId = crypto.randomUUID();
    const booking = await tx.interviewBooking.create({
      data: {
        reference, eventId, slotNumber: input.slotNumber, holdId, sessionKey: crypto.randomUUID(),
        email, name, phone: input.phone?.trim() || null, topic,
        profile: { country: input.country?.trim() || "", social: "", photoUrl: "", accessibility: "", language: "", organisation: "", biography: "" },
        source: input.source?.trim() || "admin",
        notes: input.notes?.trim() || null,
        bookedAt: now,
      },
    });
    // The party did not accept the online consents; the event team records how consent was taken.
    await evidence(tx, { slotNumber: input.slotNumber, reference, type: "added_by_admin", actor, payload: { source: booking.source } });
    return { reference: booking.reference, slotNumber: booking.slotNumber };
  });
  await audit(actor, "participant_added", result.reference, undefined, { slotNumber: result.slotNumber, email, name });
  return result;
}

function randomBytesHex() {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 16);
}

export async function blockSlot(actor: AdminActor, number: number, reason: string, note?: string) {
  if (!Number.isInteger(number) || number < 1 || number > slotCount) throw new BookingError("invalid", "Choose a valid slot.");
  if (!reason.trim()) throw new BookingError("invalid", "Give a reason for the block.");
  const result = await database().$transaction(async tx => {
    await lockSlots(tx, [number]);
    const now = await databaseTime(tx);
    const existing = await tx.interviewBooking.findFirst({ where: { eventId, slotNumber: number, cancelledAt: null } });
    if (existing) throw new BookingError("unavailable", "That slot has a booking. Move or cancel it first.", 409);
    await tx.slotHold.deleteMany({ where: { eventId, slotNumber: number } });
    const block = await tx.slotBlock.upsert({
      where: { eventId_slotNumber: { eventId, slotNumber: number } },
      create: { eventId, slotNumber: number, reason: reason.trim(), note: note?.trim() || null, createdBy: actor.email },
      update: { reason: reason.trim(), note: note?.trim() || null, createdBy: actor.email },
    });
    await evidence(tx, { slotNumber: number, type: "slot_blocked", actor, payload: { reason: block.reason, note: block.note, serverNow: now.toISOString() } });
    return { number, reason: block.reason };
  });
  await audit(actor, "slot_blocked", String(number), undefined, { reason: result.reason });
  return result;
}

export async function unblockSlot(actor: AdminActor, number: number) {
  await database().$transaction(async tx => {
    await lockSlots(tx, [number]);
    const existing = await tx.slotBlock.findUnique({ where: { eventId_slotNumber: { eventId, slotNumber: number } } });
    if (existing) {
      await tx.slotBlock.delete({ where: { eventId_slotNumber: { eventId, slotNumber: number } } });
      await evidence(tx, { slotNumber: number, type: "slot_unblocked", actor, payload: { reason: existing.reason } });
    }
  });
  await audit(actor, "slot_unblocked", String(number));
}

export async function checkIn(actor: AdminActor, reference: string) {
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    if (!booking.checkedInAt) {
      await tx.interviewBooking.update({ where: { reference }, data: { checkedInAt: now } });
      await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "checked_in", actor, payload: { serverNow: now.toISOString() } });
      await audit(actor, "checked_in", reference, { checkedInAt: null }, { checkedInAt: now.toISOString() });
    }
    return { checkedInAt: (booking.checkedInAt ?? now).toISOString() };
  });
}

export async function markNoShow(actor: AdminActor, reference: string) {
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    if (booking.actualStartAt) throw new BookingError("started", "This interview has already started.", 409);
    if (!booking.noShowAt) {
      await tx.interviewBooking.update({ where: { reference }, data: { noShowAt: now } });
      await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "no_show", actor, payload: { serverNow: now.toISOString() } });
      await audit(actor, "marked_no_show", reference, { noShowAt: null }, { noShowAt: now.toISOString() });
    }
    return { noShowAt: (booking.noShowAt ?? now).toISOString() };
  });
}

export async function startInterview(actor: AdminActor, reference: string) {
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    if (booking.noShowAt) throw new BookingError("no_show", "This participant was marked as a no-show. Undo that first.", 409);
    if (booking.actualEndAt) throw new BookingError("completed", "This interview has already been completed.", 409);
    if (!booking.actualStartAt) {
      await tx.interviewBooking.update({
        where: { reference },
        data: { actualStartAt: now, checkedInAt: booking.checkedInAt ?? now },
      });
      await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "interview_started", actor, payload: { serverNow: now.toISOString() } });
      await audit(actor, "interview_started", reference, { actualStartAt: null }, { actualStartAt: now.toISOString() });
    }
    return { actualStartAt: (booking.actualStartAt ?? now).toISOString() };
  });
}

export async function endInterview(actor: AdminActor, reference: string) {
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    if (!booking.actualStartAt) throw new BookingError("not_started", "Start the interview before ending it.", 409);
    if (!booking.actualEndAt) {
      await tx.interviewBooking.update({ where: { reference }, data: { actualEndAt: now } });
      await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "interview_ended", actor, payload: { serverNow: now.toISOString(), durationSeconds: Math.round((now.getTime() - booking.actualStartAt.getTime()) / 1000) } });
      await audit(actor, "interview_ended", reference, { actualEndAt: null }, { actualEndAt: now.toISOString() });
    }
    return { actualEndAt: (booking.actualEndAt ?? now).toISOString() };
  });
}

export async function undoAction(actor: AdminActor, reference: string, action: "no_show" | "checked_in" | "start" | "end") {
  return database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await bookingOrThrow(tx, reference);
    const now = await databaseTime(tx);
    const data = action === "no_show" ? { noShowAt: null }
      : action === "checked_in" ? { checkedInAt: null }
      : action === "start" ? { actualStartAt: null, actualEndAt: null }
      : { actualEndAt: null };
    await tx.interviewBooking.update({ where: { reference }, data });
    await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "undo_" + action, actor, payload: { serverNow: now.toISOString() } });
    return { ok: true };
  });
}

export async function addAmendment(actor: AdminActor, reference: string, reason: string, detail: string) {
  if (!reason.trim() || !detail.trim()) throw new BookingError("invalid", "Give a reason and the corrected detail.");
  const booking = await database().interviewBooking.findUnique({ where: { reference } });
  if (!booking) throw new BookingError("missing", "That booking does not exist.", 404);
  await database().evidenceEvent.create({
    data: {
      eventId, slotNumber: booking.slotNumber, reference, type: "amendment",
      actorId: actor.id, actorEmail: actor.email,
      payload: { reason: reason.trim(), detail: detail.trim() },
    },
  });
  await audit(actor, "evidence_amendment", reference, undefined, { reason, detail });
}

/** Undo a cancellation by reopening the slot to this booking, if still free. */
export async function restoreBooking(actor: AdminActor, reference: string) {
  const result = await database().$transaction(async tx => {
    await lock(tx, "booking:" + reference);
    const booking = await tx.interviewBooking.findUnique({ where: { reference } });
    if (!booking) throw new BookingError("missing", "That booking does not exist.", 404);
    if (!booking.cancelledAt) return { restored: false };
    await lockSlots(tx, [booking.slotNumber]);
    const clash = await tx.interviewBooking.findFirst({ where: { eventId, slotNumber: booking.slotNumber, cancelledAt: null } });
    if (clash) throw new BookingError("unavailable", "That slot has since been taken.", 409);
    const duplicate = await tx.interviewBooking.findFirst({ where: { eventId, email: booking.email, cancelledAt: null } });
    if (duplicate) throw new BookingError("duplicate", "That email already has another active booking.", 409);
    const now = await databaseTime(tx);
    await tx.interviewBooking.update({ where: { reference }, data: { cancelledAt: null, noShowAt: null, checkedInAt: null, actualStartAt: null, actualEndAt: null } });
    await evidence(tx, { slotNumber: booking.slotNumber, reference, type: "restored_by_admin", actor, payload: { serverNow: now.toISOString() } });
    return { restored: true, slotNumber: booking.slotNumber };
  });
  await audit(actor, "booking_restored", reference);
  return result;
}

export async function setEventSettings(actor: AdminActor, input: {
  opensAt?: string | null; closesAt?: string | null; startsAt?: string | null; timeZone?: string; format?: string; timingRules?: string;
}) {
  const db = database();
  const before = await readEvent();
  if (before.openedAt) throw new BookingError("locked", "Registration has opened and the schedule is locked. Open and close registration instead.", 409);
  const startsAt = input.startsAt === undefined ? before.startsAt : input.startsAt ? new Date(input.startsAt) : null;
  const opensAt = input.opensAt === undefined ? before.opensAt : input.opensAt ? new Date(input.opensAt) : null;
  const closesAt = input.closesAt === undefined ? before.closesAt : input.closesAt ? new Date(input.closesAt) : null;
  if (startsAt && !Number.isFinite(startsAt.getTime())) throw new BookingError("invalid", "Enter a valid event start time.");
  if (opensAt && !Number.isFinite(opensAt.getTime())) throw new BookingError("invalid", "Enter a valid registration opening time.");
  if (closesAt && !Number.isFinite(closesAt.getTime())) throw new BookingError("invalid", "Enter a valid registration closing time.");
  if (opensAt && closesAt && closesAt <= opensAt) throw new BookingError("invalid", "Registration must close after it opens.");
  if (startsAt && closesAt && startsAt <= closesAt) throw new BookingError("invalid", "The event must start after registration closes.");
  const timeZone = input.timeZone !== undefined ? input.timeZone.trim() : before.timeZone || "";
  if (timeZone && !isTimeZone(timeZone)) throw new BookingError("invalid", "Enter a valid IANA time zone, for example Europe/London.");
  const after = await db.bookingEvent.update({
    where: { id: eventId },
    data: {
      startsAt, opensAt, closesAt,
      ...(input.timeZone !== undefined ? { timeZone } : {}),
      ...(input.format !== undefined ? { format: input.format.trim() } : {}),
      ...(input.timingRules !== undefined ? { timingRules: input.timingRules.trim() } : {}),
    },
  });
  await audit(actor, "event_settings_updated", eventId, { startsAt: before.startsAt, opensAt: before.opensAt, closesAt: before.closesAt, timeZone: before.timeZone, format: before.format, timingRules: before.timingRules }, { startsAt: after.startsAt, opensAt: after.opensAt, closesAt: after.closesAt, timeZone: after.timeZone, format: after.format, timingRules: after.timingRules });
  revalidatePublicPages();
  return after;
}

function isTimeZone(zone: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; }
}

export async function openRegistration(actor: AdminActor) {
  const db = database();
  const event = await readEvent();
  if (event.openedAt) throw new BookingError("open", "Registration is already open.", 409);
  if (!event.startsAt || !event.timeZone || !event.format || !event.timingRules) {
    throw new BookingError("incomplete", "Publish the schedule (start, time zone, format and timing rules) before opening registration.", 409);
  }
  const changed = await db.$executeRaw`UPDATE "BookingEvent" SET "openedAt" = clock_timestamp(), "closesAt" = NULL
    WHERE id = ${eventId} AND "openedAt" IS NULL`;
  if (!changed) throw new BookingError("open", "Registration is already open.", 409);
  await audit(actor, "registration_opened", eventId);
  revalidatePublicPages();
}

export async function closeRegistration(actor: AdminActor) {
  const db = database();
  const event = await readEvent();
  if (!event.openedAt && !event.closesAt) throw new BookingError("closed", "Registration is already closed.", 409);
  await db.bookingEvent.update({ where: { id: eventId }, data: { closesAt: new Date() } });
  await audit(actor, "registration_closed", eventId);
  revalidatePublicPages();
}

export async function reopenRegistration(actor: AdminActor) {
  const db = database();
  const event = await readEvent();
  if (!event.openedAt) throw new BookingError("not_open", "Registration has not opened yet.", 409);
  await db.bookingEvent.update({ where: { id: eventId }, data: { closesAt: null } });
  await audit(actor, "registration_reopened", eventId);
  revalidatePublicPages();
}

export async function publishSchedule(actor: AdminActor, input: { start: string; zone: string; format: string; rules: string }) {
  const db = database();
  const event = await readEvent();
  if (event.openedAt) throw new BookingError("locked", "Registration has opened and the schedule is locked.", 409);
  const start = new Date(input.start);
  if (!Number.isFinite(start.getTime()) || start <= new Date()) throw new BookingError("invalid", "The event start must be a future time.");
  if (!input.zone || !isTimeZone(input.zone)) throw new BookingError("invalid", "Enter a valid IANA time zone, for example Europe/London.");
  const format = input.format?.trim();
  const rules = input.rules?.trim();
  if (!format || !rules) throw new BookingError("invalid", "Enter the interview format and timing rules.");
  await db.bookingEvent.update({ where: { id: eventId }, data: { startsAt: start, timeZone: input.zone, format, timingRules: rules } });
  await audit(actor, "schedule_published", eventId, { startsAt: event.startsAt, timeZone: event.timeZone, format: event.format, timingRules: event.timingRules }, { startsAt: start, timeZone: input.zone, format, timingRules: rules });
  revalidatePublicPages();
}

export async function readEventSettings() {
  const event = await readEvent();
  const now = new Date();
  return {
    startsAt: event.startsAt?.toISOString() ?? null,
    opensAt: event.opensAt?.toISOString() ?? null,
    closesAt: event.closesAt?.toISOString() ?? null,
    timeZone: event.timeZone ?? "",
    format: event.format ?? "",
    timingRules: event.timingRules ?? "",
    openedAt: event.openedAt?.toISOString() ?? null,
    registration: registrationStatusFor(event, now),
  };
}

function registrationStatusFor(event: { openedAt: Date | null; opensAt: Date | null; closesAt: Date | null }, now: Date) {
  if (event.closesAt && event.closesAt <= now) return "closed";
  if (event.openedAt || (event.opensAt && event.opensAt <= now)) return "open";
  if (event.opensAt) return "scheduled";
  return "closed";
}

export { bookingStatus, type SlotStatus };
