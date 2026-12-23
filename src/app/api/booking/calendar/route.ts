import type { NextRequest } from "next/server";
import { calendarFile } from "@/lib/booking/calendar";
import { database, BookingError } from "@/lib/booking/db";
import { handle, privateHeaders, sessionKey } from "@/lib/booking/http";
import { confirmation } from "@/lib/booking/reservations";
import { equalSignature, sign } from "@/lib/booking/secrets";

export async function GET(request: NextRequest) {
  return handle(async () => {
    const reference = request.nextUrl.searchParams.get("reference") || "";
    const token = request.nextUrl.searchParams.get("token") || "";
    const signed = Boolean(token) && equalSignature(token, sign("manage", reference));
    const session = sessionKey(request);
    if (!signed && !session) throw new BookingError("unauthorised", "Open the calendar invitation in your confirmation email.", 403);
    const row = await database().interviewBooking.findFirst({
      where: { reference, cancelledAt: null, ...(signed ? {} : { sessionKey: session ?? "" }) },
      include: { slot: { include: { event: true } } },
    });
    if (!row) throw new BookingError("missing", "Open the calendar invitation in your confirmation email.", 404);
    return new Response(calendarFile(confirmation(row, row.slot.event), process.env.BOOKING_ORIGIN || request.nextUrl.origin), {
      headers: { ...privateHeaders, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="official-world-record-attempt.ics"' },
    });
  });
}
