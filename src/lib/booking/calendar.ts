import { calendarInstant, eventTitle, wordmark, type Confirmation } from "./model";

const escapeText = (value: string) => value.replaceAll("\\", "\\\\").replace(/\r\n|\r|\n/g, "\\n").replaceAll(";", "\\;").replaceAll(",", "\\,");

function foldLine(value: string) {
  const parts: string[] = [];
  let line = "";
  let bytes = 0;
  for (const char of value) {
    const width = Buffer.byteLength(char);
    if (bytes + width > 75) {
      parts.push(line);
      line = " ";
      bytes = 1;
    }
    line += char;
    bytes += width;
  }
  return [...parts, line].join("\r\n");
}

export function calendarFile(booking: Confirmation, origin: string) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//The Newbie Parent CIC//Official World Record Attempt//EN",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    "UID:" + booking.reference + "@" + new URL(origin).hostname, "DTSTAMP:" + calendarInstant(booking.bookedAt),
    "DTSTART:" + calendarInstant(booking.startsAt), "DTEND:" + calendarInstant(booking.endsAt),
    "SUMMARY:" + eventTitle, "LOCATION:" + escapeText(booking.format),
    "DESCRIPTION:The Newbie Parent CIC · Interview booking " + booking.reference,
    "IMAGE;VALUE=URI;FMTTYPE=image/webp:" + new URL(wordmark, origin).href,
    "STATUS:CONFIRMED", "END:VEVENT", "END:VCALENDAR",
  ].map(foldLine).join("\r\n") + "\r\n";
}
