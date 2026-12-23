import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readMessages } from "@/lib/admin/messages";
import { Messages } from "@/components/admin/Messages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Messages · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const params = await searchParams;
  const reference = typeof params.reference === "string" && params.reference ? params.reference : undefined;
  const { actor, data, error } = await loadPage("send_messages", () => readMessages(reference));
  return <Messages
    initial={data}
    error={error}
    initialReference={reference ?? ""}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
