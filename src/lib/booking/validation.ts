import { BookingError } from "./db";
import { consentTerms, type Participant } from "./model";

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
  const photoUrl = field(data, "photoUrl", "photo link", 500);
  if (photoUrl && !/^https?:\/\//i.test(photoUrl)) throw new BookingError("invalid", "Enter a photo link beginning with https:// or http://.");
  return {
    email, name: field(data, "name", "full name", 120, true), phone,
    country: field(data, "country", "country", 100, true),
    topic: field(data, "topic", "interview topic or bio line", 1000, true),
    social: field(data, "social", "social handles", 300), photoUrl,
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
