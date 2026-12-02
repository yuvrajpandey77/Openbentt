import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = useMemo(() => params.get("token")?.trim() || "", [params]);
  const desktopSession = useMemo(() => params.get("session")?.trim() || "", [params]);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Choose a new password — Openbentt",
      description: "Set a new Openbentt portal password with a one-time reset link.",
      path: "/reset-password",
    });
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing a token. Request a new one.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          newPassword: password,
          desktopSession: desktopSession || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        desktopLinked?: boolean;
      };
      if (!res.ok || !data.ok) {
        if (data.error === "invalid_or_expired_token") {
          setError("This reset link is invalid or expired. Request a new one.");
        } else if (data.error === "validation") {
          setError("Password must be at least 10 characters.");
        } else if (data.error === "rate_limited") {
          setError("Too many attempts. Wait a minute and try again.");
        } else if (data.error === "desktop_session_expired") {
          setError("Desktop login link expired. Password was updated — log in again from the app.");
        } else if (data.error === "database_unavailable") {
          setError("Account service is temporarily unavailable. Try again shortly.");
        } else {
          setError("Could not reset the password. Try again.");
        }
        return;
      }
      if (desktopSession && data.desktopLinked) {
        navigate("/account?desktop=1", { replace: true });
        return;
      }
      navigate("/account", { replace: true });
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <PortalShell
        title="Reset link incomplete"
        footer={
          <p>
            <Link to="/forgot-password">Request a new reset link</Link>
          </p>
        }
      >
        <p className="ob-portal__note">
          Open the full link from your email, or ask an operator for a fresh one-time URL.
        </p>
      </PortalShell>
    );
  }

  return (
    <PortalShell
      title="Choose a new password"
      footer={
        <p>
          <Link to="/forgot-password">Need a new link?</Link>
        </p>
      }
    >
      {desktopSession ? (
        <p className="ob-portal__note">
          After you set a password, this browser session can finish linking Openbentt Desktop.
        </p>
      ) : null}
      <form className="ob-portal__form" onSubmit={onSubmit}>
        <label>
          New password
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={10}
            maxLength={128}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={10}
            maxLength={128}
          />
        </label>
        <p className="ob-portal__hint">Use at least 10 characters. You will be signed in after a successful reset.</p>
        {error ? (
          <p className="ob-portal__error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="ob-portal__submit" disabled={busy}>
          {busy ? "Saving…" : "Set new password"}
        </button>
      </form>
    </PortalShell>
  );
}
