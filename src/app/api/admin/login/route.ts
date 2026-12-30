import type { NextRequest } from "next/server";
import { BookingError } from "@/lib/booking/db";
import { adminApi, adminBody, text } from "@/lib/admin/http";
import { destroySession } from "@/lib/admin/auth";

export async function POST(request: NextRequest) {
  return adminApi(async () => {
    const body = await adminBody(request);
    const action = text(body.action, "action", 20, true);
    if (action === "logout") {
      await destroySession();
      return { ok: true };
    }
    throw new BookingError("invalid", "Unknown action.");
  });
}
