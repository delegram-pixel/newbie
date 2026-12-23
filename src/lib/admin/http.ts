import { NextResponse } from "next/server";
import { BookingError } from "@/lib/booking/db";

export const adminHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function adminApi(fn: () => Promise<unknown>) {
  try {
    const result = await fn();
    return result instanceof Response ? result : NextResponse.json(result, { headers: adminHeaders });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ code: error.code, message: error.message }, { status: error.status, headers: adminHeaders });
    }
    console.error("Admin request failed", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
    return NextResponse.json({ code: "unavailable", message: "The admin service is temporarily unavailable." }, { status: 503, headers: adminHeaders });
  }
}

export async function adminBody(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.split(";")[0];
  if (contentType !== "application/json") throw new BookingError("invalid", "Send a JSON body.", 415);
  const origin = request.headers.get("origin");
  if (origin) {
    const expected = new URL(process.env.BOOKING_ORIGIN || request.url).origin;
    if (origin !== expected) throw new BookingError("origin", "Reload the admin page and try again.", 403);
  }
  let body: unknown;
  try { body = await request.json(); } catch { throw new BookingError("invalid", "Check the request and try again."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BookingError("invalid", "Check the request and try again.");
  return body as Record<string, unknown>;
}

export function text(value: unknown, label: string, limit: number, required = false) {
  const raw = value ?? "";
  if (typeof raw !== "string" || raw.trim().length > limit || (required && !raw.trim())) {
    throw new BookingError("invalid", `Check the ${label} field.`);
  }
  return raw.trim();
}

export function slotNumber(value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 200) {
    throw new BookingError("invalid", "Choose a valid slot number.");
  }
  return value;
}
