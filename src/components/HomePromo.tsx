"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  recordAttemptHref,
  recordAttemptInvitePath,
  recordAttemptInviteUrl,
} from "@/content/newbie-record-attempt";
import type { HomePromoData } from "@/types/home-promo";

const slideCount = 2;
const autoplayMs = 8000;
const metrics = [
  ["200", "rehearsal interviews"],
  ["24", "hours"],
  ["6", "minutes each"],
  ["1", "minute changeover"],
] as const;

type CountdownParts = { days: number; hours: number; minutes: number; seconds: number };

function countdownParts(target: number): CountdownParts {
  const total = Math.max(0, Math.floor((target - Date.now()) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function fallbackCopy(value: string) {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}

function ArrowIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {direction === "left" ? <path d="M19 12H5m6-6-6 6 6 6" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
    </svg>
  );
}

function Countdown({ targetIso, purpose }: { targetIso: string; purpose: string }) {
  const target = Date.parse(targetIso);
  // Compute the remaining time after mount so server and client markup match.
  const [left, setLeft] = useState<CountdownParts | null>(null);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    const tick = () => setLeft(countdownParts(target));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  const cells: ReadonlyArray<readonly [string, number | null]> = left
    ? [["days", left.days], ["hrs", left.hours], ["min", left.minutes], ["sec", left.seconds]]
    : [["days", null], ["hrs", null], ["min", null], ["sec", null]];
  const label = left
    ? `${left.days} days, ${left.hours} hours and ${left.minutes} minutes ${purpose}`
    : `Countdown ${purpose}`;

  return (
    <div className="np-promo__countdown">
      <div className="np-promo__countdown-cells" role="timer" aria-label={label}>
        {cells.map(([name, value]) => (
          <div key={name} className="np-promo__cell" aria-hidden="true">
            <span className="np-promo__cell-value">{value === null ? "--" : String(value).padStart(2, "0")}</span>
            <span className="np-promo__cell-label">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type SlideTwoCopy = {
  kicker: string;
  title: ReactNode;
  lede: string;
  whenPrefix?: string;
  purpose?: string;
};

function slideTwoCopy(data: HomePromoData): SlideTwoCopy {
  switch (data.mode) {
    case "event-countdown":
      return {
        kicker: "200 Parenting Voices",
        title: <>The countdown to <em>200 voices</em>.</>,
        lede: data.whenLabel
          ? `Six-minute conversations bringing families, volunteers and partners together. The first interview starts ${data.whenLabel}.`
          : "Six-minute conversations bringing families, volunteers and partners together. The date and time will be announced here as soon as they are confirmed.",
        whenPrefix: "Starts",
        purpose: "until 200 Parenting Voices starts",
      };
    case "registration-countdown":
      return {
        kicker: "Booking opens soon",
        title: <>Be one of the <em>200 voices</em>.</>,
        lede: data.whenLabel
          ? `Registration opens ${data.whenLabel}. Choose a six-minute interview time and hold it while you add your details.`
          : "Registration opens soon. Choose a six-minute interview time and hold it while you add your details.",
        whenPrefix: "Opens",
        purpose: "until registration opens",
      };
    case "live":
      return {
        kicker: "Happening now",
        title: <>200 Parenting Voices is <em>under way</em>.</>,
        lede: data.whenLabel
          ? `The event began ${data.whenLabel}. Follow the project page for updates from the day.`
          : "The event is under way. Follow the project page for updates from the day.",
      };
    case "past":
      return {
        kicker: "Event date",
        title: <>200 Parenting <em>Voices</em></>,
        lede: data.whenLabel
          ? `The scheduled event date was ${data.whenLabel}. Visit the project page for the latest updates.`
          : "Visit the project page for the latest updates.",
      };
    default:
      return {
        kicker: "200 Parenting Voices",
        title: <>200 interviews in <em>24 hours</em>.</>,
        lede: "The date and time for 200 Parenting Voices will be announced here as soon as they are confirmed.",
      };
  }
}

function PromoBand({ data }: { data: HomePromoData }) {
  const [active, setActive] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const rootRef = useRef<HTMLElement | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  const select = useCallback((index: number) => {
    setInteracted(true);
    setActive(((index % slideCount) + slideCount) % slideCount);
  }, []);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) setInView(entry.isIntersecting);
    }, { threshold: 0 });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (interacted || hovered || focused || !inView || !pageVisible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive(current => (current + 1) % slideCount), autoplayMs);
    return () => window.clearInterval(timer);
  }, [interacted, hovered, focused, inView, pageVisible]);

  async function copyInvite() {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(recordAttemptInviteUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) copied = fallbackCopy(recordAttemptInviteUrl);
    setCopyStatus(copied ? "copied" : "failed");
    if (copied) {
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopyStatus("idle"), 2600);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      select(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      select(active + 1);
    }
  }

  function onPointerDown(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipe.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: React.PointerEvent<HTMLElement>) {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    select(active + (dx < 0 ? 1 : -1));
  }

  const second = slideTwoCopy(data);
  const canCountdown = Boolean(
    (data.mode === "event-countdown" || data.mode === "registration-countdown") &&
    data.targetIso &&
    Number.isFinite(Date.parse(data.targetIso)),
  );

  return (
    <section
      ref={rootRef}
      className="np-promo"
      data-slide={active}
      aria-roledescription="carousel"
      aria-label="200 Parenting Voices"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { swipe.current = null; }}
    >
      <div className="np-promo__viewport">
        <div
          className="np-promo__slide np-promo__slide--invite"
          role="group"
          aria-roledescription="slide"
          aria-label="1 of 2"
          aria-hidden={active !== 0}
          inert={active !== 0}
          data-active={active === 0}
        >
          <div className="np-promo__inner np-promo__invite-grid">
            <div className="np-promo__intro">
              <h2 className="np-promo__title">200 Parenting <em>Voices</em></h2>
              <p className="np-promo__lede">
                200 interviews in 24 hours. Six-minute conversations bringing families, volunteers and partners
                together — and we&apos;d love you to be part of it.
              </p>
              <div className="np-promo__actions">
                <Link className="np-promo__button" href={`${recordAttemptHref}book/`}>Reserve my slot</Link>
                <Link className="np-promo__textlink" href={recordAttemptHref}>
                  See the project
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
            <div className="np-promo__invite">
              <p className="np-promo__invite-label">Invite someone to take part</p>
              <div className="np-promo__invite-row">
                <Link className="np-promo__invite-link" href={recordAttemptInvitePath}>{recordAttemptInviteUrl}</Link>
                <button className="np-promo__copy" type="button" onClick={copyInvite}>
                  {copyStatus === "copied" ? "Link copied" : "Copy link"}
                </button>
              </div>
              <div className="np-promo__invite-foot">
                {/* The QR mirrors the invite URL, so the link itself is the accessible copy. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="np-promo__qr" src="/newbie/record-attempt-qr.svg" alt="" width={152} height={152} loading="lazy" decoding="async" />
                <p className="np-promo__invite-hint">Scan the QR code or share the link so someone else can reserve a six-minute slot.</p>
              </div>
              <span className="np-promo__sr" role="status" aria-live="polite">
                {copyStatus === "copied"
                  ? "Invite link copied to clipboard."
                  : copyStatus === "failed"
                    ? "Could not copy the link. Select the link to copy it manually."
                    : ""}
              </span>
            </div>
          </div>
        </div>

        <div
          className="np-promo__slide np-promo__slide--countdown"
          role="group"
          aria-roledescription="slide"
          aria-label="2 of 2"
          aria-hidden={active !== 1}
          inert={active !== 1}
          data-active={active === 1}
        >
          <div className="np-promo__inner np-promo__countdown-grid">
            <div className="np-promo__countdown-copy">
              <p className="np-promo__kicker">{second.kicker}</p>
              <h2 className="np-promo__countdown-title">{second.title}</h2>
              <p className="np-promo__countdown-lede">{second.lede}</p>
              {canCountdown && data.whenLabel && (
                <p className="np-promo__when">
                  <span>{second.whenPrefix}</span>
                  <strong>{data.whenLabel}</strong>
                </p>
              )}
            </div>
            {canCountdown && data.targetIso ? (
              <Countdown targetIso={data.targetIso} purpose={second.purpose ?? "until 200 Parenting Voices starts"} />
            ) : (
              <ul className="np-promo__metrics" role="list">
                {metrics.map(([value, label]) => (
                  <li key={label}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="np-promo__controls">
        <div className="np-promo__dots" role="group" aria-label="Choose a slide">
          <button
            className="np-promo__dot"
            type="button"
            aria-label="Show slide 1: 200 Parenting Voices and invite link"
            aria-current={active === 0 ? "true" : undefined}
            onClick={() => select(0)}
          >
            <span aria-hidden="true" />
          </button>
          <button
            className="np-promo__dot"
            type="button"
            aria-label="Show slide 2: 200 Parenting Voices date and countdown"
            aria-current={active === 1 ? "true" : undefined}
            onClick={() => select(1)}
          >
            <span aria-hidden="true" />
          </button>
        </div>
        <div className="np-promo__arrows">
          <button className="np-promo__arrow" type="button" aria-label="Previous slide" onClick={() => select(active - 1)}>
            <ArrowIcon direction="left" />
          </button>
          <button className="np-promo__arrow" type="button" aria-label="Next slide" onClick={() => select(active + 1)}>
            <ArrowIcon direction="right" />
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * Places the 200 Parenting Voices promo band directly under the homepage hero.
 * The Vue renderer owns #content, so the band renders through a portal into a
 * host element inserted after #section-1 once the renderer has mounted.
 */
export function HomePromo({ data }: { data: HomePromoData }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = document.createElement("div");
    element.className = "np-promo-host";

    const place = () => {
      const hero = document.querySelector<HTMLElement>("#content > #section-1");
      if (!hero) return false;
      if (hero.nextElementSibling !== element) hero.insertAdjacentElement("afterend", element);
      setHost(element);
      return true;
    };

    if (place()) return () => { element.remove(); };

    const observer = new MutationObserver(() => {
      if (place()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      element.remove();
    };
  }, []);

  if (!host) return null;
  return createPortal(<PromoBand data={data} />, host);
}
