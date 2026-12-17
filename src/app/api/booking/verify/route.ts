import type { NextRequest } from "next/server";
import { handle, jsonBody, requireSession } from "@/lib/booking/http";
import { verifyCode } from "@/lib/booking/reservations";
import { readHoldId } from "@/lib/booking/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    const body = await jsonBody(request);
    return verifyCode(requireSession(request), readHoldId(body.id), body.code);
  });
}
