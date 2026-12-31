import { randomUUID } from "node:crypto";
import { Resend } from "resend";
import { escapeHtml } from "../../content/html";
import { calendarFile } from "./calendar";
import { database } from "./db";
import { bookingPath, dateFormatter, eventTitle, eventVenue, googleCalendar, managePath, wordmark } from "./model";
import { confirmation } from "./reservations";
import { sign } from "./secrets";

export function manageLink(origin: string, reference: string) {
  const url = new URL(managePath, origin);
  url.hash = new URLSearchParams({ ref: reference, token: sign("manage", reference) }).toString();
  return url.href;
}

export function mailSettings() {
  const { BOOKING_ORIGIN, RESEND_API_KEY, BOOKING_FROM } = process.env;
  if (!BOOKING_ORIGIN || !RESEND_API_KEY || !BOOKING_FROM) throw new Error("Booking email is not configured");
  return { origin: new URL(BOOKING_ORIGIN).origin, from: BOOKING_FROM, resend: new Resend(RESEND_API_KEY) };
}

function emailBody(origin: string, body: string) {
  return '<img width="112" alt="The Newbie Parent" src="' + new URL(wordmark, origin).href +
    '"><h1>' + eventTitle + "</h1>" + body + "<p>The Newbie Parent</p>";
}

export async function sendCode(email: string, code: string) {
  const { origin, from, resend } = mailSettings();
  const text = "Your one-time booking code is " + code + ". Enter it before your five-minute hold ends.";
  const result = await resend.emails.send({
    from, to: email, subject: eventTitle + " · Your verification code",
    text: eventTitle + "\n\n" + text + "\n\nThe Newbie Parent",
    html: emailBody(origin, "<p>" + text + "</p>"),
  });
  if (result.error || !result.data?.id) throw new Error("Verification email was not accepted");
}

export async function deliverNextConfirmation() {
  const { origin, from, resend } = mailSettings();
  const db = database();
  const lease = randomUUID();
  const [job] = await db.$queryRaw<{ reference: string; attempts: number; previousAttempt: Date | null }[]>`
    WITH due AS (
      SELECT reference, "firstAttemptAt" FROM "ConfirmationEmail"
      WHERE "providerId" IS NULL AND "nextAttemptAt" <= clock_timestamp()
        AND ("firstAttemptAt" IS NULL OR "firstAttemptAt" > clock_timestamp() - interval '23 hours')
      ORDER BY "nextAttemptAt" LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE "ConfirmationEmail" m SET attempts = attempts + 1, lease = ${lease}::uuid,
      "firstAttemptAt" = coalesce(m."firstAttemptAt", clock_timestamp()),
      "nextAttemptAt" = clock_timestamp() + interval '2 minutes'
    FROM due WHERE due.reference = m.reference RETURNING m.reference, m.attempts, due."firstAttemptAt" AS "previousAttempt"`;
  if (!job) return false;
  let definitelyRejected = false;
  try {
    const row = await db.interviewBooking.findUniqueOrThrow({
      where: { reference: job.reference }, include: { slot: { include: { event: true } } },
    });
    const booked = confirmation(row, row.slot.event);
    const when = dateFormatter(booked.timeZone).format(new Date(booked.startsAt)) + " (" + booked.timeZone + ")";
    const eventFrom = dateFormatter(booked.timeZone).format(new Date(booked.eventStartsAt));
    const eventTo = dateFormatter(booked.timeZone).format(new Date(booked.eventEndsAt));
    const eventInfo = "200 Parenting Voices runs from " + eventFrom + " to " + eventTo + " at " + eventVenue + ". Your six-minute interview is at " + when + ". Discussion area: " + booked.topic + ".";
    const attend = new URL(bookingPath + "attendance/", origin);
    attend.hash = new URLSearchParams({ ref: booked.reference, token: sign("attendance", booked.reference) }).toString();
    const manage = manageLink(origin, booked.reference);
    const google = googleCalendar(booked);
    const details = "Booking " + booked.reference + " · " + when + " · " + booked.format;
    const response = await resend.emails.send({
      from, to: booked.email, subject: eventTitle + " · Booking confirmed",
      text: eventTitle + "\n\nHello " + booked.name + ",\n\n" + details + "\n" + eventInfo + "\nYour interview lasts six minutes.\n\nManage your booking: " + manage + "\nConfirm attendance: " + attend.href + "\nGoogle Calendar: " + google + "\n\nThe Newbie Parent",
      html: emailBody(origin, "<h2>Your interview is booked</h2><p>Hello " + escapeHtml(booked.name) + ",</p><p>" + escapeHtml(details) +
        '</p><p>' + escapeHtml(eventInfo) + '</p><p>Your interview lasts six minutes. Your calendar invitation is attached.</p><p><a href="' +
        escapeHtml(manage) + '">Manage your booking</a> · <a href="' +
        escapeHtml(google) + '">Add to Google Calendar</a></p><p><a href="' + escapeHtml(attend.href) + '">Confirm attendance</a></p>'),
      tags: [{ name: "booking_reference", value: booked.reference }],
      attachments: [{ filename: "200-parenting-voices.ics", contentType: "text/calendar", content: Buffer.from(calendarFile(booked, origin)) }],
    }, { idempotencyKey: "interview-confirmation/" + booked.reference });
    if (response.error || !response.data?.id) {
      definitelyRejected = [400, 401, 403, 422, 429].includes(response.error?.statusCode ?? 0);
      throw new Error("Confirmation email was not accepted");
    }
    await db.confirmationEmail.updateMany({ where: { reference: job.reference, lease }, data: { providerId: response.data.id, nextAttemptAt: null, lease: null } });
  } catch {
    const delay = Math.min(3600, 5 * 2 ** Math.min(job.attempts - 1, 10));
    await db.$executeRaw`UPDATE "ConfirmationEmail" SET lease = NULL,
      "firstAttemptAt" = CASE WHEN ${definitelyRejected && !job.previousAttempt} THEN NULL ELSE "firstAttemptAt" END,
      "nextAttemptAt" = clock_timestamp() + ${delay}::int * interval '1 second'
      WHERE reference = ${job.reference} AND lease = ${lease}::uuid`;
    console.error("Confirmation delivery will be retried for booking", job.reference);
  }
  return true;
}

