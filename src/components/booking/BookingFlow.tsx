"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dateFormatter, emptyParticipant, googleCalendar, type Confirmation, type Hold, type Participant, type Schedule } from "@/lib/booking/model";
import { AttendanceButton } from "./AttendanceButton";
import { bookingRequest, RequestError } from "./client";
import { HoldTimer } from "./HoldTimer";
import { ParticipantFields } from "./ParticipantFields";
import { SlotPicker } from "./SlotPicker";
import { useAvailability } from "./use-availability";

const noSubscription = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const serverZone = () => "";
const lastHoldKey = "np-interview-hold";
type Session = { hold: Hold | null; draft: Participant | null; codeSent: boolean; booking: Confirmation | null };

function readLastHold() {
  try { return sessionStorage.getItem(lastHoldKey) || ""; } catch { return ""; }
}

export function BookingFlow({ initial }: { initial: Schedule }) {
  const [hold, setHold] = useState<Hold | null>(null);
  const [draft, setDraft] = useState(emptyParticipant);
  const [verified, setVerified] = useState<Confirmation | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [selecting, setSelecting] = useState(true);
  const [nearby, setNearby] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const localZone = useSyncExternalStore(noSubscription, browserZone, serverZone);
  const { slots, stale } = useAvailability(initial.slots, !verified);
  const heading = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const pickHeading = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const stage = verified ? "confirmed" : hold && !selecting ? (codeSent ? "verify" : "details") : "pick";

  useEffect(() => {
    let active = true;
    bookingRequest<Session>("session/?hold=" + encodeURIComponent(readLastHold())).then(session => {
      if (!active) return;
      if (session.booking) setVerified(session.booking);
      if (session.hold) {
        setHold(session.hold); setSelecting(false);
        if (session.draft) setDraft(session.draft);
        setCodeSent(session.codeSent);
      }
      setReady(true);
    }).catch(() => { if (active) setMessage("We could not start your booking session. Reload this page to try again."); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    // A refresh can recover the original confirmation even if its response was lost.
    if (hold) {
      try { sessionStorage.setItem(lastHoldKey, hold.id); } catch { /* Storage is optional. */ }
    }
  }, [hold]);
  useEffect(() => {
    if (stage !== "pick") heading.current?.focus();
    else if (nearby !== null) pickHeading.current?.focus();
  }, [stage, nearby]);
  useEffect(() => { if (message) alert.current?.focus(); }, [message]);

  const loseHold = useCallback(() => {
    setNearby(hold?.number ?? null); setHold(null); setSelecting(true); setCodeSent(false); setCode(""); setNotice("");
    setMessage("Your hold has ended. Choose a nearby time. Your form entries are saved on this page.");
  }, [hold]);

  async function act(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage(""); setNotice("");
    try { await task(); } catch (error) {
      if (error instanceof RequestError && (error.code === "hold_lost" || error.code === "already_booked")) loseHold();
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  }
  const choose = (number: number) => void act(async () => {
    const next = await bookingRequest<Hold>("hold/", { number }).catch(error => {
      if (error instanceof RequestError && error.code === "unavailable") setNearby(number);
      throw error;
    });
    if (next.id !== hold?.id) { setCodeSent(false); setCode(""); }
    setHold(next); setSelecting(false); setNearby(null);
  });
  const send = () => void act(async () => {
    if (!hold) return;
    await bookingRequest("code/", { id: hold.id, participant: draft });
    setCodeSent(true); setCode(""); setNotice("A verification code has been sent to " + draft.email.trim() + ".");
  });
  const verify = () => void act(async () => {
    if (!hold) return;
    const booking = await bookingRequest<Confirmation>("verify/", { id: hold.id, code });
    setVerified(booking); setHold(null); setDraft(emptyParticipant); setCode("");
  });
  if (!initial.event) return null;
  const { timeZone, format, timingRules } = initial.event;
  const chosen = hold && slots.find(slot => slot.number === hold.number);
  const when = (at: string, zone: string) => dateFormatter(zone).format(new Date(at));

  return <>
    <div role="alert" tabIndex={-1} ref={alert} className={message ? "book-alert" : undefined}>{message}</div>
    {notice && <p role="status" className="book-note">{notice}</p>}
    {verified ? <section className="book-panel">
      <p className="book-kicker">Booking reference · {verified.reference}</p>
      <h2 ref={heading} tabIndex={-1}>Your interview is booked</h2>
      <p className="book-lede">{when(verified.startsAt, localZone || timeZone)} · Your time</p>
      <p>Event time · {when(verified.startsAt, timeZone)} ({timeZone})<br />{verified.format}</p>
      <p>We will email your confirmation and calendar invitation to <strong>{verified.email}</strong>.</p>
      <div className="book-actions">
        <a className="book-secondary" href={"/api/booking/calendar/?reference=" + verified.reference} download>Download calendar invite</a>
        <a className="book-secondary" href={googleCalendar(verified)} target="_blank" rel="noreferrer">Add to Google Calendar</a>
      </div>
      <AttendanceButton reference={verified.reference} confirmed={verified.attendanceConfirmed} />
    </section> : <>
      <div className="book-event"><p><strong>Interview format</strong> {format}</p><p><strong>Timing rules</strong> {timingRules}</p></div>
      {hold && <aside className="book-hold" aria-label="Your held interview">
        <div><p className="book-kicker">Interview {String(hold.number).padStart(3, "0")} · On hold</p>
          {chosen && <><strong>{when(chosen.startsAt, localZone || timeZone)} · Your time</strong>
            <p>Event · {when(chosen.startsAt, timeZone)} ({timeZone})</p></>}</div>
        <button className="book-link" disabled={busy} onClick={() => setSelecting(!selecting)}>{selecting ? "Return to held time" : "Change time"}</button>
      </aside>}
      {hold && <HoldTimer key={hold.id} hold={hold} onExpiry={loseHold} />}
      {stage === "pick" ? <div ref={pickHeading} tabIndex={-1}>
        {stale && <p className="book-note" role="status">Reconnecting to live availability…</p>}
        <SlotPicker slots={slots} zone={timeZone} localZone={localZone} busy={!ready || busy} nearby={nearby} onChoose={choose} />
      </div> : <section className="book-panel">
        <h2 ref={heading} tabIndex={-1}>{codeSent ? "Verify your email" : "Your interview details"}</h2>
        {codeSent ? <form className="book-form" onSubmit={e => { e.preventDefault(); verify(); }}>
          <p>Enter the six-digit code sent to <strong>{draft.email.trim()}</strong> before your hold ends.</p>
          <label>Verification code<input className="book-code" required disabled={busy} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
            maxLength={6} value={code} onChange={e => setCode(e.target.value)} /></label>
          <div className="book-actions"><button className="book-primary" disabled={busy}>Confirm my booking</button>
            <button type="button" className="book-link" disabled={busy} onClick={send}>Send another code</button>
            <button type="button" className="book-link" disabled={busy} onClick={() => { setCodeSent(false); setNotice(""); }}>Edit my details</button></div>
        </form> : <form className="book-form" onSubmit={e => { e.preventDefault(); send(); }}>
          <fieldset disabled={busy} className="book-entry-fields">
            <legend className="bk:sr-only">Participant details</legend>
            <ParticipantFields value={draft} onChange={setDraft} />
          </fieldset>
          <button className="book-primary" disabled={busy}>{busy ? "Sending…" : "Send verification code"}</button>
        </form>}
      </section>}
    </>}
  </>;
}
