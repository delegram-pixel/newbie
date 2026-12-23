import type { NextRequest } from "next/server";
import { BookingError } from "@/lib/booking/db";
import { adminApi, adminBody, text } from "@/lib/admin/http";
import { requireActor } from "@/lib/admin/auth";
import { canAny, type Permission } from "@/lib/admin/roles";
import { readDashboard } from "@/lib/admin/dashboard";
import { readParticipants, readParticipant } from "@/lib/admin/participants";
import { scheduleSlots } from "@/lib/admin/schedule";
import { readControlRoom } from "@/lib/admin/control-room";
import { readEvidence, readRecentAudit, witnessSignOff, witnessSignOffBatch } from "@/lib/admin/evidence";
import { readMessages } from "@/lib/admin/messages";
import {
  addAmendment, addParticipant, blockEmail, unblockEmail, blockSlot, unblockSlot,
  cancelBookingAdmin, checkIn, closeRegistration, endInterview, markNoShow, moveBooking,
  openRegistration, publishSchedule, reopenRegistration, restoreBooking, setEventSettings,
  startInterview, undoAction, updateParticipant,
} from "@/lib/admin/actions";
import { readEventSettings } from "@/lib/admin/actions";
import { drainAfterResponse } from "@/lib/booking/drain";

const viewPermission: Record<string, Permission[] | null> = {
  dashboard: ["view_dashboard"],
  participants: ["manage_participants"],
  participant: ["manage_participants"],
  schedule: ["manage_schedule"],
  control: ["run_control_room"],
  evidence: ["export_evidence", "witness_signoff"],
  audit: ["manage_users"],
  messages: ["send_messages"],
  settings: ["manage_schedule"],
  users: ["manage_users"],
  me: null,
};

export async function GET(request: NextRequest) {
  return adminApi(async () => {
    const view = request.nextUrl.searchParams.get("view") || "dashboard";
    if (!(view in viewPermission)) throw new BookingError("invalid", "Unknown view.");
    const permission = viewPermission[view];
    const actor = await requireActor();
    if (permission && !canAny(actor.role, permission)) {
      throw new BookingError("forbidden", "Your role does not allow this view.", 403);
    }
    switch (view) {
      case "dashboard": return readDashboard();
      case "participants": return readParticipants({
        search: request.nextUrl.searchParams.get("search") || "",
        status: request.nextUrl.searchParams.get("status") || "all",
        tag: request.nextUrl.searchParams.get("tag") || "",
      });
      case "participant": return readParticipant(request.nextUrl.searchParams.get("reference") || "");
      case "schedule": return scheduleSlots();
      case "control": return readControlRoom();
      case "evidence": return readEvidence();
      case "audit": return readRecentAudit();
      case "messages": return readMessages(request.nextUrl.searchParams.get("reference") || undefined);
      case "settings": return { ...(await readEventSettings()), role: actor.role, actor };
      case "users": {
        const { listAdminUsers } = await import("@/lib/admin/users");
        return listAdminUsers();
      }
      case "me": return {
        actor,
        permissions: Object.fromEntries(Object.entries(viewPermission).map(([key, wanted]) => [
          key, wanted === null ? true : canAny(actor.role, wanted),
        ])),
      };
    }
  });
}

