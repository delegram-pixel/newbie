import type { NextRequest } from "next/server";
import { database, BookingError } from "@/lib/booking/db";
import { handle, jsonBody, requireSession } from "@/lib/booking/http";
import { mailSettings, sendCode } from "@/lib/booking/mail";
import { prepareCode } from "@/lib/booking/reservations";
import { readHoldId } from "@/lib/booking/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    const body = await jsonBody(request);
    const id = readHoldId(body.id);
    mailSettings();
    const { email, code, hash } = await prepareCode(requireSession(request), id, body.participant);
    try {
      await sendCode(email, code);
    } catch {
      await database().slotHold.updateMany({ where: { id, codeHash: hash }, data: { codeHash: null, codeSentAt: null } });
      throw new BookingError("mail", "We could not send the code. Please try sending it again.", 503);
    }
    return { sent: true };
  });
}
