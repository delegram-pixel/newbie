"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dateFormatter, emptyParticipant, googleCalendar, managePath, type Confirmation, type Hold, type Participant, type Schedule } from "@/lib/booking/model";
import { AttendanceButton } from "./AttendanceButton";
import { bookingRequest, RequestError } from "./client";
import { HoldTimer } from "./HoldTimer";
import { ParticipantFields } from "./ParticipantFields";
import { SlotPicker } from "./SlotPicker";
import { StepProgress } from "./StepProgress";
import { useAvailability } from "./use-availability";

const noSubscription = () => () => {};
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const serverZone = () => "";
const lastHoldKey = "np-interview-hold";
const pad = (number: number) => String(number).padStart(3, "0");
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
    setVerified(booking); setHold(null); setDraft(emptyParticipant); setCode(""); setNotice("");
  });
  if (!initial.event) return null;
  const { timeZone, format, timingRules } = initial.event;
  const chosen = hold && slots.find(slot => slot.number === hold.number);
  const when = (at: string, zone: string) => dateFormatter(zone).format(new Date(at));

  return <>
    <StepProgress stage={stage} />
    {verified ? <section className="book-ticket" aria-labelledby="booking-confirmed">
      <div className="book-ticket-top">
        <p className="book-ticket-status">Booking confirmed</p>
        <span className="book-ticket-ref">Reference {verified.reference}</span>
      </div>
      <h2 id="booking-confirmed" ref={heading} tabIndex={-1}>Your interview is booked</h2>
      <p className="book-ticket-lede">You are taking part in 200 Parenting Voices. We will email your confirmation and calendar invitation to <strong>{verified.email}</strong>.</p>
      <div className="book-ticket-time">
        <div>
          <p className="book-ticket-label">Participant</p>
          <strong>{verified.name}</strong>
        </div>
        <div>
          <p className="book-ticket-label">Discussion area</p>
          <strong>{verified.topic}</strong>
        </div>
        <div>
          <p className="book-ticket-label">Your time{localZone ? ` · ${localZone}` : ""}</p>
          <strong>{when(verified.startsAt, localZone || timeZone)}</strong>
        </div>
        <div>
          <p className="book-ticket-label">Event time · {timeZone}</p>
          <strong>{when(verified.startsAt, timeZone)}</strong>
          <span>{verified.format}</span>
        </div>
      </div>
      <div className="book-actions book-ticket-actions">
        <a className="book-primary" href={googleCalendar(verified)} target="_blank" rel="noreferrer">Add to Google Calendar</a>
        <a className="book-secondary" href={"/api/booking/calendar/?reference=" + verified.reference} download>Download calendar invite</a>
        <a className="book-link" href={managePath + "#" + new URLSearchParams({ ref: verified.reference }).toString()}>Manage my booking</a>
      </div>
      <div className="book-ticket-foot">
        <div>
          <h3>Before your interview</h3>
          <p>Let the event team know you can make it so they can plan the running order.</p>
          <AttendanceButton reference={verified.reference} confirmed={verified.attendanceConfirmed} />
        </div>
        <Image src="/newbie/community.webp" alt="" width={260} height={200} className="book-ticket-photo" />
      </div>
    </section> : <div className="book-workspace">
      <aside className="book-rail" aria-label="Booking summary">
        {hold && <section className="book-hold-card" aria-label="Your held interview">
          <div>
            <p className="book-hold-label">Interview {pad(hold.number)} · On hold</p>
            {chosen && <>
              <strong className="book-hold-when">{when(chosen.startsAt, localZone || timeZone)}</strong>
              <p className="book-hold-event">Event time · {when(chosen.startsAt, timeZone)} ({timeZone})</p>
            </>}
          </div>
          <HoldTimer key={hold.id} hold={hold} onExpiry={loseHold} />
          <button type="button" className="book-link book-hold-change" disabled={busy} onClick={() => setSelecting(!selecting)}>
            {selecting ? "Return to held time" : "Change time"}
          </button>
        </section>}
        <section className="book-rail-info" aria-labelledby="event-facts-title">
          <p className="book-rail-org">200 Parenting Voices</p>
          <h2 id="event-facts-title" className="book-rail-title">200 interviews in 24 hours</h2>
          <dl className="book-facts">
            <div><dt>Interview</dt><dd>6 minutes</dd></div>
            <div><dt>Changeover</dt><dd>1 minute</dd></div>
            <div><dt>Event time zone</dt><dd>{timeZone}</dd></div>
            <div><dt>Your time zone</dt><dd>{localZone || timeZone}</dd></div>
          </dl>
          <div className="book-rail-notes">
            <p><strong>Format</strong>{format}</p>
            <p><strong>Timing rules</strong>{timingRules}</p>
          </div>
        </section>
        <section className="book-rail-steps" aria-labelledby="next-title">
          <h2 id="next-title">What happens next</h2>
          <ol>
            <li>Choose a time from the timetable.</li>
            <li>We hold your slot for five minutes.</li>
            <li>Add your details and verify your email.</li>
            <li>Get your booking reference by email.</li>
          </ol>
        </section>
      </aside>
      <div className="book-stage">
        <div role="alert" tabIndex={-1} ref={alert} className={message ? "book-alert" : undefined}>{message}</div>
        {notice && <p role="status" className="book-note">{notice}</p>}
        {stage === "pick" ? <div ref={pickHeading} tabIndex={-1}>
          {stale && <p className="book-note" role="status">Reconnecting to live availability…</p>}
          <SlotPicker slots={slots} zone={timeZone} localZone={localZone} busy={!ready || busy}
            nearby={nearby} heldNumber={hold?.number ?? null} onChoose={choose} />
        </div> : <section className="book-panel">
          <h2 ref={heading} tabIndex={-1}>{codeSent ? "Verify your email" : "Your interview details"}</h2>
          {codeSent ? <form className="book-form book-verify" onSubmit={e => { e.preventDefault(); verify(); }}>
            <p className="book-form-lede">Enter the six-digit code sent to <strong>{draft.email.trim()}</strong> before your hold ends.</p>
            <div className="book-field book-field--code">
              <label htmlFor="booking-code">Verification code</label>
              <input id="booking-code" className="book-code" required disabled={busy} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
                maxLength={6} aria-describedby="booking-code-hint" value={code} onChange={e => setCode(e.target.value)} />
              <p className="book-hint" id="booking-code-hint">Six digits, no spaces.</p>
            </div>
            <div className="book-actions">
              <button className="book-primary" disabled={busy}>{busy ? "Confirming…" : "Confirm my booking"}</button>
              <button type="button" className="book-link" disabled={busy} onClick={send}>Send another code</button>
              <button type="button" className="book-link" disabled={busy} onClick={() => { setCodeSent(false); setNotice(""); }}>Edit my details</button>
            </div>
          </form> : <form className="book-form" onSubmit={e => { e.preventDefault(); send(); }}>
            <p className="book-form-lede">Tell us who you are and what you would like to talk about. We will send a six-digit code to confirm your email.</p>
            <fieldset disabled={busy} className="book-entry-fields">
              <legend className="bk:sr-only">Participant details</legend>
              <ParticipantFields value={draft} onChange={setDraft} />
            </fieldset>
            <div className="book-form-actions">
              <button className="book-primary" disabled={busy}>{busy ? "Sending…" : "Send verification code"}</button>
              <p className="book-hint">Your slot stays held while you complete this step.</p>
            </div>
          </form>}
        </section>}
      </div>
    </div>}
  </>;
}
