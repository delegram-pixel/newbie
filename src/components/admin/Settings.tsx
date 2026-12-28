"use client";

import { useState } from "react";
import type { SettingsView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, formatInZone, isoToUtcInput, utcInputToIso, viewPath } from "./client";
import { ErrorNote, Notice } from "./feedback";
import { HelpTip } from "./HelpTip";
import { useAdminAction, useAdminView } from "./use-admin-data";

const emptySettings: SettingsView = {
  startsAt: null, opensAt: null, closesAt: null, timeZone: "", format: "", timingRules: "",
  openedAt: null, registration: "closed", role: "admin", actor: { id: "", email: "", name: "", role: "admin" },
};

const zones = [
  "Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome",
  "America/New_York", "America/Chicago", "America/Los_Angeles", "America/Toronto", "Africa/Lagos",
  "Africa/Johannesburg", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney", "UTC",
];

export function Settings({ initial, error: loadError }: AdminPageProps<SettingsView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<SettingsView>(viewPath("settings"), initial ?? emptySettings, 0);
  const action = useAdminAction();
  const [startsInput, setStartsInput] = useState(() => isoToUtcInput(data.startsAt));
  const [opensInput, setOpensInput] = useState(() => isoToUtcInput(data.opensAt));
  const [closesInput, setClosesInput] = useState(() => isoToUtcInput(data.closesAt));
  const [timeZone, setTimeZone] = useState(data.timeZone || "Europe/London");
  const [format, setFormat] = useState(data.format);
  const [timingRules, setTimingRules] = useState(data.timingRules);
  const error = action.error || refreshError || loadError;

  const locked = Boolean(data.openedAt);
  const complete = Boolean(data.startsAt && data.timeZone && data.format && data.timingRules);
  const registration = data.registration;

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    const ok = await action.run("settings", () => adminRequest("", {
      action: "event.settings",
      startsAt: utcInputToIso(startsInput) || null,
      opensAt: utcInputToIso(opensInput) || null,
      closesAt: utcInputToIso(closesInput) || null,
      timeZone, format, timingRules,
    }), "Event settings saved.");
    if (ok) await refresh();
  }

  async function eventAction(actionName: "event.open" | "event.close" | "event.reopen", done: string) {
    const ok = await action.run(actionName, () => adminRequest("", { action: actionName }), done);
    if (ok) await refresh();
  }

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Settings</h1>
        <p className="adm-lede">Publish the locked schedule and control registration. Once registration has opened, the schedule is locked — use close and reopen instead of editing times.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {formatInZone(updatedAt, data.timeZone || "UTC")}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    <section className="adm-card" aria-labelledby="registration-title">
      <div className="adm-panel-head">
        <h2 id="registration-title">Registration <HelpTip text="Registration is what lets the public book slots. Opening it locks the schedule; you can close and reopen it later." /></h2>
        <span className="adm-badge" data-status={registration === "open" ? "available" : registration === "scheduled" ? "checked_in" : "past"}>{registration}</span>
      </div>
      <p className="adm-muted">
        {locked ? "Registration has previously opened, so the schedule below is locked." : "Registration has not opened yet. The schedule below can still be edited."}
        {data.opensAt && ` Scheduled to open ${formatInZone(data.opensAt, data.timeZone || "UTC")}.`}
        {data.closesAt && ` Closed at ${formatInZone(data.closesAt, data.timeZone || "UTC")}.`}
      </p>
      <div className="adm-row" style={{ marginTop: ".7rem" }}>
        {registration === "open" && <button type="button" className="adm-btn adm-btn--danger" disabled={action.busy !== null} onClick={() => void eventAction("event.close", "Registration closed.")}>Close registration</button>}
        {registration === "scheduled" && complete && <button type="button" className="adm-btn" disabled={action.busy !== null} onClick={() => void eventAction("event.open", "Registration opened and the schedule locked.")}>Open registration now</button>}
        {registration === "closed" && locked && <button type="button" className="adm-btn" disabled={action.busy !== null} onClick={() => void eventAction("event.reopen", "Registration reopened.")}>Reopen registration</button>}
        {registration === "closed" && !locked && complete && <button type="button" className="adm-btn" disabled={action.busy !== null} onClick={() => void eventAction("event.open", "Registration opened and the schedule locked.")}>Open registration now</button>}
        {!complete && <span className="adm-muted">Publish the schedule (start, time zone, format and timing rules) before opening registration.</span>}
      </div>
    </section>
    <form className="adm-card adm-stack" onSubmit={saveSettings}>
      <div className="adm-panel-head"><h2>Schedule</h2>{locked && <span className="adm-badge" data-status="blocked">Locked</span>}</div>
      {locked && <p className="adm-note">The schedule is locked because registration has opened. Times, time zone, format and rules cannot be changed here.</p>}
      <div className="adm-fields">
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="settings-starts">Event start (UTC)</label>
            <HelpTip text="When the first interview starts, entered in server time (UTC). Each of the 200 slots is scheduled from this moment." />
          </div>
          <input id="settings-starts" type="datetime-local" required value={startsInput} disabled={locked} onChange={event => setStartsInput(event.target.value)} />
          <p className="adm-hint">Server time (UTC). {startsInput && utcInputToIso(startsInput) ? `Event time: ${formatInZone(utcInputToIso(startsInput), timeZone || "UTC")}.` : ""}</p>
        </div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="settings-zone">Event time zone</label>
            <HelpTip text="The time zone used to show interview times to participants and staff. Use a standard name like Europe/London." />
          </div>
          <input id="settings-zone" list="settings-zones" required maxLength={60} value={timeZone} disabled={locked} onChange={event => setTimeZone(event.target.value)} />
          <datalist id="settings-zones">{zones.map(zone => <option key={zone} value={zone} />)}</datalist>
          <p className="adm-hint">IANA zone, e.g. Europe/London.</p>
        </div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="settings-opens">Registration opens (UTC, optional)</label>
            <HelpTip text="Leave blank to open registration manually. If set, registration opens automatically at this time." />
          </div>
          <input id="settings-opens" type="datetime-local" value={opensInput} disabled={locked} onChange={event => setOpensInput(event.target.value)} />
        </div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="settings-closes">Registration closes (UTC, optional)</label>
            <HelpTip text="Leave blank to keep registration open until you close it manually." />
          </div>
          <input id="settings-closes" type="datetime-local" value={closesInput} disabled={locked} onChange={event => setClosesInput(event.target.value)} />
        </div>
      </div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="settings-format">Interview format</label>
          <HelpTip text="A short description shown on the booking page, for example 'Online video interview'." />
        </div>
        <input id="settings-format" required maxLength={200} disabled={locked} value={format} onChange={event => setFormat(event.target.value)} placeholder="e.g. Online video interview" />
      </div>
      <div className="adm-field">
        <div className="adm-label-row">
          <label htmlFor="settings-rules">Timing rules</label>
          <HelpTip text="The rules participants see about how the interview is timed, for example 'Six minutes per interview followed by a one-minute transition'." />
        </div>
        <textarea id="settings-rules" required maxLength={500} disabled={locked} value={timingRules} onChange={event => setTimingRules(event.target.value)} placeholder="Six minutes per interview followed by a one-minute transition." />
      </div>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" disabled={locked || action.busy !== null} onClick={() => {
          setStartsInput(isoToUtcInput(data.startsAt)); setOpensInput(isoToUtcInput(data.opensAt));
          setClosesInput(isoToUtcInput(data.closesAt)); setTimeZone(data.timeZone || "Europe/London");
          setFormat(data.format); setTimingRules(data.timingRules);
        }}>Reset</button>
        <button type="submit" className="adm-btn" disabled={locked || action.busy !== null}>{action.busy === "settings" ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
    <section className="adm-card" aria-label="Schedule summary">
      <div className="adm-panel-head"><h2>Current locked values</h2></div>
      <dl className="adm-kv adm-kv--wide">
        <div><dt>Event start</dt><dd>{data.startsAt ? formatInZone(data.startsAt, data.timeZone || "UTC") : "Not set"}</dd></div>
        <div><dt>Time zone</dt><dd>{data.timeZone || "Not set"}</dd></div>
        <div><dt>Format</dt><dd>{data.format || "Not set"}</dd></div>
        <div><dt>Timing rules</dt><dd>{data.timingRules || "Not set"}</dd></div>
        <div><dt>Registration opens at</dt><dd>{data.opensAt ? formatInZone(data.opensAt, data.timeZone || "UTC") : "Not scheduled"}</dd></div>
        <div><dt>Registration closes at</dt><dd>{data.closesAt ? formatInZone(data.closesAt, data.timeZone || "UTC") : "—"}</dd></div>
      </dl>
    </section>
  </>;
}
