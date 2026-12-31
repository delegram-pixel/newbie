"use client";

import { useEffect } from "react";

/**
 * Handles [data-copy-link] buttons on the static campaign page, which is
 * rendered by the reference motion renderer rather than React.
 */
export function InviteShare() {
  useEffect(() => {
    async function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest<HTMLButtonElement>("[data-copy-link]");
      if (!button) return;
      const value = button.dataset.copyLink;
      if (!value) return;
      const original = button.dataset.label ?? button.textContent ?? "Copy link";
      button.dataset.label = original;
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = "Link copied";
      } catch {
        button.textContent = value;
      }
      window.setTimeout(() => { button.textContent = original; }, 2200);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
