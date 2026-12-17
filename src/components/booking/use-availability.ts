import { useEffect, useState } from "react";
import type { Slot } from "@/lib/booking/model";
import { bookingRequest } from "./client";

export function useAvailability(initial: Slot[], active: boolean) {
  const [slots, setSlots] = useState(initial);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let fetching = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const refresh = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const next = await bookingRequest<Slot[]>("availability/");
        if (!cancelled && timer) { setSlots(next); setStale(false); }
      } catch { if (!cancelled) setStale(true); }
      finally { fetching = false; }
    };
    function startPolling() {
      if (!timer) { timer = setInterval(refresh, 1500); void refresh(); }
    }
    const stream = typeof EventSource === "function" ? new EventSource("/api/booking/stream/") : null;
    if (stream) {
      stream.onmessage = event => {
        if (cancelled) return;
        try {
          setSlots(JSON.parse(event.data) as Slot[]);
          setStale(false);
          clearInterval(timer);
          timer = undefined;
        } catch { startPolling(); }
      };
      stream.onerror = startPolling;
    }
    // Also covers proxies that buffer event streams without reporting an error.
    startPolling();
    return () => { cancelled = true; stream?.close(); clearInterval(timer); };
  }, [active]);
  return { slots, stale };
}
