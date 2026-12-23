import type { NextRequest } from "next/server";
import { handle, jsonBody, requireSession } from "@/lib/booking/http";
import { reserveSlot } from "@/lib/booking/reservations";
import { BookingError } from "@/lib/booking/db";

export async function POST(request: NextRequest) {
  return handle(async () => {
    const body = await jsonBody(request);
    if (!process.env.DATABASE_URL) throw new BookingError("closed", "Registration has not opened.", 409);
    return reserveSlot(requireSession(request), body.number);
  });
}
