"use client";

type Props = { name: string; roleLabel: string };

export function AdminSignOut({ name, roleLabel }: Props) {
  async function signOut() {
    await fetch("/api/admin/login/", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }),
    }).catch(() => undefined);
    window.location.assign("/admin/login/");
  }
  return <span className="adm-who">
    <span>{name} · {roleLabel}</span>
    <button type="button" onClick={signOut}>Sign out</button>
  </span>;
}
