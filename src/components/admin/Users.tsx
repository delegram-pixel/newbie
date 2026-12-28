"use client";

import { useState } from "react";
import type { AdminUserView } from "@/lib/admin/types";
import type { AdminPageProps } from "./types";
import { adminRequest, localTime, viewPath } from "./client";
import { ErrorNote, Notice } from "./feedback";
import { HelpTip } from "./HelpTip";
import { useAdminAction, useAdminView } from "./use-admin-data";

const roleLabels: Record<string, string> = {
  super_admin: "Super admin", admin: "Admin", host: "Host / Floor manager", witness: "Witness (read-only)",
};

export function Users({ initial, error: loadError, actor }: AdminPageProps<AdminUserView[]>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<AdminUserView[]>(viewPath("users"), initial ?? [], 30_000);
  const action = useAdminAction();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "host", password: "" });
  const error = action.error || refreshError || loadError;

  async function reload() { await refresh(); }

  async function createUser(event: React.FormEvent) {
    event.preventDefault();
    const ok = await action.run("create", () => adminRequest("", { action: "user.create", ...form }), `${form.email.trim()} created. They will enrol two-factor authentication on first sign-in.`);
    if (ok) { setAdding(false); setForm({ name: "", email: "", role: "host", password: "" }); await reload(); }
  }

  async function updateUser(user: AdminUserView, patch: { role?: string; disabled?: boolean }, done: string) {
    const ok = await action.run(user.id, () => adminRequest("", { action: "user.update", id: user.id, ...patch }), done);
    if (ok) await reload();
  }

  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Users <HelpTip text="2FA (two-factor authentication) adds a six-digit code from an authenticator app at sign-in, on top of the password." /></h1>
        <p className="adm-lede">Staff accounts and roles. Every admin sets up two-factor authentication on first sign-in. Disabling an account ends its sessions immediately.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
        <button type="button" className="adm-btn" onClick={() => { action.clear(); setAdding(!adding); }}>{adding ? "Close form" : "Add user"}</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    <Notice message={action.notice} />
    {adding && <form className="adm-card adm-stack" onSubmit={createUser}>
      <h2>Create admin account</h2>
      <div className="adm-fields">
        <div className="adm-field"><label htmlFor="user-name">Name</label><input id="user-name" required maxLength={120} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></div>
        <div className="adm-field"><label htmlFor="user-email">Email</label><input id="user-email" type="email" required maxLength={254} value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} /></div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="user-role">Role</label>
            <HelpTip text="Roles decide what a staff member can see and do. The table below shows the full list." />
          </div>
          <select id="user-role" value={form.role} onChange={event => setForm(current => ({ ...current, role: event.target.value }))}>
            <option value="host">Host / Floor manager</option>
            <option value="witness">Witness (read-only)</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super admin</option>
          </select>
        </div>
        <div className="adm-field">
          <div className="adm-label-row">
            <label htmlFor="user-password">Temporary password</label>
            <HelpTip text="Share this password with the person securely. They will set up an authenticator app the first time they sign in." />
          </div>
          <input id="user-password" type="password" autoComplete="new-password" required minLength={12} maxLength={200} value={form.password} onChange={event => setForm(current => ({ ...current, password: event.target.value }))} />
          <p className="adm-hint">At least 12 characters with upper and lower case and a number.</p>
        </div>
      </div>
      <div className="adm-form-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setAdding(false)} disabled={action.busy !== null}>Cancel</button>
        <button type="submit" className="adm-btn" disabled={action.busy !== null}>{action.busy === "create" ? "Creating…" : "Create user"}</button>
      </div>
    </form>}
    {data.length === 0 ? <p className="adm-empty">No admin users found.</p> :
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th title="Two-factor authentication: a six-digit code from an authenticator app, checked at every sign-in.">2FA</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>
            {data.map(user => {
              const self = user.id === actor.id;
              const disabled = user.disabled;
              return <tr key={user.id}>
                <td><strong>{user.name}</strong>{self && <span className="adm-sub">You</span>}</td>
                <td>{user.email}</td>
                <td>
                  <select
                    aria-label={`Role for ${user.name}`} value={user.role} disabled={self || action.busy !== null}
                    onChange={event => void updateUser(user, { role: event.target.value }, `${user.name} is now ${roleLabels[event.target.value] || event.target.value}.`)}
                  >
                    {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td>{user.totp ? <span className="adm-badge" data-status="available" title="Authenticator app set up.">Enrolled</span> : <span className="adm-badge" data-status="checked_in" title="Not set up yet — they will set it up on first sign-in.">Pending</span>}</td>
                <td>{disabled ? <span className="adm-badge" data-status="no_show">Disabled</span> : <span className="adm-badge" data-status="booked">Active</span>}</td>
                <td className="adm-nowrap"><span className="adm-sub">{localTime(user.createdAt)}</span></td>
                <td>
                  {self ? <span className="adm-muted">—</span> : disabled
                    ? <button type="button" className="adm-btn adm-btn--small" disabled={action.busy !== null} onClick={() => void updateUser(user, { disabled: false }, `${user.name} re-enabled.`)}>Enable</button>
                    : <button type="button" className="adm-btn adm-btn--danger adm-btn--small" disabled={action.busy !== null} onClick={() => void updateUser(user, { disabled: true }, `${user.name} disabled and signed out.`)}>Disable</button>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>}
    <section className="adm-card" aria-label="Role permissions">
      <div className="adm-panel-head"><h2>What each role can do <HelpTip text="Roles decide which sections and actions each staff account can use." /></h2></div>
      <div className="adm-table-wrap">
        <table className="adm-table adm-table--compact">
          <thead><tr><th>Capability</th><th>Super admin</th><th>Admin</th><th>Host</th><th>Witness</th></tr></thead>
          <tbody>
            {([
              ["Dashboard", true, true, true, true],
              ["Participants & messages", true, true, false, false],
              ["Schedule & settings", true, true, true, false],
              ["Control room & check-in", true, true, true, false],
              ["Evidence, exports & amendments", true, true, false, true],
              ["Witness sign-off", true, true, true, true],
              ["Manage users & audit", true, false, false, false],
            ] as [string, boolean, boolean, boolean, boolean][]).map(([capability, ...values]) => <tr key={capability}>
              <td>{capability}</td>
              {values.map((value, index) => <td key={index}>{value ? <span className="adm-ok-text">Yes</span> : <span className="adm-muted">No</span>}</td>)}
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  </>;
}
