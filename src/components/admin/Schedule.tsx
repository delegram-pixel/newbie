"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { SlotView, ScheduleView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, exportUrl, localTime, statusLabel, shortTime, viewPath } from "./client";
import { Modal } from "./Modal";
import { HelpTip } from "./HelpTip";
import { StatusBadge, ErrorNote, Notice } from "./feedback";
import { useAdminAction, useAdminView } from "./use-admin-data";

const emptySchedule: ScheduleView = {
  event: { startsAt: null, timeZone: "UTC", format: "", timingRules: "", openedAt: null, opensAt: null, closesAt: null },
  slots: [], serverNow: new Date(0).toISOString(), capacity: 200,
};

const statusOrder = ["available", "held", "booked", "checked_in", "in_progress", "completed", "no_show", "blocked", "past", "cancelled"] as const;

export function Schedule({ initial, error: loadError, permissions }: AdminPageProps<ScheduleView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<ScheduleView>(viewPath("schedule"), initial ?? emptySchedule, 15_000);
  const action = useAdminAction();
  const [filter, setFilter] = useState<string>("all");
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [mode, setMode] = useState<"inspect" | "block">("inspect");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const error = action.error || refreshError || loadError;
  const { timeZone } = data.event;

  const visible = useMemo(() => filter === "all" ? data.slots : data.slots.filter(slot => slot.status === filter), [data.slots, filter]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const slot of data.slots) map.set(slot.status, (map.get(slot.status) ?? 0) + 1);
    return map;
  }, [data.slots]);
  const selected = selectedNumber !== null ? data.slots.find(slot => slot.number === selectedNumber) ?? null : null;

  async function blockSlot(number: number) {
    if (busySlot !== null) return;
    setBusySlot(number); action.clear();
    try {
      await adminRequest("", { action: "slot.block", slotNumber: number, reason, note });
      action.setNotice(`Slot ${String(number).padStart(3, "0")} blocked.`);
      setMode("inspect"); setReason(""); setNote("");
      await refresh();
    } catch (failure) { action.setError(failure instanceof Error ? failure.message : "Could not block slot."); }
    finally { setBusySlot(null); }
  }

  async function unblockSlot(number: number) {
    if (busySlot !== null) return;
    setBusySlot(number); action.clear();
    try {
      await adminRequest("", { action: "slot.unblock", slotNumber: number });
      action.setNotice(`Slot ${String(number).padStart(3, "0")} unblocked.`);
      await refresh();
    } catch (failure) { action.setError(failure instanceof Error ? failure.message : "Could not unblock slot."); }
    finally { setBusySlot(null); }
  }

  const days = useMemo(() => {
    const map = new Map<string, SlotView[]>();
    for (const slot of visible) {
      if (!slot.startsAt) continue;
      const key = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(slot.startsAt));
      const list = map.get(key) ?? [];
      list.push(slot);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [visible, timeZone]);

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Schedule</h1>
        <p className="adm-lede">
          {data.event.startsAt
            ? <>Locked schedule starting {localTime(data.event.startsAt, timeZone)} ({timeZone}). {data.event.format}</>
            : "The schedule has not been published yet. Publish it in Settings before registration can open."}
        </p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt, timeZone)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
        <a className="adm-btn adm-btn--ghost adm-btn--small" href={exportUrl("schedule")} download title="Download the full schedule as a spreadsheet file (CSV).">Export CSV</a>
        {permissions.settings && <Link className="adm-btn adm-btn--ghost adm-btn--small" href="/admin/settings/">Settings</Link>}
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    {data.event.timingRules && <p className="adm-note">{data.event.timingRules}</p>}
    <div className="adm-toolbar" role="group" aria-label="Filter slots by status">
      <div className="adm-field adm-field--narrow">
        <div className="adm-label-row">
          <label htmlFor="slot-filter">Show</label>
          <HelpTip text="Filter the grid to show only slots with a particular status." />
        </div>
        <select id="slot-filter" value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="all">All slots ({data.slots.length})</option>
          {statusOrder.filter(status => counts.has(status)).map(status => <option key={status} value={status}>{statusLabel[status]} ({counts.get(status)})</option>)}
        </select>
      </div>
      <div className="adm-stats" style={{ flex: "1 1 100%", margin: 0 }}>
        {statusOrder.filter(status => counts.has(status)).map(status => (
          <button
            key={status} type="button" className="adm-stat"
            style={{ textAlign: "left", cursor: "pointer", borderColor: filter === status ? "var(--ad-plum)" : undefined, background: filter === status ? "var(--ad-tint)" : undefined }}
            onClick={() => setFilter(current => current === status ? "all" : status)}
            aria-pressed={filter === status}
          >
            <span>{statusLabel[status]}</span><strong>{counts.get(status)}</strong>
          </button>
        ))}
      </div>
    </div>
    <div className="adm-card">
      <div className="adm-panel-head"><h2>All 200 slots <HelpTip text="A slot is one six-minute interview. Colours show whether a slot is available, held, booked, completed, no-show or blocked." /></h2><span className="adm-muted">Click a cell to inspect; click again to keep it selected.</span></div>
      <div className="adm-cell-strip" role="group" aria-label="Slot overview strip">
        {data.slots.map(slot => (
          <button
            key={slot.number} type="button"
            data-status={slot.status}
            aria-pressed={selectedNumber === slot.number}
            aria-label={`Slot ${slot.number}, ${statusLabel[slot.status]}${slot.name ? `, ${slot.name}` : ""}`}
            title={`${String(slot.number).padStart(3, "0")} · ${statusLabel[slot.status]}${slot.name ? " · " + slot.name : ""}`}
            onClick={() => { action.clear(); setMode("inspect"); setSelectedNumber(slot.number); }}
          />
        ))}
      </div>
      <div className="adm-legend" aria-hidden="true">
        <span><i data-status="available" />Available</span>
        <span><i data-status="held" />On hold</span>
        <span><i data-status="booked" />Booked</span>
        <span><i data-status="checked_in" />Checked in / in progress</span>
        <span><i data-status="no_show" />No-show / cancelled</span>
        <span><i data-status="blocked" />Blocked</span>
      </div>
    </div>
    {visible.length === 0 ? <p className="adm-empty">{data.slots.length ? "No slots with that status." : "No slots have been created. Run yarn booking:migrate."}</p> : <>
      <div className="adm-card">
        <div className="adm-panel-head"><h2>{filter === "all" ? "Slot grid" : `${statusLabel[filter]} slots`}</h2><span className="adm-muted">{visible.length} shown</span></div>
        {days.map(([day, list]) => <section key={day} style={{ marginTop: ".7rem" }}>
          <h3 style={{ marginBottom: ".25rem" }}>{day}</h3>
          <div className="adm-grid">
            {list.map(slot => <button
              key={slot.number} type="button" className="adm-cell"
              data-status={slot.status}
              aria-pressed={selectedNumber === slot.number}
              onClick={() => { action.clear(); setMode("inspect"); setSelectedNumber(slot.number); }}
            >
              <strong>{String(slot.number).padStart(3, "0")}</strong>
              <span>{slot.startsAt ? shortTime(slot.startsAt, timeZone) : "—"}</span>
              <small title={slot.name ?? statusLabel[slot.status]}>{slot.name || statusLabel[slot.status]}</small>
            </button>)}
          </div>
        </section>)}
      </div>
    </>}
    {selected && <Modal title={`Slot ${String(selected.number).padStart(3, "0")}`} onClose={() => { setSelectedNumber(null); setMode("inspect"); }}>
      <ErrorNote message={action.error} />
      <Notice message={action.notice} />
      <dl className="adm-kv" style={{ marginBottom: ".7rem" }}>
        <dt>Status</dt><dd><StatusBadge status={selected.status} /></dd>
        <dt>Time</dt><dd>{selected.startsAt ? localTime(selected.startsAt, timeZone) : "Not scheduled yet"} {selected.startsAt && <span className="adm-muted">· ends {shortTime(selected.endsAt, timeZone)}</span>}</dd>
        <dt>Participant</dt><dd>{selected.name || "—"}</dd>
        <dt>Email</dt><dd>{selected.email || "—"}</dd>
        <dt>Phone</dt><dd>{selected.phone || "—"}</dd>
        <dt>Country</dt><dd>{selected.country || "—"}</dd>
        <dt>Topic</dt><dd>{selected.topic || "—"}</dd>
        <dt>Reference</dt><dd>{selected.reference ? <Link href={`/admin/participants/?search=${encodeURIComponent(selected.reference)}`}>{selected.reference}</Link> : "—"}</dd>
        <dt>Attendance confirmed <HelpTip text="Yes means the participant used the link in their booking email to say they can attend." /></dt><dd>{selected.attendanceConfirmed ? "Yes" : "No"}</dd>
        <dt>Checked in</dt><dd>{selected.checkedInAt ? localTime(selected.checkedInAt, timeZone) : "—"}</dd>
        <dt>Started</dt><dd>{selected.actualStartAt ? localTime(selected.actualStartAt, timeZone) : "—"}</dd>
        <dt>Ended</dt><dd>{selected.actualEndAt ? localTime(selected.actualEndAt, timeZone) : "—"}</dd>
        <dt>No-show</dt><dd>{selected.noShowAt ? localTime(selected.noShowAt, timeZone) : "—"}</dd>
        <dt>Hold expires <HelpTip text="A visitor is partway through booking this slot. The hold expires automatically and the slot becomes available again." /></dt><dd>{selected.holdExpiresAt ? localTime(selected.holdExpiresAt, timeZone) : "—"}</dd>
        <dt>Block <HelpTip text="The reason staff hid this slot from booking, for example a break or technical issue." /></dt><dd>{selected.blockReason || "—"}</dd>
      </dl>
      <div className="adm-row">
        {permissions.participants && selected.reference && <Link className="adm-btn adm-btn--small" href={`/admin/participants/?search=${encodeURIComponent(selected.reference)}`}>Open participant</Link>}
        {permissions.control && selected.reference && <Link className="adm-btn adm-btn--ghost adm-btn--small" href="/admin/control/">Go to control room</Link>}
        {permissions.schedule && selected.status === "blocked" && <button type="button" className="adm-btn adm-btn--small" disabled={busySlot !== null} onClick={() => void unblockSlot(selected.number)}>Unblock slot</button>}
        {permissions.schedule && !selected.reference && selected.status !== "blocked" && mode !== "block" && <button type="button" className="adm-btn adm-btn--danger adm-btn--small" onClick={() => setMode("block")}>Block this slot</button>}
        {permissions.schedule && !selected.reference && selected.status !== "blocked" && <HelpTip label="About blocking slots" text="Blocking hides a slot so nobody can book it — useful for breaks or technical problems. You can unblock it at any time." />}
      </div>
      {mode === "block" && <form className="adm-stack" style={{ marginTop: ".8rem" }} onSubmit={event => { event.preventDefault(); void blockSlot(selected.number); }}>
        <h3>Block this slot</h3>
        <p className="adm-muted">A blocked slot cannot be reserved and any active hold is released.</p>
        <div className="adm-field"><label htmlFor="block-reason">Reason</label><input id="block-reason" required maxLength={120} value={reason} onChange={event => setReason(event.target.value)} /></div>
        <div className="adm-field"><label htmlFor="block-note">Note (optional)</label><input id="block-note" maxLength={500} value={note} onChange={event => setNote(event.target.value)} /></div>
        <div className="adm-form-actions">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setMode("inspect")} disabled={busySlot !== null}>Back</button>
          <button type="submit" className="adm-btn adm-btn--danger" disabled={busySlot !== null || !reason.trim()}>{busySlot === selected.number ? "Blocking…" : "Block slot"}</button>
        </div>
      </form>}
      <div className="adm-form-actions"><button type="button" className="adm-btn" onClick={() => { setSelectedNumber(null); setMode("inspect"); }}>Close</button></div>
    </Modal>}
  </>;
}
