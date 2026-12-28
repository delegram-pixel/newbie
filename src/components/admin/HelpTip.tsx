"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { CircleHelp } from "lucide-react";

type Props = { text: string; label?: string };

/**
 * Small "?" button that explains a label or action in plain language.
 * Works with mouse hover, keyboard focus and touch taps.
 */
export function HelpTip({ text, label = "What does this mean?" }: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    const onOutside = (event: PointerEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
    };
  }, [open]);

  return <span className="adm-tip">
    <button
      ref={triggerRef}
      type="button"
      className="adm-tip-trigger"
      aria-label={label}
      aria-expanded={open}
      aria-describedby={open ? id : undefined}
      onClick={event => {
        const pointerType = (event.nativeEvent as PointerEvent).pointerType;
        if (pointerType === "mouse" && open) return;
        if (!pointerType && event.currentTarget.matches(":focus-visible")) return;
        setOpen(value => !value);
      }}
      onPointerEnter={event => { if (event.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={event => { if (event.pointerType === "mouse") setOpen(false); }}
      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
      onBlur={() => setOpen(false)}
    >
      <CircleHelp aria-hidden="true" />
    </button>
    {open && <Bubble id={id} text={text} anchor={triggerRef} onClose={close} />}
  </span>;
}

function Bubble({ id, text, anchor, onClose }: {
  id: string; text: string; anchor: RefObject<HTMLButtonElement | null>; onClose: () => void;
}) {
  const bubbleRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = () => {
      const trigger = anchor.current;
      const bubble = bubbleRef.current;
      if (!trigger || !bubble) return;
      const rect = trigger.getBoundingClientRect();
      const width = bubble.offsetWidth;
      const height = bubble.offsetHeight;
      const gap = 8;
      const margin = 8;
      const above = rect.top - height - gap >= margin;
      const top = above ? rect.top - height - gap : rect.bottom + gap;
      const left = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, margin), window.innerWidth - width - margin);
      bubble.style.top = `${top}px`;
      bubble.style.left = `${left}px`;
      bubble.style.visibility = "visible";
    };
    place();
    const onResize = () => place();
    const onScroll = () => onClose();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [anchor, onClose]);

  return <div ref={bubbleRef} id={id} role="tooltip" className="adm-tip-bubble" style={{ position: "fixed", top: 0, left: 0, visibility: "hidden" }}>{text}</div>;
}
