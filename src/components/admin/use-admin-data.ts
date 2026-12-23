"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminRequestError, adminRequest } from "./client";

export function useAdminView<T>(path: string, initial: T, intervalMs = 0) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const busy = useRef(false);
  const loadedPath = useRef(path);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const next = await adminRequest<T>(path);
      setData(next);
      setError(null);
      setOffline(false);
      setUpdatedAt(new Date().toISOString());
    } catch (failure) {
      if (failure instanceof AdminRequestError && failure.status === 401) return;
      setOffline(true);
      setError(failure instanceof Error ? failure.message : "Could not refresh.");
    } finally {
      busy.current = false;
    }
  }, [path]);

  useEffect(() => {
    if (loadedPath.current === path) return;
    loadedPath.current = path;
    void refresh();
  }, [path, refresh]);

  useEffect(() => {
    if (!intervalMs) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void refresh();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, refresh]);

  return { data, setData, error, offline, updatedAt, refresh };
}

export function useAdminAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const run = useCallback(async (key: string, task: () => Promise<unknown>, done?: string) => {
    if (busy) return false;
    setBusy(key);
    setError("");
    setNotice("");
    try {
      await task();
      if (done) setNotice(done);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Something went wrong.");
      return false;
    } finally {
      setBusy(null);
    }
  }, [busy]);

  const clear = useCallback(() => { setError(""); setNotice(""); }, []);

  return { busy, error, notice, run, clear, setError, setNotice };
}

/** A server-clock-anchored ticking timestamp, hydrated from the server instant. */
export function useServerClock(serverNow: string) {
  const anchor = useRef<{ server: number; local: number } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.parse(serverNow));
  useEffect(() => {
    anchor.current = { server: Date.parse(serverNow), local: Date.now() };
  }, [serverNow]);
  useEffect(() => {
    const timer = setInterval(() => {
      const current = anchor.current;
      if (!current) return;
      setNowMs(current.server + (Date.now() - current.local));
    }, 250);
    return () => clearInterval(timer);
  }, []);
  return nowMs;
}
