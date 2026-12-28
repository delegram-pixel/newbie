"use client";

import { useMemo, useState } from "react";
import type { MessageView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { localTime, viewPath } from "./client";
import { ErrorNote, Notice } from "./feedback";
import { useAdminAction, useAdminView } from "./use-admin-data";
import { Modal } from "./Modal";
import { HelpTip } from "./HelpTip";

export function Messages({ initial, error: loadError, initialReference = "" }: AdminPageProps<MessageView[]> & { initialReference?: string }) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<MessageView[]>(viewPath("messages"), initial ?? [], 30_000);
  const action = useAdminAction();
  const [reference, setReference] = useState(initialReference);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const error = action.error || refreshError || loadError;

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const ref = reference.trim().toLowerCase();
    return data.filter(row => {
      if (ref && (row.reference ?? "").toLowerCase() !== ref) return false;
      if (!needle) return true;
      return [row.email, row.subject, row.reference ?? "", row.kind].join(" ").toLowerCase().includes(needle);
    });
  }, [data, search, reference]);

  const queued = data.filter(row => !row.sentAt).length;
  const sent = data.filter(row => row.sentAt).length;

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Messages</h1>
        <p className="adm-lede">Outbox for reminder and custom emails. Each row is queued with the booking and delivered by the background worker; failures retry automatically.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    <section className="adm-stats" aria-label="Message counts">
      <div className="adm-stat"><span>Queued <HelpTip text="Messages waiting to be sent by the background worker." /></span><strong>{queued}</strong></div>
      <div className="adm-stat"><span>Sent <HelpTip text="Messages the email service has accepted for delivery." /></span><strong>{sent}</strong></div>
      <div className="adm-stat"><span>Total shown</span><strong>{rows.length}</strong></div>
    </section>
    <div className="adm-toolbar">
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="message-search">Search</label>
          <HelpTip text="Search by email address, subject, booking reference or message type." />
        </div>
        <input id="message-search" type="search" placeholder="Email, subject, reference…" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <div className="adm-field adm-field--narrow">
        <div className="adm-label-row">
          <label htmlFor="message-reference">Filter by reference</label>
          <HelpTip text="Booking references look like NP-AB12CD. Use this to see only messages for one booking." />
        </div>
        <input id="message-reference" value={reference} placeholder="NP-…" onChange={event => setReference(event.target.value)} />
      </div>
      <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => { setSearch(""); setReference(""); }}>Clear</button>
    </div>
    <p className="adm-muted" style={{ margin: ".2rem 0 .5rem" }}>To send new messages, open a participant and use <strong>Message selected</strong> (or select several on the Participants page).</p>
    {rows.length === 0 ? <p className="adm-empty">{data.length ? "No messages match your search." : "No messages have been queued yet."}</p> :
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Queued</th>
              <th>Kind</th>
              <th>Subject</th>
              <th>To</th>
              <th>Reference</th>
              <th>Status</th>
              <th className="adm-col-num" title="How many times the system has tried to send this email. Failed attempts retry automatically.">Attempts</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(row => <tr key={row.id}>
              <td className="adm-nowrap"><span className="adm-sub">{localTime(row.createdAt)}</span></td>
              <td><span className="adm-tag">{row.kind}</span></td>
              <td>{row.subject}</td>
              <td><a href={`mailto:${row.email}`}>{row.email}</a></td>
              <td>{row.reference || "—"}</td>
              <td>{row.sentAt ? <span className="adm-badge" data-status="available">Sent {localTime(row.sentAt)}</span> : <span className="adm-badge" data-status="checked_in">Queued</span>}</td>
              <td className="adm-col-num">{row.attempts}</td>
              <td><button type="button" className="adm-link" onClick={() => setExpanded(expanded === row.id ? null : row.id)}>{expanded === row.id ? "Hide" : "Details"}</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    {expanded && (() => {
      const row = data.find(item => item.id === expanded);
      return row ? <Modal title="Message" onClose={() => setExpanded(null)}>
        <dl className="adm-kv">
          <dt>To</dt><dd>{row.email}</dd>
          <dt>Subject</dt><dd>{row.subject}</dd>
          <dt>Kind</dt><dd>{row.kind}</dd>
          <dt>Reference</dt><dd>{row.reference || "—"}</dd>
          <dt>Queued</dt><dd>{localTime(row.createdAt)}</dd>
          <dt>Sent</dt><dd>{row.sentAt ? localTime(row.sentAt) : "Not yet sent"}</dd>
          <dt>Attempts</dt><dd>{row.attempts}</dd>
        </dl>
      </Modal> : null;
    })()}
  </>;
}

