"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ParticipantDetail, ParticipantsView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, exportUrl, localTime, participantStatusLabel, viewPath } from "./client";
import { Modal } from "./Modal";
import { HelpTip } from "./HelpTip";
import { StatusBadge, ErrorNote, Notice } from "./feedback";
import { useAdminAction, useAdminView } from "./use-admin-data";

const emptyView: ParticipantsView = { rows: [], timeZone: "UTC", eventStartsAt: null };
const statuses = ["all", "booked", "checked_in", "in_progress", "completed", "no_show", "cancelled"] as const;
type SortKey = "slot" | "name" | "status" | "bookedAt";

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function Participants({ initial, error: loadError, permissions }: AdminPageProps<ParticipantsView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<ParticipantsView>(viewPath("participants"), initial ?? emptyView, 20_000);
  const action = useAdminAction();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "slot", dir: 1 });
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [detailRef, setDetailRef] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const error = action.error || refreshError || loadError;
  const notice = action.notice;

  const rows = data.rows;
  const zones = data.timeZone;
  const tags = useMemo(() => [...new Set(rows.flatMap(row => row.tags))].sort(), [rows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = rows.filter(row => {
      if (status !== "all" && row.status !== status) return false;
      if (tag && !row.tags.includes(tag)) return false;
      if (!needle) return true;
      return [row.reference, row.name, row.email, row.phone ?? "", row.country ?? "", row.topic ?? "", ...row.tags]
        .join(" ").toLowerCase().includes(needle);
    });
    const statusOrder = ["in_progress", "checked_in", "booked", "completed", "no_show", "cancelled"];
    list.sort((a, b) => {
      let diff = 0;
      if (sort.key === "slot") diff = a.number - b.number;
      else if (sort.key === "name") diff = (a.name ?? "").localeCompare(b.name ?? "");
      else if (sort.key === "status") diff = statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
      else diff = (a.bookedAt ?? "").localeCompare(b.bookedAt ?? "");
      return diff * sort.dir;
    });
    return list;
  }, [rows, search, status, tag, sort]);

  const visibleRefs = filtered.map(row => row.reference).filter((reference): reference is string => Boolean(reference));
  const allChecked = visibleRefs.length > 0 && visibleRefs.every(reference => selected.has(reference));
  const selectedList = [...selected];

  function toggleSort(key: SortKey) {
    setSort(current => current.key === key ? { key, dir: current.dir === 1 ? -1 : 1 } : { key, dir: 1 });
  }

  function toggleRow(reference: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(reference)) next.delete(reference); else next.add(reference);
      return next;
    });
  }

  function toggleAll() {
    setSelected(current => {
      const next = new Set(current);
      if (allChecked) visibleRefs.forEach(reference => next.delete(reference));
      else visibleRefs.forEach(reference => next.add(reference));
      return next;
    });
  }

  async function reload() {
    await refresh();
  }

  const sortMark = (key: SortKey) => sort.key === key ? (sort.dir === 1 ? " ↑" : " ↓") : "";
  const hasFilters = search.trim() !== "" || status !== "all" || tag !== "";

  function clearFilters() {
    setSearch(""); setStatus("all"); setTag(""); setSelected(new Set());
  }

  function changeSort(value: string) {
    const [key, dir] = value.split(":");
    if (key === "slot" || key === "name" || key === "status" || key === "bookedAt") {
      setSort({ key, dir: dir === "-1" ? -1 : 1 });
    }
  }

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">200 Parenting Voices</p>
        <h1>Participants</h1>
        <p className="adm-lede">Every booking, including cancelled and restored entries. Select a name to open the full record and act on it.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt, zones)}</span>}
        {permissions.exportEvidence && <>
          <a className="adm-btn adm-btn--ghost adm-btn--small" href={exportUrl("participants", "csv")} download>Export CSV</a>
          <a className="adm-btn adm-btn--ghost adm-btn--small" href={exportUrl("participants", "xlsx")} download>Export Excel</a>
        </>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void reload()}>Refresh</button>
        <button type="button" className="adm-btn" onClick={() => { action.clear(); setAdding(true); }}>Add participant</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={notice} />
    <div className="adm-toolbar adm-toolbar--participants">
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="participant-search">Search</label>
          <HelpTip text="Searches the participant's name, email, phone, county, topic, tags and booking reference (the NP-… code)." />
        </div>
        <input id="participant-search" type="search" placeholder="Name, email, reference, county, tag…" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <div className="adm-field adm-field--narrow">
        <div className="adm-label-row">
          <label htmlFor="participant-status">Status</label>
          <HelpTip text="Booked = slot reserved. Checked in = arrived at the event. In progress = interview happening now. Completed = interview finished. No-show = did not arrive. Cancelled = booking removed and the slot reopened." />
        </div>
        <select id="participant-status" value={status} onChange={event => setStatus(event.target.value)}>
          {statuses.map(value => <option key={value} value={value}>{value === "all" ? "All statuses" : participantStatusLabel[value]}</option>)}
        </select>
      </div>
      <div className="adm-field adm-field--narrow">
        <div className="adm-label-row">
          <label htmlFor="participant-tag">Tag</label>
          <HelpTip text="Internal labels staff use to group bookings (for example VIP or speaker). Participants never see tags." />
        </div>
        <select id="participant-tag" value={tag} onChange={event => setTag(event.target.value)}>
          <option value="">Any tag</option>
          {tags.map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </div>
      {hasFilters && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={clearFilters}>Clear filters</button>}
    </div>
    <div className="adm-results-bar">
      <p className="adm-muted">{filtered.length} of {rows.length} booking{rows.length === 1 ? "" : "s"} shown.</p>
      <label className="adm-select-all">
        <input type="checkbox" className="adm-check" checked={allChecked} onChange={toggleAll} disabled={visibleRefs.length === 0} />
        <span>Select all</span>
      </label>
      <div className="adm-sort-mobile adm-field">
        <label htmlFor="participant-sort">Sort by</label>
        <select id="participant-sort" value={`${sort.key}:${sort.dir}`} onChange={event => changeSort(event.target.value)}>
          <option value="slot:1">Slot: low to high</option>
          <option value="slot:-1">Slot: high to low</option>
          <option value="name:1">Name: A–Z</option>
          <option value="name:-1">Name: Z–A</option>
          <option value="status:1">Status</option>
          <option value="bookedAt:-1">Newest booked</option>
          <option value="bookedAt:1">Oldest booked</option>
        </select>
      </div>
    </div>
    {selectedList.length > 0 && <div className="adm-bulkbar" role="region" aria-label="Bulk actions">
      <strong>{selectedList.length} selected</strong>
      {permissions.messages && <button type="button" className="adm-btn adm-btn--small" onClick={() => { action.clear(); setBulkOpen(true); }}>Message selected</button>}
      <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => setSelected(new Set())}>Clear selection</button>
    </div>}
    {filtered.length === 0 ? <p className="adm-empty">{rows.length ? "No bookings match these filters." : "No bookings yet."}</p> :
      <div className="adm-table-wrap adm-table-wrap--cards">
        <table className="adm-table adm-table--cards">
          <thead>
            <tr>
              <th style={{ width: "2rem" }}><input type="checkbox" className="adm-check" aria-label="Select all shown" checked={allChecked} onChange={toggleAll} /></th>
              <th><button type="button" onClick={() => toggleSort("slot")}>Slot{sortMark("slot")}</button></th>
              <th><button type="button" onClick={() => toggleSort("name")}>Participant{sortMark("name")}</button></th>
              <th>Topic</th>
              <th><button type="button" onClick={() => toggleSort("status")}>Status{sortMark("status")}</button></th>
              <th>County</th>
              <th><button type="button" onClick={() => toggleSort("bookedAt")}>Booked{sortMark("bookedAt")}</button></th>
              <th>Tags</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(row => {
              const reference = row.reference ?? "";
              return <tr key={reference} data-selected={selected.has(reference) ? "true" : undefined}>
                <td>
                  <label className="adm-check-hit">
                    <input type="checkbox" className="adm-check" aria-label={`Select ${row.name}`} checked={selected.has(reference)} onChange={() => toggleRow(reference)} />
                  </label>
                </td>
                <td className="adm-col-num">
                  <strong>{String(row.number).padStart(3, "0")}</strong>
                  <span className="adm-sub">{localTime(row.startsAt, zones)}</span>
                </td>
                <td>
                  <button type="button" className="adm-rowlink" onClick={() => { action.clear(); setDetailRef(reference); }}>{row.name}</button>
                  {row.blocked && <span className="adm-badge" data-status="no_show" style={{ marginLeft: ".35rem" }}>Blocked email</span>}
                  <span className="adm-sub">{row.email}</span>
                  {row.phone && <span className="adm-sub">{row.phone}</span>}
                </td>
                <td style={{ maxWidth: "16rem" }}><span className="adm-sub" style={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{row.topic}</span></td>
                <td><StatusBadge status={row.status} label={participantStatusLabel[row.status] || row.status} /></td>
                <td data-label="County">{row.country || "—"}</td>
                <td className="adm-nowrap" data-label="Booked"><span className="adm-sub">{row.bookedAt ? localTime(row.bookedAt, zones) : "—"}</span></td>
                <td>{row.tags.length ? <span className="adm-tag-list">{row.tags.map(value => <span key={value} className="adm-tag">{value}</span>)}</span> : null}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>}
    {detailRef && <ParticipantDetailModal
      reference={detailRef}
      timeZone={zones}
      permissions={permissions}
      onClose={() => setDetailRef(null)}
      onChanged={() => void reload()}
    />}
    {adding && <AddParticipantModal
      timeZone={zones}
      eventStartsAt={data.eventStartsAt}
      onClose={() => setAdding(false)}
      onAdded={async message => { action.setNotice(message); setAdding(false); await reload(); }}
    />}
    {bulkOpen && <MessageModal
      references={selectedList}
      onClose={() => setBulkOpen(false)}
      onSent={async message => { action.setNotice(message); setBulkOpen(false); setSelected(new Set()); await reload(); }}
    />}
  </>;
}

function AddParticipantModal({ timeZone, eventStartsAt, onClose, onAdded }: {
  timeZone: string; eventStartsAt: string | null; onClose: () => void; onAdded: (message: string) => Promise<void>;
}) {
  const [values, setValues] = useState({ slotNumber: "", name: "", email: "", phone: "", country: "", topic: "", notes: "", source: "admin" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = (key: keyof typeof values) => ({ value: values[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues(current => ({ ...current, [key]: event.target.value })) });
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const result = await adminRequest<{ reference: string; slotNumber: number }>("", {
        action: "participant.add",
        slotNumber: Number(values.slotNumber),
        name: values.name, email: values.email, phone: values.phone, country: values.country,
        topic: values.topic, notes: values.notes, source: values.source,
      });
      await onAdded(`Added ${values.name.trim()} to slot ${String(result.slotNumber).padStart(3, "0")} as ${result.reference}.`);
    } catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }
  return <Modal title="Add participant" onClose={onClose} wide>
    <form onSubmit={submit} className="adm-stack">
      <ErrorNote message={error} />
      <p className="adm-muted">Use this for phone or in-person bookings. The participant is booked without online consent; the event team records consent separately. {eventStartsAt ? `Slots are timed from ${localTime(eventStartsAt, timeZone)} (${timeZone}).` : "Publish the schedule first."}</p>
      <div className="adm-fields">
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="add-slot">Slot number (1–200)</label>
            <HelpTip text="Slots are numbered 1–200 in interview order. Each slot is one six-minute interview." />
          </div>
          <input id="add-slot" type="number" min={1} max={200} required {...field("slotNumber")} />
        </div>
        <div className="adm-field"><label htmlFor="add-name">Full name</label><input id="add-name" required maxLength={120} {...field("name")} /></div>
        <div className="adm-field"><label htmlFor="add-email">Email</label><input id="add-email" type="email" required maxLength={254} {...field("email")} /></div>
        <div className="adm-field"><label htmlFor="add-phone">Phone</label><input id="add-phone" type="tel" maxLength={40} {...field("phone")} /></div>
        <div className="adm-field"><label htmlFor="add-country">County</label><input id="add-country" maxLength={100} {...field("country")} /></div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="add-source">Source</label>
            <HelpTip text="How this booking came in, for example phone, in person or admin." />
          </div>
          <input id="add-source" maxLength={40} {...field("source")} />
        </div>
      </div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="add-topic">Interview topic or bio line</label>
          <HelpTip text="A short description of what the participant will talk about. Shown to hosts on the day." />
        </div>
        <textarea id="add-topic" maxLength={1000} {...field("topic")} />
      </div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="add-notes">Internal notes</label>
          <HelpTip text="Only staff can see this — never shown to the participant." />
        </div>
        <textarea id="add-notes" maxLength={2000} {...field("notes")} />
      </div>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className="adm-btn" disabled={busy}>{busy ? "Adding…" : "Add participant"}</button>
      </div>
    </form>
  </Modal>;
}

function MessageModal({ references, onClose, onSent }: {
  references: string[]; onClose: () => void; onSent: (message: string) => Promise<void>;
}) {
  const [kind, setKind] = useState<"reminder" | "custom">("reminder");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [dedupe, setDedupe] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<string | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const outcome = await adminRequest<{ queued: number }>("", { action: "message.send", references, kind, subject, messageBody: body, dedupe: dedupe.trim() || undefined });
      const message = `Queued ${outcome.queued} email${outcome.queued === 1 ? "" : "s"} for delivery.`;
      setResult(message);
      await onSent(message);
    } catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }
  return <Modal title={`Message ${references.length} participant${references.length === 1 ? "" : "s"}`} onClose={onClose} wide>
    <form onSubmit={submit} className="adm-stack">
      <ErrorNote message={error} />
      <Notice message={result ?? ""} />
      <div className="adm-fields">
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="msg-kind">Message type</label>
            <HelpTip text="Reminder sends the standard interview reminder. Custom lets you write your own subject and message." />
          </div>
          <select id="msg-kind" value={kind} onChange={event => setKind(event.target.value as "reminder" | "custom")}>
            <option value="reminder">Interview reminder</option>
            <option value="custom">Custom message</option>
          </select>
        </div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="msg-dedupe">Dedupe key (optional)</label>
            <HelpTip text="An optional label that stops the same message being queued twice for a participant. Use it for one-off campaigns, for example 'final-call'." />
          </div>
          <input id="msg-dedupe" maxLength={80} placeholder="e.g. final-call" value={dedupe} onChange={event => setDedupe(event.target.value)} />
          <p className="adm-hint">Same key is never queued twice for the same booking.</p>
        </div>
      </div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="msg-subject">Subject (optional)</label>
          <HelpTip text="Leave blank to use the default subject line for this message type." />
        </div>
        <input id="msg-subject" maxLength={200} value={subject} onChange={event => setSubject(event.target.value)} />
      </div>
      {kind === "custom" && <div className="adm-field"><label htmlFor="msg-body">Message</label><textarea id="msg-body" maxLength={5000} required value={body} onChange={event => setBody(event.target.value)} /></div>}
      <p className="adm-muted">Messages are queued in the outbox and delivered by the background worker; each includes the participant&apos;s name, interview time and booking reference.</p>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose} disabled={busy}>Close</button>
        <button type="submit" className="adm-btn" disabled={busy}>{busy ? "Queuing…" : "Queue messages"}</button>
      </div>
    </form>
  </Modal>;
}

