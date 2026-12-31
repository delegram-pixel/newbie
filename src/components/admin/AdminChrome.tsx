"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AdminSignOut } from "./AdminSignOut";

export type AdminNavItem = { href: string; label: string; hint: string };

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
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    const onPointer = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen]);

  return <div className={control ? "admin admin--control" : "admin"}>
    <header className="adm-header" ref={headerRef}>
      <Link className="adm-brand" href="/admin/"><strong>200 Parenting Voices</strong><span>Admin panel</span></Link>
      <button
        type="button"
        className="adm-menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="admin-nav-panel"
        onClick={() => setMenuOpen(open => !open)}
      >
        {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        <span>{menuOpen ? "Close" : "Menu"}</span>
      </button>
      <div className="adm-nav-panel" id="admin-nav-panel" data-open={menuOpen ? "true" : undefined}>
        <nav className="adm-nav" aria-label="Admin sections">
          {nav.map(item => (
            <Link
              key={item.href}
              href={item.href}
              title={item.hint}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            ><span>{item.label}</span><small>{item.hint}</small></Link>
          ))}
        </nav>
        <div className="adm-nav-account">
          <AdminSignOut name={actor.name} roleLabel={actor.roleLabel} />
        </div>
      </div>
    </header>
    <main className="adm-main">{children}</main>
  </div>;
}
