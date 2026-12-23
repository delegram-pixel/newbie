import "server-only";
import { interviewMinutes } from "@/lib/booking/model";
import { readEvent, scheduleSlots } from "./schedule";
import type { ControlRoomView, SlotView } from "./types";

const windowSlots = 10;
const lateGraceMs = 60_000;

export async function readControlRoom(): Promise<ControlRoomView> {
  const event = await readEvent();
  const { slots, serverNow } = await scheduleSlots();
  const now = new Date(serverNow);
  const current = slots.find(slot => slot.status === "in_progress") ?? null;
  const upcomingBooking = slots.find(slot => slot.reference && !["completed", "no_show", "cancelled", "past"].includes(slot.status));
  const upcomingAny = slots.find(slot => !["completed", "no_show", "cancelled", "past"].includes(slot.status));
  const nextSlotNumber = current ? current.number + 1 : upcomingBooking?.number ?? upcomingAny?.number ?? slots.length + 1;
  const next = slots
    .filter(slot => slot.number >= nextSlotNumber && slot.reference && !["past", "completed", "no_show", "cancelled"].includes(slot.status))
    .slice(0, 3);
  const window = slots.filter(slot => slot.number >= (current?.number ?? nextSlotNumber) && slot.number < (current?.number ?? nextSlotNumber) + windowSlots && slot.reference);
  const checkin = window.map(slot => {
    const startsAt = slot.startsAt!;
    const startMs = Date.parse(startsAt);
    const state: "arrived" | "due" | "late" | "missing" =
      slot.checkedInAt || slot.status === "checked_in" || slot.status === "in_progress" ? "arrived"
        : startMs - now.getTime() <= 15 * 60_000 && startMs >= now.getTime() ? "due"
        : startMs < now.getTime() - lateGraceMs ? "late" : "missing";
    return { slotNumber: slot.number, name: slot.name ?? "Participant", startsAt, state, reference: slot.reference, status: slot.status };
  }).filter(row => row.state !== "missing" || Date.parse(row.startsAt) - now.getTime() <= 15 * 60_000);

  const completed = slots.filter(slot => slot.status === "completed");
  const inProgress = slots.filter(slot => slot.status === "in_progress");
  const noShow = slots.filter(slot => slot.status === "no_show");
  const progress = { completed: completed.length, total: slots.filter(slot => slot.reference).length, inProgress: inProgress.length, noShow: noShow.length };
  const latest = (slot: SlotView) => Math.max(
    ...[slot.checkedInAt, slot.actualStartAt, slot.actualEndAt, slot.noShowAt]
      .filter((value): value is string => Boolean(value))
      .map(value => Date.parse(value)),
    0,
  );
  const recent = slots
    .filter(slot => slot.checkedInAt || slot.actualStartAt || slot.actualEndAt || slot.noShowAt)
    .sort((a, b) => latest(b) - latest(a))
    .slice(0, 3);

  // Drift: compare the latest finished/active interview's actual start with its scheduled start.
  const referenceSlot = [...inProgress, ...completed].sort((a, b) => b.number - a.number)[0];
  let driftSeconds: number | null = null;
  if (referenceSlot?.startsAt && referenceSlot.actualStartAt) {
    driftSeconds = Math.round((Date.parse(referenceSlot.actualStartAt) - Date.parse(referenceSlot.startsAt)) / 1000);
  }
  let projectedFinish: string | null = null;
  if (event.startsAt) {
    // Projected finish = now + remaining interviews at the slot cadence, if we know how many remain.
    const remaining = slots.filter(slot => slot.number >= nextSlotNumber && slot.reference && !slot.actualEndAt).length;
    if (remaining > 0) projectedFinish = new Date(now.getTime() + remaining * 7 * 60_000).toISOString();
    else if (current) projectedFinish = new Date(now.getTime() + interviewMinutes * 60_000).toISOString();
  }
  return {
    serverNow,
    eventStartsAt: event.startsAt?.toISOString() ?? null,
    timeZone: event.timeZone ?? "UTC",
    progress,
    current,
    next: next as SlotView[],
    recent,
    checkin,
    driftSeconds,
    projectedFinish,
  };
}
