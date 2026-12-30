import { database } from "./db";
import { eventId, slotMinutes, slotTimes, type Availability, type Schedule, type Slot } from "./model";

type Row = {
  openedAt: Date | null; opensAt: Date | null; closesAt: Date | null; startsAt: Date | null; timeZone: string | null; format: string | null; timingRules: string | null;
  number: number | null; availability: Availability | null; serverNow: Date;
};

export async function readSchedule(): Promise<Schedule> {
  if (!process.env.DATABASE_URL) return { event: null, slots: [] };
  const rows = await database().$queryRaw<Row[]>`
    SELECT e."openedAt", e."opensAt", e."closesAt", e."startsAt", e."timeZone", e.format, e."timingRules", s.number, statement_timestamp() AS "serverNow",
      CASE WHEN b.reference IS NOT NULL THEN 'booked'
           WHEN bl."slotNumber" IS NOT NULL THEN 'blocked'
           WHEN h."expiresAt" > statement_timestamp() THEN 'held'
           WHEN e."startsAt" + (s.number - 1) * ${slotMinutes}::int * interval '1 minute' <= statement_timestamp() THEN 'past'
           ELSE 'available' END AS availability
    FROM "BookingEvent" e
    LEFT JOIN "InterviewSlot" s ON s."eventId" = e.id
      AND (e."openedAt" IS NOT NULL OR (e."opensAt" IS NOT NULL AND e."opensAt" <= statement_timestamp()))
    LEFT JOIN "SlotHold" h ON (h."eventId", h."slotNumber") = (s."eventId", s.number)
    LEFT JOIN "InterviewBooking" b ON (b."eventId", b."slotNumber") = (s."eventId", s.number) AND b."cancelledAt" IS NULL
    LEFT JOIN "SlotBlock" bl ON (bl."eventId", bl."slotNumber") = (s."eventId", s.number)
    WHERE e.id = ${eventId} ORDER BY s.number`;
  const first = rows[0];
  if (!first) return { event: null, slots: [] };
  const opensAt = first.opensAt && first.opensAt > first.serverNow ? first.opensAt.toISOString() : undefined;
  const closed = Boolean(first.closesAt && first.closesAt <= first.serverNow);
  const open = !closed && Boolean(first.openedAt || (first.opensAt && first.opensAt <= first.serverNow));
  if (!open || !first.startsAt || !first.timeZone || !first.format || !first.timingRules) {
    return { event: null, slots: [], ...(opensAt ? { opensAt } : {}), ...(closed ? { closed: true } : {}) };
  }
  return {
    event: { timeZone: first.timeZone, format: first.format, timingRules: first.timingRules },
    slots: rows.flatMap(row => row.number === null ? [] : [{ number: row.number, ...slotTimes(first.startsAt!, row.number), availability: row.availability ?? "available" }]),
    ...(opensAt ? { opensAt } : {}),
  };
}

/** Slots the public may see: booked slots are hidden from the timetable and APIs. */
export function publicSlots(slots: Slot[]): Slot[] {
  return slots.filter(slot => slot.availability !== "booked");
}
