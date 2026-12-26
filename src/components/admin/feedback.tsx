"use client";

import { statusLabel } from "./client";

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className="adm-badge" data-status={status}>{label || statusLabel[status] || status}</span>;
}

export function ErrorNote({ message }: { message: string }) {
  if (!message) return null;
  return <p role="alert" className="adm-error">{message}</p>;
}

export function Notice({ message }: { message: string }) {
  if (!message) return null;
  return <p role="status" className="adm-note">{message}</p>;
}
