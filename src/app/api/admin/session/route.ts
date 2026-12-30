import type { NextRequest } from "next/server";
import { adminApi, adminBody, text } from "@/lib/admin/http";
import { checkPassword, createSession, audit, currentActor, toActor } from "@/lib/admin/auth";

export async function POST(request: NextRequest) {
  return adminApi(async () => {
    const body = await adminBody(request);
    const email = text(body.email, "email address", 254, true);
    const password = text(body.password, "password", 200, true);
    const user = await checkPassword(email, password);
    await createSession(user.id);
    await audit(toActor(user), "login_succeeded");
    return { ok: true };
  });
}

export async function GET() {
  return adminApi(async () => ({ actor: await currentActor() }));
}
