import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { BookingError, database } from "@/lib/booking/db";
import { adminApi, adminBody, text } from "@/lib/admin/http";
import { beginTotpSetup, clearPending, confirmTotp, createSession, destroySession, audit, pendingCookie, toActor, verifyPending } from "@/lib/admin/auth";
import { verifyTotp } from "@/lib/admin/totp";

async function pendingUser() {
  const token = (await cookies()).get(pendingCookie)?.value;
  const userId = verifyPending(token);
  if (!userId) throw new BookingError("pending", "Your sign-in timed out. Start again.", 401);
  const user = await database().adminUser.findUnique({ where: { id: userId } });
  if (!user || user.disabledAt) throw new BookingError("pending", "This account is unavailable.", 401);
  return user;
}

export async function POST(request: NextRequest) {
  return adminApi(async () => {
    const body = await adminBody(request);
    const action = text(body.action, "action", 20, true);
    if (action === "setup") {
      const user = await pendingUser();
      return beginTotpSetup(user.id);
    }
    if (action === "confirm") {
      const user = await pendingUser();
      const code = text(body.code, "code", 10, true);
      await confirmTotp(user.id, code);
      await clearPending();
      await createSession(user.id);
      await audit(toActor(user), "totp_enrolled");
      return { ok: true };
    }
    if (action === "verify") {
      const user = await pendingUser();
      const code = text(body.code, "code", 10, true);
      if (!user.totpSecret || !verifyTotp(user.totpSecret, code)) {
        await audit(null, "login_failed", user.email);
        throw new BookingError("invalid_code", "That code did not match. Try again.", 400);
      }
      await clearPending();
      await createSession(user.id);
      await audit(toActor(user), "login_succeeded");
      return { ok: true };
    }
    if (action === "logout") {
      await destroySession();
      return { ok: true };
    }
    throw new BookingError("invalid", "Unknown action.");
  });
}
