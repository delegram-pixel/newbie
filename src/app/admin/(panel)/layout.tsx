import { redirect } from "next/navigation";
import { currentActor } from "@/lib/admin/auth";
import { canAny, roleLabels, type Permission } from "@/lib/admin/roles";
import { AdminChrome, type AdminNavItem } from "@/components/admin/AdminChrome";

export const dynamic = "force-dynamic";

const nav: { href: string; label: string; permission?: Permission | Permission[] }[] = [
  { href: "/admin/", label: "Dashboard", permission: "view_dashboard" },
  { href: "/admin/participants/", label: "Participants", permission: "manage_participants" },
  { href: "/admin/schedule/", label: "Schedule", permission: "manage_schedule" },
  { href: "/admin/control/", label: "Control room", permission: "run_control_room" },
  { href: "/admin/evidence/", label: "Evidence", permission: ["export_evidence", "witness_signoff"] },
  { href: "/admin/messages/", label: "Messages", permission: "send_messages" },
  { href: "/admin/settings/", label: "Settings", permission: "manage_schedule" },
  { href: "/admin/users/", label: "Users", permission: "manage_users" },
  { href: "/admin/audit/", label: "Audit", permission: "manage_users" },
];

export default async function AdminPanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const actor = await currentActor();
  if (!actor) redirect("/admin/login/");
  const items: AdminNavItem[] = nav
    .filter(item => {
      if (!item.permission) return true;
      const wanted = Array.isArray(item.permission) ? item.permission : [item.permission];
      return canAny(actor.role, wanted);
    })
    .map(item => ({ href: item.href, label: item.label }));
  return <AdminChrome actor={{ name: actor.name, roleLabel: roleLabels[actor.role] }} nav={items}>
    {children}
  </AdminChrome>;
}
