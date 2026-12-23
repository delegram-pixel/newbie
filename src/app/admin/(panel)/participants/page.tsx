import type { Metadata } from "next";
import { loadPage } from "@/lib/admin/page-guard";
import { permissionsFor } from "@/lib/admin/roles";
import { readParticipants } from "@/lib/admin/participants";
import { Participants } from "@/components/admin/Participants";
import { viewPath } from "@/components/admin/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Participants · Admin · Official World Record Attempt", robots: { index: false } };

export default async function AdminParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; tag?: string }>;
}) {
  const params = await searchParams;
  const query = {
    search: typeof params.search === "string" ? params.search : "",
    status: typeof params.status === "string" ? params.status : "all",
    tag: typeof params.tag === "string" ? params.tag : "",
  };
  const { actor, data, error } = await loadPage("manage_participants", () => readParticipants(query));
  return <Participants
    key={viewPath("participants", query)}
    initial={data}
    error={error}
    actor={{ id: actor.id, name: actor.name, email: actor.email, role: actor.role }}
    permissions={permissionsFor(actor.role)}
  />;
}
