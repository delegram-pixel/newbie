import "server-only";
import type { HomePromoData, HomePromoMode } from "@/types/home-promo";
import { database } from "./db";
import { formatEventMoment, type EventRegistration, type PublicEvent } from "./event-format";
import { eventId } from "./model";

export { formatEventMoment };
export type { EventRegistration, PublicEvent };

const DAY_MS = 24 * 60 * 60 * 1000;
const READ_TIMEOUT_MS = 2000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Timed out reading the event")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function iso(value: Date | null) {
  return value && Number.isFinite(value.getTime()) ? value.toISOString() : null;
}

/**
 * Reads the public event date, time and registration state without exposing
 * the schedule internals. Returns null when the database is not configured
 * or cannot be reached so public pages keep rendering with their fallback copy.
 */
export async function readPublicEvent(): Promise<PublicEvent | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const row = await withTimeout(
      database().bookingEvent.findUnique({
        where: { id: eventId },
        select: {
          startsAt: true,
          opensAt: true,
          closesAt: true,
          openedAt: true,
          timeZone: true,
          format: true,
          timingRules: true,
        },
      }),
      READ_TIMEOUT_MS,
    );
    if (!row) return null;

    const startsAt = iso(row.startsAt);
    const opensAt = iso(row.opensAt);
    const closesAt = iso(row.closesAt);
    const openedAt = iso(row.openedAt);
    const timeZone = row.timeZone?.trim() || null;
    const format = row.format?.trim() || null;
    const timingRules = row.timingRules?.trim() || null;
    const scheduleReady = Boolean(startsAt && timeZone && format && timingRules);

    const now = Date.now();
    const closed = Boolean(closesAt && Date.parse(closesAt) <= now);
    const openTriggered = Boolean(openedAt || (opensAt && Date.parse(opensAt) <= now));
    const registration: EventRegistration = closed
      ? "closed"
      : scheduleReady && openTriggered
        ? "open"
        : opensAt && Date.parse(opensAt) > now
          ? "scheduled"
          : "not_open";

    return {
      startsAt,
      opensAt,
      closesAt,
      timeZone,
      format,
      timingRules,
      registration,
      scheduleReady,
    };
  } catch {
    return null;
  }
}

/** Builds the homepage promo data from the admin-entered event settings. */
export function buildHomePromo(event: PublicEvent | null, now = Date.now()): HomePromoData {
  if (event?.startsAt) {
    const startsAt = Date.parse(event.startsAt);
    if (Number.isFinite(startsAt)) {
      const whenLabel = formatEventMoment(event.startsAt, event.timeZone) || null;
      const mode: HomePromoMode = now < startsAt ? "event-countdown" : now < startsAt + DAY_MS ? "live" : "past";
      return {
        mode,
        targetIso: mode === "event-countdown" ? event.startsAt : null,
        whenLabel,
      };
    }
  }

  if (event?.opensAt) {
    const opensAt = Date.parse(event.opensAt);
    if (Number.isFinite(opensAt) && opensAt > now) {
      return {
        mode: "registration-countdown",
        targetIso: event.opensAt,
        whenLabel: formatEventMoment(event.opensAt, event.timeZone) || null,
      };
    }
  }

  return { mode: "unset", targetIso: null, whenLabel: null };
}
