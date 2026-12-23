import { drainBookingQueues } from "@/lib/booking/worker";
import { BookingError } from "@/lib/booking/db";
import { handle } from "@/lib/booking/http";

export const dynamic = "force-dynamic";

/**
 * Queue drain endpoint for external schedulers (e.g. Vercel Cron or an uptime
 * pinger). Protected by `BOOKING_SECRET` when configured.
 */
export async function GET(request: Request) {
  const secret = process.env.BOOKING_SECRET;
  const header = request.headers.get("authorization") || "";
  const token = request.headers.get("x-cron-secret") || "";
  if (secret && header !== `Bearer ${secret}` && token !== secret) {
    return handle(async () => { throw new BookingError("unauthorised", "Unauthorised.", 401); });
  }
  return handle(async () => {
    await drainBookingQueues();
    return { drained: true };
  });
}

export async function POST(request: Request) {
  return GET(request);
}
