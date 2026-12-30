import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { database, BookingError } from "@/lib/booking/db";
import type { AdminAuditLog, AdminUser } from "@prisma/client";
import { verifyPassword } from "./password";
import { can, type AdminRole, type Permission } from "./roles";
import { audit } from "./audit";

export { audit };

export const sessionCookie = "np_admin_session";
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

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionHours * 3_600_000);
  await database().adminSession.create({ data: { tokenHash: digest(token), userId, expiresAt } });
  const store = await cookies();
  store.set(sessionCookie, token, {
    httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies(), expires: expiresAt,
  });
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
