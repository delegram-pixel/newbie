export class AdminRequestError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) { super(message); }
}

export function viewPath(view: string, params?: Record<string, string | undefined>) {
  const query = new URLSearchParams({ view });
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") query.set(key, value);
    }
  }
  return "?" + query.toString();
}

export async function adminRequest<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/admin/" + path, {
    cache: "no-store",
    ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    window.location.assign("/admin/login/");
    throw new AdminRequestError("unauthorised", "Sign in to the admin panel.", 401);
  }
  if (!response.ok) throw new AdminRequestError(data.code || "error", data.message || "Something went wrong.", response.status);
  return data as T;
}

export const localTime = (iso: string | null | undefined, timeZone?: string) => iso
  ? new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(iso))
  : "—";

export const shortTime = (iso: string | null | undefined, timeZone?: string) => iso
  ? new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso))
  : "—";

export const clockTime = (iso: string | null | undefined, timeZone?: string) => iso
  ? new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date(iso))
  : "—";

export function duration(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return "—";
  const abs = Math.abs(Math.round(seconds));
  const minutes = Math.floor(abs / 60);
  const rest = abs % 60;
  const sign = seconds < 0 ? "−" : "";
  return minutes ? `${sign}${minutes}m ${String(rest).padStart(2, "0")}s` : `${sign}${rest}s`;
}

export function signedSeconds(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined) return "—";
  const rounded = Math.round(seconds);
  if (rounded === 0) return "0s";
  return `${rounded > 0 ? "+" : "−"}${duration(Math.abs(rounded))}`;
}

/** Format an ISO instant for a datetime-local input, interpreted as UTC to stay hydration-safe. */
export function isoToUtcInput(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function utcInputToIso(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? trimmed + ":00Z" : trimmed.endsWith("Z") ? trimmed : trimmed + "Z";
  const date = new Date(normalized);
  return Number.isFinite(date.getTime()) ? date.toISOString() : "";
}

export function formatInZone(iso: string | null | undefined, timeZone: string) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).format(new Date(iso)) + " " + zoneLabel(new Date(iso), timeZone);
  } catch {
    return iso;
  }
}

/** A stable zone label ("GMT", "BST", "UTC+2") — avoids Intl's "GMT+0" browser/Node difference. */
export function zoneLabel(at: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "shortOffset" }).formatToParts(at);
    const raw = parts.find(part => part.type === "timeZoneName")?.value || "UTC";
    if (raw === "GMT") return "UTC";
    return raw.replace("GMT", "UTC");
  } catch {
    return "UTC";
  }
}

export const statusLabel: Record<string, string> = {
  available: "Available", held: "On hold", booked: "Booked", checked_in: "Checked in",
  in_progress: "In progress", completed: "Completed", no_show: "No-show", blocked: "Blocked",
  past: "Past", cancelled: "Reopened",
};

export const participantStatusLabel: Record<string, string> = {
  booked: "Booked", checked_in: "Checked in", in_progress: "In progress",
  completed: "Completed", no_show: "No-show", cancelled: "Cancelled",
};

export function exportUrl(kind: "evidence" | "schedule" | "report" | "participants", format?: "csv" | "xlsx") {
  return "/api/admin/export/?kind=" + kind + (format ? "&format=" + format : "");
}
