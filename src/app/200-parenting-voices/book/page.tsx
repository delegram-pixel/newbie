import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { OpeningCountdown } from "@/components/booking/OpeningCountdown";
import { recordAttemptHref } from "@/content/newbie-record-attempt";
import { formatEventMoment } from "@/lib/booking/event-format";
import { bookingPath, eventTitle, slotCount } from "@/lib/booking/model";
import { readPublicEvent } from "@/lib/booking/public-event";
import { publicSlots, readSchedule } from "@/lib/booking/schedule";
import { drainAfterResponse } from "@/lib/booking/drain";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reserve your six minutes · 200 Parenting Voices · The Newbie Parent" };

export default async function BookingPage() {
  drainAfterResponse();
  const [schedule, event] = await Promise.all([
    readSchedule().catch(() => null),
    readPublicEvent(),
  ]);
  const open = schedule?.event ? schedule.slots : [];
  const available = open.filter(slot => slot.availability === "available").length;
  const booked = open.filter(slot => slot.availability === "booked").length;
  const held = open.filter(slot => slot.availability === "held").length;
  const remaining = Math.max(0, slotCount - booked - held);
  const countdown = schedule && !schedule.event && schedule.opensAt;

  const registration = event?.registration ?? "not_open";
  const eventWhen = event?.startsAt ? formatEventMoment(event.startsAt, event.timeZone) : null;
  const registrationOpens = event?.opensAt ? formatEventMoment(event.opensAt, event.timeZone) : null;
  const closedItems = [
    event?.startsAt ? null : "The date of 200 Parenting Voices",
    event?.timeZone ? null : "The event time zone",
    event?.format ? null : "The interview format",
    event?.timingRules ? null : "The timing rules",
  ].filter((item): item is string => item !== null);
  const closedKicker = registration === "closed"
    ? "Registration closed"
    : registration === "scheduled"
      ? "Registration opens soon"
      : "Registration not open yet";
  const closedHeading = registration === "closed"
    ? "Registration has closed"
    : registration === "scheduled"
      ? "Registration opens soon"
      : "Registration has not opened";
  const closedLede = registration === "closed"
    ? `Registration for 200 Parenting Voices has closed.${eventWhen ? ` The event starts ${eventWhen}.` : ""} If you already have a booking, use the confirmation email to manage it.`
    : registration === "scheduled" && registrationOpens
      ? `Registration opens on ${registrationOpens}. All ${slotCount} rehearsal slots will be published here and locked at that point.`
      : closedItems.length > 0
        ? "We are still confirming the details that make the schedule safe and accurate. Booking opens once these are agreed:"
        : "The schedule is ready. Registration has not opened yet — all 200 slots will be published here and locked as soon as booking opens.";

  return <>
    <section className="book-hero" aria-labelledby="booking-title">
      <div className="book-hero-copy">
        <p className="book-kicker">{eventTitle}</p>
        <h1 id="booking-title">Reserve your six minutes</h1>
        <p className="book-lede">200 interviews in 24 hours. Take part in a six-minute conversation with The Newbie Parent — choose a time, hold it while you add your details, and confirm by email.</p>
        <ul className="book-hero-points" role="list">
          <li><strong>6 min</strong><span>interview</span></li>
          <li><strong>{slotCount}</strong><span>rehearsal slots</span></li>
          <li><strong>24 hrs</strong><span>across the day</span></li>
        </ul>
        {schedule?.event && <>
          <p className="book-remaining" role="status" aria-live="polite">
            <strong>{remaining} of {slotCount}</strong> slots remaining
            <span>{available} available now{held ? ` · ${held} on hold` : ""}</span>
          </p>
          <div className="book-actions">
            <a className="book-primary" href="#choose-time">Reserve my slot</a>
          </div>
        </>}
        {countdown && <OpeningCountdown opensAt={countdown} timeZone="UTC" />}
      </div>
      <figure className="book-hero-art">
        <Image src="/newbie/community.webp" alt="Parents and babies sitting together in a circle at a community group" width={1216} height={896} priority sizes="(min-width: 56rem) 38vw, 100vw" />
      </figure>
    </section>
    {schedule?.event ? <BookingFlow initial={{ ...schedule, slots: publicSlots(schedule.slots) }} /> :
      <section className="book-closed" aria-labelledby="booking-closed-title">
        <p className="book-kicker">{schedule ? closedKicker : "Schedule unavailable"}</p>
        <h2 id="booking-closed-title">{schedule ? closedHeading : "The schedule is temporarily unavailable"}</h2>
        {schedule ? <>
          <p className="book-closed-lede">{closedLede}</p>
          {registration !== "closed" && registration !== "scheduled" && closedItems.length > 0 && (
            <ul className="book-closed-list" role="list">
              {closedItems.map(item => <li key={item}>{item}</li>)}
            </ul>
          )}
          {eventWhen && registration !== "closed" && (
            <p>The event is confirmed for <strong>{eventWhen}</strong>.</p>
          )}
          <p>All {slotCount} rehearsal slots are published here and locked when booking opens. Each interview lasts six minutes with a one-minute transition, and the schedule leaves a 40-minute buffer across the day.</p>
          <div className="book-actions">
            <Link className="book-primary" href={recordAttemptHref}>Back to the campaign</Link>
            <a className="book-secondary book-secondary--quiet" href={recordAttemptHref + "#volunteer"}>Volunteer for 200 Parenting Voices</a>
          </div>
        </> : <>
          <p className="book-closed-lede">We could not load the booking schedule just now. Please try again in a moment, or head back to the campaign page for project updates.</p>
          <div className="book-actions">
            <a className="book-primary" href={bookingPath}>Try again</a>
            <Link className="book-secondary book-secondary--quiet" href={recordAttemptHref}>Back to the campaign</Link>
          </div>
        </>}
      </section>}
  </>;
}