export async function POST(request: NextRequest) {
  return adminApi(async () => {
    const body = await adminBody(request);
    const action = text(body.action, "action", 40, true);

    if (action === "participant.update") {
      const actor = await requireActor("manage_participants");
      return updateParticipant(actor, referenceOf(body), {
        name: body.name === undefined ? undefined : text(body.name, "name", 120, true),
        email: body.email === undefined ? undefined : text(body.email, "email address", 254, true),
        phone: body.phone === undefined ? undefined : text(body.phone, "phone number", 40),
        notes: body.notes === undefined ? undefined : text(body.notes, "notes", 2000),
        topic: body.topic === undefined ? undefined : text(body.topic, "topic", 1000, true),
        tags: Array.isArray(body.tags) ? (body.tags as unknown[]).filter((tag): tag is string => typeof tag === "string").slice(0, 20) : undefined,
      });
    }
    if (action === "participant.move") {
      const actor = await requireActor("manage_participants");
      return moveBooking(actor, referenceOf(body), Number(body.slotNumber), typeof body.notes === "string" ? body.notes : undefined);
    }
    if (action === "participant.cancel") {
      const actor = await requireActor("manage_participants");
      return cancelBookingAdmin(actor, referenceOf(body), text(body.reason, "reason", 300));
    }
    if (action === "participant.restore") {
      const actor = await requireActor("manage_participants");
      return restoreBooking(actor, referenceOf(body));
    }
    if (action === "participant.add") {
      const actor = await requireActor("manage_participants");
      const source = body.source === undefined ? undefined : text(body.source, "source", 40);
      return addParticipant(actor, {
        slotNumber: Number(body.slotNumber),
        name: text(body.name, "name", 120, true),
        email: text(body.email, "email address", 254, true),
        phone: text(body.phone, "phone number", 40),
        country: text(body.country, "country", 100),
        topic: text(body.topic, "topic", 1000),
        notes: text(body.notes, "notes", 2000),
        source: source || "admin",
      });
    }
    if (action === "participant.block_email") {
      const actor = await requireActor("manage_participants");
      return blockEmail(actor, text(body.email, "email address", 254, true), text(body.reason, "reason", 300));
    }
    if (action === "participant.unblock_email") {
      const actor = await requireActor("manage_participants");
      return unblockEmail(actor, text(body.email, "email address", 254, true));
    }
    if (action === "slot.block") {
      const actor = await requireActor("manage_schedule");
      return blockSlot(actor, Number(body.slotNumber), text(body.reason, "reason", 120, true), text(body.note, "note", 500));
    }
    if (action === "slot.unblock") {
      const actor = await requireActor("manage_schedule");
      return unblockSlot(actor, Number(body.slotNumber));
    }
    if (action === "control.check_in") {
      const actor = await requireActor("run_control_room");
      return checkIn(actor, referenceOf(body));
    }
    if (action === "control.no_show") {
      const actor = await requireActor("run_control_room");
      return markNoShow(actor, referenceOf(body));
    }
    if (action === "control.start") {
      const actor = await requireActor("run_control_room");
      return startInterview(actor, referenceOf(body));
    }
    if (action === "control.end") {
      const actor = await requireActor("run_control_room");
      return endInterview(actor, referenceOf(body));
    }
    if (action === "control.undo") {
      const actor = await requireActor("run_control_room");
      const which = text(body.which, "action", 20, true);
      if (!["no_show", "checked_in", "start", "end"].includes(which)) throw new BookingError("invalid", "Choose what to undo.");
      return undoAction(actor, referenceOf(body), which as "no_show" | "checked_in" | "start" | "end");
    }
    if (action === "evidence.witness") {
      const actor = await requireActor("witness_signoff");
      const references = Array.isArray(body.references) ? (body.references as unknown[]).filter((value): value is string => typeof value === "string") : [referenceOf(body)];
      const note = text(body.note, "note", 500);
      if (references.length === 1) { await witnessSignOff(actor, references[0], note); return { signed: 1 }; }
      return witnessSignOffBatch(actor, references, note);
    }
    if (action === "evidence.amendment") {
      const actor = await requireActor("export_evidence");
      await addAmendment(actor, referenceOf(body), text(body.reason, "reason", 300, true), text(body.detail, "detail", 1000, true));
      return { ok: true };
    }
    if (action === "event.publish") {
      const actor = await requireActor("manage_schedule");
      await publishSchedule(actor, {
        start: text(body.start, "start time", 40, true),
        zone: text(body.zone, "time zone", 60, true),
        format: text(body.format, "format", 200, true),
        rules: text(body.rules, "timing rules", 500, true),
      });
      return { ok: true };
    }
    if (action === "event.settings") {
      const actor = await requireActor("manage_schedule");
      await setEventSettings(actor, {
        opensAt: body.opensAt === undefined ? undefined : body.opensAt ? text(body.opensAt, "opening time", 40) : null,
        closesAt: body.closesAt === undefined ? undefined : body.closesAt ? text(body.closesAt, "closing time", 40) : null,
        startsAt: body.startsAt === undefined ? undefined : body.startsAt ? text(body.startsAt, "event start", 40) : null,
        timeZone: body.timeZone === undefined ? undefined : text(body.timeZone, "time zone", 60),
        format: body.format === undefined ? undefined : text(body.format, "format", 200),
        timingRules: body.timingRules === undefined ? undefined : text(body.timingRules, "timing rules", 500),
      });
      return { ok: true };
    }
    if (action === "event.open") {
      const actor = await requireActor("manage_schedule");
      await openRegistration(actor);
      return { ok: true };
    }
    if (action === "event.close") {
      const actor = await requireActor("manage_schedule");
      await closeRegistration(actor);
      return { ok: true };
    }
    if (action === "event.reopen") {
      const actor = await requireActor("manage_schedule");
      await reopenRegistration(actor);
      return { ok: true };
    }
    if (action === "message.send") {
      const actor = await requireActor("send_messages");
      const references = Array.isArray(body.references) ? (body.references as unknown[]).filter((value): value is string => typeof value === "string") : [];
      const { sendToParticipants } = await import("@/lib/admin/messages");
      const kind = text(body.kind, "kind", 20, true);
      if (kind !== "reminder" && kind !== "custom") throw new BookingError("invalid", "Choose a message type.");
      const result = await sendToParticipants(actor, references, {
        kind, subject: text(body.subject, "subject", 200), body: text(body.messageBody, "message", 5000),
        dedupe: body.dedupe ? text(body.dedupe, "dedupe", 80) : undefined,
      });
      drainAfterResponse();
      return result;
    }
    if (action === "user.create") {
      const actor = await requireActor("manage_users");
      const { createAdminUser } = await import("@/lib/admin/users");
      return createAdminUser(actor, {
        name: text(body.name, "name", 120, true),
        email: text(body.email, "email address", 254, true),
        role: text(body.role, "role", 20, true),
        password: text(body.password, "password", 200, true),
      });
    }
    if (action === "user.update") {
      const actor = await requireActor("manage_users");
      const { updateAdminUser } = await import("@/lib/admin/users");
      return updateAdminUser(actor, text(body.id, "user id", 64, true), {
        role: body.role === undefined ? undefined : text(body.role, "role", 20, true),
        disabled: body.disabled === undefined ? undefined : Boolean(body.disabled),
      });
    }
    throw new BookingError("invalid", "Unknown action.");
  });
}

function referenceOf(body: Record<string, unknown>) {
  return text(body.reference, "booking reference", 40, true);
}
