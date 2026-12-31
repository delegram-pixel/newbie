import { recordAttemptHref, recordAttemptTitle } from "../../content/newbie-record-attempt";

// Stable database identifier for the event; keep unchanged so existing bookings stay linked.
export const eventId = "official-world-record-attempt";
export const bookingPath = recordAttemptHref + "book/";
export const eventTitle = recordAttemptTitle;
export const wordmark = "/newbie/logo.webp";
export const slotCount = 200;
export const interviewMinutes = 6;
export const transitionMinutes = 1;
export const slotMinutes = interviewMinutes + transitionMinutes;

export const consentTerms = [
  { kind: "participation", version: "1", wording: "I agree to the event terms, take part in the interview and follow the published event timing rules." },
  { kind: "recording", version: "1", wording: "I consent to my interview being recorded and filmed by The Newbie Parent for 200 Parenting Voices and its evidence." },
  { kind: "publication", version: "1", wording: "I consent to my interview being published by The Newbie Parent." },
  { kind: "privacy", version: "1", wording: "I have read the privacy notice and agree to The Newbie Parent using my details to organise my interview and contact me about this booking." },
] as const;

export type Participant = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  participantType: string;
  topic: string;
  accessibility: string;
  language: string;
  organisation: string;
  biography: string;
  consents: Record<string, string>;
};

export const emptyParticipant: Participant = {
  firstName: "", lastName: "", email: "", phone: "", country: "", participantType: "", topic: "",
  accessibility: "", language: "", organisation: "", biography: "", consents: {},
};

export type Availability = "available" | "held" | "booked" | "blocked" | "past";
export type Slot = { number: number; startsAt: string; endsAt: string; availability: Availability };
export type EventDetails = { timeZone: string; format: string; timingRules: string };
export type Schedule = { event: EventDetails | null; slots: Slot[]; opensAt?: string; closed?: boolean };
export type Hold = { id: string; number: number; expiresAt: string; serverNow: string };
export const eventVenue = "Unit 1, Lion Estates, 8 Coldham's Rd, Cambridge CB1 3EW";
export const eventDurationMs = 24 * 60 * 60_000;

export type Confirmation = {
  reference: string; email: string; name: string; topic: string;
  startsAt: string; endsAt: string;
  eventStartsAt: string; eventEndsAt: string;
  bookedAt: string; timeZone: string; format: string; attendanceConfirmed: boolean;
};
export type ManagedBooking = Confirmation & { canReschedule: boolean; canCancel: boolean };
export const managePath = bookingPath + "manage/";
export const rescheduleCutoffMs = 48 * 60 * 60_000;

export function slotTimes(start: Date, number: number) {
  const startsAt = new Date(start.getTime() + (number - 1) * slotMinutes * 60_000);
  return { startsAt: startsAt.toISOString(), endsAt: new Date(startsAt.getTime() + interviewMinutes * 60_000).toISOString() };
}

export function calendarInstant(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function googleCalendar(booking: Confirmation) {
  const query = new URLSearchParams({
    action: "TEMPLATE", text: eventTitle,
    dates: calendarInstant(booking.startsAt) + "/" + calendarInstant(booking.endsAt),
    ctz: booking.timeZone, location: booking.format,
    details: "The Newbie Parent · Interview booking " + booking.reference,
  });
  return "https://calendar.google.com/calendar/render?" + query;
}

export const dateFormatter = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
});
