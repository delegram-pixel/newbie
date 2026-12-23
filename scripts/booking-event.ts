import { parseArgs } from "node:util";
import { database } from "../src/lib/booking/db";
import { eventId } from "../src/lib/booking/model";

async function main() {
  const { values } = parseArgs({ options: {
    open: { type: "boolean" }, "opens-at": { type: "string" }, start: { type: "string" }, zone: { type: "string" },
    format: { type: "string" }, rules: { type: "string" },
  } });
  const db = database();
  if (!values.open) {
    const event = await db.bookingEvent.findUniqueOrThrow({ where: { id: eventId }, include: { _count: { select: { slots: true } } } });
    console.log({ registration: event.openedAt ? "open" : event.opensAt ? "scheduled" : "closed", opensAt: event.opensAt, slots: event._count.slots, start: event.startsAt, zone: event.timeZone, format: event.format, rules: event.timingRules });
    return;
  }
  const { start, zone, format, rules } = values;
  if (!start || !/(Z|[+-]\d\d:\d\d)$/i.test(start) || !zone || !format?.trim() || !rules?.trim()) {
    throw new Error("Supply --start with a UTC offset, --zone with an IANA zone, --format and --rules with the confirmed six-minute interview and one-minute transition rules.");
  }
  const instant = new Date(start);
  if (!Number.isFinite(instant.getTime()) || instant <= new Date()) throw new Error("The confirmed start must be in the future.");
  new Intl.DateTimeFormat("en", { timeZone: zone });
  if (values["opens-at"]) {
    const opensAt = new Date(values["opens-at"]);
    if (!Number.isFinite(opensAt.getTime()) || opensAt <= new Date() || opensAt >= instant) throw new Error("--opens-at must be a future instant before the event start.");
    const scheduled = await db.$executeRaw`UPDATE "BookingEvent" SET "opensAt" = ${opensAt}
      WHERE id = ${eventId} AND "openedAt" IS NULL`;
    if (!scheduled) throw new Error("This event is already open and its schedule is locked.");
    console.log("Registration is scheduled for " + opensAt.toISOString() + ". Set --start, --zone, --format and --rules to publish the full schedule and lock it.");
    return;
  }
  const changed = await db.$executeRaw`UPDATE "BookingEvent" SET "startsAt" = ${instant}, "timeZone" = ${zone},
    format = ${format.trim()}, "timingRules" = ${rules.trim()}, "openedAt" = coalesce("openedAt", clock_timestamp())
    WHERE id = ${eventId} AND "openedAt" IS NULL`;
  if (!changed) throw new Error("This event is already open and its schedule is locked.");
  console.log("Registration is open. Its 200-slot schedule is locked.");
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(async () => {
  if (process.env.DATABASE_URL) await database().$disconnect();
});