function ParticipantDetailModal({ reference, timeZone, permissions, onClose, onChanged }: {
  reference: string; timeZone: string; permissions: AdminPageProps<unknown>["permissions"];
  onClose: () => void; onChanged: () => void;
}) {
  const [detail, setDetail] = useState<ParticipantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"view" | "edit" | "move" | "cancel" | "block">("view");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const next = await adminRequest<ParticipantDetail>(viewPath("participant", { reference }));
      setDetail(next);
    } catch (failure) { setError(errorText(failure)); }
    finally { setLoading(false); }
  }, [reference]);

  useEffect(() => { void load(); }, [load]);

  async function act(task: () => Promise<unknown>, done: string) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { await task(); setNotice(done); setMode("view"); await load(); onChanged(); }
    catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }

  return <Modal title={detail ? `${detail.name} · ${detail.reference}` : "Participant"} onClose={onClose} wide>
    <ErrorNote message={error} />
    <Notice message={notice} />
    {loading && !detail && <p className="adm-muted"><span className="adm-spinner" aria-hidden="true" /> Loading participant…</p>}
    {detail && <>
      <div className="adm-row" style={{ marginBottom: ".6rem" }}>
        <StatusBadge status={detail.status} label={participantStatusLabel[detail.status] || detail.status} />
        <span className="adm-mono">Slot {String(detail.number).padStart(3, "0")}</span>
        <span className="adm-muted">{localTime(detail.startsAt, timeZone)} ({timeZone})</span>
        {detail.blocked && <span className="adm-badge" data-status="no_show">Blocked email</span>}
        {detail.attendanceConfirmed && <span className="adm-badge" data-status="available">Attendance confirmed</span>}
      </div>
      <div className="adm-row" style={{ marginBottom: ".6rem" }}>
        {permissions.participants && mode !== "edit" && <button type="button" className="adm-btn adm-btn--small" onClick={() => setMode("edit")}>Edit details</button>}
        {permissions.participants && mode !== "move" && detail.status !== "cancelled" && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => setMode("move")}>Move slot</button>}
        {permissions.participants && detail.status !== "cancelled" && mode !== "cancel" && <button type="button" className="adm-btn adm-btn--danger adm-btn--small" onClick={() => setMode("cancel")}>Cancel booking</button>}
        {permissions.participants && detail.status === "cancelled" && <button type="button" className="adm-btn adm-btn--small" disabled={busy} onClick={() => void act(() => adminRequest("", { action: "participant.restore", reference: detail.reference }), "Booking restored to its original slot.")}>Restore booking</button>}
        {permissions.participants && !detail.blocked && mode !== "block" && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => setMode("block")}>Block email</button>}
        {permissions.participants && detail.blocked && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" disabled={busy} onClick={() => void act(() => adminRequest("", { action: "participant.unblock_email", email: detail.email }), "Email unblocked.")}>Unblock email</button>}
        {permissions.participants && <HelpTip label="About blocking email" text="Blocking an email stops that address from making new bookings. Existing bookings are not cancelled." />}
        {permissions.messages && <a className="adm-btn adm-btn--ghost adm-btn--small" href={`/admin/messages/?reference=${encodeURIComponent(detail.reference ?? "")}`}>Messages</a>}
      </div>
      {mode === "edit" && <EditForm detail={detail} busy={busy} onCancel={() => setMode("view")} onSave={patch => void act(() => adminRequest("", { action: "participant.update", reference: detail.reference, ...patch }), "Participant updated.")} />}
      {mode === "move" && <MoveForm detail={detail} busy={busy} onCancel={() => setMode("view")} onSave={(slotNumber, notes) => void act(() => adminRequest("", { action: "participant.move", reference: detail.reference, slotNumber, notes }), `Moved to slot ${String(slotNumber).padStart(3, "0")}.`)} />}
      {mode === "cancel" && <ReasonForm label="Reason for cancelling" button="Cancel booking" danger busy={busy} onCancel={() => setMode("view")} onSubmit={reason => void act(() => adminRequest("", { action: "participant.cancel", reference: detail.reference, reason }), "Booking cancelled and slot released.")} />}
      {mode === "block" && <ReasonForm label="Reason for blocking this email" button="Block email" danger busy={busy} onCancel={() => setMode("view")} onSubmit={reason => void act(() => adminRequest("", { action: "participant.block_email", email: detail.email, reason }), "Email blocked.")} />}
      <hr className="adm-divider" />
      <div className="adm-split adm-split--even">
        <div className="adm-stack">
          <section>
            <h3>Contact & booking</h3>
            <dl className="adm-kv">
              <dt>Email</dt><dd><a href={`mailto:${detail.email}`}>{detail.email}</a> {detail.emailDelivered ? <span className="adm-ok-text">· confirmation delivered</span> : <span className="adm-muted">· confirmation {detail.emailAttempts ? `attempted ${detail.emailAttempts}×` : "not yet sent"}</span>}</dd>
              <dt>Phone</dt><dd>{detail.phone || "—"}</dd>
              <dt>County</dt><dd>{detail.profile.country || "—"}</dd>
              <dt>Participant type</dt><dd>{detail.profile.participantType || "—"}</dd>
              <dt>Discussion area</dt><dd>{detail.topic || "—"}</dd>
              <dt>Booked</dt><dd>{detail.bookedAt ? localTime(detail.bookedAt, timeZone) : "—"} ({detail.source})</dd>
              <dt>Attendance <HelpTip text="Confirmed by participant means they used the link in their booking email to say they can attend." /></dt><dd>{detail.attendanceConfirmed ? "Confirmed by participant" : "Not confirmed"}</dd>
              <dt>Notes</dt><dd>{detail.notes || "—"}</dd>
              <dt>Tags</dt><dd>{detail.tags.length ? <span className="adm-tag-list">{detail.tags.map(value => <span key={value} className="adm-tag">{value}</span>)}</span> : "—"}</dd>
            </dl>
          </section>
          <section>
            <h3>Profile</h3>
            <dl className="adm-kv">
              <dt>Organisation</dt><dd>{detail.profile.organisation || "—"}</dd>
              <dt>Language</dt><dd>{detail.profile.language || "—"}</dd>
              <dt>Accessibility</dt><dd>{detail.profile.accessibility || "—"}</dd>
              <dt>Biography</dt><dd>{detail.profile.biography || "—"}</dd>
            </dl>
          </section>
          <section>
            <h3>Consents <HelpTip text="What the participant agreed to when booking, and which version of the consent text they accepted." /></h3>
            {detail.consents.length ? <ul className="adm-consent-list">
              {detail.consents.map(consent => <li key={consent.kind}><strong>{consent.kind}</strong><span className="adm-muted">v{consent.version} · {localTime(consent.acceptedAt, timeZone)}</span></li>)}
            </ul> : <p className="adm-muted">No online consents recorded (added by the event team).</p>}
          </section>
        </div>
        <div className="adm-stack">
          <section>
            <h3>Live timestamps <HelpTip text="The exact server times for arrival, interview start and end. These feed the official evidence record." /></h3>
            <dl className="adm-kv">
              <dt>Checked in</dt><dd>{detail.checkedInAt ? localTime(detail.checkedInAt, timeZone) : "—"}</dd>
              <dt>Started</dt><dd>{detail.actualStartAt ? localTime(detail.actualStartAt, timeZone) : "—"}</dd>
              <dt>Ended</dt><dd>{detail.actualEndAt ? localTime(detail.actualEndAt, timeZone) : "—"}</dd>
              <dt>No-show</dt><dd>{detail.noShowAt ? localTime(detail.noShowAt, timeZone) : "—"}</dd>
            </dl>
          </section>
          <section>
            <h3>Email history <HelpTip text="Messages the system has queued or sent to this participant, and whether they were delivered." /></h3>
            {detail.notices.length ? <ul className="adm-consent-list">
              {detail.notices.map(item => <li key={item.id}><strong>{item.kind}</strong><span className="adm-muted">{item.createdAt ? localTime(item.createdAt, timeZone) : "—"} · {item.sent ? "sent" : `pending (${item.attempts} attempt${item.attempts === 1 ? "" : "s"})`}</span></li>)}
            </ul> : <p className="adm-muted">No reschedule or cancellation notices.</p>}
          </section>
          <section>
            <h3>Evidence timeline <HelpTip text="A permanent log of everything staff did to this booking — check-ins, starts, ends, moves and sign-offs. Used as evidence for 200 Parenting Voices." /></h3>
            {detail.events.length ? <ol className="adm-timeline">
              {detail.events.map(item => <li key={item.id} data-type={item.type}>
                <strong>{item.type.replaceAll("_", " ")}</strong>
                <span className="adm-muted">{localTime(item.createdAt, timeZone)} · {item.actorEmail}</span>
              </li>)}
            </ol> : <p className="adm-muted">No evidence events yet.</p>}
          </section>
        </div>
      </div>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={() => void load()} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</button>
        <button type="button" className="adm-btn" onClick={onClose}>Close</button>
      </div>
    </>}
  </Modal>;
}

