"use client";

import { useEffect, useState } from "react";

function parts(target: number) {
  const total = Math.max(0, Math.floor((target - Date.now()) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: total <= 0,
  };
}

export function OpeningCountdown({ opensAt, timeZone }: { opensAt: string; timeZone: string }) {
  const target = Date.parse(opensAt);
  // Compute the remaining time after mount so server and client markup match.
  const [left, setLeft] = useState<ReturnType<typeof parts> | null>(null);
  useEffect(() => {
    const tick = () => setLeft(parts(target));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(target));
  if (left?.done) return null;
  const cells = left
    ? [[left.days, "days"], [left.hours, "hrs"], [left.minutes, "min"], [left.seconds, "sec"]] as const
    : [[null, "days"], [null, "hrs"], [null, "min"], [null, "sec"]] as const;
  const label = left
    ? `Registration opens in ${left.days} days ${left.hours} hours ${left.minutes} minutes`
    : "Registration opening countdown";
  return <div className="book-countdown" role="timer" aria-label={label}>
    <p className="book-countdown-label">Registration opens <strong>{when}</strong></p>
    <div className="book-countdown-cells" aria-hidden="true">
      {cells.map(([value, label]) => <span key={label}><strong>{value === null ? "--" : String(value).padStart(2, "0")}</strong>{label}</span>)}
    </div>
  </div>;
}
