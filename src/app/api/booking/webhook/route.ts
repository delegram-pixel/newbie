import { Resend } from "resend";
import { database, BookingError } from "@/lib/booking/db";
import { handle } from "@/lib/booking/http";

export async function POST(request: Request) {
  return handle(async () => {
    const secret = process.env.RESEND_WEBHOOK_SECRET;
    if (!secret) throw new Error("Booking webhook is not configured");
    const id = request.headers.get("svix-id") || "";
    const payload = await request.text();
    let event;
    try {
      event = new Resend(process.env.RESEND_API_KEY).webhooks.verify({ payload, webhookSecret: secret,
        headers: { id, timestamp: request.headers.get("svix-timestamp") || "", signature: request.headers.get("svix-signature") || "" },
      });
    } catch { throw new BookingError("signature", "Invalid webhook signature.", 401); }
    if (event.type === "email.delivered" || event.type === "email.bounced") {
      // A webhook may arrive before the sender has persisted the provider ID.
      const db = database();
      const providerId = event.data.email_id;
      const reference = event.data.tags?.booking_reference;
      await db.$transaction([
        db.mailReceipt.createMany({ data: [{
          id, providerId, type: event.type, occurredAt: new Date(event.created_at),
        }], skipDuplicates: true }),
        ...(reference ? [db.confirmationEmail.updateMany({
          where: { reference, providerId: null }, data: { providerId, nextAttemptAt: null, lease: null },
        })] : []),
        ...(reference ? [db.bookingNotice.updateMany({
          where: { reference, providerId: null }, data: { providerId, nextAttemptAt: null, lease: null },
        })] : []),
      ]);
    }
    return { received: true };
  });
}
