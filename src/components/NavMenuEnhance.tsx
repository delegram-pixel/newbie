"use client";

import { useEffect } from "react";

function pathOf(url: string) {
  return new URL(url, window.location.href).pathname.replace(/\/+$/, "") || "/";
}

/**
 * Behaviour and accessibility layer for the header "Our work" menu.
 * Markup and styling live in the renderer and globals.css.
 */
export function NavMenuEnhance() {
  useEffect(() => {
    let teardown: (() => void) | undefined;
    let observer: MutationObserver | undefined;
    let frame = 0;

    const connect = () => {
      const dropdown = document.querySelector<HTMLElement>("#app header .newbie-nav-dropdown");
      const details = dropdown?.querySelector<HTMLDetailsElement>("details");
      const summary = details?.querySelector<HTMLElement>("summary");
      const menu = details?.querySelector<HTMLElement>(".newbie-menu");
      if (!dropdown || !details || !summary || !menu) return false;

      const links = Array.from(menu.querySelectorAll<HTMLAnchorElement>(".newbie-menu-item"));
      const page = pathOf(window.location.href);
      let onCurrentPage = false;
      for (const link of links) {
        if (pathOf(link.href) === page) {
          link.setAttribute("aria-current", "page");
          onCurrentPage = true;
        } else {
          link.removeAttribute("aria-current");
        }
      }
      details.dataset.current = String(onCurrentPage);
      summary.setAttribute("aria-haspopup", "true");
      if (!menu.id) menu.id = "newbie-work-menu";
      summary.setAttribute("aria-controls", menu.id);

      const syncExpanded = () => summary.setAttribute("aria-expanded", String(details.open));
      syncExpanded();

      let hoverTimer = 0;
      let closeTimer = 0;
      let openedByHover = false;
      const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

      const close = () => {
        if (!details.open) return;
        details.open = false;
        openedByHover = false;
      };

      const onToggle = () => {
        if (!details.open) openedByHover = false;
        syncExpanded();
      };
      const onPointerEnter = (event: PointerEvent) => {
        if (!canHover || event.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer);
        window.clearTimeout(hoverTimer);
        if (details.open) return;
        hoverTimer = window.setTimeout(() => {
          if (details.open) return;
          details.open = true;
          openedByHover = true;
        }, 120);
      };
      const onPointerLeave = (event: PointerEvent) => {
        if (!canHover || event.pointerType !== "mouse") return;
        window.clearTimeout(hoverTimer);
        if (!details.open || !openedByHover) return;
        window.clearTimeout(closeTimer);
        closeTimer = window.setTimeout(() => {
          if (!dropdown.contains(document.activeElement)) close();
        }, 160);
      };
      const onSummaryClick = (event: MouseEvent) => {
        // A hover-opened menu should stay open when the trigger is clicked.
        if (!openedByHover || event.detail === 0) return;
        event.preventDefault();
        openedByHover = false;
      };
      const onPointerDown = (event: PointerEvent) => {
        if (details.open && !dropdown.contains(event.target as Node)) close();
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !details.open) return;
        event.preventDefault();
        close();
        summary.focus();
      };
      const onFocusIn = (event: FocusEvent) => {
        if (details.open && !dropdown.contains(event.target as Node)) close();
      };
      const onLinkClick = () => close();

      details.addEventListener("toggle", onToggle);
      dropdown.addEventListener("pointerenter", onPointerEnter);
      dropdown.addEventListener("pointerleave", onPointerLeave);
      summary.addEventListener("click", onSummaryClick);
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("keydown", onKeyDown);
      document.addEventListener("focusin", onFocusIn);
      links.forEach((link) => link.addEventListener("click", onLinkClick));

      teardown = () => {
        window.clearTimeout(hoverTimer);
        window.clearTimeout(closeTimer);
        details.removeEventListener("toggle", onToggle);
        dropdown.removeEventListener("pointerenter", onPointerEnter);
        dropdown.removeEventListener("pointerleave", onPointerLeave);
        summary.removeEventListener("click", onSummaryClick);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("focusin", onFocusIn);
        links.forEach((link) => link.removeEventListener("click", onLinkClick));
      };
      return true;
    };

    const start = () => {
      if (connect()) return;
      const host = document.getElementById("app") ?? document.body;
      observer = new MutationObserver(() => {
        if (connect()) observer?.disconnect();
      });
      observer.observe(host, { childList: true, subtree: true });
      frame = requestAnimationFrame(() => {
        if (connect()) observer?.disconnect();
      });
    };

    start();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      teardown?.();
    };
  }, []);

  return null;
}
