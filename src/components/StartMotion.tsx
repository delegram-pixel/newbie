"use client";
import { useEffect } from "react";
import { observeEditorialMotion, type ReferenceMotion } from "./editorial-motion";

type ScrollOptions = { offset?: number; immediate?: boolean };
type LenisInstance = {
  options: { smoothWheel: boolean };
  scrollTo: (target: Element | number | string, options?: ScrollOptions) => void;
};

declare global {
  interface Window {
    Lenis: new (options: Record<string, boolean | number>) => LenisInstance;
    lenis?: LenisInstance;
    motion?: ReferenceMotion;
  }
}

let startup: Promise<void> | undefined;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const element = document.createElement("script");
    element.src = src;
    element.onload = () => resolve();
    element.onerror = () => reject(new Error("Could not load " + src));
    document.body.append(element);
  });
}

async function start(rendererSrc: string) {
  await loadScript("/reference/preview.js");
  await loadScript(rendererSrc);
  await loadScript("/reference/lenis.js");
  document.getElementById("content")?.setAttribute("tabindex", "-1");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const lenis = new window.Lenis({
    autoRaf: true,
    autoToggle: true,
    anchors: true,
    allowNestedScroll: true,
    naiveDimensions: true,
    stopInertiaOnNavigate: true,
    smoothWheel: !reducedMotion.matches,
    duration: 1.35,
  });
  const scrollTo = lenis.scrollTo.bind(lenis);
  lenis.scrollTo = (target, options) =>
    scrollTo(target, reducedMotion.matches ? { ...options, immediate: true } : options);
  window.lenis = lenis;
  reducedMotion.addEventListener("change", () => {
    lenis.options.smoothWheel = !reducedMotion.matches;
  });

  observeEditorialMotion(window.motion, reducedMotion);
}

export function StartMotion({ rendererSrc }: { rendererSrc: string }) {
  useEffect(() => {
    // Reference links use document navigation. Each document boots the shared
    // renderer once, including during React's development effect replay.
    startup ??= start(rendererSrc).catch(error => console.error(error));
  }, [rendererSrc]);
  return null;
}
