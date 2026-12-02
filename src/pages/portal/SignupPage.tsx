import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";
import { fetchPortalUser, type PortalUser } from "./portalSession";

export default function SignupPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const desktopSession = useMemo(() => params.get("session")?.trim() || "", [params]);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionUser, setSessionUser] = useState<PortalUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Register — Openbentt",
      description: "Create an Openbentt account with username and password.",
      path: "/signup",
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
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
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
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
        if (data.error === "username_taken") setError("That username is taken.");
        else if (data.error === "validation") setError("Check username (3–32) and password (10+ characters).");
        else if (data.error === "rate_limited") setError("Too many attempts. Wait a minute and try again.");
        else if (data.error === "database_unavailable")
          setError("Account service is temporarily unavailable. Try again shortly.");
        else setError("Could not create the account.");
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

  if (!sessionChecked) {
    return (
      <PortalShell title="Create an Openbentt account">
        <p className="ob-portal__hint">Checking session…</p>
      </PortalShell>
    );
  }

  if (sessionUser && !desktopSession) {
    return (
      <PortalShell title="Already signed in">
        <p className="ob-portal__note">
          Signed in as <strong>{sessionUser.username}</strong>. Continue to the web portal or sign out
          first to register another account.
        </p>
        <div className="ob-portal__actions ob-portal__actions--stack">
          <Link to="/account" className="ob-portal__btn-primary">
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
      title="Create an Openbentt account"
      footer={
        <p>
          Already registered?{" "}
          <Link to={desktopSession ? `/login?session=${encodeURIComponent(desktopSession)}` : "/login"}>
            Log in
          </Link>
        </p>
      }
    >
      {desktopSession ? (
        <p className="ob-portal__note">
          Create an account in this browser to finish Sync / Account setup in the desktop app. You can
          close this tab after it succeeds.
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
            pattern={"[A-Za-z0-9._\\-]+"}
          />
        </label>
        <label>
          Email <span className="ob-portal__optional">(optional)</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
          />
        </label>
        <label>
          Password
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
        <p className="ob-portal__hint">Use at least 10 characters. Passwords are hashed before storage.</p>
        <p className="ob-portal__hint">
          By registering you agree to the{" "}
          <Link to="/terms">Terms of Service</Link> and{" "}
          <Link to="/privacy">Privacy Policy</Link>.
        </p>
        {error ? (
          <p className="ob-portal__error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="ob-portal__submit" disabled={busy}>
          {busy ? "Creating…" : "Register"}
        </button>
      </form>
    </PortalShell>
  );
}
