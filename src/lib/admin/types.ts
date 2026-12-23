export type BookingStatus = "booked" | "checked_in" | "in_progress" | "completed" | "no_show" | "cancelled";

export const bookingStatusLabels: Record<BookingStatus, string> = {
  booked: "Booked",
  checked_in: "Checked in",
  in_progress: "In progress",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

export function bookingStatus(booking: {
  cancelledAt?: Date | string | null; noShowAt?: Date | string | null;
  actualEndAt?: Date | string | null; actualStartAt?: Date | string | null; checkedInAt?: Date | string | null;
}): BookingStatus {
  if (booking.cancelledAt) return "cancelled";
  if (booking.noShowAt) return "no_show";
  if (booking.actualEndAt) return "completed";
  if (booking.actualStartAt) return "in_progress";
  if (booking.checkedInAt) return "checked_in";
  return "booked";
}

export type SlotStatus = "available" | "held" | "booked" | "checked_in" | "in_progress" | "completed" | "no_show" | "blocked" | "past" | "cancelled";

export const slotStatusLabels: Record<SlotStatus, string> = {
  available: "Available",
  held: "On hold",
  booked: "Booked",
  checked_in: "Checked in",
  in_progress: "In progress",
  completed: "Completed",
  no_show: "No-show",
  blocked: "Blocked",
  past: "Past",
  cancelled: "Reopened",
};

export type SlotView = {
  number: number;
  startsAt: string | null;
  endsAt: string | null;
  status: SlotStatus;
  reference: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  topic: string | null;
  attendanceConfirmed: boolean;
  checkedInAt: string | null;
  actualStartAt: string | null;
  actualEndAt: string | null;
  noShowAt: string | null;
  blockReason: string | null;
  holdExpiresAt: string | null;
  notes: string | null;
  tags: string[];
};

export type ParticipantView = SlotView & {
  bookedAt: string | null;
  profile: Record<string, string>;
  consents: { kind: string; version: string; acceptedAt: string }[];
  source: string;
  blocked: boolean;
};

export type ParticipantsView = {
  rows: ParticipantView[];
  timeZone: string;
  eventStartsAt: string | null;
};

export type ParticipantNotice = {
  id: string;
  kind: string;
  createdAt: string | null;
  sent: boolean;
  attempts: number;
};

export type ParticipantEvidenceEvent = {
  id: string;
  type: string;
  actorEmail: string;
  createdAt: string;
  payload: unknown;
};

export type ParticipantDetail = ParticipantView & {
  timeZone: string;
  eventStartsAt: string | null;
  bookedAt: string | null;
  profile: Record<string, string>;
  consents: { kind: string; version: string; acceptedAt: string }[];
  source: string;
  blocked: boolean;
  emailDelivered: boolean;
  emailAttempts: number;
  notices: ParticipantNotice[];
  events: ParticipantEvidenceEvent[];
};

export type EvidenceTiming = {
  slotNumber: number;
  reference: string | null;
  name: string;
  email: string | null;
  status: string;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  checkedInAt: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  durationMinutes: number | null;
  driftSeconds: number | null;
  gapToNextSeconds: number | null;
  witnessSignoffs: number;
  events: { type: string; createdAt: string; actorEmail: string }[];
};

export type EvidenceView = {
  event: { startsAt: string | null; timeZone: string; format: string };
  rows: EvidenceTiming[];
  summary: {
    total: number; completed: number; totalInterviewSeconds: number; averageSeconds: number;
    shortestSeconds: number | null; longestSeconds: number | null; noShows: number; gaps: number;
  };
};

export type DashboardView = {
  registration: string;
  opensAt: string | null;
  closesAt: string | null;
  note: string;
  timeZone: string;
  counts: {
    slots: number; booked: number; available: number; held: number; checkedIn: number;
    inProgress: number; completed: number; noShow: number; cancelled: number; attendanceConfirmed: number;
  };
  trend: { day: string; count: number }[];
  countries: { country: string; count: number }[];
  alerts: string[];
};

export type ControlRoomView = {
  serverNow: string;
  eventStartsAt: string | null;
  timeZone: string;
  progress: { completed: number; total: number; inProgress: number; noShow: number };
  current: SlotView | null;
  next: SlotView[];
  recent: SlotView[];
  checkin: { slotNumber: number; name: string; startsAt: string; state: "arrived" | "due" | "late" | "missing"; reference: string | null; status: SlotStatus }[];
  driftSeconds: number | null;
  projectedFinish: string | null;
};

export type ScheduleEventView = {
  startsAt: string | null;
  timeZone: string;
  format: string;
  timingRules: string;
  openedAt: string | null;
  opensAt: string | null;
  closesAt: string | null;
};

export type ScheduleView = {
  event: ScheduleEventView;
  slots: SlotView[];
  serverNow: string;
  capacity: number;
  role?: string;
};

export type MessageView = {
  id: string; kind: string; subject: string; email: string; reference: string | null;
  sentAt: string | null; createdAt: string; attempts: number;
};

export type SettingsView = {
  startsAt: string | null;
  opensAt: string | null;
  closesAt: string | null;
  timeZone: string;
  format: string;
  timingRules: string;
  openedAt: string | null;
  registration: string;
  role: string;
  actor: { id: string; email: string; name: string; role: string };
};

export type AdminUserView = {
  id: string; name: string; email: string; role: string;
  totp: boolean; disabled: boolean; createdAt: string;
};

export type AuditEntryView = {
  id: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  target: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
};