function EditForm({ detail, busy, onCancel, onSave }: {
  detail: ParticipantDetail; busy: boolean;
  onCancel: () => void;
  onSave: (patch: { name: string; email: string; phone: string; topic: string; notes: string; tags: string[] }) => void;
}) {
  const [name, setName] = useState(detail.name ?? "");
  const [email, setEmail] = useState(detail.email ?? "");
  const [phone, setPhone] = useState(detail.phone ?? "");
  const [topic, setTopic] = useState(detail.topic ?? "");
  const [notes, setNotes] = useState(detail.notes ?? "");
  const [tags, setTags] = useState(detail.tags.join(", "));
  return <form className="adm-stack" onSubmit={event => {
    event.preventDefault();
    onSave({ name, email, phone, topic, notes, tags: tags.split(",").map(tag => tag.trim()).filter(Boolean) });
  }}>
    <h3>Edit details</h3>
    <div className="adm-fields">
      <div className="adm-field"><label htmlFor="edit-name">Full name</label><input id="edit-name" required maxLength={120} value={name} onChange={event => setName(event.target.value)} /></div>
      <div className="adm-field"><label htmlFor="edit-email">Email</label><input id="edit-email" type="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></div>
      <div className="adm-field"><label htmlFor="edit-phone">Phone</label><input id="edit-phone" maxLength={40} value={phone} onChange={event => setPhone(event.target.value)} /></div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="edit-tags">Tags (comma separated)</label>
          <HelpTip text="Internal labels staff use to group bookings, for example VIP or speaker. Participants never see tags." />
        </div>
        <input id="edit-tags" value={tags} onChange={event => setTags(event.target.value)} />
      </div>
    </div>
    <div className="adm-field"><label htmlFor="edit-topic">Topic / bio line</label><textarea id="edit-topic" required maxLength={1000} value={topic} onChange={event => setTopic(event.target.value)} /></div>
    <div className="adm-field"><label htmlFor="edit-notes">Internal notes</label><textarea id="edit-notes" maxLength={2000} value={notes} onChange={event => setNotes(event.target.value)} /></div>
    <div className="adm-form-actions">
      <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="submit" className="adm-btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </div>
  </form>;
}

