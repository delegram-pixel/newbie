import { publicSlots, readSchedule } from "./schedule";

type Listener = { send: (message: string) => void; close: () => void };
const listeners = new Set<Listener>();
let polling = false;
let last = "";
let lastHeartbeat = 0;

// All connected browsers on this server share one Postgres read per second.
// Other server instances observe the same committed rows, including expiry.
async function poll() {
  if (polling) return;
  polling = true;
  try {
    while (listeners.size) {
      const payload = JSON.stringify(publicSlots((await readSchedule()).slots));
      if (payload !== last) {
        last = payload;
        for (const listener of listeners) listener.send("data: " + payload + "\n\n");
      } else if (Date.now() - lastHeartbeat > 15_000) {
        for (const listener of listeners) listener.send(": heartbeat\n\n");
        lastHeartbeat = Date.now();
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  } catch {
    for (const listener of [...listeners]) listener.close();
  } finally {
    polling = false;
    last = "";
  }
}

export function availabilityStream(signal: AbortSignal) {
  let unsubscribe: () => void = () => {};
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      const listener: Listener = {
        send: message => controller.enqueue(encoder.encode(message)),
        close: () => { unsubscribe(); controller.close(); },
      };
      unsubscribe = () => { listeners.delete(listener); signal.removeEventListener("abort", listener.close); };
      if (signal.aborted) { controller.close(); return; }
      listeners.add(listener);
      signal.addEventListener("abort", listener.close, { once: true });
      listener.send("retry: 2000\n\n");
      if (last) listener.send("data: " + last + "\n\n");
      void poll();
    },
    cancel() { unsubscribe(); },
  });
}
