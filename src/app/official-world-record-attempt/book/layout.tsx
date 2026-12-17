import Image from "next/image";
import { recordAttemptHref } from "@/content/newbie-record-attempt";
import { wordmark } from "@/lib/booking/model";
import "./booking.css";

export default function BookingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="booking">
    <header className="book-header">
      {/* Document navigation boots the campaign's captured motion renderer. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="book-brand"><Image src={wordmark} alt="The Newbie Parent" width={112} height={80} unoptimized priority /></a>
      <a href={recordAttemptHref} className="book-back"><span aria-hidden="true">←</span> Back to campaign</a>
    </header>
    <main className="book-main">{children}</main>
  </div>;
}
