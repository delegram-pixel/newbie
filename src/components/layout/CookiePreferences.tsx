"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const cookieName = "preview_cookie_consent";
const tenYearsInSeconds = 10 * 365 * 24 * 60 * 60;
const preferencesHash = "#customise-cookies";

function readPreference(): boolean | null {
  try {
    const pair = document.cookie.split(";").map(part => part.trim())
      .find(part => part.startsWith(cookieName + "="));
    if (pair) {
      const value = JSON.parse(decodeURIComponent(pair.slice(cookieName.length + 1)));
      if (typeof value?.analytics === "boolean") return value.analytics;
    }
  } catch {
    // A blocked cookie store or an old value leaves the visitor undecided.
  }
  return null;
}

function PreferencesPanel() {
  const [saved, setSaved] = useState(readPreference);
  const [analytics, setAnalytics] = useState(saved ?? false);
  const [open, setOpen] = useState(saved === null || window.location.hash === preferencesHash);
  const [customising, setCustomising] = useState(window.location.hash === preferencesHash);

  useEffect(() => {
    function reopen() {
      setAnalytics(saved ?? false);
      setCustomising(true);
      setOpen(true);
    }

    function onLink(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (link?.hash === preferencesHash && link.origin === location.origin && link.pathname === location.pathname) {
        event.preventDefault();
        reopen();
      }
    }

    function onHashChange() {
      if (location.hash === preferencesHash) reopen();
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("click", onLink);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("keyup", onEscape);
    return () => {
      document.removeEventListener("click", onLink);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("keyup", onEscape);
    };
  }, [saved]);

  function save(value: boolean) {
    const encoded = encodeURIComponent(JSON.stringify({ analytics: value }));
    try {
      document.cookie = `${cookieName}=${encoded}; Max-Age=${tenYearsInSeconds}; Path=/; SameSite=Lax`;
    } catch {
      // Keep the choice in this tab if the browser blocks persistent cookies.
    }
    setSaved(value);
    setAnalytics(value);
    setOpen(false);
  }

  if (!open) return null;
  return (
    <section role="dialog" aria-label="Cookie preferences" className="fixed mx-auto px-[--gutter] inset-x-0 text-[12px] p-1em bottom-0 z-overlay">
      <div className="ml-auto max-w-max-content bg-brand-black border border-[#32302E] rounded-[10px]">
        <form id="cookie-preferences-form" hidden={!customising}
          className="p-1em py-0.75em max-w-36em border-b border-[#32302E]"
          onSubmit={event => { event.preventDefault(); save(analytics); }}>
          <div className="font-bold text-brand-white">Cookie preferences</div>
          <div className="prose leading-[inherit] text-grey [&_a]:text-brand-white text-[1em]">
            <p>You can choose which you consent to below, then click save configuration to confirm. At any time you can return to our <a href="/cookie-policy" target="_blank" rel="noopener">Cookie Policy</a> page to change your preferences.</p>
          </div>
          <ul className="mt-1em grid gap-1em [&_label]:text-brand-white">
            <li>
              <label>Necessary cookies</label>
              <p>These are essential cookies that provide the core functionality of the website.</p>
            </li>
            <li>
              <div className="flex gap-1em">
                <label htmlFor="cookie-consent-analytics">Analytics cookies</label>
                <input id="cookie-consent-analytics" type="checkbox" checked={analytics}
                  onChange={event => setAnalytics(event.target.checked)} />
              </div>
              <p>Analytics cookies allows us to understand how people are using the site and improve the experience. We do not use the information we gather this way to market to you.</p>
            </li>
          </ul>
          <button type="submit" className="underline underline-offset-[0.25em] text-brand-white mt-[5px]">Save preferences</button>
        </form>
        <div className="flex items-center gap-1em p-1em py-0.75em">
          <p className="prose text-[1em] text-brand-white">This website uses <a href="/cookie-policy" target="_blank" rel="noopener">cookies</a>.</p>
          <div className="ml-auto flex items-center gap-0.5em">
            <button type="button" className="whitespace-nowrap text-grey p-0.25em px-0.75em"
              aria-expanded={customising} aria-controls="cookie-preferences-form"
              onClick={() => setCustomising(value => !value)}>
              {customising ? "Close" : "Manage"}
            </button>
            <button type="button" className="whitespace-nowrap text-brand-white p-0.25em px-0.75em rounded-full border"
              onClick={() => save(true)}>Accept all</button>
          </div>
        </div>
      </div>
    </section>
  );
}

const subscribeToHydration = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function CookiePreferences() {
  const hydrated = useSyncExternalStore(subscribeToHydration, onClient, onServer);
  return hydrated ? <PreferencesPanel /> : null;
}
