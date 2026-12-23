import type { NextRequest } from "next/server";
import { handle, jsonBody, sessionKey } from "@/lib/booking/http";
import { confirmAttendance } from "@/lib/booking/reservations";

export async function POST(request: NextRequest) {
  return handle(async () => {
    const { reference, token } = await jsonBody(request);
    await confirmAttendance(reference, sessionKey(request), token);
    return { confirmed: true };
  });
}
