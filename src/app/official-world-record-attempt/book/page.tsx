import type { Metadata } from "next";
import Image from "next/image";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { recordAttemptHref } from "@/content/newbie-record-attempt";
import { bookingPath, eventTitle } from "@/lib/booking/model";
import { readSchedule } from "@/lib/booking/schedule";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reserve your six minutes · Official World Record Attempt · The Newbie Parent" };

export default async function BookingPage() {
  const schedule = await readSchedule().catch(() => null);
  return <>
    <section className="book-hero" aria-labelledby="booking-title">
      <div className="book-hero-copy">
        <p className="book-kicker">{eventTitle}</p>
        <h1 id="booking-title">Reserve your six minutes</h1>
        <p className="book-lede">200 interviews in 24 hours. Take part in a six-minute conversation with The Newbie Parent — choose a time, hold it while you add your details, and confirm by email.</p>
        <ul className="book-hero-points" role="list">
          <li><strong>6 min</strong><span>interview</span></li>
          <li><strong>200</strong><span>rehearsal slots</span></li>
          <li><strong>24 hrs</strong><span>across the day</span></li>
        </ul>
      </div>
      <figure className="book-hero-art">
        <Image src="/newbie/community.webp" alt="Parents and babies sitting together in a circle at a community group" width={1216} height={896} priority sizes="(min-width: 56rem) 38vw, 100vw" />
      </figure>
    </section>
    {schedule?.event ? <BookingFlow initial={schedule} /> :
      <section className="book-closed" aria-labelledby="booking-closed-title">
        <p className="book-kicker">{schedule ? "Registration not open yet" : "Schedule unavailable"}</p>
        <h2 id="booking-closed-title">{schedule ? "Registration has not opened" : "The schedule is temporarily unavailable"}</h2>
        {schedule ? <>
          <p className="book-closed-lede">We are still confirming the details that make the schedule safe and accurate. Booking opens once these are agreed:</p>
          <ul className="book-closed-list" role="list">
            <li>The date of the attempt</li>
            <li>The event time zone</li>
            <li>The interview format</li>
            <li>The timing rules</li>
          </ul>
          <p>Once confirmed, all 200 rehearsal slots are published here and locked. Each interview lasts six minutes with a one-minute transition, and the schedule leaves a 40-minute buffer across the day.</p>
          <div className="book-actions">
            <a className="book-primary" href={recordAttemptHref}>Back to the campaign</a>
            <a className="book-secondary book-secondary--quiet" href={recordAttemptHref + "#volunteer"}>Volunteer for the attempt</a>
          </div>
        </> : <>
          <p className="book-closed-lede">We could not load the booking schedule just now. Please try again in a moment, or head back to the campaign page for project updates.</p>
          <div className="book-actions">
            <a className="book-primary" href={bookingPath}>Try again</a>
            <a className="book-secondary book-secondary--quiet" href={recordAttemptHref}>Back to the campaign</a>
          </div>
        </>}
      </section>}
  </>;
}
