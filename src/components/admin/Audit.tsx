"use client";

import { useMemo, useState } from "react";
import type { AuditEntryView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { localTime, viewPath } from "./client";
import { ErrorNote } from "./feedback";
import { useAdminView } from "./use-admin-data";
import { Modal } from "./Modal";
import { HelpTip } from "./HelpTip";

const actionLabels: Record<string, string> = {
  login_succeeded: "Signed in", login_failed: "Failed sign-in",
  user_created: "Admin created", user_updated: "Admin updated", user_created_cli: "Admin created (CLI)",
  participant_updated: "Participant updated", participant_added: "Participant added", booking_moved: "Booking moved",
  booking_cancelled: "Booking cancelled", booking_restored: "Booking restored", email_blocked: "Email blocked", email_unblocked: "Email unblocked",
  slot_blocked: "Slot blocked", slot_unblocked: "Slot unblocked", checked_in: "Checked in", marked_no_show: "Marked no-show",
  interview_started: "Interview started", interview_ended: "Interview ended", witness_signoff: "Witness sign-off", witness_signoff_batch: "Witness sign-offs",
  evidence_amendment: "Evidence amendment", event_settings_updated: "Event settings updated", registration_opened: "Registration opened",
  registration_closed: "Registration closed", registration_reopened: "Registration reopened", schedule_published: "Schedule published",
  message_queued: "Message queued", export_evidence_csv: "Evidence CSV exported", export_schedule_csv: "Schedule CSV exported",
  export_participants_csv: "Participant CSV exported", export_participants_xlsx: "Participant Excel exported",
  export_evidence_report: "Evidence report printed",
};

function prettyAction(action: string) {
  if (actionLabels[action]) return actionLabels[action];
  return action.replaceAll("_", " ");
}

export function Audit({ initial, error: loadError }: AdminPageProps<AuditEntryView[]>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<AuditEntryView[]>(viewPath("audit"), initial ?? [], 30_000);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const error = refreshError || loadError;

  const actions = useMemo(() => [...new Set(data.map(entry => entry.action))].sort(), [data]);
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return data.filter(entry => {
      if (actionFilter !== "all" && entry.action !== actionFilter) return false;
      if (!needle) return true;
      return [entry.action, entry.actorEmail ?? "", entry.target ?? ""].join(" ").toLowerCase().includes(needle);
    });
  }, [data, search, actionFilter]);

  const expandedEntry = expanded ? data.find(entry => entry.id === expanded) : null;

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">200 Parenting Voices</p>
        <h1>Audit</h1>
        <p className="adm-lede">Most recent 100 staff actions. Each row records who did what, to which participant or slot, and the before/after values.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <div className="adm-toolbar">
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="audit-search">Search</label>
          <HelpTip text="Search by staff email, participant or slot reference, or action name." />
        </div>
        <input id="audit-search" type="search" placeholder="Actor, target, action…" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <div className="adm-field adm-field--narrow">
        <div className="adm-label-row">
          <label htmlFor="audit-action">Action</label>
          <HelpTip text="Filter the list by the type of action, such as a booking change or sign-in." />
        </div>
        <select id="audit-action" value={actionFilter} onChange={event => setActionFilter(event.target.value)}>
          <option value="all">All actions</option>
          {actions.map(action => <option key={action} value={action}>{prettyAction(action)}</option>)}
        </select>
      </div>
    </div>
    <p className="adm-muted" style={{ margin: ".2rem 0 .5rem" }}>{rows.length} of {data.length} entries shown.</p>
    {rows.length === 0 ? <p className="adm-empty">{data.length ? "No audit entries match." : "No audit entries recorded yet."}</p> :
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>
            {rows.map(entry => <tr key={entry.id}>
              <td className="adm-nowrap"><span className="adm-sub">{localTime(entry.createdAt)}</span></td>
              <td>{entry.actorEmail || <span className="adm-muted">System / unauthenticated</span>}</td>
              <td>{prettyAction(entry.action)}<span className="adm-sub adm-mono">{entry.action}</span></td>
              <td>{entry.target || "—"}</td>
              <td><button type="button" className="adm-link" title="Show the before and after values for this action." onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}>{expanded === entry.id ? "Hide" : "Inspect"}</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    {expandedEntry && <Modal title="Audit entry" onClose={() => setExpanded(null)} wide>
      <dl className="adm-kv">
        <dt>When</dt><dd>{localTime(expandedEntry.createdAt)}</dd>
        <dt>Actor</dt><dd>{expandedEntry.actorEmail || "System / unauthenticated"}</dd>
        <dt>Action</dt><dd>{prettyAction(expandedEntry.action)} <code className="adm-mono">{expandedEntry.action}</code></dd>
        <dt>Target</dt><dd>{expandedEntry.target || "—"}</dd>
      </dl>
      <div className="adm-split adm-split--even" style={{ marginTop: ".7rem" }}>
        <div>
          <h3>Before <HelpTip text="The values before the action was taken." /></h3>
          <pre className="adm-pre">{expandedEntry.before === null || expandedEntry.before === undefined ? "—" : JSON.stringify(expandedEntry.before, null, 2)}</pre>
        </div>
        <div>
          <h3>After <HelpTip text="The values after the action was taken." /></h3>
          <pre className="adm-pre">{expandedEntry.after === null || expandedEntry.after === undefined ? "—" : JSON.stringify(expandedEntry.after, null, 2)}</pre>
        </div>
      </div>
    </Modal>}
  </>;
}

