import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";
import {
  SYNC_INSTRUCTIONS,
  fetchPortalUser,
  panelFromHash,
  type PortalPanel,
  type PortalUser,
} from "./portalSession";

export default function AccountPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const desktopOk = params.get("desktop") === "1";
  const [user, setUser] = useState<PortalUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<PortalPanel>(() =>
    typeof window !== "undefined" ? panelFromHash(window.location.hash) : "account",
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Account — Openbentt",
      description: "Your Openbentt account.",
      path: "/account",
    });
  }, []);

  useEffect(() => {
    const onHash = () => setPanel(panelFromHash(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const selectPanel = useCallback((next: PortalPanel) => {
    setPanel(next);
    const nextHash = `#${next}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", `/account${nextHash}`);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await fetchPortalUser();
        if (!me) {
          if (!cancelled) navigate("/login", { replace: true });
          return;
        }
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) setError("Could not load account.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    navigate("/login", { replace: true });
  }

  async function copySyncInstructions() {
    try {
      await navigator.clipboard.writeText(SYNC_INSTRUCTIONS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const titles: Record<PortalPanel, string> = {
    account: "Your account",
    sync: "Sync status",
    download: "Download desktop",
    library: "Library",
  };

  if (loading) {
    return (
      <PortalShell title="Account" dashboard activePanel={panel} onPanelChange={selectPanel}>
        <p className="ob-portal__hint">Loading…</p>
      </PortalShell>
    );
  }

  return (
    <PortalShell title={titles[panel]} dashboard activePanel={panel} onPanelChange={selectPanel}>
      {desktopOk && panel === "account" ? (
        <p className="ob-portal__success" role="status">
          Desktop linked. Return to Openbentt — your account key is ready.
        </p>
      ) : null}
      {error ? <p className="ob-portal__error">{error}</p> : null}

      {panel === "account" ? (
        <section className="ob-portal__pane" aria-labelledby="account-heading">
          <h2 id="account-heading">Profile</h2>
          {user ? (
            <dl className="ob-portal__meta">
              <div>
                <dt>Username</dt>
                <dd>{user.username}</dd>
              </div>
              <div>
                <dt>Display name</dt>
                <dd>{user.displayName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email || "—"}</dd>
              </div>
            </dl>
          ) : null}
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-primary" onClick={signOut}>
              Sign out
            </button>
          </div>
        </section>
      ) : null}

      {panel === "sync" ? (
        <section className="ob-portal__pane" aria-labelledby="sync-heading">
          <h2 id="sync-heading">Desktop sync</h2>
          <p className="ob-portal__pane-body">
            Link from the desktop app. Library sync is incremental.
          </p>
          <p className="ob-portal__status">
            Status:{" "}
            <strong>{desktopOk ? "Desktop linked this visit" : "Signed in on web"}</strong>
          </p>
          <ol className="ob-portal__steps">
            <li>Open Sync / Account in Openbentt desktop.</li>
            <li>Sign in — approve the browser window that opens.</li>
            <li>Return to the desktop app.</li>
          </ol>
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-primary" onClick={copySyncInstructions}>
              {copied ? "Copied" : "Copy sync instructions"}
            </button>
            <button type="button" className="ob-portal__btn-secondary" onClick={() => selectPanel("download")}>
              Get desktop installers
            </button>
          </div>
        </section>
      ) : null}

      {panel === "download" ? (
        <section className="ob-portal__pane" aria-labelledby="download-heading">
          <h2 id="download-heading">Desktop app</h2>
          <p className="ob-portal__pane-body">
            Research, Notebook, agents, and local models live in the desktop app.
          </p>
          <div className="ob-portal__actions">
            <Link to="/download" className="ob-portal__btn-primary">
              Get desktop installers
            </Link>
          </div>
        </section>
      ) : null}

      {panel === "library" ? (
        <section className="ob-portal__pane" aria-labelledby="library-heading">
          <h2 id="library-heading">Library</h2>
          <p className="ob-portal__pane-body">
            Papers and collections stay on desktop. This portal is identity and sync only.
          </p>
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-secondary" onClick={() => selectPanel("sync")}>
              View sync status
            </button>
            <Link to="/download" className="ob-portal__btn-primary">
              Get desktop installers
            </Link>
          </div>
        </section>
      ) : null}
    </PortalShell>
  );
}
