import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { POST as webhook } from "../src/app/api/booking/webhook/route";
import { calendarFile } from "../src/lib/booking/calendar";
import { database } from "../src/lib/booking/db";
import { deliverNextConfirmation, deliverPendingNotices, manageLink, sendCode } from "../src/lib/booking/mail";
import { consentTerms, dateFormatter, emptyParticipant, eventId, googleCalendar, slotTimes } from "../src/lib/booking/model";
import { cancelBooking, confirmAttendance, manageBooking, prepareCode, rescheduleBooking, reserveSlot, sessionState, verifyCode } from "../src/lib/booking/reservations";
import { readSchedule } from "../src/lib/booking/schedule";

test("calendar slots are elapsed UTC minutes across midnight and both UK clock changes", () => {
  for (const start of ["2030-03-30T23:58:00Z", "2030-03-31T00:58:00Z", "2030-10-27T00:58:00Z"]) {
    const first = new Date(start);
    const last = slotTimes(first, 200);
    assert.equal(Date.parse(last.endsAt) + 41 * 60_000 - first.getTime(), 24 * 3600_000);
    const booking = { ...slotTimes(first, 1), reference: "NP-TEST", email: "test@example.test", bookedAt: start,
      name: "Test participant", topic: "Parenting Challenges",
      eventStartsAt: start, eventEndsAt: new Date(first.getTime() + 24 * 3600_000).toISOString(),
      timeZone: "Europe/London", format: "Studio, London;\n" + "é".repeat(50), attendanceConfirmed: false };
    const file = calendarFile(booking, "https://example.test");
    const google = new URL(googleCalendar(booking));
    const dates = google.searchParams.get("dates")!.split("/");
    assert.ok(file.includes("DTSTART:" + dates[0] + "\r\n"));
    assert.ok(file.includes("DTEND:" + dates[1] + "\r\n"));
    assert.match(file, /SUMMARY:200 Parenting Voices/);
    assert.ok(file.includes("Studio\\, London\\;\\n"));
    assert.ok(file.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  }
  const london = dateFormatter("Europe/London");
  assert.match(london.format(new Date("2030-03-31T01:04:00Z")), /02:04 BST/);
  assert.match(london.format(new Date("2030-10-27T01:04:00Z")), /01:04 GMT/);
});

const target = process.env.BOOKING_TEST_DATABASE_URL;
test("participant booking on real Postgres", { skip: target ? false : "Set BOOKING_TEST_DATABASE_URL to run the Postgres acceptance checks", timeout: 120_000 }, async t => {
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: target }) });
  const name = "interview_test_" + randomUUID().replaceAll("-", "");
  const url = new URL(target!);
  url.pathname = "/" + name;
  await admin.$executeRawUnsafe('CREATE DATABASE "' + name + '"');
  process.env.DATABASE_URL = url.href;
  process.env.BOOKING_ORIGIN = "https://rehearsal.example.test";
  process.env.BOOKING_SECRET = randomUUID();
  process.env.RESEND_API_KEY = "re_local_only";
  process.env.BOOKING_FROM = "team@example.test";
  const webhookKey = randomUUID();
  process.env.RESEND_WEBHOOK_SECRET = "whsec_" + Buffer.from(webhookKey).toString("base64");

  const db = database();
  t.after(async () => {
    await db.$disconnect();
    await admin.$executeRawUnsafe('DROP DATABASE "' + name + '"');
    await admin.$disconnect();
  });
  execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], { env: { ...process.env, DIRECT_URL: url.href }, stdio: "pipe" });

  const deliveries = new Map<string, { id: string; body: string }>();
  const sentCodes: string[] = [];
  let firstDelivery = true;
  const inbox = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const key = req.headers["idempotency-key"] as string | undefined;
    res.setHeader("Content-Type", "application/json");
    if (!key) { sentCodes.push(body); res.end(JSON.stringify({ id: randomUUID() })); return; }
    if (!deliveries.has(key)) deliveries.set(key, { id: randomUUID(), body });
    if (firstDelivery) {
      firstDelivery = false;
      res.writeHead(503);
      res.end(JSON.stringify({ name: "application_error", message: "Simulated lost acknowledgement" }));
      return;
    }
    res.end(JSON.stringify({ id: deliveries.get(key)!.id }));
  });
  inbox.listen(0, "127.0.0.1");
  await once(inbox, "listening");
  const address = inbox.address();
  assert.ok(address && typeof address !== "string");
  process.env.RESEND_BASE_URL = "http://127.0.0.1:" + address.port;
  t.after(() => new Promise<void>(resolve => inbox.close(() => resolve())));

  const participant = { ...emptyParticipant, firstName: "Test", lastName: "participant", participantType: "Parent",
    email: "Participant@example.test", phone: "+44 7700 900123", country: "United Kingdom", topic: "Parenting Challenges",
    consents: Object.fromEntries(consentTerms.map(term => [term.kind, term.version])) };
  const sessions = Array.from({ length: 300 }, () => randomUUID());
  let owner = "";
  let holdId = "";
  let reference = "";
  let sentCode = "";

  await t.test("migration seeds 200 closed slots and opening freezes the schedule", async () => {
    assert.equal(await db.interviewSlot.count(), 200);
    assert.deepEqual(await readSchedule(), { event: null, slots: [] });
    const scheduled = new Date(Date.now() + 3_600_000);
    await db.bookingEvent.update({ where: { id: eventId }, data: { opensAt: scheduled } });
    assert.equal((await readSchedule()).opensAt, scheduled.toISOString());
    await assert.rejects(reserveSlot(sessions[0], 1), { code: "closed" });
    await db.bookingEvent.update({ where: { id: eventId }, data: { opensAt: null } });
    await assert.rejects(db.$executeRaw`UPDATE "BookingEvent" SET "openedAt" = now()`);
    await db.bookingEvent.update({ where: { id: eventId }, data: {
      startsAt: new Date(Date.now() + 162_000_000), timeZone: "Europe/London",
      format: "Online rehearsal", timingRules: "Six minutes plus a one-minute transition.", openedAt: new Date(),
    } });
    await assert.rejects(db.bookingEvent.update({ where: { id: eventId }, data: { format: "Changed" } }));
    await assert.rejects(db.interviewSlot.delete({ where: { eventId_number: { eventId, number: 200 } } }));
    const { slots } = await readSchedule();
    assert.equal(slots.length, 200);
    assert.equal(slots.filter(s => s.availability === "available").length, 200);
    assert.deepEqual(Object.keys(slots[0]).sort(), ["availability", "endsAt", "number", "startsAt"]);
  });

  await t.test("300 sessions contest one slot and exactly one wins", async () => {
    const responses = await Promise.allSettled(sessions.map(session => reserveSlot(session, 1)));
    const wins = responses.flatMap((result, index) => result.status === "fulfilled" ? [{ index, hold: result.value }] : []);
    assert.equal(wins.length, 1);
    assert.equal(responses.filter(r => r.status === "rejected" && r.reason.code === "unavailable").length, 299);
    const winningHold = wins[0].hold;
    owner = sessions[wins[0].index];
    holdId = winningHold.id;
    assert.equal(Date.parse(winningHold.expiresAt) - Date.parse(winningHold.serverNow), 300_000);
    assert.equal((await reserveSlot(owner, 1)).expiresAt, wins[0].hold.expiresAt);
    assert.equal(await db.slotHold.count(), 1);
    assert.equal((await readSchedule()).slots[0].availability, "held");
  });

  await t.test("current consents, hold ownership and a valid code are required", async () => {
    await assert.rejects(prepareCode(owner, holdId, { ...participant, consents: {} }), { code: "consent" });
    await assert.rejects(prepareCode("other-browser", holdId, participant), { code: "hold_lost" });
    const prepared = await prepareCode(owner, holdId, participant);
    sentCode = prepared.code;
    await sendCode(prepared.email, sentCode);
    assert.ok(sentCodes[0].includes(sentCode));
    assert.ok(sentCodes[0].includes("/newbie/logo.webp"));
    assert.notEqual((await db.slotHold.findUniqueOrThrow({ where: { id: holdId } })).codeHash, sentCode);
    await assert.rejects(verifyCode(owner, holdId, sentCode === "000000" ? "000001" : "000000"), { code: "invalid_code" });
    assert.equal((await db.slotHold.findUniqueOrThrow({ where: { id: holdId } })).guesses, 1);
    await assert.rejects(prepareCode(owner, holdId, participant), { code: "wait" });
  });

  await t.test("concurrent verification retries yield one reference, consent history and one outbox row", async () => {
    const bookings = await Promise.all(Array.from({ length: 12 }, () => verifyCode(owner, holdId, sentCode)));
    reference = bookings[0].reference;
    assert.deepEqual([...new Set(bookings.map(b => b.reference))], [reference]);
    assert.equal(await db.interviewBooking.count(), 1); assert.equal(await db.confirmationEmail.count(), 1);
    assert.equal(await db.slotHold.count(), 0);
    assert.equal((await sessionState(owner, holdId)).booking?.reference, reference);
    assert.equal((await sessionState("other-browser", holdId)).booking, null);
    const terms = await db.bookingConsent.findMany({ where: { reference } });
    assert.deepEqual(terms.map(t => t.kind).sort(), consentTerms.map(t => t.kind).sort());
    assert.ok(terms.every(t => t.acceptedAt instanceof Date && t.version === "1" && t.wording));
    assert.equal((await readSchedule()).slots[0].availability, "booked");
    await assert.rejects(verifyCode("other-browser", holdId, sentCode), { code: "hold_lost" });
  });

  await t.test("outbox claims and an ambiguous Resend retry deliver one calendar confirmation", async () => {
    await Promise.all([deliverNextConfirmation(), deliverNextConfirmation()]);
    const pending = await db.confirmationEmail.findUniqueOrThrow({ where: { reference } });
    assert.equal(pending.attempts, 1); assert.equal(pending.providerId, null);
    await db.confirmationEmail.update({ where: { reference }, data: { nextAttemptAt: new Date(0) } });
    await Promise.all([deliverNextConfirmation(), deliverNextConfirmation()]);
    assert.equal(deliveries.size, 1);
    const message = [...deliveries.values()][0];
    assert.ok(message.body.includes("200-parenting-voices.ics"));
    const row = await db.confirmationEmail.findUniqueOrThrow({ where: { reference } });
    assert.equal(row.providerId, message.id); assert.equal(row.attempts, 2);
    assert.equal(row.nextAttemptAt, null);
  });

  await t.test("signed delivery and bounce webhooks are idempotent; attendance needs a separate action", async () => {
    const providerId = [...deliveries.values()][0].id;
    // The receiver can have a delivery receipt before the sending worker records its acknowledgement.
    await db.confirmationEmail.update({ where: { reference }, data: { providerId: null, nextAttemptAt: new Date() } });
    for (const type of ["email.delivered", "email.bounced"]) {
      const payload = JSON.stringify({ type, created_at: new Date().toISOString(), data: { email_id: providerId, tags: { booking_reference: reference } } });
      const id = randomUUID(), timestamp = String(Math.floor(Date.now() / 1000));
      const signature = createHmac("sha256", webhookKey).update([id, timestamp, payload].join(".")).digest("base64");
      const request = (sig: string) => new Request("https://example.test/api/booking/webhook/", { method: "POST", body: payload,
        headers: { "svix-id": id, "svix-timestamp": timestamp, "svix-signature": "v1," + sig } });
      assert.equal((await webhook(request("wrong"))).status, 401);
      assert.equal((await webhook(request(signature))).status, 200);
      assert.equal((await webhook(request(signature))).status, 200);
    }
    assert.equal(await db.mailReceipt.count({ where: { providerId } }), 2);
    const acknowledged = await db.confirmationEmail.findUniqueOrThrow({ where: { reference } });
    assert.equal(acknowledged.providerId, providerId);
    assert.equal(acknowledged.nextAttemptAt, null);
    await assert.rejects(confirmAttendance(reference, null, "bad-token"), { code: "unauthorised" });
    assert.equal((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).attendanceConfirmedAt, null);
    await confirmAttendance(reference, owner, null);
    const at = (await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).attendanceConfirmedAt;
    await confirmAttendance(reference, owner, null);
    assert.deepEqual((await db.interviewBooking.findUniqueOrThrow({ where: { reference } })).attendanceConfirmedAt, at);
  });

  await t.test("two different sessions verifying the same email race for different slots", async () => {
    const contenders = ["guest-a", "guest-b"];
    const attempts = await Promise.all(contenders.map(async (session, i) => {
      const held = await reserveSlot(session, i + 2);
      const { code } = await prepareCode(session, held.id, { ...participant, email: i ? " guest@example.test " : "GUEST@example.test" });
      return { session, held, code };
    }));
    const result = await Promise.allSettled(attempts.map(c => verifyCode(c.session, c.held.id, c.code)));
    assert.equal(result.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(result.filter(r => r.status === "rejected" && r.reason.code === "already_booked").length, 1);
    assert.equal(await db.interviewBooking.count({ where: { email: "guest@example.test" } }), 1);
    assert.equal(await db.slotHold.count(), 0);
  });

  await t.test("one browser retains one hold and an abandoned expired hold can be reclaimed immediately", async () => {
    await Promise.all([reserveSlot("switching", 4), reserveSlot("switching", 5)]);
    const [only] = await db.slotHold.findMany({ where: { sessionKey: "switching" } });
    assert.equal(await db.slotHold.count({ where: { sessionKey: "switching" } }), 1);
    await assert.rejects(reserveSlot("switching", 1), { code: "unavailable" });
    assert.equal((await db.slotHold.findUniqueOrThrow({ where: { id: only.id } })).slotNumber, only.slotNumber);
    await db.slotHold.update({ where: { id: only.id }, data: { expiresAt: new Date(0) } });
    assert.equal((await readSchedule()).slots[only.slotNumber - 1].availability, "available");
    assert.notEqual((await reserveSlot("next-browser", only.slotNumber)).id, only.id);
  });

  await t.test("verification waiting on the slot lock checks the database clock after expiry", async () => {
    const held = await reserveSlot("expiring", 8);
    const { code } = await prepareCode("expiring", held.id, { ...participant, email: "expiry@example.test" });
    let locked!: () => void;
    const acquired = new Promise<void>(resolve => { locked = resolve; });
    const blocker = db.$transaction(async tx => {
      await tx.$queryRaw`SELECT number FROM "InterviewSlot" WHERE "eventId" = ${eventId} AND number = 8 FOR UPDATE`;
      await tx.$executeRaw`UPDATE "SlotHold" SET "expiresAt" = clock_timestamp() + interval '200 milliseconds' WHERE id = ${held.id}::uuid`;
      locked();
      await delay(450);
    });
    await acquired;
    await Promise.all([blocker, assert.rejects(verifyCode("expiring", held.id, code), { code: "hold_lost" })]);
    assert.equal(await db.interviewBooking.count({ where: { slotNumber: 8 } }), 0);
    await reserveSlot("new-owner", 8);
  });

  await t.test("registration form requires phone, country and all four consents", async () => {
    const held = await reserveSlot("form-valid", 10);
    await assert.rejects(prepareCode("form-valid", held.id, { ...participant, phone: "" }), { code: "invalid" });
    await assert.rejects(prepareCode("form-valid", held.id, { ...participant, phone: "7700 900123" }), { code: "invalid" });
    await assert.rejects(prepareCode("form-valid", held.id, { ...participant, country: "" }), { code: "invalid" });
    const threeConsents = Object.fromEntries(consentTerms.slice(0, 3).map(term => [term.kind, term.version]));
    await assert.rejects(prepareCode("form-valid", held.id, { ...participant, consents: threeConsents }), { code: "consent" });
    assert.deepEqual(consentTerms.map(term => term.kind).sort(), ["participation", "privacy", "publication", "recording"]);
    await prepareCode("form-valid", held.id, { ...participant, email: "form@example.test" });
  });

  await t.test("a manage link views, reschedules and cancels a booking, reopening its slot", async () => {
    const held = await reserveSlot("manager", 30);
    const { code } = await prepareCode("manager", held.id, { ...participant, email: "manager@example.test" });
    const booked = await verifyCode("manager", held.id, code);
    const token = new URL(manageLink("https://rehearsal.example.test", booked.reference)).hash.slice(1).split("&")
      .map(entry => entry.split("=")).find(([key]) => key === "token")![1];
    await assert.rejects(manageBooking(booked.reference, null, "wrong-token"), { code: "unauthorised" });
    await assert.rejects(manageBooking(booked.reference, null, null), { code: "unauthorised" });
    const viewed = await manageBooking(booked.reference, null, token);
    assert.equal(viewed.slotNumber, 30);
    assert.equal(viewed.canReschedule, true);
    assert.equal(viewed.canCancel, true);
    assert.equal((await sessionState("manager", held.id)).booking?.reference, booked.reference);

    const moved = await rescheduleBooking(booked.reference, null, token, 31);
    assert.equal(moved.slotNumber, 31);
    const schedule = await readSchedule();
    assert.equal(schedule.slots[29].availability, "available");
    assert.equal(schedule.slots[30].availability, "booked");
    const reclaim = await reserveSlot("reclaimer", 30);
    assert.equal(reclaim.number, 30);
    const blocker = await reserveSlot("blocker", 32);
    await assert.rejects(rescheduleBooking(booked.reference, null, token, 32), { code: "unavailable" });
    await db.slotHold.delete({ where: { id: blocker.id } });
    await db.slotHold.delete({ where: { id: reclaim.id } });

    assert.deepEqual(await cancelBooking(booked.reference, null, token), { cancelled: true });
    await assert.rejects(manageBooking(booked.reference, null, token), { code: "cancelled" });
    await assert.rejects(cancelBooking(booked.reference, null, token), { code: "cancelled" });
    assert.equal((await readSchedule()).slots[30].availability, "available");
    const notices = await db.bookingNotice.findMany({ where: { reference: booked.reference }, orderBy: { kind: "asc" } });
    assert.deepEqual(notices.map(notice => notice.kind), ["cancelled", "rescheduled"]);
    assert.ok(notices.every(notice => notice.providerId === null));

    const again = await reserveSlot("manager-again", 31);
    const retry = await prepareCode("manager-again", again.id, { ...participant, email: "manager@example.test" });
    const rebooked = await verifyCode("manager-again", again.id, retry.code);
    assert.equal(rebooked.reference !== booked.reference, true);
  });

  await t.test("rescheduling stops 48 hours before the interview but cancelling stays open", async () => {
    // The event starts 45 hours from now, so slot 12 (77 minutes later) is inside the 48-hour cutoff.
    const held = await reserveSlot("cutoff", 12);
    const { code } = await prepareCode("cutoff", held.id, { ...participant, email: "cutoff@example.test" });
    const booked = await verifyCode("cutoff", held.id, code);
    const viewed = await manageBooking(booked.reference, "cutoff", null);
    assert.equal(viewed.canReschedule, false);
    assert.equal(viewed.canCancel, true);
    await assert.rejects(rescheduleBooking(booked.reference, "cutoff", null, 13), { code: "cutoff" });
    assert.equal((await readSchedule()).slots[11].availability, "booked");
    await cancelBooking(booked.reference, "cutoff", null);
    assert.equal((await readSchedule()).slots[11].availability, "available");
  });

  await t.test("reschedule and cancel notices are delivered once with the manage link", async () => {
    assert.equal(await db.bookingNotice.count(), 3);
    assert.equal(await deliverPendingNotices(), 3);
    assert.equal(await deliverPendingNotices(), 0);
    const notices = await db.bookingNotice.findMany();
    assert.ok(notices.length >= 2);
    assert.ok(notices.every(notice => notice.providerId && notice.attempts === 1));
    const bodies = [...deliveries.values()].map(delivery => delivery.body);
    assert.equal(bodies.some(body => body.includes("Manage your booking") && body.includes("/manage/")), true);
    assert.equal(bodies.some(body => body.includes("Booking cancelled")), true);
    assert.equal(bodies.some(body => body.includes("Booking updated")), true);
  });
});