export async function deliverPendingConfirmations() {
  for (let i = 0; i < 10; i++) {
    if (!await deliverNextConfirmation()) break;
  }
}

export async function deliverNextNotice() {
  const { origin, from, resend } = mailSettings();
  const db = database();
  const lease = randomUUID();
  const [job] = await db.$queryRaw<{ id: string; reference: string; kind: string; attempts: number }[]>`
    WITH due AS (
      SELECT id, attempts FROM "BookingNotice"
      WHERE "providerId" IS NULL AND "nextAttemptAt" <= clock_timestamp()
      ORDER BY "nextAttemptAt" LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE "BookingNotice" n SET attempts = n.attempts + 1, lease = ${lease}::uuid,
      "firstAttemptAt" = coalesce(n."firstAttemptAt", clock_timestamp()),
      "nextAttemptAt" = clock_timestamp() + interval '2 minutes'
    FROM due WHERE due.id = n.id RETURNING n.id::text, n.reference, n.kind, n.attempts`;
  if (!job) return false;
  try {
    const row = await db.interviewBooking.findUniqueOrThrow({
      where: { reference: job.reference }, include: { slot: { include: { event: true } } },
    });
    const booked = confirmation(row, row.slot.event);
    const when = dateFormatter(booked.timeZone).format(new Date(booked.startsAt)) + " (" + booked.timeZone + ")";
    const manage = manageLink(origin, booked.reference);
    const google = googleCalendar(booked);
    const kind = job.kind === "cancelled" ? "cancelled" : "rescheduled";
    const subject = kind === "cancelled" ? "Booking cancelled" : "Booking updated";
    const body = kind === "cancelled"
      ? "Interview booking " + booked.reference + " has been cancelled and its slot released."
      : "Interview booking " + booked.reference + " has moved to " + when + " · " + booked.format + ".";
    const response = await resend.emails.send({
      from, to: booked.email, subject: eventTitle + " · " + subject,
      text: eventTitle + "\n\n" + body + "\n\nManage your booking: " + manage + (kind === "rescheduled" ? "\nGoogle Calendar: " + google : "") + "\n\nThe Newbie Parent",
      html: emailBody(origin, "<h2>" + subject + "</h2><p>" + escapeHtml(body) +
        '</p><p><a href="' + escapeHtml(manage) + '">Manage your booking</a>' +
        (kind === "rescheduled" ? ' · <a href="' + escapeHtml(google) + '">Add to Google Calendar</a>' : "") + "</p>"),
      tags: [{ name: "booking_reference", value: booked.reference }],
      ...(kind === "rescheduled" ? { attachments: [{ filename: "200-parenting-voices.ics", contentType: "text/calendar", content: Buffer.from(calendarFile(booked, origin)) }] } : {}),
    }, { idempotencyKey: "interview-notice/" + job.id });
    if (response.error || !response.data?.id) throw new Error("Booking notice was not accepted");
    await db.bookingNotice.updateMany({ where: { id: job.id, lease }, data: { providerId: response.data.id, nextAttemptAt: null, lease: null } });
  } catch {
    const delay = Math.min(3600, 5 * 2 ** Math.min(job.attempts - 1, 10));
    await db.$executeRaw`UPDATE "BookingNotice" SET lease = NULL,
      "nextAttemptAt" = clock_timestamp() + ${delay}::int * interval '1 second'
      WHERE id = ${job.id}::uuid AND lease = ${lease}::uuid`;
    console.error("Booking notice delivery will be retried for", job.reference);
  }
  return true;
}

export async function deliverPendingNotices() {
  let delivered = 0;
  for (let i = 0; i < 10; i++) {
    if (!await deliverNextNotice()) break;
    delivered++;
  }
  return delivered;
}
