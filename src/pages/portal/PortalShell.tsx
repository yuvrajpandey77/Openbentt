import React from "react";
import { Link } from "react-router-dom";
import type { PortalPanel } from "./portalSession";

type PortalShellProps = {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Wider library-like dashboard chrome (account home). */
  dashboard?: boolean;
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
  activePanel = "account",
  onPanelChange,
}: PortalShellProps) {
  if (dashboard) {
    return (
      <div className="ob-portal ob-portal--dashboard">
        <aside className="ob-portal__side" aria-label="Account navigation">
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
            <Link to="/">Marketing site</Link>
          </div>
        </aside>
        <div className="ob-portal__dash-main">
          <header className="ob-portal__dash-head">
            <h1>{title}</h1>
          </header>
          <div className="ob-portal__dash-body">{children}</div>
          {footer ? <div className="ob-portal__footer">{footer}</div> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="ob-portal">
      <header className="ob-portal__top">
        <Link to="/" className="ob-portal__brand">
          <img src="/openbentt-logo.svg" alt="" width={28} height={28} />
          <span>Openbentt</span>
        </Link>
        <nav className="ob-portal__nav" aria-label="Account">
          <Link to="/login">Log In</Link>
          <Link to="/signup">Register</Link>
        </nav>
      </header>
      <main className="ob-portal__main">
        <div className="ob-portal__card">
          <h1>{title}</h1>
          {children}
        </div>
        {footer ? <div className="ob-portal__footer">{footer}</div> : null}
      </main>
    </div>
  );
}
