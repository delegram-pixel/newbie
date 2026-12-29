import { redirect } from "next/navigation";
import { currentActor } from "@/lib/admin/auth";
import { canAny, roleLabels, type Permission } from "@/lib/admin/roles";
import { AdminChrome, type AdminNavItem } from "@/components/admin/AdminChrome";

export const dynamic = "force-dynamic";

const nav: { href: string; label: string; hint: string; permission?: Permission | Permission[] }[] = [
  { href: "/admin/", label: "Dashboard", hint: "Live counts of bookings, attendance and interview progress.", permission: "view_dashboard" },
  { href: "/admin/participants/", label: "Participants", hint: "Every booking — search, edit, move, cancel or message people.", permission: "manage_participants" },
  { href: "/admin/schedule/", label: "Schedule", hint: "All 200 interview slots; block or inspect any slot.", permission: "manage_schedule" },
  { href: "/admin/control/", label: "Control room", hint: "Run the live day: check people in, start and end interviews, mark no-shows.", permission: "run_control_room" },
  { href: "/admin/evidence/", label: "Evidence", hint: "Official timing record, witness sign-offs and exports for the record attempt.", permission: ["export_evidence", "witness_signoff"] },
  { href: "/admin/messages/", label: "Messages", hint: "Emails queued for participants — reminders and custom updates.", permission: "send_messages" },
  { href: "/admin/settings/", label: "Settings", hint: "Publish the schedule and open or close registration.", permission: "manage_schedule" },
  { href: "/admin/users/", label: "Users", hint: "Staff accounts, roles and two-factor authentication status.", permission: "manage_users" },
  { href: "/admin/audit/", label: "Audit", hint: "A log of every action staff take, who did it and when.", permission: "manage_users" },
  { href: "/admin/guide/", label: "Guide", hint: "Plain-English guide to every admin page and the words used." },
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
    .map(item => ({ href: item.href, label: item.label, hint: item.hint }));
  return <AdminChrome actor={{ name: actor.name, roleLabel: roleLabels[actor.role] }} nav={items}>
    {children}
  </AdminChrome>;
}
