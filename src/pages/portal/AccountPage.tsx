import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { SyncStatusBadge } from "@/components/sync/SyncStatusBadge";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";
import {
  SYNC_INSTRUCTIONS,
  deleteJson,
  fetchPortalUser,
  panelFromHash,
  postJson,
  type PortalPanel,
  type PortalUser,
} from "./portalSession";
import { OpenbenttWebLibrary } from "./OpenbenttWebLibrary";
import { CONTACT_PAGE_URL, SUPPORT_EMAIL, supportMailto } from "@/lib/feedback";

function errorMessage(code?: string) {
  switch (code) {
    case "invalid_credentials":
      return "Current password is incorrect.";
    case "rate_limited":
      return "Too many attempts. Try again later.";
    case "invalid":
      return "Check the form fields and try again.";
    case "unauthorized":
      return "Session expired. Sign in again.";
    case "network":
      return "Network error. Check your connection.";
    default:
      return "Something went wrong. Try again.";
  }
}

export default function AccountPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const desktopOk = params.get("desktop") === "1";
  const connectBrowser = params.get("connector") === "1";
  const [user, setUser] = useState<PortalUser | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [panel, setPanel] = useState<PortalPanel>(() =>
    typeof window !== "undefined" ? panelFromHash(window.location.hash) : "library",
  );
  const [accountNavOpen, setAccountNavOpen] = useState(() =>
    typeof window !== "undefined" ? panelFromHash(window.location.hash) !== "library" : false,
  );
  const [copied, setCopied] = useState(false);
  const [syncInfo, setSyncInfo] = useState<{ on?: boolean; lastSyncAt?: string | null } | null>(null);
  const [syncError, setSyncError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);

  const [logoutBusy, setLogoutBusy] = useState(false);

  const [clearBusy, setClearBusy] = useState(false);
  const [clearConfirm, setClearConfirm] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    applyPageSeo({
      title: "Account — Openbentt",
      description: "Your Openbentt account, sync data, and security settings.",
      path: "/account",
    });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const next = panelFromHash(window.location.hash);
      setPanel(next);
      setAccountNavOpen(next !== "library");
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = window.location.hash.replace(/^#/, "").trim();
    if (!id) {
      window.history.replaceState(null, "", "/account#library");
      setPanel("library");
      setAccountNavOpen(false);
    }
  }, []);

  const selectPanel = useCallback((next: PortalPanel) => {
    setPanel(next);
    setAccountNavOpen(next !== "library");
    setError("");
    setNotice("");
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
        if (!cancelled) {
          setUser(me);
          if (connectBrowser) {
            const linked = await fetch("/api/auth/connector/key", {
              method: "POST",
              credentials: "include",
            });
            const keyBody = await linked.json().catch(() => ({}));
            if (linked.ok && keyBody.apiKey && keyBody.userId) {
              document.dispatchEvent(
                new CustomEvent("openbentt-connector-key", {
                  detail: { apiKey: keyBody.apiKey, userId: keyBody.userId },
                }),
              );
              setNotice("Browser extension connected. Return to the page and save again.");
              setPanel("sync");
            } else {
              setError("Could not connect the browser extension.");
            }
          }
        }
        const lib = await fetch("/api/auth/library", { credentials: "include" });
        const body = await lib.json().catch(() => ({}));
        if (!cancelled) {
          if (lib.ok && body.library) setSyncInfo(body.library.sync || { on: false });
          else setSyncError("Could not read sync status.");
        }
      } catch {
        if (!cancelled) setError("Could not load account.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, connectBrowser]);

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

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (newPassword.length < 10) {
      setError("New password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password confirmation does not match.");
      return;
    }
    setPwBusy(true);
    const result = await postJson("/api/auth/change-password", {
      currentPassword,
      newPassword,
    });
    setPwBusy(false);
    if (!result.ok) {
      setError(errorMessage(result.error));
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setNotice("Password updated. Other sessions and desktop API keys were revoked.");
  }

  async function logoutAll() {
    setError("");
    setNotice("");
    setLogoutBusy(true);
    const result = await postJson("/api/auth/logout-all");
    setLogoutBusy(false);
    if (!result.ok) {
      setError(errorMessage(result.error));
      return;
    }
    navigate("/login", { replace: true });
  }

  async function clearLibrary() {
    setError("");
    setNotice("");
    setClearBusy(true);
    const result = await deleteJson("/api/auth/library");
    setClearBusy(false);
    setClearConfirm(false);
    if (!result.ok) {
      setError(errorMessage(result.error));
      return;
    }
    setNotice("Synced cloud library cleared. Local desktop files were not touched.");
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (deleteConfirm !== "DELETE") {
      setError('Type DELETE to confirm account deletion.');
      return;
    }
    setDeleteBusy(true);
    const result = await deleteJson("/api/auth/account", {
      password: deletePassword,
      confirm: "DELETE",
    });
    setDeleteBusy(false);
    if (!result.ok) {
      setError(errorMessage(result.error));
      return;
    }
    navigate("/signup", { replace: true });
  }

  const titles: Record<PortalPanel, string> = {
    account: "Your account",
    sync: "Sync & data",
    security: "Security",
    settings: "Settings",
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
    <PortalShell
      title={titles[panel]}
      dashboard
      wideContent={panel === "library"}
      hideDashHead={panel === "library"}
      accountNavCollapsed={panel === "library" && !accountNavOpen}
      onToggleAccountNav={() => setAccountNavOpen((open) => !open)}
      activePanel={panel}
      onPanelChange={selectPanel}
    >
      {desktopOk && panel === "account" ? (
        <p className="ob-portal__success" role="status">
          Desktop linked. Return to Openbentt — your account key is ready.
        </p>
      ) : null}
      {notice ? (
        <p className="ob-portal__success" role="status">
          {notice}
        </p>
      ) : null}
      {error ? <p className="ob-portal__error">{error}</p> : null}

      {panel === "account" ? (
        <section className="ob-portal__pane" aria-labelledby="account-heading">
          <h2 id="account-heading">Account overview</h2>
          <p className="ob-portal__pane-body">
            Signed in to Openbentt. Sync from desktop stores library metadata in Openbentt’s secured
            database for this account only.
          </p>
          {user ? (
            <dl className="ob-portal__meta">
              <div>
                <dt>Username</dt>
                <dd>{user.username}</dd>
              </div>
              <div>
                <dt>Display name</dt>
                <dd>{user.displayName || "—"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email || "—"}</dd>
              </div>
              <div>
                <dt>Account id</dt>
                <dd className="ob-portal__mono">{user.id}</dd>
              </div>
            </dl>
          ) : null}
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-secondary" onClick={() => selectPanel("security")}>
              Security settings
            </button>
            <button type="button" className="ob-portal__btn-primary" onClick={signOut}>
              Sign out
            </button>
          </div>
        </section>
      ) : null}

      {panel === "sync" ? (
        <section className="ob-portal__pane" aria-labelledby="sync-heading">
          <h2 id="sync-heading">Sync &amp; data</h2>
          <SyncStatusBadge sync={syncInfo} error={syncError} />
          <p className="ob-portal__pane-body">
            Desktop Sync uploads library metadata (titles, authors, collections, notes, tags) to
            Openbentt’s secured cloud database over HTTPS. Data stays private to your account.
          </p>
          <div className="ob-portal__callout">
            <h3>What is stored in the cloud</h3>
            <ul>
              <li>Item metadata, collections, tags, and notes</li>
              <li>Sync versions used for incremental updates</li>
            </ul>
            <h3>What stays on your computer</h3>
            <ul>
              <li>PDF and attachment files in the local data directory</li>
              <li>Local preferences and caches</li>
            </ul>
          </div>
          <p className="ob-portal__status">
            Status:{" "}
            <strong>{desktopOk ? "Desktop linked this visit" : "Signed in on web"}</strong>
          </p>
          <ol className="ob-portal__steps">
            <li>Open Sync / Account in Openbentt desktop.</li>
            <li>Sign in — approve the browser window that opens.</li>
            <li>If the account-mismatch dialog appears, choose Backup + Migrate.</li>
            <li>Return to desktop and Sync to upload metadata.</li>
          </ol>
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-primary" onClick={copySyncInstructions}>
              {copied ? "Copied" : "Copy sync instructions"}
            </button>
            <button type="button" className="ob-portal__btn-secondary" onClick={() => selectPanel("library")}>
              Browse library
            </button>
            <a className="ob-portal__btn-secondary" href="/openbentt-connector-11.0.6.zip">
              Download browser extension
            </a>
          </div>
        </section>
      ) : null}

      {panel === "security" ? (
        <div className="ob-portal__stack">
          <section className="ob-portal__pane" aria-labelledby="password-heading">
            <h2 id="password-heading">Change password</h2>
            <p className="ob-portal__pane-body">
              Updates your password and signs out other web sessions and desktop API keys.
            </p>
            <form className="ob-portal__form" onSubmit={changePassword}>
              <label>
                Current password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </label>
              <label>
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={10}
                  required
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={10}
                  required
                />
              </label>
              <div className="ob-portal__actions">
                <button type="submit" className="ob-portal__btn-primary" disabled={pwBusy}>
                  {pwBusy ? "Updating…" : "Update password"}
                </button>
              </div>
            </form>
          </section>

          <section className="ob-portal__pane" aria-labelledby="sessions-heading">
            <h2 id="sessions-heading">Sessions &amp; devices</h2>
            <p className="ob-portal__pane-body">
              Sign out everywhere: clears web cookies and revokes desktop Sync API keys. You will need
              to sign in again on this browser and re-link desktop.
            </p>
            <div className="ob-portal__actions">
              <button
                type="button"
                className="ob-portal__btn-secondary"
                onClick={logoutAll}
                disabled={logoutBusy}
              >
                {logoutBusy ? "Signing out…" : "Log out all sessions"}
              </button>
            </div>
          </section>

          <section className="ob-portal__pane ob-portal__pane--danger" aria-labelledby="danger-heading">
            <h2 id="danger-heading">Danger zone</h2>
            <div className="ob-portal__danger-block">
              <h3>Clear synced library</h3>
              <p>
                Deletes cloud metadata for this account only. Local desktop files and libraries are
                not removed.
              </p>
              {!clearConfirm ? (
                <button
                  type="button"
                  className="ob-portal__btn-danger-outline"
                  onClick={() => setClearConfirm(true)}
                >
                  Clear synced library…
                </button>
              ) : (
                <div className="ob-portal__actions">
                  <button
                    type="button"
                    className="ob-portal__btn-danger"
                    onClick={clearLibrary}
                    disabled={clearBusy}
                  >
                    {clearBusy ? "Clearing…" : "Yes, clear cloud library"}
                  </button>
                  <button
                    type="button"
                    className="ob-portal__btn-secondary"
                    onClick={() => setClearConfirm(false)}
                    disabled={clearBusy}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="ob-portal__danger-block">
              <h3>Delete account</h3>
              <p>
                Permanently deletes this account, synced library, sessions, and API keys. This cannot
                be undone.
              </p>
              <form className="ob-portal__form" onSubmit={deleteAccount}>
                <label>
                  Password
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Type DELETE to confirm
                  <input
                    type="text"
                    autoComplete="off"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder="DELETE"
                    required
                  />
                </label>
                <div className="ob-portal__actions">
                  <button type="submit" className="ob-portal__btn-danger" disabled={deleteBusy}>
                    {deleteBusy ? "Deleting…" : "Delete account"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      ) : null}

      {panel === "settings" ? (
        <section className="ob-portal__pane" aria-labelledby="settings-heading">
          <h2 id="settings-heading">Settings</h2>
          <p className="ob-portal__pane-body">
            Profile fields below are managed from signup. Password and session controls live under
            Security.
          </p>
          {user ? (
            <dl className="ob-portal__meta">
              <div>
                <dt>Display name</dt>
                <dd>{user.displayName || "—"}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email || "—"}</dd>
              </div>
              <div>
                <dt>Web session</dt>
                <dd>Active on this browser (cookie-based)</dd>
              </div>
            </dl>
          ) : null}
          <div className="ob-portal__actions">
            <button type="button" className="ob-portal__btn-secondary" onClick={() => selectPanel("security")}>
              Open security
            </button>
            <Link to="/forgot-password" className="ob-portal__btn-secondary">
              Password reset email
            </Link>
          </div>
        </section>
      ) : null}

      {panel === "download" ? (
        <section className="ob-portal__pane" aria-labelledby="download-heading">
          <h2 id="download-heading">Desktop app</h2>
          <p className="ob-portal__pane-body">
            Openbentt Desktop (Linux) is the Sync client — about 114 MB compressed. Install, sign in,
            and sync library metadata to your secured Openbentt account. Updates and bug reports:
            Help → About for version/BuildID, then Support or support@cogerphere.com.
          </p>
          <div className="ob-portal__actions">
            <Link to="/download" className="ob-portal__btn-primary">
              Download Openbentt Desktop
            </Link>
            <a href={supportMailto()} className="ob-portal__btn-secondary">
              Email {SUPPORT_EMAIL}
            </a>
            <a href={CONTACT_PAGE_URL} className="ob-portal__btn-secondary" target="_blank" rel="noreferrer">
              Contact form
            </a>
          </div>
        </section>
      ) : null}

      {panel === "library" ? (
        <OpenbenttWebLibrary onOpenSync={() => selectPanel("sync")} />
      ) : null}
    </PortalShell>
  );
}
