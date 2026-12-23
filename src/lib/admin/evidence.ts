import "server-only";
import { database, BookingError } from "@/lib/booking/db";
import { eventId, eventTitle, slotTimes } from "@/lib/booking/model";
import { audit, type AdminActor } from "./auth";
import { readEvent } from "./schedule";
import type { AuditEntryView, EvidenceTiming, EvidenceView, SlotView } from "./types";

export async function readEvidence(): Promise<EvidenceView> {
  const db = database();
  const event = await readEvent();
  const bookings = await db.interviewBooking.findMany({
    where: { eventId },
    orderBy: [{ slotNumber: "asc" }, { bookedAt: "asc" }],
  });
  const events = await db.evidenceEvent.findMany({ where: { eventId }, orderBy: { createdAt: "asc" } });
  const eventsByRef = new Map<string, typeof events>();
  for (const item of events) {
    if (!item.reference) continue;
    eventsByRef.set(item.reference, [...(eventsByRef.get(item.reference) ?? []), item]);
  }
  const rows: EvidenceTiming[] = [];
  let previousEnd: number | null = null;
  for (const booking of bookings) {
    if (booking.cancelledAt) continue;
    const scheduled = event.startsAt ? slotTimes(event.startsAt, booking.slotNumber) : null;
    const durationSeconds = booking.actualStartAt && booking.actualEndAt ? Math.round((booking.actualEndAt.getTime() - booking.actualStartAt.getTime()) / 1000) : null;
    const driftSeconds = booking.actualStartAt && scheduled ? Math.round((booking.actualStartAt.getTime() - Date.parse(scheduled.startsAt)) / 1000) : null;
    let gapToNext: number | null = null;
    if (booking.actualStartAt && previousEnd !== null) gapToNext = Math.round((booking.actualStartAt.getTime() - previousEnd) / 1000);
    if (booking.actualEndAt) previousEnd = booking.actualEndAt.getTime();
    const refEvents = eventsByRef.get(booking.reference) ?? [];
    rows.push({
      slotNumber: booking.slotNumber,
      reference: booking.reference,
      name: booking.name,
      email: booking.email,
      status: booking.noShowAt ? "no_show" : booking.actualEndAt ? "completed" : booking.actualStartAt ? "in_progress" : booking.checkedInAt ? "checked_in" : "booked",
      scheduledStart: scheduled?.startsAt ?? null,
      scheduledEnd: scheduled?.endsAt ?? null,
      checkedInAt: booking.checkedInAt?.toISOString() ?? null,
      actualStart: booking.actualStartAt?.toISOString() ?? null,
      actualEnd: booking.actualEndAt?.toISOString() ?? null,
      durationMinutes: durationSeconds === null ? null : Math.round((durationSeconds / 60) * 100) / 100,
      driftSeconds,
      gapToNextSeconds: gapToNext,
      witnessSignoffs: refEvents.filter(item => item.type === "witness_signoff").length,
      events: refEvents.map(item => ({ type: item.type, createdAt: item.createdAt.toISOString(), actorEmail: item.actorEmail })),
    });
  }
  const durations = rows.map(row => row.durationMinutes).filter((value): value is number => value !== null).map(minutes => Math.round(minutes * 60));
  const totalInterviewSeconds = durations.reduce((sum, value) => sum + value, 0);
  return {
    event: { startsAt: event.startsAt?.toISOString() ?? null, timeZone: event.timeZone ?? "UTC", format: event.format ?? "" },
    rows,
    summary: {
      total: rows.length,
      completed: rows.filter(row => row.status === "completed").length,
      totalInterviewSeconds,
      averageSeconds: durations.length ? Math.round(totalInterviewSeconds / durations.length) : 0,
      shortestSeconds: durations.length ? Math.min(...durations) : null,
      longestSeconds: durations.length ? Math.max(...durations) : null,
      noShows: rows.filter(row => row.status === "no_show").length,
      gaps: rows.filter(row => row.status === "no_show" || !row.actualStart).length,
    },
  };
}

export async function witnessSignOff(actor: AdminActor, reference: string, note?: string) {
  const db = database();
  const booking = await db.interviewBooking.findUnique({ where: { reference } });
  if (!booking) throw new BookingError("missing", "That booking does not exist.", 404);
  await db.evidenceEvent.create({
    data: {
      eventId, slotNumber: booking.slotNumber, reference, type: "witness_signoff",
      actorId: actor.id, actorEmail: actor.email, payload: { note: note?.trim() || null },
    },
  });
  await audit(actor, "witness_signoff", reference, undefined, { note: note || null });
}

