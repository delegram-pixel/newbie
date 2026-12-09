"use client";

import { useEffect } from "react";

/**
 * Deep links such as /official-world-record-attempt/#volunteer are resolved by the
 * motion renderer, which mounts after the browser has already tried to jump to
 * the fragment. Wait for the target and the smooth-scroll instance, then scroll
 * with enough offset to clear the fixed header.
 */
export function HashScroll() {
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || hash === "#") return;

    let target: Element | null = null;
    let attempts = 0;
    const findTarget = () => {
      try {
        return document.querySelector(hash);
      } catch {
        return null;
      }
    };
    const timer = window.setInterval(() => {
      attempts += 1;
      target ??= findTarget();

      if (target && window.lenis) {
        window.lenis.scrollTo(target);
        window.clearInterval(timer);
        return;
      }

      if (attempts > 80) window.clearInterval(timer);
    }, 100);

    return () => window.clearInterval(timer);
  }, []);

  return null;
}
