import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";
import { fetchPortalUser, type PortalUser } from "./portalSession";

export default function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const desktopSession = useMemo(() => params.get("session")?.trim() || "", [params]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionUser, setSessionUser] = useState<PortalUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Log in — Openbentt",
      description: "Sign in to your Openbentt account for sync and desktop login.",
      path: "/login",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Desktop link flow needs the login form even if a web session exists.
      if (desktopSession) {
        if (!cancelled) setSessionChecked(true);
        return;
      }
      const me = await fetchPortalUser();
      if (!cancelled) {
        setSessionUser(me);
        setSessionChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [desktopSession]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          desktopSession: desktopSession || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        desktopLinked?: boolean;
      };
      if (!res.ok || !data.ok) {
        if (data.error === "invalid_credentials") setError("Incorrect username or password.");
        else if (data.error === "rate_limited") setError("Too many attempts. Wait a minute and try again.");
        else if (data.error === "desktop_session_expired") setError("That desktop login link expired. Start sync again from the app.");
        else if (data.error === "database_unavailable")
          setError("Account service is temporarily unavailable. Try again shortly.");
        else setError("Could not log in. Check your details and try again.");
        return;
      }
      if (desktopSession && data.desktopLinked) {
        navigate("/account?desktop=1#sync", { replace: true });
        return;
      }
      navigate("/account#library", { replace: true });
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!sessionChecked) {
    return (
      <PortalShell title="Log in to Openbentt">
        <p className="ob-portal__hint">Checking session…</p>
      </PortalShell>
    );
  }

  if (sessionUser && !desktopSession) {
    return (
      <PortalShell title="Already signed in">
        <p className="ob-portal__note">
          Signed in as <strong>{sessionUser.username}</strong>. Continue to the web portal or sign out
          first to use a different account.
        </p>
        <div className="ob-portal__actions ob-portal__actions--stack">
          <Link to="/account#library" className="ob-portal__btn-primary">
            Go to portal
          </Link>
          <button
            type="button"
            className="ob-portal__btn-secondary"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
              setSessionUser(null);
            }}
          >
            Sign out
          </button>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell
      title={desktopSession ? "Log in to link Openbentt Desktop" : "Log in to Openbentt"}
      footer={
        <p>
          New here?{" "}
          <Link to={desktopSession ? `/signup?session=${encodeURIComponent(desktopSession)}` : "/signup"}>
            Create an account
          </Link>
        </p>
      }
    >
      {desktopSession ? (
        <p className="ob-portal__note">
          Approve this browser login to finish Sync / Account setup in the desktop app. You can close
          this tab after it succeeds.
        </p>
      ) : null}
      <form className="ob-portal__form" onSubmit={onSubmit}>
        <label>
          Username
          <input
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            maxLength={32}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={1}
            maxLength={128}
          />
        </label>
        <p className="ob-portal__hint">
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
        {error ? (
          <p className="ob-portal__error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="ob-portal__submit" disabled={busy}>
          {busy ? "Signing in…" : "Log In"}
        </button>
      </form>
    </PortalShell>
  );
}
