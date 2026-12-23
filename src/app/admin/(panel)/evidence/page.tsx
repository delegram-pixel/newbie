import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readEvidence } from "@/lib/admin/evidence";
import { Evidence } from "@/components/admin/Evidence";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Evidence · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminEvidencePage() {
  const { actor, data, error } = await loadPage(["export_evidence", "witness_signoff"], () => readEvidence());
  return <Evidence
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
