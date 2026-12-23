import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentActor } from "@/lib/admin/auth";
import { AdminLogin } from "@/components/admin/AdminLogin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin sign in · Official World Record Attempt", robots: { index: false } };

export default async function AdminLoginPage() {
  const actor = await currentActor();
  if (actor) redirect("/admin/");
  return <div className="admin">
    <main className="ad-main" style={{ display: "flex", flexDirection: "column", padding: 0, width: "100%", maxWidth: "none" }}>
      <AdminLogin />
    </main>
  </div>;
}
