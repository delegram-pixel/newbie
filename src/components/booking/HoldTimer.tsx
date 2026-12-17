import { useEffect, useState } from "react";
import type { Hold } from "@/lib/booking/model";

export function HoldTimer({ hold, onExpiry }: { hold: Hold; onExpiry: () => void }) {
  const duration = Date.parse(hold.expiresAt) - Date.parse(hold.serverNow);
  const total = Math.max(1, Math.ceil(duration / 1000));
  const [remaining, setRemaining] = useState(Math.max(0, Math.ceil(duration / 1000)));
  useEffect(() => {
    const end = Date.now() + duration;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) onExpiry();
    };
    const timer = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [duration, onExpiry]);
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");
  return <div className="book-clock" data-urgent={remaining <= 60 ? "true" : undefined}>
    <div className="book-clock-copy">
      <span>{remaining <= 60 ? "Hold ending soon" : "Hold ends in"}</span>
      <strong role="timer" aria-label={`${minutes} minutes ${remaining % 60} seconds left on your hold`}>{minutes}:{seconds}</strong>
    </div>
    <progress className="book-clock-meter" max={total} value={remaining} aria-hidden="true" />
  </div>;
}
