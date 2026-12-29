import type { Metadata } from "next";
import Link from "next/link";
import { pageActor } from "@/lib/admin/page-guard";
import { canAny, type Permission } from "@/lib/admin/roles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Guide · Admin · Official World Record Attempt", robots: { index: false } };

type Section = { href: string; title: string; description: string; permission?: Permission | Permission[] };

const sections: Section[] = [
  {
    href: "/admin/", title: "Dashboard",
    description: "Your at-a-glance summary: how many of the 200 slots are booked, available or on hold, plus attendance, check-ins, interviews completed, no-shows and cancellations. Also shows bookings per day and participants by country.",
    permission: "view_dashboard",
  },
  {
    href: "/admin/participants/", title: "Participants",
    description: "The list of every booking. Search or filter, open a person to edit their details, move them to another slot, cancel or restore a booking, block an email, add a phone or in-person booking, or select several people to message.",
    permission: "manage_participants",
  },
  {
    href: "/admin/schedule/", title: "Schedule",
    description: "All 200 six-minute slots in order, colour-coded by status. Filter by status, open a slot to see who is booked, block a slot for a break or technical issue, unblock it, or export the schedule as a spreadsheet.",
    permission: "manage_schedule",
  },
  {
    href: "/admin/control/", title: "Control room",
    description: "The live event-day console. See the current interview and its countdown timer, who is up next and who is due to arrive. Check people in, start and end interviews, mark no-shows and undo mistakes.",
    permission: "run_control_room",
  },
  {
    href: "/admin/evidence/", title: "Evidence",
    description: "The official timing record for the record attempt. Compare scheduled and actual times, see duration and drift, collect witness sign-offs, append amendments, and export CSV files or a printable report.",
    permission: ["export_evidence", "witness_signoff"],
  },
  {
    href: "/admin/messages/", title: "Messages",
    description: "The email outbox. See which reminders and custom emails are queued or sent, filter by reference or search, and check delivery attempts. New messages are sent from the Participants page.",
    permission: "send_messages",
  },
  {
    href: "/admin/settings/", title: "Settings",
    description: "Set up and publish the schedule: event start time, time zone, interview format, timing rules and optional registration open/close times. Open, close or reopen registration here.",
    permission: "manage_schedule",
  },
  {
    href: "/admin/users/", title: "Users",
    description: "Staff admin accounts. Create accounts with a role and temporary password, change roles, enable or disable accounts, and see who has set up two-factor authentication.",
    permission: "manage_users",
  },
  {
    href: "/admin/audit/", title: "Audit",
    description: "A log of the most recent 100 staff actions: who did what, to which participant or slot, and when. Open an entry to see the before and after values.",
    permission: "manage_users",
  },
];

const steps: [string, string][] = [
  ["Set up the schedule", "Go to Settings and enter the event start time, time zone, interview format and timing rules. Save, then publish the schedule."],
  ["Open registration", "Still in Settings, open registration when you are ready for the public to book. The schedule locks once registration opens."],
  ["Watch bookings arrive", "Use the Dashboard for totals and charts, and Participants to manage individual people."],
  ["Send messages", "In Participants, tick the checkbox next to one or more people and choose Message selected to queue a reminder or custom email."],
  ["Run the day from the Control room", "Check people in as they arrive, start each interview, end it when the six minutes are up, and mark anyone who does not arrive as a no-show."],
  ["Collect evidence", "Use Evidence to review timings, collect witness sign-offs, and export the files or printable report needed for adjudicators."],
];

