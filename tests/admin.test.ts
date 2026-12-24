import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword, passwordProblem, verifyPassword } from "../src/lib/admin/password";
import { base32Encode, currentTotpStep, generateTotpSecret, otpauthUri, totpCode, verifyTotp } from "../src/lib/admin/totp";
import { can, canAny, isAdminRole, permissionsFor, roleLabels } from "../src/lib/admin/roles";
import { bookingStatus, slotStatusLabels } from "../src/lib/admin/types";
import { evidenceCsv, evidenceReportHtml, scheduleCsv } from "../src/lib/admin/evidence";
import { database } from "../src/lib/booking/db";
import {
  addAmendment, addParticipant, blockEmail, blockSlot, cancelBookingAdmin, checkIn, closeRegistration,
  endInterview, markNoShow, moveBooking, openRegistration, publishSchedule, reopenRegistration,
  restoreBooking, setEventSettings, startInterview, undoAction, unblockEmail, unblockSlot, updateParticipant,
} from "../src/lib/admin/actions";
import { readDashboard } from "../src/lib/admin/dashboard";
import { readControlRoom } from "../src/lib/admin/control-room";
import { readEvidence, readRecentAudit, witnessSignOff } from "../src/lib/admin/evidence";
import { deliverPendingOutbox, dueReminderLabel, queueDueReminders, readMessages, sendToParticipants } from "../src/lib/admin/messages";
import { readParticipant, readParticipants } from "../src/lib/admin/participants";
import { scheduleSlots } from "../src/lib/admin/schedule";
import { createAdminUser, listAdminUsers, updateAdminUser } from "../src/lib/admin/users";
import type { AdminActor } from "../src/lib/admin/auth";

test("password policy and hashing", () => {
  assert.match(passwordProblem("short") ?? "", /12 characters/);
  assert.match(passwordProblem("alllowercase123") ?? "", /upper and lower/);
  assert.equal(passwordProblem("Correct-Horse-9"), null);
  const stored = hashPassword("Correct-Horse-9");
  assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(verifyPassword("Correct-Horse-9", stored), true);
  assert.equal(verifyPassword("Wrong-Horse-9", stored), false);
  assert.equal(verifyPassword("anything", "not-a-hash"), false);
});

test("TOTP codes verify within the drift window and reject wrong codes", () => {
  const secret = generateTotpSecret();
  assert.match(secret, /^[A-Z2-7]{32}$/);
  const step = currentTotpStep();
  assert.equal(verifyTotp(secret, totpCode(secret, step)), true);
  assert.equal(verifyTotp(secret, totpCode(secret, step - 1)), true);
  assert.equal(verifyTotp(secret, totpCode(secret, step + 1)), true);
  assert.equal(verifyTotp(secret, totpCode(secret, step + 5)), false);
  assert.equal(verifyTotp(secret, "abcdef"), false);
  const wrong = totpCode(secret, step) === "000000" ? "111111" : "000000";
  assert.equal(verifyTotp(secret, wrong), false);
  const uri = otpauthUri(secret, "ops@example.test");
  assert.ok(uri.startsWith("otpauth://totp/"));
  assert.ok(uri.includes("secret=" + secret));
  assert.equal(base32Encode(Uint8Array.from([0])), "AA");
});

test("roles map to the documented permissions", () => {
  assert.equal(isAdminRole("super_admin"), true);
  assert.equal(isAdminRole("owner"), false);
  assert.equal(can("super_admin", "manage_users"), true);
  assert.equal(can("admin", "manage_users"), false);
  assert.equal(can("host", "run_control_room"), true);
  assert.equal(can("host", "manage_participants"), false);
  assert.equal(can("witness", "witness_signoff"), true);
  assert.equal(can("witness", "run_control_room"), false);
  assert.equal(canAny("witness", ["export_evidence", "witness_signoff"]), true);
  assert.equal(canAny("host", ["export_evidence", "send_messages"]), false);
  const witness = permissionsFor("witness");
  assert.equal(witness.evidence, true);
  assert.equal(witness.witness, true);
  assert.equal(witness.exportEvidence, true);
  assert.equal(witness.control, false);
  assert.equal(permissionsFor("host").settings, true);
  assert.deepEqual(Object.keys(roleLabels).sort(), ["admin", "host", "super_admin", "witness"]);
  assert.ok(slotStatusLabels.hasOwnProperty("no_show"));
});

