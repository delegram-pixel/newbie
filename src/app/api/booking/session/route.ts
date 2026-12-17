import type { NextRequest } from "next/server";
import { handle, withSession } from "@/lib/booking/http";
import { sessionState } from "@/lib/booking/reservations";
import { readHoldId } from "@/lib/booking/validation";

export async function GET(request: NextRequest) {
  return handle(() => {
    const params = request.nextUrl.searchParams;
    const lastHold = params.get("hold");
    return withSession(request, key => sessionState(key, lastHold ? readHoldId(lastHold) : null));
  });
}
