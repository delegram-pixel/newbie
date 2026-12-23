"use client";

import { useState } from "react";

async function post(path: string, body: unknown) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

export function AdminLogin() {
  const [step, setStep] = useState<"password" | "setup" | "verify">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [otpauth, setOtpauth] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError("");
    try { await task(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { setBusy(false); }
  }

  const signIn = () => run(async () => {
    const result = await post("/api/admin/session/", { email, password });
    if (result.step === "totp") { setStep("verify"); return; }
    const setup = await post("/api/admin/login/", { action: "setup" });
    setSecret(setup.secret); setOtpauth(setup.otpauth); setStep("setup");
  });

  const confirmCode = () => run(async () => {
    await post("/api/admin/login/", { action: step === "setup" ? "confirm" : "verify", code });
    window.location.assign("/admin/");
  });

  return <div className="ad-login-wrap">
    <form className="ad-login" onSubmit={event => { event.preventDefault(); if (step === "password") void signIn(); else void confirmCode(); }}>
      <div>
        <p className="ad-kicker">Official World Record Attempt</p>
        <h1>Admin panel</h1>
      </div>
      {error && <p role="alert" className="ad-error">{error}</p>}
      {step === "password" && <>
        <div className="ad-field">
          <label htmlFor="admin-email">Email address</label>
          <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
        </div>
        <div className="ad-field">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
        </div>
        <button className="ad-btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </>}
      {step === "verify" && <>
        <p className="ad-muted">Enter the six-digit code from your authenticator app.</p>
        <div className="ad-field">
          <label htmlFor="admin-code">Verification code</label>
          <input id="admin-code" className="ad-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value)} />
        </div>
        <button className="ad-btn" disabled={busy}>{busy ? "Checking…" : "Verify and sign in"}</button>
        <button type="button" className="ad-link" disabled={busy} onClick={() => { setStep("password"); setCode(""); setError(""); }}>Start again</button>
      </>}
      {step === "setup" && <>
        <p className="ad-muted">Your account does not have two-factor authentication yet. Add this key to an authenticator app, then enter the code it shows to finish setting up.</p>
        <div className="ad-field">
          <label>Setup key</label>
          <div className="ad-secret">{secret}</div>
          <p className="ad-hint">Or open <a href={otpauth}>this otpauth link</a> on a device with an authenticator app.</p>
        </div>
        <div className="ad-field">
          <label htmlFor="admin-setup-code">Code from your app</label>
          <input id="admin-setup-code" className="ad-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value)} />
        </div>
        <button className="ad-btn" disabled={busy}>{busy ? "Confirming…" : "Confirm and sign in"}</button>
      </>}
    </form>
  </div>;
}
