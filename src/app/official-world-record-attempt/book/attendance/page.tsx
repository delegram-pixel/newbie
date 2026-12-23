import { AttendanceButton } from "@/components/booking/AttendanceButton";
import { eventTitle } from "@/lib/booking/model";

export const metadata = { title: "Confirm attendance · Official World Record Attempt", robots: { index: false } };

export default function AttendancePage() {
  return <section className="book-panel book-attendance">
    <p className="book-kicker">{eventTitle}</p>
    <h1>Confirm attendance</h1>
    <p className="book-lede">Let the event team know you will attend your booked interview.</p>
    <p className="book-attendance-note">This page uses the personal link from your confirmation email. Confirming here helps the event team plan the running order.</p>
    <AttendanceButton />
  </section>;
}
