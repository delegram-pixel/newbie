"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Copy,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import QRCode from "qrcode";

gsap.registerPlugin(useGSAP);

async function post(path: string, body: unknown) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

type Step = "password" | "verify" | "setup";
type CopyState = "idle" | "copied" | "failed";

const emptyDigits = () => Array<string>(6).fill("");

export function AdminLogin() {
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [digits, setDigits] = useState<string[]>(emptyDigits);
  const [secret, setSecret] = useState("");
  const [otpauth, setOtpauth] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [qrDataUrl, setQrDataUrl] = useState("");

  const rootRef = useRef<HTMLElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const copyTimer = useRef<number | null>(null);
  const previousStep = useRef<Step | null>(null);

  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
  }, []);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await task(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { setBusy(false); }
  }

  const signIn = () => run(async () => {
    const result = await post("/api/admin/session/", { email, password });
    setDigits(emptyDigits());
    if (result.step === "totp") { setStep("verify"); return; }
    const setup = await post("/api/admin/login/", { action: "setup" });
    setSecret(setup.secret);
    setOtpauth(setup.otpauth);
    setStep("setup");
  });

  const confirmCode = (value: string) => run(async () => {
    if (value.length !== 6) return;
    try {
      await post("/api/admin/login/", { action: step === "setup" ? "confirm" : "verify", code: value });
      window.location.assign("/admin/");
    } catch (failure) {
      setDigits(emptyDigits());
      throw failure;
    }
  });

  useEffect(() => {
    if (busy) return;
    if (step === "password") {
      if (error) passwordRef.current?.focus();
      return;
    }
    const id = requestAnimationFrame(() => otpRefs.current[0]?.focus());
    return () => cancelAnimationFrame(id);
  }, [busy, error, step]);

  useEffect(() => {
    if (step !== "setup" || !otpauth) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(otpauth, { width: 440, margin: 2, errorCorrectionLevel: "M" })
      .then(url => { if (!cancelled) setQrDataUrl(url); })
      .catch(() => { if (!cancelled) setQrDataUrl(""); });
    return () => { cancelled = true; };
  }, [step, otpauth]);

  useGSAP(() => {
    const mm = gsap.matchMedia(rootRef.current || undefined);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .fromTo(".adm-auth-photo", { scale: 1.07, opacity: 0.35 }, { scale: 1, opacity: 1, duration: 1.5 })
        .fromTo(".adm-auth-brand-top", { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5 }, 0.12)
        .fromTo(".adm-auth-brand-copy > *", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1 }, 0.18)
        .fromTo(".adm-auth-panel-inner", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65 }, 0.2)
        .fromTo(".adm-auth-top", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.3);
      return () => { timeline.kill(); };
    }, rootRef.current || undefined);
    return () => mm.revert();
  }, { scope: rootRef });

  useGSAP(() => {
    if (previousStep.current === null || previousStep.current === step) {
      previousStep.current = step;
      return;
    }
    previousStep.current = step;
    const mm = gsap.matchMedia(rootRef.current || undefined);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".adm-auth-step", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.32, ease: "power2.out", clearProps: "opacity,transform" });
    }, rootRef.current || undefined);
    return () => mm.revert();
  }, { scope: rootRef, dependencies: [step] });

  useGSAP(() => {
    if (!error) return;
    const mm = gsap.matchMedia(rootRef.current || undefined);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".adm-auth-error", { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
    }, rootRef.current || undefined);
    return () => mm.revert();
  }, { scope: rootRef, dependencies: [error] });

  function handleCellChange(index: number, raw: string) {
    if (error) setError("");
    const clean = raw.replace(/\D/g, "");
    const next = [...digits];
    if (!clean) {
      next[index] = "";
      setDigits(next);
      return;
    }
    const chars = clean.slice(0, 6 - index).split("");
    chars.forEach((char, offset) => { next[index + offset] = char; });
    setDigits(next);
    const focusIndex = Math.min(index + chars.length, 5);
    const input = otpRefs.current[focusIndex];
    if (input) { input.focus(); input.select(); }
    if (next.every(Boolean) && !busy) void confirmCode(next.join(""));
  }

  function handleCellKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        setDigits(next);
        if (index > 0) otpRefs.current[index - 1]?.focus();
      } else if (index > 0) {
        next[index - 1] = "";
        setDigits(next);
        otpRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "Delete") {
      event.preventDefault();
      const next = [...digits];
      next[index] = "";
      setDigits(next);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!text) return;
    event.preventDefault();
    if (error) setError("");
    const start = text.length >= 6 ? 0 : index;
    const next = text.length >= 6 ? emptyDigits() : [...digits];
    const chars = text.slice(0, 6 - start).split("");
    chars.forEach((char, offset) => { next[start + offset] = char; });
    setDigits(next);
    const focusIndex = Math.min(start + chars.length, 5);
    const input = otpRefs.current[focusIndex];
    if (input) { input.focus(); input.select(); }
    if (next.every(Boolean) && !busy) void confirmCode(next.join(""));
  }

  function startOver() {
    setStep("password");
    setDigits(emptyDigits());
    setError("");
    setCapsLock(false);
    setCopyState("idle");
    requestAnimationFrame(() => (email ? passwordRef.current : emailRef.current)?.focus());
  }

  async function copySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopyState("copied");
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("failed");
    }
  }

  const heading = step === "password" ? "Admin sign in" : step === "verify" ? "Enter your code" : "Set up two\u2011factor authentication";
  const description = step === "password"
    ? "Sign in with your staff email and password. Then enter the six-digit code from your authenticator app."
    : step === "verify"
      ? "Open your authenticator app and type the six-digit code it shows for The Newbie Parent Admin."
      : "Your account does not have two-factor authentication yet. Scan this QR code with your authenticator app, or add the setup key by hand, then enter the code it shows.";

  return <main className="adm-auth" ref={rootRef}>
    <aside className="adm-auth-brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="adm-auth-photo" src="/newbie/family.webp" alt="" aria-hidden="true" />
      <div className="adm-auth-brand-top">
        <span className="adm-auth-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/newbie/logo.webp" alt="The Newbie Parent" width={260} height={186} />
        </span>
      </div>
      <div className="adm-auth-brand-copy">
        <p className="adm-auth-statement">Behind the record.</p>
        <p className="adm-auth-sub">Staff access for The Newbie Parent&rsquo;s official world record attempt.</p>
      </div>
    </aside>

    <section className="adm-auth-panel" aria-labelledby="admin-login-title">
      <div className="adm-auth-top">
        <Link className="adm-auth-back" href="/">
          <ArrowLeft aria-hidden="true" />
          Back to the website
        </Link>
      </div>

      <div className="adm-auth-panel-inner">
        <form
          className="adm-auth-form"
          aria-busy={busy}
          onSubmit={event => {
            event.preventDefault();
            if (step === "password") void signIn();
            else void confirmCode(digits.join(""));
          }}
        >
          <div className="adm-auth-step" key={step}>
            <header className="adm-auth-heading">
              <h1 id="admin-login-title">{heading}</h1>
              <p>{description}</p>
            </header>

            {error && <p id="admin-login-error" className="adm-auth-error" role="alert"><CircleAlert aria-hidden="true" />{error}</p>}

            {step === "password" && <>
              <div className="adm-auth-fields">
                <div className="adm-auth-field">
                  <label htmlFor="admin-email">Email address</label>
                  <div className="adm-auth-control">
                    <Mail className="adm-auth-control-icon" aria-hidden="true" />
                    <input
                      ref={emailRef}
                      id="admin-email"
                      type="email"
                      inputMode="email"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      autoFocus
                      required
                      disabled={busy}
                      value={email}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? "admin-login-error" : undefined}
                      onChange={event => { setEmail(event.target.value); if (error) setError(""); }}
                    />
                  </div>
                </div>
                <div className="adm-auth-field">
                  <label htmlFor="admin-password">Password</label>
                  <div className="adm-auth-control adm-auth-control--password">
                    <Lock className="adm-auth-control-icon" aria-hidden="true" />
                    <input
                      ref={passwordRef}
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      disabled={busy}
                      value={password}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? "admin-login-error" : undefined}
                      onChange={event => { setPassword(event.target.value); if (error) setError(""); }}
                      onKeyDown={event => setCapsLock(event.getModifierState("CapsLock"))}
                      onKeyUp={event => setCapsLock(event.getModifierState("CapsLock"))}
                      onBlur={() => setCapsLock(false)}
                    />
                    <button
                      type="button"
                      className="adm-auth-reveal"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      disabled={busy}
                      onClick={() => setShowPassword(visible => !visible)}
                    >
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </button>
                  </div>
                  {capsLock && <p className="adm-auth-caps" role="status"><TriangleAlert aria-hidden="true" />Caps Lock is on</p>}
                </div>
              </div>
              <Button type="submit" className="adm-auth-submit" disabled={busy}>
                {busy ? <><LoaderCircle className="adm-auth-spin" aria-hidden="true" />Signing in…</> : <>Sign in<ArrowRight aria-hidden="true" /></>}
              </Button>
              <p className="adm-auth-note"><Lock aria-hidden="true" />Staff access only. Sessions end after 12 hours.</p>
            </>}

            {step !== "password" && <>
              {step === "setup" && <div className="adm-auth-setup">
                <div className="adm-auth-qr">
                  {qrDataUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={qrDataUrl} width={220} height={220} alt="QR code to add this admin account to an authenticator app" />
                    : <span className="adm-auth-qr-loading" aria-hidden="true" />}
                </div>
                <div className="adm-auth-field">
                  <span className="adm-auth-label">Setup key</span>
                  <div className="adm-auth-key">
                    <code>{secret}</code>
                    <button
                      type="button"
                      className="adm-auth-copy"
                      data-copied={copyState === "copied" ? "true" : undefined}
                      disabled={busy}
                      onClick={() => void copySecret()}
                    >
                      {copyState === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                      {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy key"}
                    </button>
                  </div>
                  <span className="adm-sr" role="status">{copyState === "copied" ? "Setup key copied" : copyState === "failed" ? "Could not copy the setup key" : ""}</span>
                </div>
                <p className="adm-auth-hint">Or <a className="adm-auth-applink" href={otpauth}>open this link on a device with an authenticator app</a>.</p>
              </div>}

              <div className="adm-auth-field">
                <span id="admin-code-label" className="adm-auth-label">{step === "setup" ? "Code from your app" : "Verification code"}</span>
                <div className="adm-auth-otp" role="group" aria-labelledby="admin-code-label" aria-describedby={error ? "admin-login-error" : undefined}>
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={element => { otpRefs.current[index] = element; }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]"
                      maxLength={1}
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`Digit ${index + 1} of 6`}
                      aria-invalid={error ? true : undefined}
                      required
                      disabled={busy}
                      value={digit}
                      onFocus={event => event.currentTarget.select()}
                      onClick={event => event.currentTarget.select()}
                      onChange={event => handleCellChange(index, event.target.value)}
                      onKeyDown={event => handleCellKeyDown(index, event)}
                      onPaste={event => handlePaste(index, event)}
                    />
                  ))}
                </div>
              </div>

              <Button type="submit" className="adm-auth-submit" disabled={busy || !digits.every(Boolean)}>
                {busy
                  ? <><LoaderCircle className="adm-auth-spin" aria-hidden="true" />{step === "setup" ? "Confirming…" : "Checking…"}</>
                  : <>{step === "setup" ? "Confirm and sign in" : "Verify and sign in"}<ArrowRight aria-hidden="true" /></>}
              </Button>
              <Button type="button" variant="ghost" className="adm-auth-linkbtn" disabled={busy} onClick={startOver}>
                <ArrowLeft aria-hidden="true" />Back to sign in
              </Button>
              {step === "verify" && <p className="adm-auth-note"><ShieldCheck aria-hidden="true" />Codes change every 30 seconds.</p>}
            </>}
          </div>
        </form>
      </div>
    </section>
  </main>;
}
