"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";

gsap.registerPlugin(useGSAP);

async function post(path: string, body: unknown) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

export function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const rootRef = useRef<HTMLElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await task(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { setBusy(false); }
  }

  const signIn = () => run(async () => {
    await post("/api/admin/session/", { email, password });
    window.location.assign("/admin/");
  });

  useEffect(() => {
    if (!busy && error) passwordRef.current?.focus();
  }, [busy, error]);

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
    if (!error) return;
    const mm = gsap.matchMedia(rootRef.current || undefined);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".adm-auth-error", { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
    }, rootRef.current || undefined);
    return () => mm.revert();
  }, { scope: rootRef, dependencies: [error] });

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
            void signIn();
          }}
        >
          <div className="adm-auth-step">
            <header className="adm-auth-heading">
              <h1 id="admin-login-title">Admin sign in</h1>
              <p>Sign in with your staff email and password.</p>
            </header>

            {error && <p id="admin-login-error" className="adm-auth-error" role="alert"><CircleAlert aria-hidden="true" />{error}</p>}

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
          </div>
        </form>
      </div>
    </section>
  </main>;
}
