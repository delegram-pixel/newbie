import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readRecentAudit } from "@/lib/admin/evidence";
import { Audit } from "@/components/admin/Audit";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audit · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminAuditPage() {
  const { actor, data, error } = await loadPage("manage_users", () => readRecentAudit());
  return <Audit
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
