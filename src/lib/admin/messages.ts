import "server-only";
import { randomUUID } from "node:crypto";
import { escapeHtml } from "@/content/html";
import { database, BookingError } from "@/lib/booking/db";
import { dateFormatter, eventId, eventTitle, slotTimes } from "@/lib/booking/model";
import { mailSettings } from "@/lib/booking/mail";
import { audit, type AdminActor } from "./auth";
import { readEvent } from "./schedule";

const templates = {
  reminder: {
    subject: eventTitle + " · Interview reminder",
    text: (name: string, when: string, reference: string) => `Hello ${name},\n\nThis is a reminder that your six-minute interview is at ${when}. Booking ${reference}.\n\nYou can confirm attendance or reschedule from the link in your confirmation email.\n\nThe Newbie Parent`,
  },
  custom: {
    subject: eventTitle,
    text: (name: string, when: string, reference: string, body?: string) => `Hello ${name},\n\n${body || ""}\n\nYour interview is at ${when}. Booking ${reference}.\n\nThe Newbie Parent`,
  },
} as const;

export type MessageKind = keyof typeof templates;

export async function sendToParticipants(actor: AdminActor, references: string[], input: { kind: MessageKind; subject?: string; body?: string; dedupe?: string }) {
  if (!references.length) throw new BookingError("invalid", "Choose at least one participant.");
  const event = await readEvent();
  const when = (start: string) => dateFormatter(event.timeZone ?? "UTC").format(new Date(start));
  const db = database();
  const bookings = await db.interviewBooking.findMany({
    where: { reference: { in: references }, eventId, cancelledAt: null },
  });
  if (!bookings.length) throw new BookingError("missing", "No active bookings matched.", 404);
  let queued = 0;
  for (const booking of bookings) {
    const startsAt = event.startsAt ? slotTimes(event.startsAt, booking.slotNumber).startsAt : null;
    const text = templates[input.kind].text(booking.name, startsAt ? when(startsAt) : "the scheduled time", booking.reference, input.body);
    const subject = input.subject?.trim() || templates[input.kind].subject;
    const dedupeKey = input.dedupe ? `${input.dedupe}:${booking.reference}` : null;
    try {
      await db.outboxMessage.create({
        data: {
          dedupeKey, reference: booking.reference, email: booking.email, kind: input.kind,
          subject, text,
          html: `<h1>${escapeHtml(eventTitle)}</h1><p>${escapeHtml(text).replaceAll("\n\n", "</p><p>").replaceAll("\n", "<br>")}</p><p>The Newbie Parent</p>`,
          actorId: actor.id,
        },
      });
      queued++;
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") continue; // already queued for this run
      throw error;
    }
  }
  await audit(actor, "message_queued", null, undefined, { kind: input.kind, queued, count: references.length, subject: input.subject || null });
  return { queued };
}

export async function readMessages(reference?: string) {
  const db = database();
  const rows = await db.outboxMessage.findMany({ where: reference ? { reference } : {}, orderBy: { createdAt: "desc" }, take: 200 });
  return rows.map(row => ({
    id: row.id, kind: row.kind, subject: row.subject, email: row.email, reference: row.reference,
    sentAt: row.sentAt?.toISOString() ?? null, createdAt: row.createdAt.toISOString(), attempts: row.attempts,
  }));
}

