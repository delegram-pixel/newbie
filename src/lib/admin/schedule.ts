import "server-only";
import { database, BookingError } from "@/lib/booking/db";
import { eventId, slotCount, slotTimes } from "@/lib/booking/model";
import { bookingStatus, type SlotStatus, type SlotView, type ScheduleView } from "./types";

export async function readEvent() {
  const event = await database().bookingEvent.findUnique({ where: { id: eventId } });
  if (!event) throw new BookingError("missing", "The event has not been set up.", 404);
  return event;
}

export function slotStatusOf(
  startsAt: Date | null,
  now: Date,
  booking: { cancelledAt?: Date | null; noShowAt?: Date | null; actualStartAt?: Date | null; actualEndAt?: Date | null; checkedInAt?: Date | null } | null,
  hold: { expiresAt: Date } | null,
  block: { reason: string } | null,
): SlotStatus {
  if (booking) return bookingStatus(booking);
  if (block) return "blocked";
  if (hold && hold.expiresAt > now) return "held";
  if (startsAt && startsAt <= now) return "past";
  return "available";
}

type BookingRow = {
  reference: string; name: string; email: string; phone: string | null; topic: string;
  checkedInAt: Date | null; actualStartAt: Date | null; actualEndAt: Date | null; noShowAt: Date | null;
  attendanceConfirmedAt: Date | null; notes: string | null; tags: string[]; cancelledAt: Date | null;
  profile: unknown;
};

export function viewOf(
  number: number,
  starts: { startsAt: string; endsAt: string } | null,
  status: SlotStatus,
  booking: BookingRow | null,
  hold: { expiresAt: Date } | null,
  block: { reason: string; note?: string | null } | null,
  now: Date,
): SlotView {
  const profile = (booking?.profile ?? {}) as Record<string, string>;
  return {
    number,
    startsAt: starts?.startsAt ?? null,
    endsAt: starts?.endsAt ?? null,
    status,
    reference: booking?.reference ?? null,
    name: booking?.name ?? null,
    email: booking?.email ?? null,
    phone: booking?.phone ?? null,
    country: profile.country ?? null,
    topic: booking?.topic ?? null,
    attendanceConfirmed: Boolean(booking?.attendanceConfirmedAt),
    checkedInAt: booking?.checkedInAt?.toISOString() ?? null,
    actualStartAt: booking?.actualStartAt?.toISOString() ?? null,
    actualEndAt: booking?.actualEndAt?.toISOString() ?? null,
    noShowAt: booking?.noShowAt?.toISOString() ?? null,
    blockReason: block ? (block.note ? `${block.reason} — ${block.note}` : block.reason) : null,
    holdExpiresAt: hold && hold.expiresAt > now ? hold.expiresAt.toISOString() : null,
    notes: booking?.notes ?? null,
    tags: booking?.tags ?? [],
  };
}

export async function scheduleSlots(): Promise<ScheduleView> {
  const db = database();
  const event = await readEvent();
  const [slots, holds, blocks, bookings, nowRows] = await Promise.all([
    db.interviewSlot.findMany({ where: { eventId }, orderBy: { number: "asc" } }),
    db.slotHold.findMany({ where: { eventId } }),
    db.slotBlock.findMany({ where: { eventId } }),
    db.interviewBooking.findMany({ where: { eventId, cancelledAt: null } }),
    db.$queryRaw<{ now: Date }[]>`SELECT clock_timestamp() AS now`,
  ]);
  const now = nowRows[0].now;
  const holdBySlot = new Map(holds.map(row => [row.slotNumber, row]));
  const blockBySlot = new Map(blocks.map(row => [row.slotNumber, row]));
  const bookingBySlot = new Map(bookings.map(row => [row.slotNumber, row]));
  const views: SlotView[] = slots.map(slot => {
    const starts = event.startsAt ? slotTimes(event.startsAt, slot.number) : null;
    const booking = bookingBySlot.get(slot.number) ?? null;
    const hold = holdBySlot.get(slot.number) ?? null;
    const block = blockBySlot.get(slot.number) ?? null;
    const status = slotStatusOf(starts ? new Date(starts.startsAt) : null, now, booking, hold, block);
    return viewOf(slot.number, starts, status, booking, hold, block, now);
  });
  return {
    event: {
      startsAt: event.startsAt?.toISOString() ?? null,
      timeZone: event.timeZone ?? "UTC",
      format: event.format ?? "",
      timingRules: event.timingRules ?? "",
      openedAt: event.openedAt?.toISOString() ?? null,
      opensAt: event.opensAt?.toISOString() ?? null,
      closesAt: event.closesAt?.toISOString() ?? null,
    },
    slots: views,
    serverNow: now.toISOString(),
    capacity: slotCount,
  };
}

export function registrationStatus(event: { openedAt: Date | null; opensAt: Date | null; closesAt: Date | null }, now: Date) {
  if (event.closesAt && event.closesAt <= now) return "closed";
  if (event.openedAt) return "open";
  if (event.opensAt && event.opensAt <= now) return "open";
  if (event.opensAt) return "scheduled";
  return "closed";
}
