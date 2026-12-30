import { handle } from "@/lib/booking/http";
import { publicSlots, readSchedule } from "@/lib/booking/schedule";

export async function GET() {
  return handle(async () => publicSlots((await readSchedule()).slots));
}
