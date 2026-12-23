import type { NextRequest } from "next/server";
import { adminApi, adminBody, text } from "@/lib/admin/http";
import { checkPassword, setPending, audit, clearPending, currentActor } from "@/lib/admin/auth";

export async function POST(request: NextRequest) {
  return adminApi(async () => {
    const body = await adminBody(request);
    const email = text(body.email, "email address", 254, true);
    const password = text(body.password, "password", 200, true);
    const user = await checkPassword(email, password);
    if (user.totpConfirmedAt) {
      await setPending(user.id);
      await audit(null, "login_password_ok", user.email);
      return { step: "totp" };
    }
    // First-time setup: begin TOTP enrolment before the session exists.
    await setPending(user.id);
    return { step: "setup" };
  });
}

export async function DELETE() {
  return adminApi(async () => {
    await clearPending();
    return { ok: true };
  });
}

export async function GET() {
  return adminApi(async () => ({ actor: await currentActor() }));
}
