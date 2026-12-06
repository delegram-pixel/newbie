"use client";
import { useEffect } from "react";

declare global {
  interface Window {
    Lenis: new (options: Record<string, boolean | number>) => {
      scrollTo: (target: Element | number, options?: { offset?: number; immediate?: boolean }) => void;
    };
    lenis?: {
      scrollTo: (target: Element | number, options?: { offset?: number; immediate?: boolean }) => void;
    };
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

async function start() {
  await loadScript("/reference/preview.js");
  await loadScript("/reference/app.js");
  await loadScript("/reference/lenis.js");
  const lenis = new window.Lenis({
    autoRaf: true,
    autoToggle: true,
    anchors: true,
    allowNestedScroll: true,
    naiveDimensions: true,
    stopInertiaOnNavigate: true,
    duration: 1.35,
  });
  window.lenis = lenis;
}

export function StartMotion() {
  useEffect(() => {
    // Reference links use document navigation. Each document boots the shared
    // renderer once, including during React's development effect replay.
    startup ??= start().catch(error => console.error(error));
  }, []);
  return null;
}
