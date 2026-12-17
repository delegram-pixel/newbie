import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { recordAttemptHref } from "@/content/newbie-record-attempt";
import { bookingPath, eventTitle } from "@/lib/booking/model";
import { readSchedule } from "@/lib/booking/schedule";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reserve my slot · Official World Record Attempt · The Newbie Parent" };

export default async function BookingPage() {
  const schedule = await readSchedule().catch(() => null);
  return <>
    <div className="book-intro"><p className="book-kicker">{eventTitle}</p>
      <h1>Reserve my slot</h1>
      <p className="book-lede">200 interviews in 24 hours. Take part in a six-minute conversation with The Newbie Parent.</p>
    </div>
    {schedule?.event ? <BookingFlow initial={schedule} /> :
      <section className="book-panel book-closed"><h2>{schedule ? "Registration has not opened" : "The schedule is temporarily unavailable"}</h2>
        {schedule ? <>
          <p>Booking will open once the date, event time zone, interview format and timing rules are confirmed.</p>
          <p>Each rehearsal interview has six minutes, followed by a one-minute transition. The schedule leaves 40 minutes of buffer across the day.</p>
          <a className="book-secondary" href={recordAttemptHref + "#volunteer"}>Volunteer for the attempt</a>
        </> : <a className="book-secondary" href={bookingPath}>Try again</a>}
      </section>}
  </>;
}
