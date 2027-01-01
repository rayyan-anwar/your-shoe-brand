"use client";

import { useState, type FormEvent } from "react";

type Props = {
  role: "customer" | "seller";
  redirectTo: string;
};

export default function AuthForm({ role, redirectTo }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");

  const seller = role === "seller";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    setBusy(true);
    setError("");
    setFieldError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result?.error?.message ?? "We couldn't sign you in. Check your details and try again.");
        setFieldError(result?.error?.fields?.email ?? result?.error?.fields?.password ?? "");
        return;
      }
      window.location.assign(redirectTo);
    } catch {
      setError("Connection issue. Please check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="vayro-login-form" onSubmit={submit}>
      <div className="vayro-login-field">
        <label htmlFor="vayro-login-email">{seller ? "Work email" : "Email address"}</label>
        <input id="vayro-login-email" name="email" type="email" autoComplete="username" placeholder="you@example.com" required disabled={busy} />
      </div>
      <div className="vayro-login-field">
        <div className="vayro-login-label-row">
          <label htmlFor="vayro-login-password">Password</label>
          <button className="vayro-password-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-pressed={showPassword}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input id="vayro-login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required disabled={busy} />
      </div>
      {fieldError ? <p className="vayro-login-error" role="alert">{fieldError}</p> : null}
      {error ? <p className="vayro-login-error" role="alert">{error}</p> : null}
      <button className="vayro-login-submit" type="submit" disabled={busy}>
        <span>{busy ? "Signing you in…" : seller ? "Sign in to seller workspace" : "Sign in"}</span>
        <span aria-hidden="true">↗</span>
      </button>
      <p className="vayro-login-security"><span aria-hidden="true">▣</span> Your account details are protected by VAYRO secure sign-in.</p>
    </form>
  );
}
