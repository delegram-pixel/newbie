import { availabilityStream } from "@/lib/booking/availability-stream";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return new Response(availabilityStream(request.signal), { headers: {
    "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no",
    "Content-Encoding": "identity",
  } });
}
