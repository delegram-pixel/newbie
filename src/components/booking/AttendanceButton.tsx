"use client";

import { useState } from "react";
import { bookingRequest } from "./client";

export function AttendanceButton({ reference, confirmed = false }: { reference?: string; confirmed?: boolean }) {
  const [done, setDone] = useState(confirmed);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function attend() {
    setBusy(true);
    setMessage("");
    try {
      const params = new URLSearchParams(window.location.hash.slice(1));
      await bookingRequest("attendance/", { reference: reference || params.get("ref"), token: params.get("token") });
      setDone(true);
      setMessage("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="book-attendance-action">
    {done ? <p role="status" className="book-confirmed-note">Your attendance is confirmed.</p> :
      <button type="button" className="book-primary" disabled={busy} onClick={attend}>{busy ? "Confirming…" : "Confirm my attendance"}</button>}
    {message && <p role="alert" className="book-field-error">{message}</p>}
  </div>;
}
