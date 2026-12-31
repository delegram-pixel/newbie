export type EventRegistration = "open" | "scheduled" | "not_open" | "closed";

export type PublicEvent = {
  startsAt: string | null;
  opensAt: string | null;
  closesAt: string | null;
  timeZone: string | null;
  format: string | null;
  timingRules: string | null;
  registration: EventRegistration;
  scheduleReady: boolean;
};

/**
 * Formats an event instant for public pages in the event's own time zone,
 * for example "Sunday 14 March 2027 at 9:00 am GMT".
 */
export function formatEventMoment(iso: string, timeZone: string | null): string {
  const instant = new Date(iso);
  if (!Number.isFinite(instant.getTime())) return "";
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h12",
    timeZoneName: "short",
  };
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: timeZone || "UTC" });
  } catch {
    formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  }
  return formatter.format(instant).replace(/^([^,]+), /, "$1 ");
}