export async function witnessSignOffBatch(actor: AdminActor, references: string[], note?: string) {
  if (!references.length) throw new BookingError("invalid", "Choose at least one interview.");
  const db = database();
  const bookings = await db.interviewBooking.findMany({ where: { reference: { in: references }, eventId } });
  for (const booking of bookings) {
    await db.evidenceEvent.create({
      data: {
        eventId, slotNumber: booking.slotNumber, reference: booking.reference, type: "witness_signoff",
        actorId: actor.id, actorEmail: actor.email, payload: { note: note?.trim() || null },
      },
    });
  }
  await audit(actor, "witness_signoff_batch", null, undefined, { count: bookings.length, note: note || null });
  return { signed: bookings.length };
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function evidenceCsv(data: Awaited<ReturnType<typeof readEvidence>>) {
  const header = ["slot", "reference", "name", "email", "status", "scheduled_start_utc", "scheduled_end_utc", "checked_in_utc", "actual_start_utc", "actual_end_utc", "duration_minutes", "drift_seconds", "gap_to_next_seconds", "witness_signoffs"];
  const lines = [header.join(",")];
  for (const row of data.rows) {
    lines.push([
      row.slotNumber, row.reference, row.name, row.email, row.status,
      row.scheduledStart, row.scheduledEnd, row.checkedInAt, row.actualStart, row.actualEnd,
      row.durationMinutes, row.driftSeconds, row.gapToNextSeconds, row.witnessSignoffs,
    ].map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

export function scheduleCsv(slots: SlotView[], timeZone: string) {
  const header = ["slot", "starts_at_utc", "starts_at_event_time", "ends_at_utc", "status", "reference", "name", "email", "phone", "country", "topic", "block_reason"];
  const lines = [header.join(",")];
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "medium", timeStyle: "short" });
  for (const slot of slots) {
    lines.push([
      slot.number, slot.startsAt, slot.startsAt ? formatter.format(new Date(slot.startsAt)) : "", slot.endsAt, slot.status,
      slot.reference, slot.name, slot.email, slot.phone, slot.country, slot.topic, slot.blockReason,
    ].map(csvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}

/** A simple browser-printable report (HTML) suitable for saving as PDF for Guinness. */
export function evidenceReportHtml(data: Awaited<ReturnType<typeof readEvidence>>, generatedBy: string) {
  const escape = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const rows = data.rows.map(row => `<tr>
    <td>${row.slotNumber}</td><td>${escape(row.reference)}</td><td>${escape(row.name)}</td><td>${escape(row.status)}</td>
    <td>${escape(row.scheduledStart ?? "")}</td><td>${escape(row.actualStart ?? "")}</td><td>${escape(row.actualEnd ?? "")}</td>
    <td>${row.durationMinutes ?? ""}</td><td>${row.driftSeconds ?? ""}</td><td>${row.witnessSignoffs}</td>
  </tr>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(eventTitle)} — timing report</title>
  <style>body{font:12px/1.4 Arial,sans-serif;margin:24px;color:#222}h1{font-size:20px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eee}@media print{button{display:none}}</style>
  </head><body>
  <h1>${escape(eventTitle)} — interview timing report</h1>
  <p>Generated ${escape(new Date().toISOString())} by ${escape(generatedBy)}. Times are UTC server timestamps.</p>
  <p>Completed: ${data.summary.completed} of ${data.summary.total}. Total interview time: ${Math.round(data.summary.totalInterviewSeconds / 60)} minutes. Average: ${Math.round(data.summary.averageSeconds)} seconds. Shortest: ${data.summary.shortestSeconds ?? "—"}s. Longest: ${data.summary.longestSeconds ?? "—"}s. No-shows: ${data.summary.noShows}.</p>
  <table><thead><tr><th>Slot</th><th>Reference</th><th>Name</th><th>Status</th><th>Scheduled start (UTC)</th><th>Actual start (UTC)</th><th>Actual end (UTC)</th><th>Duration (min)</th><th>Drift (s)</th><th>Witness sign-offs</th></tr></thead><tbody>${rows}</tbody></table>
  <p><button onclick="window.print()">Print or save as PDF</button></p>
  </body></html>`;
}

export async function readRecentAudit(limit = 100): Promise<AuditEntryView[]> {
  const rows = await database().adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: limit });
  return rows.map(row => ({
    id: row.id, actorId: row.actorId, actorEmail: row.actorEmail, action: row.action,
    target: row.target, before: row.before, after: row.after, createdAt: row.createdAt.toISOString(),
  }));
}

export async function addAudit(actor: AdminActor, action: string, target?: string, after?: unknown) {
  await audit(actor, action, target, undefined, after ?? {});
}
