import { AttendanceButton } from "@/components/booking/AttendanceButton";
import { eventTitle } from "@/lib/booking/model";

export const metadata = { title: "Confirm attendance · Official World Record Attempt", robots: { index: false } };

export default function AttendancePage() {
  return <section className="book-intro">
    <p className="book-kicker">{eventTitle}</p><h1>Confirm attendance</h1>
    <p className="book-lede">Let the event team know you will attend your booked interview.</p>
    <AttendanceButton />
  </section>;
}
