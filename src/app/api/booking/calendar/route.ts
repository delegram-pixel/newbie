import type { NextRequest } from "next/server";
import { calendarFile } from "@/lib/booking/calendar";
import { database, BookingError } from "@/lib/booking/db";
import { handle, privateHeaders, requireSession } from "@/lib/booking/http";
import { confirmation } from "@/lib/booking/reservations";

export async function GET(request: NextRequest) {
  return handle(async () => {
    const row = await database().interviewBooking.findFirst({
      where: { reference: request.nextUrl.searchParams.get("reference") || "", sessionKey: requireSession(request) },
      include: { slot: { include: { event: true } } },
    });
    if (!row) throw new BookingError("missing", "Open the calendar invitation in your confirmation email.", 404);
    return new Response(calendarFile(confirmation(row, row.slot.event), process.env.BOOKING_ORIGIN || request.nextUrl.origin), {
      headers: { ...privateHeaders, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="official-world-record-attempt.ics"' },
    });
  });
}
