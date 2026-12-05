import React from "react";
import { Link } from "react-router-dom";
import type { PortalPanel } from "./portalSession";

type PortalShellProps = {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Wider library-like dashboard chrome (account home). */
  dashboard?: boolean;
  /** Expand dash content for multi-pane views like Library. */
  wideContent?: boolean;
  /** Hide page heading for full-height embedded views (library SPA). */
  hideDashHead?: boolean;
  /** Collapse the account sidebar (library full chrome). */
  accountNavCollapsed?: boolean;
  onToggleAccountNav?: () => void;
  /** auth = narrow card; support = wider help card with product nav. */
  layout?: "auth" | "support";
  activePanel?: PortalPanel;
  onPanelChange?: (panel: PortalPanel) => void;
};

const DASH_NAV: { id: PortalPanel; label: string }[] = [
  { id: "account", label: "Account" },
  { id: "sync", label: "Sync & data" },
  { id: "security", label: "Security" },
  { id: "settings", label: "Settings" },
  { id: "library", label: "Library" },
  { id: "download", label: "Download desktop" },
];

/** Quiet account chrome — closer to Openbentt desktop panes than marketing. */
export function PortalShell({
  title,
  children,
  footer,
  dashboard = false,
  wideContent = false,
  hideDashHead = false,
  accountNavCollapsed = false,
  onToggleAccountNav,
  layout = "auth",
  activePanel = "account",
  onPanelChange,
}: PortalShellProps) {
  if (dashboard) {
    const dashClass = [
      "ob-portal",
      "ob-portal--dashboard",
      wideContent ? "ob-portal--wide" : null,
      accountNavCollapsed ? "ob-portal--nav-collapsed" : null,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <div className={dashClass}>
        <aside
          id="ob-portal-account-nav"
          className="ob-portal__side"
          aria-label="Account navigation"
          hidden={accountNavCollapsed}
        >
          <Link to="/" className="ob-portal__brand">
            <img src="/openbentt-logo.svg" alt="" width={28} height={28} />
            <span>Openbentt</span>
          </Link>
          <nav className="ob-portal__side-nav">
            {DASH_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                className={activePanel === item.id ? "is-active" : undefined}
                aria-current={activePanel === item.id ? "page" : undefined}
                onClick={() => onPanelChange?.(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="ob-portal__side-foot">
            <Link to="/support">Help & Sync</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/">Marketing site</Link>
          </div>
        </aside>
        <div className="ob-portal__dash-main">
          {onToggleAccountNav ? (
            <div className="ob-portal__dash-toolbar">
              <button
                type="button"
                className="ob-portal__nav-toggle"
                aria-expanded={!accountNavCollapsed}
                aria-controls="ob-portal-account-nav"
                onClick={onToggleAccountNav}
              >
                {accountNavCollapsed ? "Account menu" : "Hide account menu"}
              </button>
            </div>
          ) : null}
          {!hideDashHead ? (
            <header className="ob-portal__dash-head">
              <h1>{title}</h1>
            </header>
          ) : null}
          <div
            className={
              hideDashHead
                ? "ob-portal__dash-body ob-portal__dash-body--flush"
                : "ob-portal__dash-body"
            }
          >
            {children}
          </div>
          {footer ? <div className="ob-portal__footer">{footer}</div> : null}
        </div>
      </div>
    );
  }

  const isSupport = layout === "support";

  return (
    <div className={isSupport ? "ob-portal ob-portal--support" : "ob-portal"}>
      <header className="ob-portal__top">
        <Link to="/" className="ob-portal__brand">
          <img src="/openbentt-logo.svg" alt="" width={28} height={28} />
          <span>Openbentt</span>
        </Link>
        <nav className="ob-portal__nav" aria-label={isSupport ? "Support" : "Account"}>
          {isSupport ? (
            <>
              <Link to="/">Home</Link>
              <Link to="/support">Help</Link>
              <Link to="/download">Download</Link>
              <Link to="/account">Account</Link>
              <Link to="/login">Log In</Link>
            </>
          ) : (
            <>
              <Link to="/login">Log In</Link>
              <Link to="/signup">Register</Link>
            </>
          )}
        </nav>
      </header>
      <main className={isSupport ? "ob-portal__main ob-portal__main--support" : "ob-portal__main"}>
        <div className="ob-portal__card">
          <h1>{title}</h1>
          {children}
        </div>
        {footer ? <div className="ob-portal__footer">{footer}</div> : null}
      </main>
    </div>
  );
}
