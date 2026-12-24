import { drainBookingQueues } from "@/lib/booking/worker";
import { BookingError } from "@/lib/booking/db";
import { handle } from "@/lib/booking/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Queue drain endpoint for schedulers: queue reminders, deliver confirmations,
 * notices and admin messages, and clear expired holds/codes.
 *
 * Protected by `BOOKING_SECRET` (Authorization: Bearer <secret> or
 * x-cron-secret: <secret>). Vercel Cron sends `CRON_SECRET` as a bearer token,
 * so `CRON_SECRET` is also accepted when configured.
 */
export async function GET(request: Request) {
  const accepted = [process.env.BOOKING_SECRET, process.env.CRON_SECRET].filter((value): value is string => Boolean(value));
  const header = request.headers.get("authorization") || "";
  const token = request.headers.get("x-cron-secret") || "";
  const authorised = accepted.length === 0
    || accepted.some(secret => header === `Bearer ${secret}` || token === secret);
  if (!authorised) {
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
