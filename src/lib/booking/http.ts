import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { BookingError } from "./db";
import { record } from "./validation";

export const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const cookie = "np_interview_session";
const sessionToken = (request: NextRequest) => request.cookies.get(cookie)?.value;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const valid = (value?: string): value is string => Boolean(value && /^[a-zA-Z0-9_-]{43}$/.test(value));

export function sessionKey(request: NextRequest) {
  const token = sessionToken(request);
  return valid(token) ? digest(token) : null;
}

export function requireSession(request: NextRequest) {
  const key = sessionKey(request);
  if (!key) throw new BookingError("session", "Enable cookies and reload the booking page.", 403);
  return key;
}

export async function withSession(request: NextRequest, read: (key: string) => Promise<unknown>) {
  const current = sessionToken(request);
  const token = valid(current) ? current : randomBytes(32).toString("base64url");
  const response = NextResponse.json(await read(digest(token)), { headers: privateHeaders });
  if (token !== current) response.cookies.set(cookie, token, {
    httpOnly: true, sameSite: "lax", path: "/api/booking",
    secure: new URL(process.env.BOOKING_ORIGIN || request.url).protocol === "https:",
  });
  return response;
}

export async function jsonBody(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(process.env.BOOKING_ORIGIN || request.url).origin) throw new BookingError("origin", "Reload the booking page and try again.", 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") throw new BookingError("invalid", "Send a JSON form.", 415);
  let body: unknown;
  try { body = await request.json(); } catch { throw new BookingError("invalid", "Check the form and try again."); }
  return record(body);
}

export async function handle(fn: () => Promise<unknown>) {
  try {
    const result = await fn();
    return result instanceof Response ? result : NextResponse.json(result, { headers: privateHeaders });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ code: error.code, message: error.message }, { status: error.status, headers: privateHeaders });
    }
    console.error("Booking service request failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ code: "unavailable_service", message: "Booking is temporarily unavailable. Please try again." }, { status: 503, headers: privateHeaders });
  }
}
