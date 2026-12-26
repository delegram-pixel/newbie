"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ManagedBooking, Slot } from "@/lib/booking/model";
import { AttendanceButton } from "./AttendanceButton";
import { bookingRequest, RequestError } from "./client";
import { bookingDay, bookingDayKey, bookingTime } from "./format";

type ManagedState = ManagedBooking & { slotNumber: number };
type View = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; booking: ManagedState } | { status: "cancelled"; message: string };

function dateLabel(timeZone: string, startsAt: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(startsAt));
}

function readHash() {
  if (typeof window === "undefined") return { reference: "", token: "" };
  const params = new URLSearchParams(window.location.hash.slice(1));
  return { reference: params.get("ref") || "", token: params.get("token") || "" };
}

function groupAvailable(slots: Slot[], exclude: number, zone: string) {
  const days = new Map<string, { key: string; label: string; rows: { hour: string; slots: Slot[] }[] }>();
  const daysFmt = bookingDay(zone), keysFmt = bookingDayKey(zone), timeFmt = bookingTime(zone);
  for (const slot of slots) {
    if (slot.availability !== "available" || slot.number === exclude) continue;
    const at = new Date(slot.startsAt);
    const key = keysFmt.format(at);
    let day = days.get(key);
    if (!day) { day = { key, label: daysFmt.format(at), rows: [] }; days.set(key, day); }
    const hour = timeFmt.format(at).slice(0, 2) + ":00";
    let row = day.rows.find(entry => entry.hour === hour);
    if (!row) { row = { hour, slots: [] }; day.rows.push(row); }
    row.slots.push(slot);
  }
  return [...days.values()];
}

export function ManageBooking() {
  const [view, setView] = useState<View>({ status: "loading" });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [zone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  const [credentials, setCredentials] = useState(readHash);

  useEffect(() => {
    const sync = () => setCredentials(readHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const load = useCallback(async () => {
    const query = credentials.reference
      ? `?reference=${encodeURIComponent(credentials.reference)}&token=${encodeURIComponent(credentials.token)}`
      : "";
    try {
      const booking = await bookingRequest<ManagedState>("manage/" + query);
      setView({ status: "ready", booking });
    } catch (error) {
      setView({ status: "error", message: error instanceof Error ? error.message : "We could not load your booking." });
    }
  }, [credentials]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!choosing) return;
    bookingRequest<Slot[]>("availability/").then(setSlots).catch(() => setSlots([]));
  }, [choosing]);

  const booking = view.status === "ready" ? view.booking : null;
  const groups = useMemo(() => booking ? groupAvailable(slots, booking.slotNumber, zone) : [], [slots, zone, booking]);

  async function act(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage(""); setNotice("");
    try { await task(); } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
      if (error instanceof RequestError && (error.code === "cancelled" || error.code === "missing")) void load();
    } finally { setBusy(false); }
  }

  const reschedule = (slotNumber: number) => void act(async () => {
    const next = await bookingRequest<ManagedState>("manage/", {
      reference: credentials.reference, token: credentials.token, action: "reschedule", slotNumber,
    });
    setView({ status: "ready", booking: next });
    setChoosing(false);
    setNotice("Your interview has moved to " + dateLabel(zone, next.startsAt) + ". We have emailed the updated confirmation.");
  });

  const cancel = () => void act(async () => {
    if (!window.confirm("Cancel your interview and release the slot?")) return;
    await bookingRequest("manage/", { reference: credentials.reference, token: credentials.token, action: "cancel" });
    setView({ status: "cancelled", message: "Your booking has been cancelled and the slot released." });
  });

  if (view.status === "loading") return <p className="book-lede" role="status">Loading your booking…</p>;
  if (view.status === "error") return <section className="book-panel book-manage">
    <p className="book-kicker">Manage my booking</p>
    <h1>We could not find this booking</h1>
    <p className="book-lede">{view.message}</p>
    <p className="book-attendance-note">Open the personal link in your confirmation email, or use the browser where you booked.</p>
  </section>;
  if (view.status === "cancelled") return <section className="book-panel book-manage">
    <p className="book-kicker">Manage my booking</p>
    <h1>Booking cancelled</h1>
    <p className="book-lede">{view.message}</p>
    <div className="book-actions"><a className="book-primary" href="../">Reserve a new time</a></div>
  </section>;

  const current = view.booking;
  const timeFmt = bookingTime(zone);
  const calendarHref = "/api/booking/calendar/?reference=" + encodeURIComponent(current.reference) +
    (credentials.token ? "&token=" + encodeURIComponent(credentials.token) : "");
  return <section className="book-panel book-manage">
    <p className="book-kicker">Manage my booking</p>
    <h1>Your interview</h1>
    {message && <p role="alert" className="book-field-error">{message}</p>}
    {notice && <p role="status" className="book-confirmed-note">{notice}</p>}
    <div className="book-ticket-time">
      <div>
        <p className="book-ticket-label">Your time · {zone}</p>
        <strong>{dateLabel(zone, current.startsAt)}</strong>
      </div>
      <div>
        <p className="book-ticket-label">Booking reference</p>
        <strong>{current.reference}</strong>
        <span>{current.format}</span>
      </div>
    </div>
    <div className="book-actions">
      <a className="book-secondary" href={calendarHref} download>Download calendar invite</a>
    </div>
    <AttendanceButton key={current.startsAt} reference={current.reference} confirmed={current.attendanceConfirmed} />
    <section className="book-form-section" aria-labelledby="change-title">
      <div className="book-form-section-head">
        <h3 id="change-title">Change or cancel</h3>
        <p>Reschedule to another available time until 48 hours before your interview. Your old slot reopens immediately.</p>
      </div>
      <div className="book-actions">
        {current.canReschedule && <button type="button" className="book-primary" disabled={busy} onClick={() => setChoosing(!choosing)}>{choosing ? "Keep my current time" : "Reschedule"}</button>}
        {current.canCancel && <button type="button" className="book-secondary" disabled={busy} onClick={cancel}>Cancel my booking</button>}
        {!current.canReschedule && !current.canCancel && <p className="book-hint">This interview has started or is within 48 hours, so it can no longer be changed online.</p>}
      </div>
      {choosing && <div className="book-timetable" aria-label="Available times">
        {groups.length === 0 ? <p className="book-hint">No other times are available right now.</p> : groups.map(day => <section className="book-day" key={day.key}>
          <div className="book-day-head"><h3>{day.label}</h3><span>{day.rows.reduce((n, row) => n + row.slots.length, 0)} times</span></div>
          <div className="book-hours">
            {day.rows.map(row => <div className="book-hour" key={row.hour}>
              <p className="book-hour-label" aria-hidden="true">{row.hour}</p>
              <div className="book-slot-row" role="list">
                {row.slots.map(slot => <div role="listitem" key={slot.number}>
                  <button type="button" className="book-slot" disabled={busy} onClick={() => reschedule(slot.number)} aria-label={`Move to interview ${slot.number}, ${dateLabel(zone, slot.startsAt)}`}>
                    <span className="book-slot-top"><span className="book-slot-time">{timeFmt.format(new Date(slot.startsAt))}</span></span>
                    <span className="book-slot-event">Interview #{String(slot.number).padStart(3, "0")}</span>
                  </button>
                </div>)}
              </div>
            </div>)}
          </div>
        </section>)}
      </div>}
    </section>
  </section>;
}
