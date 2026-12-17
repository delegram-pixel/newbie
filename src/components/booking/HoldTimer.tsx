import { useEffect, useState } from "react";
import type { Hold } from "@/lib/booking/model";

export function HoldTimer({ hold, onExpiry }: { hold: Hold; onExpiry: () => void }) {
  const duration = Date.parse(hold.expiresAt) - Date.parse(hold.serverNow);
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
  return <p className="book-clock">Time left on your hold <strong role="timer">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</strong></p>;
}