test("reminder windows pick the latest opened threshold and never burst", () => {
  const hour = 3_600_000;
  const start = Date.parse("2030-01-01T12:00:00Z");
  assert.equal(dueReminderLabel(start, start - 8 * 24 * hour), null);
  assert.equal(dueReminderLabel(start, start - 7 * 24 * hour), "7d");
  assert.equal(dueReminderLabel(start, start - 2 * 24 * hour), "7d");
  assert.equal(dueReminderLabel(start, start - 24 * hour), "24h");
  assert.equal(dueReminderLabel(start, start - 50 * 60_000), "1h");
  assert.equal(dueReminderLabel(start, start - 15 * 60_000), "15m");
  assert.equal(dueReminderLabel(start, start), null);
  assert.equal(dueReminderLabel(start, start + hour), null);
  // A first drain two hours before the interview sends only the 24h reminder,
  // and one 10 minutes before sends only the 15m reminder (no backfill burst).
  assert.equal(dueReminderLabel(start, start - 2 * hour), "24h");
  assert.equal(dueReminderLabel(start, start - 10 * 60_000), "15m");
});

test("booking status precedence and CSV/report escaping", () => {
  assert.equal(bookingStatus({}), "booked");
  assert.equal(bookingStatus({ checkedInAt: new Date() }), "checked_in");
  assert.equal(bookingStatus({ checkedInAt: new Date(), actualStartAt: new Date() }), "in_progress");
  assert.equal(bookingStatus({ actualStartAt: new Date(), actualEndAt: new Date() }), "completed");
  assert.equal(bookingStatus({ actualEndAt: new Date(), noShowAt: new Date() }), "no_show");
  assert.equal(bookingStatus({ cancelledAt: new Date(), actualEndAt: new Date() }), "cancelled");

  const csv = evidenceCsv({
    event: { startsAt: null, timeZone: "UTC", format: "" },
    rows: [{
      slotNumber: 1, reference: "NP-1", name: "Smith, Jane \"JJ\"", email: "j@example.test", status: "completed",
      scheduledStart: "2030-01-01T00:00:00.000Z", scheduledEnd: null, checkedInAt: null, actualStart: null, actualEnd: null,
      durationMinutes: 6.2, driftSeconds: 5, gapToNextSeconds: null, witnessSignoffs: 1, events: [],
    }],
    summary: { total: 1, completed: 1, totalInterviewSeconds: 372, averageSeconds: 372, shortestSeconds: 372, longestSeconds: 372, noShows: 0, gaps: 0 },
  });
  assert.ok(csv.startsWith("slot,reference,name,email,status,scheduled_start_utc"));
  assert.ok(csv.includes('"Smith, Jane ""JJ"""'));
  assert.ok(csv.endsWith("\r\n"));

  const schedule = scheduleCsv([{
    number: 1, startsAt: "2030-01-01T00:00:00.000Z", endsAt: "2030-01-01T00:06:00.000Z", status: "blocked",
    reference: null, name: null, email: null, phone: null, country: null, topic: null, attendanceConfirmed: false,
    checkedInAt: null, actualStartAt: null, actualEndAt: null, noShowAt: null, blockReason: "Break, <script>",
    holdExpiresAt: null, notes: null, tags: [],
  }], "Europe/London");
  assert.ok(schedule.includes('Break, <script>'));

  const html = evidenceReportHtml({
    event: { startsAt: null, timeZone: "UTC", format: "" },
    rows: [{
      slotNumber: 1, reference: "<b>NP</b>", name: "<script>alert(1)</script>", email: "x@example.test", status: "completed",
      scheduledStart: null, scheduledEnd: null, checkedInAt: null, actualStart: null, actualEnd: null,
      durationMinutes: 6, driftSeconds: 0, gapToNextSeconds: null, witnessSignoffs: 0, events: [],
    }],
    summary: { total: 1, completed: 1, totalInterviewSeconds: 360, averageSeconds: 360, shortestSeconds: 360, longestSeconds: 360, noShows: 0, gaps: 0 },
  }, "ops@example.test");
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(!html.includes("<script>alert(1)</script>"));
});

