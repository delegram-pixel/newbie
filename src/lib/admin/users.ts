import "server-only";
import { database, BookingError } from "@/lib/booking/db";
import { audit, type AdminActor } from "./auth";
import { hashPassword, passwordProblem } from "./password";
import { isAdminRole, type AdminRole } from "./roles";
import { generateTotpSecret } from "./totp";

export async function createAdminUser(actor: AdminActor, input: { name: string; email: string; role: string; password: string }) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new BookingError("invalid", "Enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("invalid", "Enter a valid email address.");
  if (!isAdminRole(input.role)) throw new BookingError("invalid", "Choose a valid role.");
  const problem = passwordProblem(input.password);
  if (problem) throw new BookingError("invalid", problem);
  const existing = await database().adminUser.findUnique({ where: { email } });
  if (existing) throw new BookingError("duplicate", "An admin with that email already exists.", 409);
  const user = await database().adminUser.create({
    data: {
      name, email, role: input.role, passwordHash: hashPassword(input.password),
      // New super admins must enrol 2FA on first sign-in before the constraint allows the row.
      totpSecret: input.role === "super_admin" ? generateTotpSecret() : null,
    },
  });
  await audit(actor, "user_created", email, undefined, { role: user.role });
  return { id: user.id, email: user.email, role: user.role };
}

export async function updateAdminUser(actor: AdminActor, id: string, input: { role?: string; disabled?: boolean }) {
  const db = database();
  const before = await db.adminUser.findUnique({ where: { id } });
  if (!before) throw new BookingError("missing", "That admin user does not exist.", 404);
  if (id === actor.id && (input.disabled || (input.role && input.role !== actor.role))) {
    throw new BookingError("self", "You cannot disable or downgrade your own account.", 409);
  }
  let role = before.role as AdminRole;
  if (input.role !== undefined) {
    if (!isAdminRole(input.role)) throw new BookingError("invalid", "Choose a valid role.");
    role = input.role;
  }
  const disabledAt = input.disabled === undefined ? before.disabledAt : input.disabled ? before.disabledAt ?? new Date() : null;
  const after = await db.adminUser.update({
    where: { id },
    data: { role, disabledAt, ...(role === "super_admin" && !before.totpSecret ? { totpSecret: generateTotpSecret() } : {}) },
  });
  if (input.disabled) await db.adminSession.deleteMany({ where: { userId: id } });
  await audit(actor, "user_updated", before.email, { role: before.role, disabled: Boolean(before.disabledAt) }, { role: after.role, disabled: Boolean(after.disabledAt) });
  return { id: after.id, email: after.email, role: after.role, disabled: Boolean(after.disabledAt) };
}

export async function listAdminUsers() {
  const users = await database().adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return users.map(user => ({
    id: user.id, name: user.name, email: user.email, role: user.role,
    totp: Boolean(user.totpConfirmedAt), disabled: Boolean(user.disabledAt), createdAt: user.createdAt.toISOString(),
  }));
}
