import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { database, BookingError } from "@/lib/booking/db";
import { sign } from "@/lib/booking/secrets";
import type { AdminAuditLog, AdminUser } from "@prisma/client";
import { verifyPassword } from "./password";
import { generateTotpSecret, verifyTotp } from "./totp";
import { can, type AdminRole, type Permission } from "./roles";

export const sessionCookie = "np_admin_session";
export const pendingCookie = "np_admin_pending";
const sessionHours = 12;

export type AdminActor = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
};

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function secureCookies() {
  return new URL(process.env.BOOKING_ORIGIN || "http://localhost").protocol === "https:";
}

export function toActor(user: AdminUser): AdminActor {
  return { id: user.id, email: user.email, name: user.name, role: user.role as AdminRole };
}

export async function audit(
  actor: AdminActor | null,
  action: string,
  target?: string | null,
  before?: unknown,
  after?: unknown,
) {
  await database().adminAuditLog.create({
    data: {
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? null,
      action,
      target: target ?? null,
      before: before === undefined ? undefined : JSON.parse(JSON.stringify(before)),
      after: after === undefined ? undefined : JSON.parse(JSON.stringify(after)),
    },
  });
}

export function signPending(userId: string) {
  const token = randomBytes(24).toString("base64url");
  const expiresAt = Date.now() + 10 * 60_000;
  const payload = userId + "." + expiresAt + "." + token;
  const mac = sign("admin-pending", payload);
  return payload + "." + mac;
}

export function verifyPending(value: string | undefined) {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [userId, expires, token, mac] = parts;
  if (Number(expires) < Date.now()) return null;
  const expected = sign("admin-pending", [userId, expires, token].join("."));
  const left = Buffer.from(mac), right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return userId;
}

async function recentFailures(email: string) {
  const since = new Date(Date.now() - 15 * 60_000);
  return database().adminAuditLog.count({ where: { action: "login_failed", target: email, createdAt: { gte: since } } });
}

export async function checkPassword(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  if (await recentFailures(normalized) >= 10) {
    throw new BookingError("locked", "Too many sign-in attempts. Try again in 15 minutes.", 429);
  }
  const user = await database().adminUser.findUnique({ where: { email: normalized } });
  // Run the hash even for unknown users so response timing does not reveal accounts.
  const ok = verifyPassword(password, user?.passwordHash ?? "scrypt$00$" + "0".repeat(128));
  if (!user || !ok || user.disabledAt) {
    await audit(null, "login_failed", normalized);
    throw new BookingError("invalid", "Check your email address and password.", 401);
  }
  return user;
}

export async function beginTotpSetup(userId: string) {
  const db = database();
  const user = await db.adminUser.findUniqueOrThrow({ where: { id: userId } });
  if (user.totpConfirmedAt) {
    return { secret: user.totpSecret!, otpauth: totpUri(user), confirmed: true };
  }
  const secret = user.totpSecret || generateTotpSecret();
  if (!user.totpSecret) await db.adminUser.update({ where: { id: user.id }, data: { totpSecret: secret } });
  return { secret, otpauth: totpUri(user, secret), confirmed: false };
}

function totpUri(user: AdminUser, secret = user.totpSecret!) {
  const issuer = "The Newbie Parent Admin";
  return `otpauth://totp/${encodeURIComponent(issuer + ":" + user.email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30&algorithm=SHA1`;
}

export async function confirmTotp(userId: string, code: string) {
  const db = database();
  const user = await db.adminUser.findUniqueOrThrow({ where: { id: userId } });
  if (!user.totpSecret || !verifyTotp(user.totpSecret, code)) {
    throw new BookingError("invalid_code", "That code did not match. Check the latest code in your authenticator app.", 400);
  }
  if (!user.totpConfirmedAt) await db.adminUser.update({ where: { id: user.id }, data: { totpConfirmedAt: new Date() } });
  return user;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionHours * 3_600_000);
  await database().adminSession.create({ data: { tokenHash: digest(token), userId, expiresAt } });
  const store = await cookies();
  store.set(sessionCookie, token, {
    httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies(), expires: expiresAt,
  });
}

export async function setPending(userId: string) {
  const store = await cookies();
  store.set(pendingCookie, signPending(userId), {
    httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies(), maxAge: 600,
  });
}

export async function clearPending() {
  (await cookies()).delete({ name: pendingCookie, path: "/" });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(sessionCookie)?.value;
  if (token) await database().adminSession.deleteMany({ where: { tokenHash: digest(token) } });
  store.delete(sessionCookie);
}

export async function currentActor(): Promise<AdminActor | null> {
  if (!process.env.DATABASE_URL) return null;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const session = await database().adminSession.findUnique({
    where: { tokenHash: digest(token) }, include: { user: true },
  });
  if (!session || session.expiresAt <= new Date() || session.user.disabledAt) return null;
  return toActor(session.user);
}

export async function requireActor(permission?: Permission): Promise<AdminActor> {
  const actor = await currentActor();
  if (!actor) throw new BookingError("unauthorised", "Sign in to the admin panel.", 401);
  if (permission && !can(actor.role, permission)) {
    throw new BookingError("forbidden", "Your role does not allow this action.", 403);
  }
  return actor;
}

export type AuditEntry = AdminAuditLog;
