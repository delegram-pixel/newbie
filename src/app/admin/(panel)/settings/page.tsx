import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readEventSettings } from "@/lib/admin/actions";
import { Settings } from "@/components/admin/Settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminSettingsPage() {
  const { actor, data, error } = await loadPage("manage_schedule", async own => {
    const settings = await readEventSettings();
    return { ...settings, role: own.role, actor: { id: own.id, email: own.email, name: own.name, role: own.role } };
  });
  return <Settings
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
