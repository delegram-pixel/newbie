import { parseArgs } from "node:util";
import { database } from "../src/lib/booking/db";
import { hashPassword, passwordProblem } from "../src/lib/admin/password";
import { isAdminRole } from "../src/lib/admin/roles";
import { audit } from "../src/lib/admin/audit";

/**
 * Create or update an admin account.
 *
 * First super admin (before any admin exists):
 *   yarn admin:user --create --email ops@example.com --name "Ops Lead" --super --password "…"
 * Later accounts (run by a signed-in super admin in the panel, or here for recovery):
 *   yarn admin:user --create --email host@example.com --name "Floor host" --role host --password "…"
 */
async function main() {
  const { values } = parseArgs({ options: {
    create: { type: "boolean" }, email: { type: "string" }, name: { type: "string" },
    role: { type: "string" }, super: { type: "boolean" }, password: { type: "string" },
    reset: { type: "boolean" },
  } });
  if (!values.email) throw new Error("Supply --email. Use --create to add an account or --reset to set a new password.");
  const email = values.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const db = database();
  if (values.reset) {
    const password = values.password || "";
    const problem = passwordProblem(password);
    if (problem) throw new Error(problem);
    const updated = await db.adminUser.update({ where: { email }, data: { passwordHash: hashPassword(password), disabledAt: null } });
    await db.adminSession.deleteMany({ where: { userId: updated.id } });
    console.log("Password reset and existing sessions cleared for", email);
    return;
  }
  if (!values.create) throw new Error("Use --create or --reset.");
  const name = values.name?.trim();
  const role = values.super ? "super_admin" : values.role || "";
  const password = values.password || "";
  if (!name) throw new Error("Supply --name.");
  if (!isAdminRole(role)) throw new Error("Supply --role (admin, host, witness) or --super for super_admin.");
  const problem = passwordProblem(password);
  if (problem) throw new Error(problem);
  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) throw new Error("An admin with that email already exists. Use --reset to change their password.");
  const user = await db.adminUser.create({
    data: { name, email, role, passwordHash: hashPassword(password) },
  });
  await audit(null, "user_created_cli", email, undefined, { role: user.role });
  console.log(`Created ${role} account ${email}. They will set up two-factor authentication on first sign-in.`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  if (process.env.DATABASE_URL) await database().$disconnect();
});
