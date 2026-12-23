import "server-only";
import { database, BookingError } from "@/lib/booking/db";
import { eventId, slotTimes } from "@/lib/booking/model";
import { readEvent, viewOf } from "./schedule";
import { bookingStatus, type ParticipantView, type ParticipantsView, type ParticipantDetail } from "./types";

export async function readParticipants(query: { search?: string; status?: string; tag?: string }): Promise<ParticipantsView> {
  const db = database();
  const [event, bookings, blocks, blocked] = await Promise.all([
    readEvent(),
    db.interviewBooking.findMany({ where: { eventId }, include: { consents: true }, orderBy: [{ cancelledAt: "asc" }, { slotNumber: "asc" }] }),
    db.slotBlock.findMany({ where: { eventId } }),
    db.blockedEmail.findMany({ select: { email: true } }),
  ]);
  const now = new Date();
  const blockBySlot = new Map(blocks.map(row => [row.slotNumber, row]));
  const blockedEmails = new Set(blocked.map(row => row.email));
  const search = (query.search || "").trim().toLowerCase();
  const status = query.status || "all";
  const rows: ParticipantView[] = [];
  for (const booking of bookings) {
    const statusValue = bookingStatus(booking);
    if (status !== "all" && statusValue !== status) continue;
    const profile = (booking.profile ?? {}) as Record<string, string>;
    if (query.tag && !booking.tags.includes(query.tag)) continue;
    if (search) {
      const haystack = [booking.reference, booking.name, booking.email, booking.phone ?? "", booking.topic, profile.country ?? "", ...booking.tags].join(" ").toLowerCase();
      if (!haystack.includes(search)) continue;
    }
    const starts = event.startsAt ? slotTimes(event.startsAt, booking.slotNumber) : null;
    rows.push({
      ...viewOf(booking.slotNumber, starts, statusValue, booking, null, blockBySlot.get(booking.slotNumber) ?? null, now),
      bookedAt: booking.bookedAt.toISOString(),
      profile,
      consents: booking.consents.map(consent => ({ kind: consent.kind, version: consent.version, acceptedAt: consent.acceptedAt.toISOString() })),
      source: booking.source,
      blocked: blockedEmails.has(booking.email),
    });
  }
  return {
    rows,
    timeZone: event.timeZone ?? "UTC",
    eventStartsAt: event.startsAt?.toISOString() ?? null,
  };
}

export async function readParticipant(reference: string): Promise<ParticipantDetail> {
  const db = database();
  const booking = await db.interviewBooking.findUnique({
    where: { reference },
    include: { consents: true, notices: { orderBy: { firstAttemptAt: "desc" } }, confirmationEmail: true },
  });
  if (!booking) throw new BookingError("missing", "That booking does not exist.", 404);
  const [event, blocked, events] = await Promise.all([
    readEvent(),
    db.blockedEmail.findUnique({ where: { email: booking.email } }),
    db.evidenceEvent.findMany({ where: { reference }, orderBy: { createdAt: "asc" } }),
  ]);
  const starts = event.startsAt ? slotTimes(event.startsAt, booking.slotNumber) : null;
  const profile = (booking.profile ?? {}) as Record<string, string>;
  return {
    ...viewOf(booking.slotNumber, starts, bookingStatus(booking), booking, null, null, new Date()),
    timeZone: event.timeZone ?? "UTC",
    eventStartsAt: event.startsAt?.toISOString() ?? null,
    bookedAt: booking.bookedAt.toISOString(),
    profile,
    consents: booking.consents.map(consent => ({ kind: consent.kind, version: consent.version, acceptedAt: consent.acceptedAt.toISOString() })),
    source: booking.source,
    blocked: Boolean(blocked),
    emailDelivered: Boolean(booking.confirmationEmail?.providerId),
    emailAttempts: booking.confirmationEmail?.attempts ?? 0,
    notices: booking.notices.map(notice => ({
      id: notice.id, kind: notice.kind,
      createdAt: notice.firstAttemptAt?.toISOString() ?? null,
      sent: Boolean(notice.providerId),
      attempts: notice.attempts,
    })),
    events: events.map(item => ({
      id: item.id, type: item.type, actorEmail: item.actorEmail,
      createdAt: item.createdAt.toISOString(), payload: item.payload,
    })),
  };
}
