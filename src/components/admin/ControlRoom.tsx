"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ControlRoomView, SlotView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, formatInZone, localTime, shortTime, viewPath } from "./client";
import { HelpTip } from "./HelpTip";
import { StatusBadge, ErrorNote } from "./feedback";
import { useAdminAction, useAdminView, useServerClock } from "./use-admin-data";

const emptyControl: ControlRoomView = {
  serverNow: new Date(0).toISOString(), eventStartsAt: null, timeZone: "UTC",
  progress: { completed: 0, total: 0, inProgress: 0, noShow: 0 },
  current: null, next: [], recent: [], checkin: [], driftSeconds: null, projectedFinish: null,
};

const interviewSeconds = 6 * 60;

export function ControlRoom({ initial, error: loadError, permissions }: AdminPageProps<ControlRoomView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<ControlRoomView>(viewPath("control"), initial ?? emptyControl, 5_000);
  const action = useAdminAction();
  const nowMs = useServerClock(data.serverNow);
  const audioRef = useRef<{ warn: boolean; over: boolean }>({ warn: false, over: false });
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const error = action.error || refreshError || loadError;
  const current = data.current;
  const { timeZone } = data;

  const timer = useMemo(() => {
    if (!current?.actualStartAt) return null;
    const elapsed = Math.floor((nowMs - Date.parse(current.actualStartAt)) / 1000);
    const remaining = interviewSeconds - elapsed;
    return { elapsed, remaining };
  }, [current?.actualStartAt, nowMs]);

  useEffect(() => {
    if (!timer) return;
    if (timer.remaining <= 60 && timer.remaining > 0 && !audioRef.current.warn) {
      audioRef.current.warn = true;
      try {
        if (typeof window !== "undefined" && "Notification" in window) {
          if (Notification.permission === "granted") new Notification("One minute left on the interview");
        }
      } catch { /* notifications are optional */ }
    }
    if (timer.remaining <= 0 && !audioRef.current.over) {
      audioRef.current.over = true;
    }
  }, [timer]);

  async function act(key: string, body: Record<string, unknown>, done: string) {
    const ok = await action.run(key, () => adminRequest("", body), done);
    if (ok) await refresh();
    return ok;
  }

  const busy = action.busy;
  const progressPct = data.progress.total ? Math.round((data.progress.completed / data.progress.total) * 100) : 0;
  const clock = new Date(nowMs);

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Control room</h1>
        <p className="adm-lede">Run the live day from here. Times are recorded on the server clock and written to the immutable evidence log.</p>
      </div>
      <div className="adm-head-actions">
        <span className="cr-live" data-offline={offline ? "true" : "false"}><i aria-hidden="true" />{offline ? "Connection lost — retrying" : "Live · refreshes every 5s"}</span>
        {updatedAt && <span className="adm-muted" style={{ color: "#c9b7dd" }}>Synced {shortTime(updatedAt, timeZone)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" style={{ color: "#fff", borderColor: "#8d7ba6" }} onClick={() => void refresh()}>Refresh now</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    {action.notice && !error && <p role="status" className="adm-note">{action.notice}</p>}
    <section className="cr-clock" aria-label="Server clock">
      <div>
        <strong>{formatInZone(clock.toISOString(), timeZone)}</strong>
        <span className="adm-muted" style={{ color: "#c9b7dd" }}> · server {clock.toISOString().slice(11, 19)} UTC</span>
      </div>
      <div className="adm-row" style={{ gap: ".4rem" }}>
        <span className="cr-ref">Completed {data.progress.completed}/{data.progress.total}</span>
        {data.progress.inProgress > 0 && <span className="cr-ref">· {data.progress.inProgress} in progress</span>}
        {data.progress.noShow > 0 && <span className="cr-ref">· {data.progress.noShow} no-show</span>}
      </div>
    </section>
    <div className="cr-progress" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Interviews completed">
      <span style={{ width: progressPct + "%" }} />
    </div>
    <div className="cr-grid">
      <div className="adm-stack">
        <section className="cr-current" aria-labelledby="cr-current-title">
          {current ? <>
            <p className="adm-kicker" style={{ color: "#fca223" }}>Now interviewing · slot {String(current.number).padStart(3, "0")}</p>
            <h2 id="cr-current-title" className="adm-sr">Current interview</h2>
            <p className="cr-current-name">{current.name || "Participant"}</p>
            <p className="cr-current-topic">{current.topic || "Interview topic not given"}</p>
            <div className="cr-current-meta">
              <span>Reference <strong className="cr-ref">{current.reference}</strong></span>
              <span>Email <strong>{current.email}</strong></span>
              {current.phone && <span>Phone <strong>{current.phone}</strong></span>}
              {current.country && <span>{current.country}</span>}
              {current.actualStartAt && <span>Started {shortTime(current.actualStartAt, timeZone)} ({timeZone})</span>}
            </div>
            <div
              className="cr-timer"
              data-warn={timer && timer.remaining <= 60 && timer.remaining > 0 ? "true" : "false"}
              data-over={timer && timer.remaining < 0 ? "true" : "false"}
              role="timer"
              aria-live="off"
            >
              {timer ? (timer.remaining >= 0 ? `−${Math.floor(timer.remaining / 60)}:${String(timer.remaining % 60).padStart(2, "0")}` : `+${Math.floor(-timer.remaining / 60)}:${String(-timer.remaining % 60).padStart(2, "0")}`) : "—"}
            </div>
            <p className="adm-muted" style={{ color: "#d7c7e8" }}>
              {timer ? `Elapsed ${Math.floor(timer.elapsed / 60)}m ${String(timer.elapsed % 60).padStart(2, "0")}s of the 6-minute interview.` : "Timer starts when the interview starts."}
            </p>
            <div className="cr-actions" style={{ marginTop: ".8rem" }}>
              {permissions.control && <button type="button" className="cr-big cr-big--end" disabled={busy !== null} onClick={() => void act("end:" + current.reference, { action: "control.end", reference: current.reference }, `Interview ended for ${current.name}.`)}>{busy === "end:" + current.reference ? "Ending…" : "End interview"}</button>}
              {permissions.control && <button type="button" className="cr-big cr-big--ghost" disabled={busy !== null} onClick={() => void act("undo-start:" + current.reference, { action: "control.undo", reference: current.reference, which: "start" }, `Start undone for ${current.name}.`)}>Undo start</button>}
            </div>
          </> : <>
            <p className="adm-kicker" style={{ color: "#fca223" }}>No interview in progress</p>
            <h2 id="cr-current-title">Standing by</h2>
            <p className="cr-current-topic">{nextUpCopy(data.next, timeZone)}</p>
            {data.next[0] && permissions.control && <div className="cr-actions">
              {!data.next[0].checkedInAt && <button type="button" className="cr-big" disabled={busy !== null} onClick={() => void act("checkin:" + data.next[0].reference, { action: "control.check_in", reference: data.next[0].reference }, `${data.next[0].name} checked in.`)}>Check in {data.next[0].name?.split(" ")[0]}</button>}
              <button type="button" className="cr-big cr-big--start" disabled={busy !== null} onClick={() => void act("start:" + data.next[0].reference, { action: "control.start", reference: data.next[0].reference }, `Interview started for ${data.next[0].name}.`)}>Start interview</button>
              <button type="button" className="cr-big cr-big--ghost" disabled={busy !== null} onClick={() => setConfirmCancel(data.next[0].reference)}>Mark no-show</button>
              <HelpTip label="About marking no-shows" text="Use this if the participant has not arrived. You can undo it later from Recent actions." />
            </div>}
          </>}
          <div className="cr-drift">
            <span>Drift from schedule <strong>{data.driftSeconds === null ? "—" : `${data.driftSeconds > 0 ? "+" : ""}${data.driftSeconds}s`}</strong> <HelpTip text="How far ahead or behind schedule the latest interview started. Positive means late; negative means early." /></span>
            <span>Projected finish <strong>{data.projectedFinish ? formatInZone(data.projectedFinish, timeZone) : "—"}</strong> <HelpTip text="Estimated finish time if the remaining interviews run at the current pace." /></span>
            <span>Event starts <strong>{data.eventStartsAt ? formatInZone(data.eventStartsAt, timeZone) : "not published"}</strong></span>
          </div>
        </section>

        <section className="cr-card" aria-labelledby="cr-next-title">
          <h3 id="cr-next-title">Up next</h3>
          {data.next.length === 0 ? <p className="adm-muted" style={{ color: "#c9b7dd" }}>No further booked interviews.</p> :
            <ul className="cr-list">
              {data.next.map(slot => <li key={slot.number}>
                <span>
                  <strong>{String(slot.number).padStart(3, "0")} · {slot.name}</strong>
                  <span className="cr-ref"> · {slot.startsAt ? shortTime(slot.startsAt, timeZone) : "—"}</span>
                </span>
                <span className="adm-row" style={{ gap: ".3rem" }}>
                  <StatusBadge status={slot.status} />
                  {permissions.control && !slot.checkedInAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("checkin:" + slot.reference, { action: "control.check_in", reference: slot.reference }, `${slot.name} checked in.`)}>Check in</button>}
                  {permissions.control && !slot.actualStartAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null || Boolean(current)} onClick={() => void act("start:" + slot.reference, { action: "control.start", reference: slot.reference }, `Interview started for ${slot.name}.`)}>Start</button>}
                  {permissions.control && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#ff7a66", background: "transparent", color: "#ffb3a8" }} disabled={busy !== null} onClick={() => setConfirmCancel(slot.reference ?? null)}>No-show</button>}
                </span>
              </li>)}
            </ul>}
        </section>
      </div>

      <div className="adm-stack">
        <section className="cr-card" aria-labelledby="cr-checkin-title">
          <h3 id="cr-checkin-title">Check-in window <HelpTip text="People due in the next 15 minutes. 'due' means they are expected soon; 'late' means their start time has passed and they have not checked in." /></h3>
          {data.checkin.length === 0 ? <p className="adm-muted" style={{ color: "#c9b7dd" }}>No arrivals expected in the next 15 minutes.</p> :
            <ul className="cr-list cr-checkin">
              {data.checkin.map(row => <li key={row.slotNumber} data-state={row.state}>
                <span>
                  <strong>{String(row.slotNumber).padStart(3, "0")} · {row.name}</strong>
                  <span className="cr-ref"> · {shortTime(row.startsAt, timeZone)}</span>
                </span>
                <span className="adm-row" style={{ gap: ".3rem" }}>
                  <span className="cr-ref">{row.state}</span>
                  {permissions.control && row.reference && row.state !== "arrived" && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("checkin:" + row.reference, { action: "control.check_in", reference: row.reference }, `${row.name} checked in.`)}>Check in</button>}
                </span>
              </li>)}
            </ul>}
        </section>

        <section className="cr-card" aria-labelledby="cr-recent-title">
          <h3 id="cr-recent-title">Recent actions</h3>
          {data.recent.length === 0 ? <p className="adm-muted" style={{ color: "#c9b7dd" }}>Nothing recorded yet.</p> :
            <ul className="cr-list">
              {data.recent.map(slot => <li key={slot.number} style={{ display: "grid", gap: ".3rem" }}>
                <span className="adm-row" style={{ justifyContent: "space-between" }}>
                  <span><strong>{String(slot.number).padStart(3, "0")} · {slot.name}</strong></span>
                  <StatusBadge status={slot.status} />
                </span>
                {permissions.control && <span className="cr-undo">
                  {slot.noShowAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("undo-noshow:" + slot.reference, { action: "control.undo", reference: slot.reference, which: "no_show" }, `No-show undone for ${slot.name}.`)}>Undo no-show</button>}
                  {slot.actualEndAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("undo-end:" + slot.reference, { action: "control.undo", reference: slot.reference, which: "end" }, `End undone for ${slot.name}.`)}>Undo end</button>}
                  {slot.actualStartAt && !slot.actualEndAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("undo-start:" + slot.reference, { action: "control.undo", reference: slot.reference, which: "start" }, `Start undone for ${slot.name}.`)}>Undo start</button>}
                  {slot.checkedInAt && !slot.actualStartAt && <button type="button" className="adm-btn adm-btn--small" style={{ borderColor: "#8d7ba6", background: "transparent", color: "#fff" }} disabled={busy !== null} onClick={() => void act("undo-checkin:" + slot.reference, { action: "control.undo", reference: slot.reference, which: "checked_in" }, `Check-in undone for ${slot.name}.`)}>Undo check-in</button>}
                </span>}
              </li>)}
            </ul>}
        </section>

        <section className="cr-card" aria-labelledby="cr-legend-title">
          <h3 id="cr-legend-title">How the control room records evidence</h3>
          <p className="adm-muted" style={{ color: "#c9b7dd" }}>Check-in, start and end are stamped with the server clock and appended to the evidence log. Ending an interview records its duration for the witnessing record. Use undo if a button was pressed by mistake — the undo is itself logged.</p>
        </section>
      </div>
    </div>
    {confirmCancel && <NoShowDialog
      slotName={findSlot(data, confirmCancel)?.name || confirmCancel}
      busy={busy !== null}
      onClose={() => setConfirmCancel(null)}
      onConfirm={async () => {
        const ok = await act("noshow:" + confirmCancel, { action: "control.no_show", reference: confirmCancel }, `${findSlot(data, confirmCancel)?.name || "Participant"} marked as a no-show.`);
        if (ok) setConfirmCancel(null);
      }}
    />}
  </>;
}

function findSlot(data: ControlRoomView, reference: string): SlotView | undefined {
  if (data.current?.reference === reference) return data.current;
  return data.next.find(slot => slot.reference === reference);
}

function nextUpCopy(next: SlotView[], timeZone: string) {
  if (!next.length) return "No booked interviews remain. Check the schedule or wait for participants to arrive.";
  const first = next[0];
  return `Next: ${first.name} at ${first.startsAt ? localTime(first.startsAt, timeZone) : "the scheduled time"} (slot ${String(first.number).padStart(3, "0")}).`;
}

function NoShowDialog({ slotName, busy, onClose, onConfirm }: { slotName: string; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return <div className="adm-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="adm-modal" role="dialog" aria-modal="true" aria-label="Confirm no-show">
      <h2>Mark as no-show?</h2>
      <p>{slotName} will be recorded as a no-show with the current server time. The start button is disabled unless you undo this first.</p>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="adm-btn adm-btn--danger" onClick={onConfirm} disabled={busy}>{busy ? "Recording…" : "Mark no-show"}</button>
      </div>
    </div>
  </div>;
}
