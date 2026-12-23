import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { listAdminUsers } from "@/lib/admin/users";
import { Users } from "@/components/admin/Users";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminUsersPage() {
  const { actor, data, error } = await loadPage("manage_users", () => listAdminUsers());
  return <Users
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
