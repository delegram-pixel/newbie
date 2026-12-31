import { BookingError } from "./db";
import { consentTerms, type Participant } from "./model";
import { isParticipantType } from "./options";
import { isUkCounty, isUkPhone } from "./counties";

export function record(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new BookingError("invalid", "Check the form and try again.");
  return input as Record<string, unknown>;
}

function field(input: Record<string, unknown>, key: string, label: string, limit: number, required = false) {
  const raw = input[key] ?? "";
  if (typeof raw !== "string" || raw.trim().length > limit || (required && !raw.trim())) {
    throw new BookingError("invalid", "Check the " + label + " field.");
  }
  return raw.trim();
}

export function readParticipant(input: unknown): Participant {
  const data = record(input);
  const email = field(data, "email", "email address", 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("invalid", "Enter a valid email address.");
  const accepted = record(data.consents);
  const consents: Record<string, string> = {};
  for (const term of consentTerms) {
    if (accepted[term.kind] !== term.version) throw new BookingError("consent", "Please review and accept each current consent.");
    consents[term.kind] = term.version;
  }
  const phone = field(data, "phone", "phone number", 40, true);
  if (!/^\+\d[\d\s().-]{6,}$/.test(phone)) throw new BookingError("invalid", "Enter a phone number with its country code, for example +44 7700 900123.");
  if (!isUkPhone(phone)) throw new BookingError("invalid", "This event is only open to people in the UK. Enter a UK phone number starting with +44.");
  const county = field(data, "country", "county", 100, true);
  if (!isUkCounty(county)) throw new BookingError("invalid", "Choose your county from the list. This event is only open to people living in the UK.");
  const participantType = field(data, "participantType", "participant type", 40, true);
  if (!isParticipantType(participantType)) throw new BookingError("invalid", "Choose your participant type.");
  return {
    email, firstName: field(data, "firstName", "first name", 60, true),
    lastName: field(data, "lastName", "last name", 60, true), phone,
    country: county, participantType,
    topic: field(data, "topic", "discussion area", 500, true),
    accessibility: field(data, "accessibility", "accessibility needs", 500),
    language: field(data, "language", "preferred language", 80),
    organisation: field(data, "organisation", "organisation", 150),
    biography: field(data, "biography", "short bio", 1000), consents,
  };
}

export function readHoldId(value: unknown) {
  if (typeof value !== "string" || !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value)) {
    throw new BookingError("invalid", "Choose your interview time again.");
  }
  return value;
}
