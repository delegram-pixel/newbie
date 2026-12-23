import "server-only";
import { database } from "@/lib/booking/db";
import { eventId, slotCount } from "@/lib/booking/model";
import { readEvent, registrationStatus } from "./schedule";
import type { DashboardView } from "./types";

export async function readDashboard(): Promise<DashboardView> {
  const db = database();
  const event = await readEvent();
  const now = new Date();
  const [bookings, holds, cancelledCount, trendRows] = await Promise.all([
    db.interviewBooking.findMany({
      where: { eventId, cancelledAt: null },
      select: { slotNumber: true, checkedInAt: true, actualStartAt: true, actualEndAt: true, noShowAt: true, attendanceConfirmedAt: true, bookedAt: true, profile: true },
    }),
    db.slotHold.count({ where: { eventId, expiresAt: { gt: now } } }),
    db.interviewBooking.count({ where: { eventId, cancelledAt: { not: null } } }),
    db.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "bookedAt") AS day, count(*)::bigint AS count
      FROM "InterviewBooking" WHERE "eventId" = ${eventId} AND "cancelledAt" IS NULL
      GROUP BY 1 ORDER BY 1`,
  ]);
  const counts = { slots: slotCount, booked: bookings.length, available: 0, held: holds, checkedIn: 0, inProgress: 0, completed: 0, noShow: 0, cancelled: cancelledCount, attendanceConfirmed: 0 };
  counts.available = Math.max(0, slotCount - counts.booked - counts.held);
  const countryCounts = new Map<string, number>();
  for (const booking of bookings) {
    const profile = (booking.profile ?? {}) as { country?: string };
    const country = (profile.country || "Not given").trim() || "Not given";
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
    if (booking.checkedInAt) counts.checkedIn++;
    if (booking.actualStartAt && !booking.actualEndAt) counts.inProgress++;
    if (booking.actualEndAt) counts.completed++;
    if (booking.noShowAt) counts.noShow++;
    if (booking.attendanceConfirmedAt) counts.attendanceConfirmed++;
  }
  const alerts: string[] = [];
  const confirmationRate = counts.booked ? counts.attendanceConfirmed / counts.booked : 0;
  if (counts.booked >= 10 && confirmationRate < 0.5) alerts.push(`Only ${Math.round(confirmationRate * 100)}% of booked participants have confirmed attendance.`);
  if (counts.noShow >= 3) alerts.push(`${counts.noShow} participants have been marked as no-shows.`);
  if (counts.booked >= slotCount * 0.9 && counts.available < 10) alerts.push(`Only ${counts.available} slots remain available.`);
  const status = registrationStatus(event, now);
  return {
    registration: status,
    opensAt: event.opensAt?.toISOString() ?? null,
    closesAt: event.closesAt?.toISOString() ?? null,
    note: event.openedAt ? "Schedule locked and registration has opened." : event.opensAt ? "Registration is scheduled to open automatically." : "Schedule is not yet published.",
    timeZone: event.timeZone ?? "UTC",
    counts,
    trend: trendRows.map(row => ({ day: row.day.toISOString().slice(0, 10), count: Number(row.count) })),
    countries: [...countryCounts.entries()].map(([country, count]) => ({ country, count })).sort((a, b) => b.count - a.count),
    alerts,
  };
}
