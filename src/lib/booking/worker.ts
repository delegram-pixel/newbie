import { database } from "./db";
import { deliverPendingConfirmations } from "./mail";

const runtime = globalThis as typeof globalThis & { bookingWorker?: NodeJS.Timeout };

export function startBookingWorker() {
  if (runtime.bookingWorker || !process.env.DATABASE_URL || !process.env.RESEND_API_KEY || !process.env.BOOKING_FROM || !process.env.BOOKING_ORIGIN) return;
  let running = false;
  let nextCleanup = 0;
  runtime.bookingWorker = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await deliverPendingConfirmations();
      if (Date.now() >= nextCleanup) {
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
