import { useMemo, useState } from "react";
import { slotCount, type Availability, type Slot } from "@/lib/booking/model";
import { bookingDay, bookingDayKey, bookingHour, bookingShortDay, bookingTime } from "./format";

type Props = {
  slots: Slot[]; zone: string; localZone: string; busy: boolean;
  nearby: number | null; heldNumber?: number | null; onChoose: (number: number) => void;
};

const labels: Record<Availability, string> = { available: "Available", held: "On hold", booked: "Booked", past: "Past" };

const periods = [
  { value: "all", label: "Any time" },
  { value: "night", label: "Night · 00–06" },
  { value: "morning", label: "Morning · 06–12" },
  { value: "afternoon", label: "Afternoon · 12–18" },
  { value: "evening", label: "Evening · 18–24" },
] as const;

const periodNames = ["night", "morning", "afternoon", "evening"];

const availabilityOptions: { value: Availability | "all"; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "all", label: "All slots" },
  { value: "held", label: "On hold" },
  { value: "booked", label: "Booked" },
  { value: "past", label: "Past" },
];

const pad = (number: number) => String(number).padStart(3, "0");

export function SlotPicker({ slots, zone, localZone, busy, nearby, heldNumber, onChoose }: Props) {
  const [period, setPeriod] = useState<string>("all");
  const [availability, setAvailability] = useState<Availability | "all">("available");
  const local = localZone || zone;
  const dayLabels = useMemo(() => bookingDay(local), [local]);
  const shortDayLabels = useMemo(() => bookingShortDay(local), [local]);
  const dayKeys = useMemo(() => bookingDayKey(local), [local]);
  const eventDayKeys = useMemo(() => bookingDayKey(zone), [zone]);
  const eventShortDays = useMemo(() => bookingShortDay(zone), [zone]);
  const hours = useMemo(() => bookingHour(local), [local]);
  const localTimes = useMemo(() => bookingTime(local), [local]);
  const eventTimes = useMemo(() => bookingTime(zone), [zone]);

  const filtered = slots.filter(slot => {
    if (availability !== "all" && slot.availability !== availability) return false;
    if (period === "all") return true;
    const hour = Number(hours.format(new Date(slot.startsAt)));
    return period === periodNames[Math.floor(hour / 6)];
  });

  const groups = useMemo(() => {
    const days = new Map<string, {
      key: string; label: string; total: number;
      hours: Map<string, { hour: string; slots: Slot[] }>;
    }>();
    for (const slot of filtered) {
      const at = new Date(slot.startsAt);
      const dayKey = dayKeys.format(at);
      let day = days.get(dayKey);
      if (!day) {
        day = { key: dayKey, label: dayLabels.format(at), total: 0, hours: new Map() };
        days.set(dayKey, day);
      }
      const hourKey = hours.format(at);
      let hour = day.hours.get(hourKey);
      if (!hour) {
        hour = { hour: hourKey, slots: [] };
        day.hours.set(hourKey, hour);
      }
      hour.slots.push(slot);
      day.total++;
    }
    return [...days.values()].map(day => ({ ...day, hours: [...day.hours.values()] }));
  }, [filtered, dayKeys, dayLabels, hours]);

  const available = slots.filter(slot => slot.availability === "available");
  const remaining = available.length;
  const suggestions = nearby === null ? [] : available.filter(slot => slot.number !== nearby)
    .sort((a, b) => Math.abs(a.number - nearby) - Math.abs(b.number - nearby)).slice(0, 3);

  const describe = (slot: Slot) => {
    const at = new Date(slot.startsAt);
    const isHeld = heldNumber === slot.number;
    const eventTime = eventTimes.format(at);
    const eventDay = eventDayKeys.format(at) === dayKeys.format(at) ? "" : ` on ${eventShortDays.format(at)}`;
    return `Interview ${slot.number}, ${dayLabels.format(at)} at ${localTimes.format(at)} local time, event time ${eventTime}${eventDay}, ${isHeld ? "your current hold" : labels[slot.availability]}`;
  };

  function choice(slot: Slot, context: "timetable" | "nearby" = "timetable") {
    const at = new Date(slot.startsAt);
    const isHeld = heldNumber === slot.number;
    const crossDay = eventDayKeys.format(at) !== dayKeys.format(at);
    const flag = isHeld ? "Your hold" : slot.availability !== "available" ? labels[slot.availability] : "";
    const prefix = context === "nearby" ? shortDayLabels.format(at) + " · " : "";
    return <button type="button" key={slot.number} className="book-slot" data-state={isHeld ? "held" : slot.availability}
      disabled={busy || slot.availability !== "available"} aria-label={describe(slot)} onClick={() => onChoose(slot.number)}>
      <span className="book-slot-top">
        <span className="book-slot-time">{prefix}{localTimes.format(at)}</span>
        {flag && <span className="book-slot-flag">{flag}</span>}
      </span>
      <span className="book-slot-event">Event {crossDay ? eventShortDays.format(at) + " " : ""}{eventTimes.format(at)} · #{pad(slot.number)}</span>
    </button>;
  }

  const countLabel = remaining === 0
    ? `All ${slotCount} interviews are taken right now`
    : `${remaining} of ${slotCount} interviews open now`;

  return <section aria-labelledby="choose-time" className="book-panel book-pick-panel">
    <div className="book-pick-head">
      <div>
        <p className="book-kicker">Step 1 · Timetable</p>
        <h2 id="choose-time">Choose your interview time</h2>
      </div>
      <div className="book-count-card">
        <p className="book-count">{countLabel}</p>
        <progress className="book-progress" max={slotCount} value={remaining} aria-label={`${remaining} of ${slotCount} interviews available`} />
      </div>
    </div>
    <p className="book-pick-note">Times are shown in <strong>{local}</strong> with the event time in <strong>{zone}</strong> alongside. Choosing a time holds it for five minutes.</p>

    {nearby !== null && <section className="book-nearby" aria-labelledby="nearby-title">
      <div>
        <p className="book-kicker">Nearby times</p>
        <h3 id="nearby-title">Close times still available</h3>
        <p>{suggestions.length > 0
          ? `Interview ${pad(nearby)} is no longer available. Pick a nearby time — your form entries stay saved on this page.`
          : `Interview ${pad(nearby)} is no longer available and no nearby times are open right now.`}</p>
      </div>
      {suggestions.length > 0 && <div className="book-nearby-list">{suggestions.map(slot => choice(slot, "nearby"))}</div>}
    </section>}

    <div className="book-filters">
      <div className="book-filter">
        <span className="book-filter-label" id="period-label">Time of day <span>· {local}</span></span>
        <div className="book-segmented" role="group" aria-labelledby="period-label">
          {periods.map(option => <button type="button" key={option.value} className="book-seg"
            aria-pressed={period === option.value} onClick={() => setPeriod(option.value)}>{option.label}</button>)}
        </div>
      </div>
      <div className="book-filter">
        <span className="book-filter-label" id="availability-label">Availability</span>
        <div className="book-segmented" role="group" aria-labelledby="availability-label">
          {availabilityOptions.map(option => <button type="button" key={option.value} className="book-seg"
            aria-pressed={availability === option.value} onClick={() => setAvailability(option.value)}>{option.label}</button>)}
        </div>
      </div>
    </div>

    {filtered.length ? <div className="book-timetable">
      {groups.map(day => <section className="book-day" key={day.key} aria-labelledby={`day-${day.key}`}>
        <div className="book-day-head">
          <h3 id={`day-${day.key}`}>{day.label}</h3>
          <span>{day.total} {day.total === 1 ? "time" : "times"} shown</span>
        </div>
        <div className="book-hours">
          {day.hours.map(hour => <div className="book-hour" key={hour.hour}>
            <p className="book-hour-label" aria-hidden="true">{hour.hour}:00</p>
            <div className="book-slot-row" role="list">
              {hour.slots.map(slot => <div role="listitem" key={slot.number}>{choice(slot)}</div>)}
            </div>
          </div>)}
        </div>
      </section>)}
    </div> : <div className="book-empty">
      <p>No interviews match these filters.</p>
      <button type="button" className="book-secondary" onClick={() => { setPeriod("all"); setAvailability("all"); }}>Show all times</button>
    </div>}
  </section>;
}
