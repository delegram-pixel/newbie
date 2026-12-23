import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readDashboard } from "@/lib/admin/dashboard";
import { Dashboard } from "@/components/admin/Dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminDashboardPage() {
  const { actor, data, error } = await loadPage("view_dashboard", () => readDashboard());
  return <Dashboard initial={data} error={error} actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }} permissions={permissionsFor(actor.role)} />;
}
