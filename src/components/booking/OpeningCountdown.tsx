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
  const [left, setLeft] = useState(() => parts(target));
  useEffect(() => {
    const timer = setInterval(() => setLeft(parts(target)), 1000);
    return () => clearInterval(timer);
  }, [target]);
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
  }).format(new Date(target));
  if (left.done) return null;
  const cells = [
    [left.days, "days"], [left.hours, "hrs"], [left.minutes, "min"], [left.seconds, "sec"],
  ] as const;
  return <div className="book-countdown" role="timer" aria-label={`Registration opens in ${left.days} days ${left.hours} hours ${left.minutes} minutes`}>
    <p className="book-countdown-label">Registration opens <strong>{when}</strong></p>
    <div className="book-countdown-cells" aria-hidden="true">
      {cells.map(([value, label]) => <span key={label}><strong>{String(value).padStart(2, "0")}</strong>{label}</span>)}
    </div>
  </div>;
}
