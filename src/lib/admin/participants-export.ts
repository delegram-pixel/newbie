import "server-only";
import { database } from "@/lib/booking/db";
import { eventId, slotTimes } from "@/lib/booking/model";
import { readEvent } from "./schedule";
import { bookingStatus } from "./types";

const headers = [
  "slot", "starts_at_utc", "starts_at_event_time", "status", "reference",
  "first_name", "last_name", "name", "email", "phone", "county", "participant_type",
  "discussion_area", "language", "accessibility", "organisation", "biography",
  "booked_at", "attendance_confirmed", "source", "notes", "tags",
] as const;

export type ParticipantExportRow = (string | number | null)[];

export async function readParticipantExport(): Promise<{ timeZone: string; rows: ParticipantExportRow[] }> {
  const event = await readEvent();
  const timeZone = event.timeZone ?? "UTC";
  const bookings = await database().interviewBooking.findMany({
    where: { eventId },
    orderBy: [{ cancelledAt: "asc" }, { slotNumber: "asc" }],
  });
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "medium", timeStyle: "short" });
  const rows: ParticipantExportRow[] = [[...headers]];
  for (const booking of bookings) {
    const profile = (booking.profile ?? {}) as Record<string, string>;
    const starts = event.startsAt ? slotTimes(event.startsAt, booking.slotNumber) : null;
    rows.push([
      booking.slotNumber,
      starts?.startsAt ?? "",
      starts ? formatter.format(new Date(starts.startsAt)) : "",
      bookingStatus(booking),
      booking.reference,
      profile.firstName ?? "",
      profile.lastName ?? "",
      booking.name,
      booking.email,
      booking.phone ?? "",
      profile.country ?? "",
      profile.participantType ?? "",
      booking.topic,
      profile.language ?? "",
      profile.accessibility ?? "",
      profile.organisation ?? "",
      profile.biography ?? "",
      booking.bookedAt.toISOString(),
      booking.attendanceConfirmedAt ? "yes" : "no",
      booking.source,
      booking.notes ?? "",
      booking.tags.join("; "),
    ]);
  }
  return { timeZone, rows };
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function participantsCsv(rows: ParticipantExportRow[]) {
  return rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
