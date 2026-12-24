import { database } from "./db";
import { deliverPendingConfirmations, deliverPendingNotices } from "./mail";
import { deliverPendingOutbox, queueDueReminders } from "@/lib/admin/messages";

const runtime = globalThis as typeof globalThis & { bookingWorker?: NodeJS.Timeout };

/** Deliver queued email, clear expired holds/codes and queue due reminders. Safe to call concurrently. */
export async function drainBookingQueues() {
  if (!process.env.DATABASE_URL) return;
  // Queue due reminders first so they are delivered in this same drain.
  await queueDueReminders().catch(() => 0);
  await deliverPendingConfirmations().catch(() => undefined);
  await deliverPendingNotices().catch(() => undefined);
  await deliverPendingOutbox().catch(() => undefined);
  await database().$executeRaw`DELETE FROM "SlotHold" WHERE "expiresAt" <= clock_timestamp()`.catch(() => undefined);
  await database().$executeRaw`DELETE FROM "EmailCodeLimit" WHERE "windowStart" < clock_timestamp() - interval '1 day'`.catch(() => undefined);
}

/**
 * Long-running hosts can keep the interval worker. On Vercel (serverless)
 * functions freeze between requests, so request handlers call
 * `drainBookingQueues()` via `after()` instead, and an optional cron polls
 * `/api/booking/drain/`.
 */
export function startBookingWorker() {
  if (process.env.VERCEL) return;
  if (runtime.bookingWorker || !process.env.DATABASE_URL || !process.env.RESEND_API_KEY || !process.env.BOOKING_FROM || !process.env.BOOKING_ORIGIN) return;
  let running = false;
  let nextCleanup = 0;
  runtime.bookingWorker = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await deliverPendingConfirmations();
      await deliverPendingNotices();
      await deliverPendingOutbox();
      if (Date.now() >= nextCleanup) {
        await queueDueReminders().catch(() => 0);
        await database().$executeRaw`DELETE FROM "SlotHold" WHERE "expiresAt" <= clock_timestamp()`;
        await database().$executeRaw`DELETE FROM "EmailCodeLimit" WHERE "windowStart" < clock_timestamp() - interval '1 day'`;
        nextCleanup = Date.now() + 60_000;
      }
    } catch {
      console.error("Booking email worker could not reach its queue");
    } finally {
      running = false;
    }
  }, 5000);
  runtime.bookingWorker.unref();
}
