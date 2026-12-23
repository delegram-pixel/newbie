import type { NextRequest } from "next/server";
import { handle, jsonBody, privateHeaders, sessionKey } from "@/lib/booking/http";
import { manageBooking, rescheduleBooking, cancelBooking } from "@/lib/booking/reservations";
import { drainAfterResponse } from "@/lib/booking/drain";

function credentials(request: NextRequest, body?: Record<string, unknown>) {
  const params = request.nextUrl.searchParams;
  const token = body?.token ?? params.get("token");
  return { reference: body?.reference ?? params.get("reference"), token: typeof token === "string" ? token : null };
}

export async function GET(request: NextRequest) {
  return handle(async () => {
    const { reference, token } = credentials(request);
    return manageBooking(reference, sessionKey(request), token);
  });
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    const body = await jsonBody(request);
    const { reference, token } = credentials(request, body);
    if (body.action === "reschedule") {
      const result = await rescheduleBooking(reference, sessionKey(request), token, body.slotNumber);
      drainAfterResponse();
      return result;
    }
    if (body.action === "cancel") {
      const result = await cancelBooking(reference, sessionKey(request), token);
      drainAfterResponse();
      return result;
    }
    return new Response(JSON.stringify({ code: "invalid", message: "Choose an action." }), { status: 400, headers: { ...privateHeaders, "Content-Type": "application/json" } });
  });
}
