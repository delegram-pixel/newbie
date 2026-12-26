"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminSignOut } from "./AdminSignOut";

export type AdminNavItem = { href: string; label: string };

type Props = {
  actor: { name: string; roleLabel: string };
  nav: AdminNavItem[];
  children: React.ReactNode;
};

function normalize(path: string) {
  return path.replace(/\/+$/, "") || "/";
}

function isActive(pathname: string, href: string) {
  const current = normalize(pathname);
  const target = normalize(href);
  if (target === "/admin") return current === "/admin";
  return current === target || current.startsWith(target + "/");
}

export function AdminChrome({ actor, nav, children }: Props) {
  const pathname = usePathname() || "/admin/";
  const control = normalize(pathname).startsWith("/admin/control");
  return <div className={control ? "admin admin--control" : "admin"}>
    <header className="adm-header">
      <Link className="adm-brand" href="/admin/"><strong>World Record Attempt</strong><span>Admin panel</span></Link>
      <nav className="adm-nav" aria-label="Admin sections">
        {nav.map(item => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
          >{item.label}</Link>
        ))}
      </nav>
      <AdminSignOut name={actor.name} roleLabel={actor.roleLabel} />
    </header>
    <main className="adm-main">{children}</main>
  </div>;
}
