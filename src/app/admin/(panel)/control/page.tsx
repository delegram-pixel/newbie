import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readControlRoom } from "@/lib/admin/control-room";
import { ControlRoom } from "@/components/admin/ControlRoom";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Control room · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminControlRoomPage() {
  const { actor, data, error } = await loadPage("run_control_room", () => readControlRoom());
  return <ControlRoom
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
