import { handle } from "@/lib/booking/http";
import { readSchedule } from "@/lib/booking/schedule";

export async function GET() {
  return handle(async () => (await readSchedule()).slots);
}