const target = process.env.BOOKING_TEST_DATABASE_URL;
test("admin panel on real Postgres", { skip: target ? false : "Set BOOKING_TEST_DATABASE_URL to run the Postgres acceptance checks", timeout: 120_000 }, async t => {
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: target }) });
  const name = "admin_test_" + randomUUID().replaceAll("-", "");
  const url = new URL(target!);
  url.pathname = "/" + name;
  await admin.$executeRawUnsafe('CREATE DATABASE "' + name + '"');
  process.env.DATABASE_URL = url.href;
  process.env.BOOKING_ORIGIN = "https://rehearsal.example.test";
  process.env.BOOKING_SECRET = randomUUID();
  process.env.RESEND_API_KEY = "re_local_only";
  process.env.BOOKING_FROM = "team@example.test";

  const db = database();
  t.after(async () => {
    await db.$disconnect();
    await admin.$executeRawUnsafe('DROP DATABASE "' + name + '"');
    await admin.$disconnect();
  });
  execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], { env: { ...process.env, DIRECT_URL: url.href }, stdio: "pipe" });

  const deliveries: string[] = [];
  const inbox = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    deliveries.push(body);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ id: randomUUID() }));
  });
  inbox.listen(0, "127.0.0.1");
  await once(inbox, "listening");
  const address = inbox.address();
  assert.ok(address && typeof address !== "string");
  process.env.RESEND_BASE_URL = "http://127.0.0.1:" + address.port;
  t.after(() => new Promise<void>(resolve => inbox.close(() => resolve())));

  const root: AdminActor = { id: randomUUID(), email: "root@example.test", name: "Root Admin", role: "super_admin" };
  const startsAt = new Date(Date.now() + 2 * 86_400_000);

  await t.test("admin accounts: create, duplicate guard, self-protection and session revocation", async () => {
    const created = await createAdminUser(root, { name: "Root Admin", email: "root@example.test", role: "super_admin", password: "Correct-Horse-9" });
    root.id = created.id;
    assert.equal(await db.adminUser.count(), 1);
    await assert.rejects(createAdminUser(root, { name: "Dup", email: "ROOT@example.test", role: "host", password: "Correct-Horse-9" }), { code: "duplicate" });
    await assert.rejects(createAdminUser(root, { name: "Weak", email: "weak@example.test", role: "host", password: "short" }), { code: "invalid" });
    const host = await createAdminUser(root, { name: "Host", email: "host@example.test", role: "host", password: "Correct-Horse-9" });
    await assert.rejects(updateAdminUser(root, root.id, { disabled: true }), { code: "self" });
    await assert.rejects(updateAdminUser(root, root.id, { role: "host" }), { code: "self" });
    const hostSession = await db.adminSession.create({ data: { tokenHash: randomUUID(), userId: host.id, expiresAt: new Date(Date.now() + 3600_000) } });
    await updateAdminUser(root, host.id, { role: "admin", disabled: true });
    assert.equal(await db.adminSession.count({ where: { id: hostSession.id } }), 0);
    const listed = await listAdminUsers();
    assert.deepEqual(listed.map(user => user.email).sort(), ["host@example.test", "root@example.test"]);
    assert.equal(listed.find(user => user.email === "host@example.test")?.disabled, true);
  });

  await t.test("publishing and opening registration locks the schedule", async () => {
    await assert.rejects(openRegistration(root), { code: "incomplete" });
    await publishSchedule(root, { start: startsAt.toISOString(), zone: "Europe/London", format: "Online video interview", rules: "Six minutes plus a one-minute transition." });
    let settings = await scheduleSlots();
    assert.equal(settings.event.format, "Online video interview");
    await openRegistration(root);
    await assert.rejects(openRegistration(root), { code: "open" });
    await assert.rejects(setEventSettings(root, { format: "Changed" }), { code: "locked" });
    await closeRegistration(root);
    settings = await scheduleSlots();
    assert.ok(settings.event.closesAt);
    await reopenRegistration(root);
    assert.equal((await scheduleSlots()).event.closesAt, null);
  });

  await t.test("participants: add, update, block email, move, cancel, restore", async () => {
    const added = await addParticipant(root, { slotNumber: 1, name: "Walk In", email: "walk@example.test", phone: "+44 7700 900123", country: "United Kingdom", topic: "Topic", source: "phone" });
    assert.match(added.reference, /^NP-[0-9A-F]{16}$/);
    await assert.rejects(addParticipant(root, { slotNumber: 1, name: "Clash", email: "other@example.test" }), { code: "unavailable" });
    await assert.rejects(addParticipant(root, { slotNumber: 2, name: "Dup", email: "walk@example.test" }), { code: "duplicate" });
    await blockEmail(root, "blocked@example.test", "Spam");
    await assert.rejects(addParticipant(root, { slotNumber: 2, name: "Blocked", email: "blocked@example.test" }), { code: "blocked" });
    await unblockEmail(root, "blocked@example.test");

    await updateParticipant(root, added.reference, { name: "Walk In Edited", tags: ["press", " press ", ""], notes: "Note" });
    const edited = await readParticipant(added.reference);
    assert.equal(edited.name, "Walk In Edited");
    assert.deepEqual(edited.tags, ["press"]);

    const moved = await moveBooking(root, added.reference, 3, "Swap");
    assert.equal(moved.moved, true);
    assert.equal(moved.slotNumber, 3);
    await assert.rejects(moveBooking(root, added.reference, 201), { code: "invalid" });

    await cancelBookingAdmin(root, added.reference, "Called to reschedule");
    const cancelled = await readParticipant(added.reference);
    assert.equal(cancelled.status, "cancelled");
    const restored = await restoreBooking(root, added.reference);
    assert.equal(restored.restored, true);
    assert.equal((await readParticipant(added.reference)).status, "booked");

    const listed = await readParticipants({ search: "Walk", status: "booked" });
    assert.equal(listed.rows.length, 1);
    assert.equal(listed.rows[0].source, "phone");
    const events = await db.evidenceEvent.findMany({ where: { reference: added.reference } });
    assert.ok(events.some(event => event.type === "added_by_admin"));
    assert.ok(events.some(event => event.type === "cancelled_by_admin"));
    assert.ok(events.some(event => event.type === "restored_by_admin"));
  });

  await t.test("slots: block and unblock, with booking conflicts rejected", async () => {
    await assert.rejects(blockSlot(root, 3, "Break"), { code: "unavailable" });
    await blockSlot(root, 5, "Technical break", "Camera change");
    const schedule = await scheduleSlots();
    assert.equal(schedule.slots[4].status, "blocked");
    assert.equal(schedule.slots[4].blockReason, "Technical break — Camera change");
    await assert.rejects(addParticipant(root, { slotNumber: 5, name: "No", email: "no@example.test" }), { code: "unavailable" });
    await unblockSlot(root, 5);
    assert.equal((await scheduleSlots()).slots[4].status, "available");
  });

  await t.test("control room: check-in, start, end, no-show, undo and evidence records", async () => {
    const reference = (await db.interviewBooking.findFirstOrThrow({ where: { email: "walk@example.test" } })).reference;

    await checkIn(root, reference);
    await checkIn(root, reference);
    let booking = await db.interviewBooking.findUniqueOrThrow({ where: { reference } });
    assert.ok(booking.checkedInAt);
    assert.equal(await db.evidenceEvent.count({ where: { reference, type: "checked_in" } }), 1);

    await startInterview(root, reference);
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).actualStartAt !== null, true);
    await assert.rejects(markNoShow(root, reference), { code: "started" });
    await endInterview(root, reference);
    booking = await db.interviewBooking.findUniqueOrThrow({ where: { reference } });
    assert.ok(booking.actualEndAt);
    await assert.rejects(startInterview(root, reference), { code: "completed" });

    await undoAction(root, reference, "end");
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).actualEndAt, null);
    await undoAction(root, reference, "start");
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).actualStartAt, null);
    await undoAction(root, reference, "checked_in");
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).checkedInAt, null);
    await markNoShow(root, reference);
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).noShowAt !== null, true);
    await undoAction(root, reference, "no_show");

    const control = await readControlRoom();
    assert.ok(control.serverNow);
    assert.equal(control.timeZone, "Europe/London");
    assert.ok(Array.isArray(control.checkin));
    assert.ok(control.recent.length >= 1);

    await witnessSignOff(root, reference, "Witnessed live");
    await addAmendment(root, reference, "Correction", "Start time noted as 09:07");
    const detail = await readParticipant(reference);
    assert.ok(detail.events.some(event => event.type === "witness_signoff"));
    assert.ok(detail.events.some(event => event.type === "amendment"));
    await assert.rejects(db.evidenceEvent.update({ where: { id: detail.events[0].id }, data: { type: "tampered" } }));
    await assert.rejects(db.evidenceEvent.delete({ where: { id: detail.events[0].id } }));
  });

  await t.test("dashboard, evidence summary and audit log", async () => {
    const dash = await readDashboard();
    assert.equal(dash.counts.slots, 200);
    assert.ok(dash.counts.booked >= 1);
    assert.equal(dash.registration, "open");
    assert.ok(dash.timeZone);
    const evidence = await readEvidence();
    assert.ok(evidence.summary.total >= 1);
    assert.ok(evidence.rows.some(row => row.reference));
    const audit = await readRecentAudit();
    assert.ok(audit.length > 0);
    assert.ok(audit.some(entry => entry.action === "participant_added"));
    assert.ok(audit.every(entry => typeof entry.createdAt === "string"));
  });

  await t.test("messages queue, dedupe and deliver through the outbox", async () => {
    const booking = await db.interviewBooking.findFirstOrThrow({ where: { email: "walk@example.test" } });
    const sent = await sendToParticipants(root, [booking.reference], { kind: "custom", subject: "Update", body: "See you soon", dedupe: "final-call" });
    assert.equal(sent.queued, 1);
    const again = await sendToParticipants(root, [booking.reference], { kind: "custom", subject: "Update", body: "See you soon", dedupe: "final-call" });
    assert.equal(again.queued, 0);
    const queued = await readMessages(booking.reference);
    assert.equal(queued.length, 1);
    assert.equal(queued[0].sentAt, null);
    const delivered = await deliverPendingOutbox();
    assert.equal(delivered, 1);
    const after = await readMessages(booking.reference);
    assert.ok(after[0].sentAt);
    assert.ok(deliveries.some(body => body.includes("See you soon")));
    const reminderNow = new Date(startsAt.getTime() - 25 * 3_600_000);
    const queuedReminders = await queueDueReminders(reminderNow);
    assert.ok(queuedReminders >= 1);
    assert.equal(await queueDueReminders(reminderNow), 0);
  });
});
