import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";

export default function ForgotPasswordPage() {
  const [account, setAccount] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Forgot password — Openbentt",
      description: "Request a one-time link to reset your Openbentt portal password.",
      path: "/forgot-password",
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.status === 429 || data.error === "rate_limited") {
        setError("Too many attempts. Wait a minute and try again.");
        return;
      }
      if (!res.ok) {
        setError("Could not process that request. Try again shortly.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalShell
      title="Reset your password"
      footer={
        <p>
          Remembered it? <Link to="/login">Log in</Link>
        </p>
      }
    >
      {done ? (
        <>
          <p className="ob-portal__note">
            If an account matches that username or email, a reset link was issued. Check your inbox
            (and spam), or ask an operator for the one-time link if email is not configured yet.
          </p>
          <div className="ob-portal__actions ob-portal__actions--stack">
            <Link to="/login" className="ob-portal__btn-primary">
              Back to log in
            </Link>
          </div>
        </>
      ) : (
        <form className="ob-portal__form" onSubmit={onSubmit}>
          <label>
            Username or email
            <input
              autoComplete="username"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              required
              minLength={3}
              maxLength={254}
            />
          </label>
          <p className="ob-portal__hint">
            We will send a single-use link that expires in about one hour. Legacy bcrypt passwords
            are replaced with a modern hash when you reset.
          </p>
          {error ? (
            <p className="ob-portal__error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="ob-portal__submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </PortalShell>
  );
}
