import { after } from "next/server";
import { drainBookingQueues } from "@/lib/booking/worker";

/**
 * Run queued email delivery after the response finishes. On Vercel the
 * request's `after()` work keeps the function alive briefly, which replaces
 * the interval worker that cannot run between serverless requests.
 */
export function drainAfterResponse() {
  try {
    after(() => {
      void drainBookingQueues();
    });
  } catch {
    void drainBookingQueues();
  }
}