const glossary: [string, string][] = [
  ["Slot", "One six-minute interview time. There are 200 slots, numbered 1–200 in interview order."],
  ["Booking reference", "The NP-… code that identifies a participant's booking."],
  ["Status", "Where a booking is in its journey: Booked, Checked in, In progress, Completed, No-show or Cancelled."],
  ["On hold", "A visitor is partway through booking that slot. The hold expires automatically after a few minutes."],
  ["Attendance confirmed", "The participant used the link in their booking email to say they can attend."],
  ["Registration", "Whether the public can book slots. Opening registration locks the schedule."],
  ["Locked schedule", "Registration has opened, so the event start, time zone, format and timing rules can no longer be changed."],
  ["Witness sign-off", "A witness confirms that an interview's timing record is accurate. It is part of the evidence pack."],
  ["Amendment", "A correction added to the evidence log. The original record is never deleted."],
  ["Evidence log", "The permanent record of interview timestamps and staff actions, used as proof for the record attempt."],
  ["Two-factor authentication (2FA)", "An extra six-digit code from an authenticator app that staff enter at sign-in, on top of their password."],
  ["Role", "What a staff account is allowed to see and do: Super admin, Admin, Host / Floor manager or Witness (read-only)."],
];

const tasks: [string, string][] = [
  ["Find someone's booking", "Open Participants and search by name, email or the NP-… booking reference."],
  ["Move someone to another time", "In Participants, open their name and choose Move slot. The original slot reopens immediately."],
  ["Send an email to participants", "In Participants, tick the box next to one or more people, then choose Message selected."],
  ["Make a slot unavailable", "Open Schedule, click the slot, then choose Block this slot. You can unblock it later."],
  ["Undo a mistake on the day", "In the Control room, find the person under Recent actions and use the matching Undo button."],
  ["Change the event start time", "Settings, before registration opens. Once registration has opened the schedule is locked."],
];

export default async function AdminGuidePage() {
  const actor = await pageActor();
  return <>
    <div className="adm-page-head">
      <div>
        <p className="adm-kicker">Official World Record Attempt</p>
        <h1>Guide</h1>
        <p className="adm-lede">A plain-English guide to the admin panel. Use this page whenever you are unsure what a section or word means.</p>
      </div>
    </div>

    <section className="adm-card" aria-labelledby="guide-flow">
      <div className="adm-panel-head">
        <h2 id="guide-flow">How the event works, step by step</h2>
      </div>
      <ol className="adm-guide-steps">
        {steps.map(([title, text]) => <li key={title}>
          <strong>{title}</strong>
          <span>{text}</span>
        </li>)}
      </ol>
    </section>

    <section className="adm-card" aria-labelledby="guide-pages">
      <div className="adm-panel-head">
        <h2 id="guide-pages">What each page does</h2>
      </div>
      <div className="adm-guide-grid">
        {sections.map(section => {
          const allowed = !section.permission || canAny(actor.role, Array.isArray(section.permission) ? section.permission : [section.permission]);
          return <article key={section.href} className="adm-guide-card">
            <h3>{section.title}</h3>
            <p>{section.description}</p>
            {allowed
              ? <Link className="adm-btn adm-btn--ghost adm-btn--small" href={section.href}>Open {section.title}</Link>
              : <span className="adm-muted">Not available for your role</span>}
          </article>;
        })}
      </div>
    </section>

    <section className="adm-card" aria-labelledby="guide-words">
      <div className="adm-panel-head">
        <h2 id="guide-words">Key words explained</h2>
      </div>
      <dl className="adm-glossary">
        {glossary.map(([term, meaning]) => <div key={term}>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>)}
      </dl>
    </section>

    <section className="adm-card" aria-labelledby="guide-tasks">
      <div className="adm-panel-head">
        <h2 id="guide-tasks">Common tasks</h2>
      </div>
      <dl className="adm-glossary">
        {tasks.map(([task, how]) => <div key={task}>
          <dt>{task}</dt>
          <dd>{how}</dd>
        </div>)}
      </dl>
    </section>

    <p className="adm-hint" style={{ marginTop: ".8rem" }}>
      Tip: look for the <strong>?</strong> icon next to labels and buttons on any page — it explains what that setting or action does.
    </p>
  </>;
}