export async function deliverNextOutboxMessage() {
  const { from, resend } = mailSettings();
  const db = database();
  const lease = randomUUID();
  const [job] = await db.$queryRaw<{ id: string; email: string; subject: string; text: string; html: string; attempts: number }[]>`
    WITH due AS (
      SELECT id FROM "OutboxMessage"
      WHERE "providerId" IS NULL AND "sentAt" IS NULL AND "nextAttemptAt" <= clock_timestamp()
      ORDER BY "nextAttemptAt" LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE "OutboxMessage" m SET attempts = m.attempts + 1, lease = ${lease}::uuid,
      "firstAttemptAt" = coalesce(m."firstAttemptAt", clock_timestamp()),
      "nextAttemptAt" = clock_timestamp() + interval '2 minutes'
    FROM due WHERE due.id = m.id RETURNING m.id::text, m.email, m.subject, m.text, m.html, m.attempts`;
  if (!job) return false;
  try {
    const response = await resend.emails.send({
      from, to: job.email, subject: job.subject, text: job.text, html: job.html,
    }, { idempotencyKey: "admin-message/" + job.id });
    if (response.error || !response.data?.id) throw new Error("Message was not accepted");
    await db.outboxMessage.updateMany({
      where: { id: job.id, lease },
      data: { providerId: response.data.id, sentAt: new Date(), nextAttemptAt: null, lease: null },
    });
  } catch {
    const delay = Math.min(3600, 5 * 2 ** Math.min(job.attempts - 1, 10));
    await db.$executeRaw`UPDATE "OutboxMessage" SET lease = NULL,
      "nextAttemptAt" = clock_timestamp() + ${delay}::int * interval '1 second'
      WHERE id = ${job.id}::uuid AND lease = ${lease}::uuid`;
    console.error("Admin message delivery will be retried");
  }
  return true;
}

export async function deliverPendingOutbox() {
  let delivered = 0;
  for (let i = 0; i < 10; i++) {
    if (!await deliverNextOutboxMessage()) break;
    delivered++;
  }
  return delivered;
}

/** Reminder thresholds before each interview: 30 days, 7 days, 48 hours, 24 hours and 2 hours. */
export const reminderOffsets: readonly [string, number][] = [
  ["30d", 30 * 24 * 3_600_000],
  ["7d", 7 * 24 * 3_600_000],
  ["48h", 48 * 3_600_000],
  ["24h", 24 * 3_600_000],
  ["2h", 2 * 3_600_000],
];

/**
 * The most recent reminder threshold that has opened for an interview.
 * Only one reminder is queued per booking per threshold: if a drain first runs
 * late, older missed windows are skipped rather than sent as a burst.
 */
export function dueReminderLabel(startsAtMs: number, nowMs: number): string | null {
  if (nowMs >= startsAtMs) return null;
  const open = reminderOffsets
    .filter(([, offset]) => nowMs >= startsAtMs - offset)
    .sort((a, b) => a[1] - b[1]);
  return open[0]?.[0] ?? null;
}

/** Queue reminders due according to the PRD schedule. */
export async function queueDueReminders(now = new Date()) {
  const db = database();
  const event = await readEvent();
  if (!event.startsAt) return 0;
  const bookings = await db.interviewBooking.findMany({
    where: { eventId, cancelledAt: null, actualEndAt: null, noShowAt: null, checkedInAt: null },
    select: { reference: true, email: true, name: true, slotNumber: true },
  });
  let queued = 0;
  for (const booking of bookings) {
    const startsAt = Date.parse(slotTimes(event.startsAt, booking.slotNumber).startsAt);
    const label = dueReminderLabel(startsAt, now.getTime());
    if (!label) continue;
    const dedupeKey = `reminder:${label}:${booking.reference}`;
    const existing = await db.outboxMessage.findUnique({ where: { dedupeKey } });
    if (existing) continue;
    const when = dateFormatter(event.timeZone ?? "UTC").format(new Date(startsAt));
    const text = `Hello ${booking.name},\n\nYour six-minute interview is at ${when}. Booking ${booking.reference}.\n\nYou can confirm attendance or reschedule from the link in your confirmation email.\n\nThe Newbie Parent`;
    await db.outboxMessage.create({
      data: {
        dedupeKey, reference: booking.reference, email: booking.email, kind: "reminder",
        subject: eventTitle + " · Interview reminder (" + label + ")",
        text, html: `<h1>${escapeHtml(eventTitle)}</h1><p>${escapeHtml(text).replaceAll("\n\n", "</p><p>").replaceAll("\n", "<br>")}</p><p>The Newbie Parent</p>`,
      },
    });
    queued++;
  }
  return queued;
}
