"use client";

import { useEffect, useRef } from "react";

type Props = {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
};

export function Modal({ title, children, onClose, wide }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);
  return <div className="adm-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div
      className="adm-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      ref={panel}
      style={wide ? { width: "min(100%, 52rem)" } : undefined}
    >
      <div className="adm-panel-head">
        <h2>{title}</h2>
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={onClose} aria-label="Close dialog">Close</button>
      </div>
      {children}
    </div>
  </div>;
}
