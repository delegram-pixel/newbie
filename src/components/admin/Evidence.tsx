"use client";

import { useMemo, useState } from "react";
import type { EvidenceView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, duration, exportUrl, localTime, signedSeconds, viewPath } from "./client";
import { Modal } from "./Modal";
import { HelpTip } from "./HelpTip";
import { ErrorNote, Notice } from "./feedback";
import { useAdminAction, useAdminView } from "./use-admin-data";

const emptyEvidence: EvidenceView = {
  event: { startsAt: null, timeZone: "UTC", format: "" },
  rows: [],
  summary: { total: 0, completed: 0, totalInterviewSeconds: 0, averageSeconds: 0, shortestSeconds: null, longestSeconds: null, noShows: 0, gaps: 0 },
};

const statusText: Record<string, string> = {
  booked: "Booked", checked_in: "Checked in", in_progress: "In progress", completed: "Completed", no_show: "No-show",
};

export function Evidence({ initial, error: loadError, permissions }: AdminPageProps<EvidenceView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<EvidenceView>(viewPath("evidence"), initial ?? emptyEvidence, 20_000);
  const action = useAdminAction();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [mode, setMode] = useState<"none" | "witness" | "amendment">("none");
  const [targetRef, setTargetRef] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const error = action.error || refreshError || loadError;
  const { timeZone } = data.event;

  const completed = data.rows.filter(row => row.status === "completed");
  const rowsRefs = completed.map(row => row.reference).filter((reference): reference is string => Boolean(reference));
  const allChecked = rowsRefs.length > 0 && rowsRefs.every(reference => selected.has(reference));
  const signedCount = completed.filter(row => row.witnessSignoffs > 0).length;

  async function reload() { await refresh(); }

  function toggle(reference: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(reference)) next.delete(reference); else next.add(reference);
      return next;
    });
  }

  async function sendWitness(references: string[], witnessNote: string) {
    if (!references.length) { action.setError("Choose at least one completed interview."); return; }
    const ok = await action.run("witness", () => adminRequest("", { action: "evidence.witness", references, note: witnessNote }), `${references.length} witness sign-off${references.length === 1 ? "" : "s"} recorded.`);
    if (ok) { setMode("none"); setNote(""); setSelected(new Set()); await reload(); }
  }

  async function sendAmendment(reference: string, reason: string, detail: string) {
    const ok = await action.run("amendment", () => adminRequest("", { action: "evidence.amendment", reference, reason, detail }), "Amendment appended to the evidence log.");
    if (ok) { setMode("none"); setTargetRef(null); await reload(); }
  }

  const sorted = useMemo(() => [...data.rows].sort((a, b) => a.slotNumber - b.slotNumber), [data.rows]);

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Evidence <HelpTip text="Sign off records that a witness has verified an interview's timings. Amend appends a correction without deleting the original record." /></h1>
        <p className="adm-lede">Timing record from the live day: scheduled vs actual start, duration, drift and witness sign-offs. Corrections are amendments — the log is immutable.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt, timeZone)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
        {permissions.exportEvidence && <>
          <a className="adm-btn adm-btn--small" href={exportUrl("evidence")} download title="Download the timing table as a spreadsheet file (CSV).">Evidence CSV</a>
          <a className="adm-btn adm-btn--ghost adm-btn--small" href={exportUrl("report")} target="_blank" rel="noreferrer" title="Open a printable summary of the timing record that you can save as a PDF.">Print report</a>
          <a className="adm-btn adm-btn--ghost adm-btn--small" href={exportUrl("schedule")} download title="Download the full schedule (slots, names, times and status) as a spreadsheet file (CSV).">Schedule CSV</a>
        </>}
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    <section className="adm-stats" aria-label="Evidence summary">
      <div className="adm-stat"><span>Interviews completed</span><strong>{data.summary.completed} <small className="adm-muted">/ {data.summary.total}</small></strong></div>
      <div className="adm-stat"><span>Total interview time</span><strong>{Math.round(data.summary.totalInterviewSeconds / 60)}<small className="adm-muted"> min</small></strong></div>
      <div className="adm-stat"><span>Average duration</span><strong>{duration(data.summary.averageSeconds)}</strong></div>
      <div className="adm-stat"><span>Shortest</span><strong>{duration(data.summary.shortestSeconds)}</strong></div>
      <div className="adm-stat"><span>Longest</span><strong>{duration(data.summary.longestSeconds)}</strong></div>
      <div className="adm-stat"><span>No-shows</span><strong>{data.summary.noShows}</strong></div>
      <div className="adm-stat"><span>Witness signed <HelpTip text="How many completed interviews have at least one witness sign-off confirming the timing record." /></span><strong>{signedCount}<small className="adm-muted"> / {completed.length}</small></strong></div>
    </section>
    {permissions.witness && <div className="adm-bulkbar">
      <strong>{selected.size} selected</strong>
      <button type="button" className="adm-btn adm-btn--small" onClick={() => { action.clear(); setMode("witness"); setTargetRef(null); }} disabled={selected.size === 0}>Witness sign-off</button>
      <HelpTip label="About witness sign-off" text="A witness confirms the timing record for an interview is accurate. Signed-off interviews are part of the evidence pack for the record attempt." />
      <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => setSelected(new Set())} disabled={selected.size === 0}>Clear selection</button>
    </div>}
    {sorted.length === 0 ? <p className="adm-empty">No bookings to report yet.</p> :
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              {permissions.witness && <th style={{ width: "2rem" }}><input type="checkbox" className="adm-check" aria-label="Select all completed" checked={allChecked} onChange={() => setSelected(current => {
                const next = new Set(current);
                if (allChecked) rowsRefs.forEach(reference => next.delete(reference));
                else rowsRefs.forEach(reference => next.add(reference));
                return next;
              })} /></th>}
              <th>Slot</th>
              <th>Participant</th>
              <th>Status</th>
              <th>Scheduled</th>
              <th>Checked in</th>
              <th>Actual start</th>
              <th>Actual end</th>
              <th className="adm-col-num">Duration</th>
              <th className="adm-col-num">Drift</th>
              <th className="adm-col-num">Gap</th>
              <th className="adm-col-num">Signed</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sorted.map(row => {
              const reference = row.reference ?? "";
              const signable = row.status === "completed" && Boolean(reference);
              return <tr key={reference || `slot-${row.slotNumber}`} data-selected={selected.has(reference) ? "true" : undefined}>
                {permissions.witness && <td>{signable && <input type="checkbox" className="adm-check" aria-label={`Select ${row.name}`} checked={selected.has(reference)} onChange={() => toggle(reference)} />}</td>}
                <td className="adm-col-num"><strong>{String(row.slotNumber).padStart(3, "0")}</strong></td>
                <td>
                  <strong>{row.name}</strong>
                  <span className="adm-sub">{reference}</span>
                </td>
                <td><span className={`adm-badge`} data-status={row.status === "completed" ? "completed" : row.status === "no_show" ? "no_show" : row.status === "in_progress" ? "in_progress" : row.status === "checked_in" ? "checked_in" : "booked"}>{statusText[row.status] || row.status}</span></td>
                <td className="adm-nowrap"><span className="adm-sub">{row.scheduledStart ? localTime(row.scheduledStart, timeZone) : "—"}</span></td>
                <td className="adm-nowrap"><span className="adm-sub">{row.checkedInAt ? localTime(row.checkedInAt, timeZone) : "—"}</span></td>
                <td className="adm-nowrap"><span className="adm-sub">{row.actualStart ? localTime(row.actualStart, timeZone) : "—"}</span></td>
                <td className="adm-nowrap"><span className="adm-sub">{row.actualEnd ? localTime(row.actualEnd, timeZone) : "—"}</span></td>
                <td className="adm-col-num">{row.durationMinutes === null ? "—" : `${row.durationMinutes} min`}</td>
                <td className="adm-col-num" data-drift={row.driftSeconds !== null && Math.abs(row.driftSeconds) > 30 ? "late" : undefined}>{signedSeconds(row.driftSeconds)}</td>
                <td className="adm-col-num">{signedSeconds(row.gapToNextSeconds)}</td>
                <td className="adm-col-num">{row.witnessSignoffs > 0 ? <strong>{row.witnessSignoffs}</strong> : <span className="adm-muted">0</span>}</td>
                <td className="adm-nowrap">
                  <div className="adm-row" style={{ gap: ".25rem" }}>
                    {permissions.witness && signable && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" title="Record that a witness has verified this interview's timings." onClick={() => { action.clear(); setMode("witness"); setTargetRef(reference); }}>Sign off</button>}
                    {permissions.exportEvidence && reference && <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" title="Append a correction to the evidence log without deleting the original record." onClick={() => { action.clear(); setMode("amendment"); setTargetRef(reference); }}>Amend</button>}
                  </div>
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>}
    {mode === "witness" && <WitnessDialog
      targetName={targetRef ? (data.rows.find(row => row.reference === targetRef)?.name ?? targetRef) : `${selected.size} completed interview${selected.size === 1 ? "" : "s"}`}
      busy={action.busy !== null}
      note={note}
      onNote={setNote}
      onClose={() => { setMode("none"); setNote(""); }}
      onConfirm={() => void sendWitness(targetRef ? [targetRef] : [...selected], note)}
    />}
    {mode === "amendment" && targetRef && <AmendmentDialog
      reference={targetRef}
      busy={action.busy !== null}
      onClose={() => { setMode("none"); setTargetRef(null); }}
      onConfirm={(reason, detail) => void sendAmendment(targetRef, reason, detail)}
    />}
  </>;
}

function WitnessDialog({ targetName, busy, note, onNote, onClose, onConfirm }: {
  targetName: string; busy: boolean; note: string; onNote: (value: string) => void; onClose: () => void; onConfirm: () => void;
}) {
  return <Modal title="Witness sign-off" onClose={onClose}>
    <p>Record that you witnessed the timing for <strong>{targetName}</strong>. This is appended to the immutable evidence log with your account and the server timestamp.</p>
    <div className="adm-field" style={{ marginTop: ".6rem" }}>
      <label htmlFor="witness-note">Note (optional)</label>
      <textarea id="witness-note" maxLength={500} value={note} onChange={event => onNote(event.target.value)} placeholder="e.g. Timing witnessed from the control room clock." />
    </div>
    <div className="adm-form-actions">
      <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <button type="button" className="adm-btn" onClick={onConfirm} disabled={busy}>{busy ? "Recording…" : "Record sign-off"}</button>
    </div>
  </Modal>;
}

function AmendmentDialog({ reference, busy, onClose, onConfirm }: {
  reference: string; busy: boolean; onClose: () => void; onConfirm: (reason: string, detail: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  return <Modal title={`Amend evidence · ${reference}`} onClose={onClose}>
    <form className="adm-stack" onSubmit={event => { event.preventDefault(); onConfirm(reason, detail); }}>
      <p className="adm-muted">The original record stays untouched. This amendment is appended with your account, the reason and the corrected detail.</p>
      <div className="adm-field"><label htmlFor="amend-reason">Reason for amendment</label><input id="amend-reason" required maxLength={300} value={reason} onChange={event => setReason(event.target.value)} /></div>
      <div className="adm-field"><label htmlFor="amend-detail">Corrected detail</label><textarea id="amend-detail" required maxLength={1000} value={detail} onChange={event => setDetail(event.target.value)} /></div>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="submit" className="adm-btn" disabled={busy || !reason.trim() || !detail.trim()}>{busy ? "Appending…" : "Append amendment"}</button>
      </div>
    </form>
  </Modal>;
}
