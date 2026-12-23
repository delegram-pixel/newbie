import { ManageBooking } from "@/components/booking/ManageBooking";
import { eventTitle } from "@/lib/booking/model";

export const metadata = { title: "Manage my booking · Official World Record Attempt", robots: { index: false } };

export default function ManagePage() {
  return <section className="book-manage-page">
    <p className="book-kicker">{eventTitle}</p>
    <ManageBooking />
  </section>;
}
