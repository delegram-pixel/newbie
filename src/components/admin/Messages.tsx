"use client";

import { useMemo, useState } from "react";
import type { MessageView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { localTime, viewPath } from "./client";
import { ErrorNote, Notice } from "./feedback";
import { useAdminAction, useAdminView } from "./use-admin-data";
import { Modal } from "./Modal";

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
    <div className="ad-page-head">
      <div>
        <p className="ad-kicker">Official World Record Attempt</p>
        <h1>Messages</h1>
        <p className="ad-lede">Outbox for reminder and custom emails. Each row is queued with the booking and delivered by the background worker; failures retry automatically.</p>
      </div>
      <div className="ad-head-actions">
        {offline && <span className="ad-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="ad-muted">Updated {localTime(updatedAt)}</span>}
        <button type="button" className="ad-btn ad-btn--ghost ad-btn--small" onClick={() => void refresh()}>Refresh</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    <section className="ad-stats" aria-label="Message counts">
      <div className="ad-stat"><span>Queued</span><strong>{queued}</strong></div>
      <div className="ad-stat"><span>Sent</span><strong>{sent}</strong></div>
      <div className="ad-stat"><span>Total shown</span><strong>{rows.length}</strong></div>
    </section>
    <div className="ad-toolbar">
      <div className="ad-field">
        <label htmlFor="message-search">Search</label>
        <input id="message-search" type="search" placeholder="Email, subject, reference…" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <div className="ad-field ad-field--narrow">
        <label htmlFor="message-reference">Filter by reference</label>
        <input id="message-reference" value={reference} placeholder="NP-…" onChange={event => setReference(event.target.value)} />
      </div>
      <button type="button" className="ad-btn ad-btn--ghost ad-btn--small" onClick={() => { setSearch(""); setReference(""); }}>Clear</button>
    </div>
    <p className="ad-muted" style={{ margin: ".2rem 0 .5rem" }}>To send new messages, open a participant and use <strong>Message selected</strong> (or select several on the Participants page).</p>
    {rows.length === 0 ? <p className="ad-empty">{data.length ? "No messages match your search." : "No messages have been queued yet."}</p> :
      <div className="ad-table-wrap">
        <table className="ad-table">
          <thead>
            <tr>
              <th>Queued</th>
              <th>Kind</th>
              <th>Subject</th>
              <th>To</th>
              <th>Reference</th>
              <th>Status</th>
              <th className="ad-col-num">Attempts</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(row => <tr key={row.id}>
              <td className="ad-nowrap"><span className="ad-sub">{localTime(row.createdAt)}</span></td>
              <td><span className="ad-tag">{row.kind}</span></td>
              <td>{row.subject}</td>
              <td><a href={`mailto:${row.email}`}>{row.email}</a></td>
              <td>{row.reference || "—"}</td>
              <td>{row.sentAt ? <span className="ad-badge" data-status="available">Sent {localTime(row.sentAt)}</span> : <span className="ad-badge" data-status="checked_in">Queued</span>}</td>
              <td className="ad-col-num">{row.attempts}</td>
              <td><button type="button" className="ad-link" onClick={() => setExpanded(expanded === row.id ? null : row.id)}>{expanded === row.id ? "Hide" : "Details"}</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    {expanded && (() => {
      const row = data.find(item => item.id === expanded);
      return row ? <Modal title="Message" onClose={() => setExpanded(null)}>
        <dl className="ad-kv">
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

