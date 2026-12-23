import type { NextRequest } from "next/server";
import { handle, jsonBody, requireSession } from "@/lib/booking/http";
import { verifyCode } from "@/lib/booking/reservations";
import { readHoldId } from "@/lib/booking/validation";
import { drainAfterResponse } from "@/lib/booking/drain";

export async function POST(request: NextRequest) {
  return handle(async () => {
    const body = await jsonBody(request);
    const result = await verifyCode(requireSession(request), readHoldId(body.id), body.code);
    drainAfterResponse();
    return result;
  });
}
