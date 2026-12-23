import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { scheduleSlots } from "@/lib/admin/schedule";
import { Schedule } from "@/components/admin/Schedule";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Schedule · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminSchedulePage() {
  const { actor, data, error } = await loadPage("manage_schedule", () => scheduleSlots());
  return <Schedule
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
