import { database } from "./db";
import { eventId, slotMinutes, slotTimes, type Availability, type Schedule } from "./model";

type Row = {
  openedAt: Date | null; startsAt: Date; timeZone: string; format: string; timingRules: string;
  number: number; availability: Availability;
};

export async function readSchedule(): Promise<Schedule> {
  if (!process.env.DATABASE_URL) return { event: null, slots: [] };
  const rows = await database().$queryRaw<Row[]>`
    SELECT e."openedAt", e."startsAt", e."timeZone", e.format, e."timingRules", s.number,
      CASE WHEN b.reference IS NOT NULL THEN 'booked'
           WHEN h."expiresAt" > statement_timestamp() THEN 'held'
           WHEN e."startsAt" + (s.number - 1) * ${slotMinutes}::int * interval '1 minute' <= statement_timestamp() THEN 'past'
           ELSE 'available' END AS availability
    FROM "BookingEvent" e
    LEFT JOIN "InterviewSlot" s ON s."eventId" = e.id AND e."openedAt" IS NOT NULL
    LEFT JOIN "SlotHold" h ON (h."eventId", h."slotNumber") = (s."eventId", s.number)
    LEFT JOIN "InterviewBooking" b ON (b."eventId", b."slotNumber") = (s."eventId", s.number)
    WHERE e.id = ${eventId} ORDER BY s.number`;
  const first = rows[0];
  if (!first?.openedAt) return { event: null, slots: [] };
  return {
    event: { timeZone: first.timeZone, format: first.format, timingRules: first.timingRules },
    slots: rows.map(row => ({ number: row.number, ...slotTimes(first.startsAt, row.number), availability: row.availability })),
  };
}