function MoveForm({ detail, busy, onCancel, onSave }: {
  detail: ParticipantDetail; busy: boolean; onCancel: () => void; onSave: (slotNumber: number, notes: string) => void;
}) {
  const [slot, setSlot] = useState(String(detail.number));
  const [notes, setNotes] = useState("");
  return <form className="adm-stack" onSubmit={event => { event.preventDefault(); onSave(Number(slot), notes); }}>
    <h3>Move to another slot</h3>
    <p className="adm-muted">The original slot reopens immediately. Any check-in or timing already recorded is cleared.</p>
    <div className="adm-fields">
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="move-slot">New slot number (1–200)</label>
          <HelpTip text="Moving a booking frees the original slot straight away and clears any check-in or timing already recorded." />
        </div>
        <input id="move-slot" type="number" min={1} max={200} required value={slot} onChange={event => setSlot(event.target.value)} />
      </div>
      <div className="adm-field"><label htmlFor="move-notes">Note (optional)</label><input id="move-notes" maxLength={500} value={notes} onChange={event => setNotes(event.target.value)} /></div>
    </div>
    <div className="adm-form-actions">
      <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="submit" className="adm-btn" disabled={busy}>{busy ? "Moving…" : "Move booking"}</button>
    </div>
  </form>;
}

function ReasonForm({ label, button, danger, busy, onCancel, onSubmit }: {
  label: string; button: string; danger?: boolean; busy: boolean; onCancel: () => void; onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  return <form className="adm-stack" onSubmit={event => { event.preventDefault(); onSubmit(reason); }}>
    <div className="adm-field">
      <label htmlFor="reason-input">{label}</label>
      <input id="reason-input" required maxLength={300} value={reason} onChange={event => setReason(event.target.value)} />
    </div>
    <div className="adm-form-actions">
      <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="submit" className={danger ? "adm-btn adm-btn--danger" : "adm-btn"} disabled={busy || !reason.trim()}>{busy ? "Working…" : button}</button>
    </div>
  </form>;
}
