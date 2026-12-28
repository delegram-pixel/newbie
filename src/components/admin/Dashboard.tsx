"use client";

import Link from "next/link";
import { useMemo } from "react";
import { localTime, viewPath } from "./client";
import { ErrorNote, Notice } from "./feedback";
import { useAdminView } from "./use-admin-data";
import type { AdminPageProps } from "./types";
import type { DashboardView } from "@/lib/admin/types";
import { HelpTip } from "./HelpTip";

const emptyDashboard: DashboardView = {
  registration: "closed", opensAt: null, closesAt: null, note: "", timeZone: "UTC",
  counts: { slots: 200, booked: 0, available: 200, held: 0, checkedIn: 0, inProgress: 0, completed: 0, noShow: 0, cancelled: 0, attendanceConfirmed: 0 },
  trend: [], countries: [], alerts: [],
};

function TrendChart({ data, timeZone }: { data: { day: string; count: number }[]; timeZone: string }) {
  const points = useMemo(() => {
    if (!data.length) return [];
    const start = Date.parse(data[0].day + "T00:00:00Z");
    const end = Date.parse(data[data.length - 1].day + "T00:00:00Z");
    const dayMs = 86_400_000;
    const total = Math.max(1, Math.round((end - start) / dayMs) + 1);
    const counts = new Map(data.map(item => [item.day, item.count]));
    const days: { day: string; count: number }[] = [];
    for (let index = 0; index < total; index++) {
      const day = new Date(start + index * dayMs).toISOString().slice(0, 10);
      days.push({ day, count: counts.get(day) ?? 0 });
    }
    return days;
  }, [data]);
  const max = Math.max(1, ...points.map(point => point.count));
  const width = 620, height = 170, left = 34, right = 10, top = 14, bottom = 28;
  const plotW = width - left - right, plotH = height - top - bottom;
  const band = points.length ? plotW / points.length : plotW;
  const barW = Math.min(24, Math.max(4, band - 6));
  const ticks = [0, Math.round(max / 2), max].filter((value, index, list) => list.indexOf(value) === index);
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const fmt = (day: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(day + "T12:00:00Z"));
  return <div className="adm-trend">
    <svg className="adm-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bookings per day">
      {ticks.map(tick => {
        const y = top + plotH - (tick / max) * plotH;
        return <g key={tick}>
          <line className="adm-chart-grid" x1={left} x2={width - right} y1={y} y2={y} />
          <text className="adm-chart-axis" x={left - 6} y={y + 3} textAnchor="end">{tick}</text>
        </g>;
      })}
      {points.map((point, index) => {
        const x = left + index * band + (band - barW) / 2;
        const barH = (point.count / max) * plotH;
        const y = top + plotH - barH;
        const baseY = top + plotH;
        const r = Math.min(4, barW / 2, barH);
        const path = barH <= 0
          ? ""
          : `M ${x} ${baseY} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} L ${x + barW - r} ${y} Q ${x + barW} ${y} ${x + barW} ${y + r} L ${x + barW} ${baseY} Z`;
        const tip = `${fmt(point.day)}: ${point.count} booking${point.count === 1 ? "" : "s"}`;
        return <g key={point.day}>
          {path && <g><title>{tip}</title><path className="adm-chart-bar" d={path} /></g>}
          {path && <rect x={x - 2} y={y - 2} width={barW + 4} height={barH + 4} fill="transparent" pointerEvents="all"><title>{tip}</title></rect>}
          {index % labelEvery === 0 && <text className="adm-chart-label" x={x + barW / 2} y={height - 8} textAnchor="middle">{fmt(point.day)}</text>}
        </g>;
      })}
    </svg>
    <p className="adm-hint">Comparing days in {timeZone}. Hover a column for the exact count.</p>
    <details>
      <summary className="adm-link">View as table</summary>
      <div className="adm-table-wrap" style={{ marginTop: ".4rem" }}>
        <table className="adm-table adm-table--compact">
          <thead><tr><th>Day</th><th className="adm-col-num">Bookings</th></tr></thead>
          <tbody>{points.map(point => <tr key={point.day}><td>{point.day}</td><td className="adm-col-num">{point.count}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </div>;
}

export function Dashboard({ initial, error: loadError, actor, permissions }: AdminPageProps<DashboardView>) {
  const { data, error: refreshError, offline, updatedAt, refresh } = useAdminView<DashboardView>(viewPath("dashboard"), initial ?? emptyDashboard, 30_000);
  const { counts, timeZone } = data;
  const error = refreshError || loadError;
  const bookedShare = counts.slots ? Math.round((counts.booked / counts.slots) * 100) : 0;
  const maxCountry = Math.max(1, ...data.countries.map(item => item.count));
  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Dashboard</h1>
        <p className="adm-lede">Live picture of registration, attendance and interview progress. Signed in as {actor.name}.</p>
      </div>
      <div className="adm-head-actions">
        {offline && <span className="adm-badge" data-status="no_show">Offline — showing last data</span>}
        {updatedAt && <span className="adm-muted">Updated {localTime(updatedAt, timeZone)}</span>}
        <button type="button" className="adm-btn adm-btn--ghost adm-btn--small" onClick={() => void refresh()}>Refresh</button>
      </div>
    </div>
    <ErrorNote message={error ?? ""} />
    {data.registration === "open" && <Notice message={data.note} />}
    {data.alerts.length > 0 && <section className="adm-card" aria-label="Alerts">
      <div className="adm-panel-head"><h2>Alerts</h2></div>
      <ul className="adm-alerts">{data.alerts.map(alert => <li key={alert}>{alert}</li>)}</ul>
    </section>}
    <section className="adm-stats adm-stats--dense" aria-label="Booking counts">
      <div className="adm-stat"><span>Slots booked</span><strong>{counts.booked}<small className="adm-muted"> / {counts.slots}</small></strong></div>
      <div className="adm-stat"><span>Available</span><strong>{counts.available}</strong></div>
      <div className="adm-stat"><span>On hold <HelpTip text="A visitor is partway through booking this slot. Holds expire automatically after a few minutes." /></span><strong>{counts.held}</strong></div>
      <div className="adm-stat"><span>Attendance confirmed <HelpTip text="Participants who used the link in their booking email to say they can attend." /></span><strong>{counts.attendanceConfirmed}</strong></div>
      <div className="adm-stat"><span>Checked in <HelpTip text="Participants marked as arrived by the control room on the day." /></span><strong>{counts.checkedIn}</strong></div>
      <div className="adm-stat"><span>In progress <HelpTip text="Interviews that have been started but not yet ended." /></span><strong>{counts.inProgress}</strong></div>
      <div className="adm-stat"><span>Completed</span><strong>{counts.completed}</strong></div>
      <div className="adm-stat"><span>No-shows <HelpTip text="Participants marked as not arrived by the control room." /></span><strong>{counts.noShow}</strong></div>
      <div className="adm-stat"><span>Cancelled</span><strong>{counts.cancelled}</strong></div>
    </section>
    <section className="adm-card" aria-label="Capacity">
      <div className="adm-panel-head">
        <h2>Capacity <HelpTip text="How many of the 200 interview slots are booked. Slots on hold are temporarily reserved by someone partway through booking." /></h2>
        <span className="adm-muted"><strong>{bookedShare}%</strong> of {counts.slots} slots booked</span>
      </div>
      <div className="adm-bar-row">
        <span>Booked</span>
        <span className="adm-bar-track" role="img" aria-label={`${counts.booked} of ${counts.slots} slots booked`}>
          <span className="adm-bar-fill" data-tone={bookedShare >= 90 ? "warn" : undefined} style={{ width: bookedShare + "%" }} />
        </span>
        <span className="adm-col-num">{counts.booked}/{counts.slots}</span>
      </div>
      <p className="adm-hint">Registration: <strong>{data.registration}</strong>.
        {data.opensAt ? ` Opens ${localTime(data.opensAt, timeZone)}.` : ""}
        {data.closesAt ? ` Closes ${localTime(data.closesAt, timeZone)}.` : ""}
        {" "}Time zone: {timeZone}.
      </p>
    </section>
    <div className="adm-split">
      <section className="adm-card" aria-label="Bookings over time">
        <div className="adm-panel-head">
          <h2>Bookings per day</h2>
          <span className="adm-muted">{data.trend.reduce((sum, item) => sum + item.count, 0)} active bookings</span>
        </div>
        {data.trend.length ? <TrendChart data={data.trend} timeZone={timeZone} /> : <p className="adm-empty">No bookings yet.</p>}
      </section>
      <section className="adm-card" aria-label="Participants by country">
        <div className="adm-panel-head"><h2>Participants by country</h2></div>
        {data.countries.length ? <ul className="adm-country-list">
          {data.countries.slice(0, 12).map(item => <li key={item.country}>
            <span>{item.country}</span>
            <span className="adm-col-num">{item.count}</span>
            <span className="adm-country-bar" aria-hidden="true"><span style={{ width: Math.round((item.count / maxCountry) * 100) + "%" }} /></span>
          </li>)}
        </ul> : <p className="adm-empty">No participants yet.</p>}
      </section>
    </div>
    <section className="adm-card" aria-label="Shortcuts">
      <div className="adm-panel-head"><h2>Shortcuts</h2></div>
      <div className="adm-actions-grid">
        {permissions.participants && <Link className="adm-action-card" href="/admin/participants/"><strong>Participants</strong><span>Search, move or cancel bookings; add walk-ins.</span></Link>}
        {permissions.schedule && <Link className="adm-action-card" href="/admin/schedule/"><strong>Schedule</strong><span>200-slot grid; block or inspect slots.</span></Link>}
        {permissions.control && <Link className="adm-action-card" href="/admin/control/"><strong>Control room</strong><span>Run the live day: check-in, start, end, no-show.</span></Link>}
        {permissions.evidence && <Link className="adm-action-card" href="/admin/evidence/"><strong>Evidence</strong><span>Timing record, witness sign-off and exports.</span></Link>}
        {permissions.messages && <Link className="adm-action-card" href="/admin/messages/"><strong>Messages</strong><span>Send reminders or updates to participants.</span></Link>}
        {permissions.settings && <Link className="adm-action-card" href="/admin/settings/"><strong>Settings</strong><span>Publish the schedule and open registration.</span></Link>}
        {permissions.users && <Link className="adm-action-card" href="/admin/users/"><strong>Users</strong><span>Admin accounts, roles and 2FA status.</span></Link>}
        {permissions.audit && <Link className="adm-action-card" href="/admin/audit/"><strong>Audit</strong><span>Every admin action, who and when.</span></Link>}
      </div>
    </section>
  </>;
}
