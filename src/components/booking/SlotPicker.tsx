import { useMemo, useState } from "react";
import { dateFormatter, slotCount, type Availability, type Slot } from "@/lib/booking/model";

type Props = {
  slots: Slot[]; zone: string; localZone: string; busy: boolean;
  nearby: number | null; onChoose: (number: number) => void;
};

const labels: Record<Availability, string> = { available: "Available", held: "On hold", booked: "Booked", past: "Past" };
const pageSize = 12;

export function SlotPicker({ slots, zone, localZone, busy, nearby, onChoose }: Props) {
  const [period, setPeriod] = useState("all");
  const [availability, setAvailability] = useState("available");
  const [page, setPage] = useState(0);
  const local = useMemo(() => dateFormatter(localZone || zone), [localZone, zone]);
  const event = useMemo(() => dateFormatter(zone), [zone]);
  const hours = useMemo(() => new Intl.DateTimeFormat("en-GB", { timeZone: localZone || zone, hour: "2-digit", hourCycle: "h23" }), [localZone, zone]);
  const filtered = slots.filter(slot => {
    if (availability !== "all" && slot.availability !== availability) return false;
    if (period === "all") return true;
    const hour = Number(hours.format(new Date(slot.startsAt)));
    return period === ["night", "morning", "afternoon", "evening"][Math.floor(hour / 6)];
  });
  const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const shownPage = Math.min(page, lastPage);
  const available = slots.filter(slot => slot.availability === "available");
  const suggestions = nearby === null ? [] : available.filter(slot => slot.number !== nearby)
    .sort((a, b) => Math.abs(a.number - nearby) - Math.abs(b.number - nearby)).slice(0, 3);
  function choice(slot: Slot) {
    const at = new Date(slot.startsAt);
    return <button type="button" key={slot.number} className="book-slot" disabled={busy || slot.availability !== "available"}
      aria-label={`Interview ${slot.number}, ${local.format(at)} local, ${event.format(at)} event time, ${labels[slot.availability]}`}
      onClick={() => onChoose(slot.number)}>
      <span className="book-slot-top"><span>Interview {String(slot.number).padStart(3, "0")}</span><span>{labels[slot.availability]}</span></span>
      <span className="book-slot-time">{local.format(at)}</span>
      <span className="book-slot-event">Event · {event.format(at)}</span>
    </button>;
  }
  return <section aria-labelledby="choose-time" className="book-panel">
    <div className="book-section-head"><h2 id="choose-time">Choose your interview time</h2>
      <p className="book-count">{available.length} of {slotCount} available</p></div>
    <p>Times are shown in {localZone || zone} and the event time zone, {zone}. Choosing a time holds it for five minutes.</p>
    {suggestions.length > 0 && <section className="bk:my-6" aria-label="Nearby available times">
      <h3>Nearby available times</h3><div className="book-grid">{suggestions.map(choice)}</div>
    </section>}
    <div className="book-filters">
      <label>Time of day (local)<select value={period} onChange={e => { setPeriod(e.target.value); setPage(0); }}>
        <option value="all">Any time</option><option value="night">Night · 00–06</option><option value="morning">Morning · 06–12</option>
        <option value="afternoon">Afternoon · 12–18</option><option value="evening">Evening · 18–24</option>
      </select></label>
      <label>Availability<select value={availability} onChange={e => { setAvailability(e.target.value); setPage(0); }}>
        <option value="all">All slots</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
    {filtered.length ? <div className="book-grid">{filtered.slice(shownPage * pageSize, (shownPage + 1) * pageSize).map(choice)}</div> :
      <p className="book-note">No interviews match these filters. Choose another time of day or availability.</p>}
    {lastPage > 0 && <nav aria-label="Interview times" className="book-pages">
      <button className="book-secondary" disabled={shownPage === 0} onClick={() => setPage(shownPage - 1)}>Previous</button>
      <span aria-live="polite">Page {shownPage + 1} of {lastPage + 1}</span>
      <button className="book-secondary" disabled={shownPage === lastPage} onClick={() => setPage(shownPage + 1)}>Next</button>
    </nav>}
  </section>;
}
