import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";
import { CONTACT_PAGE_URL, SUPPORT_EMAIL, supportMailto } from "@/lib/feedback";

type Topic = {
  title: string;
  summary: string;
  steps: string[];
  related?: { label: string; to: string }[];
};

const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Openbentt Sync support")}`;

const TOPICS: Record<string, Topic> = {
  "": {
    title: "Openbentt Help",
    summary:
      "Sync, connection, and account troubleshooting for Openbentt desktop and the secured Openbentt cloud database.",
    steps: [
      "Openbentt Sync uploads library metadata (titles, authors, collections, notes, tags) to your private Openbentt account over HTTPS.",
      "PDF and attachment files stay on this computer unless you enable a separate file-sync option.",
      "Use the guides below for connection errors, sync conflicts, and account security.",
    ],
    related: [
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Account & security", to: "/account" },
      { label: "Email support", to: SUPPORT_MAILTO },
      { label: "Contact form", to: CONTACT_PAGE_URL },
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
      { label: "Download desktop", to: "/download" },
    ],
  },
  sync: {
    title: "Openbentt Sync",
    summary:
      "Openbentt Sync keeps library metadata in Openbentt’s secured cloud database for your account.",
    steps: [
      "Sign in under Edit → Preferences → Sync (or Account) with your Openbentt username and password.",
      "Click the sync icon in the toolbar. Metadata syncs to openbentt.cogerphere.com over HTTPS.",
      "If you see an account-mismatch dialog, choose Backup + Migrate to keep local items and reassign Sync to the signed-in account.",
      "Local PDFs and attachments are not deleted by Backup + Migrate.",
      "Need a password reset? Use Forgot password on the portal, then sign in again on desktop.",
    ],
    related: [
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "SSL certificate errors", to: "/support/kb/ssl_certificate_error" },
      { label: "Account settings", to: "/account#sync" },
      { label: "Download desktop", to: "/download" },
      { label: "All help topics", to: "/support" },
    ],
  },
  connection_error: {
    title: "Connection error",
    summary:
      "Openbentt could not reach the Openbentt Sync servers at openbentt.cogerphere.com. This is an Openbentt network or connectivity issue on your side of the connection.",
    steps: [
      "Confirm this computer is online (browser or other apps can reach the internet).",
      "Check firewalls, VPN, or proxy settings that might block https://openbentt.cogerphere.com.",
      "If you use a corporate SSL-inspecting proxy, trust the intermediate certificate or temporarily disable inspection for Openbentt.",
      "Sign out and sign back in under Preferences → Sync with your Openbentt account, then retry Sync.",
      `If it still fails, note the exact error text and contact ${SUPPORT_EMAIL} (include your Openbentt version), or use Account → Sync & data on the portal.`,
    ],
    related: [
      { label: "SSL certificate errors", to: "/support/kb/ssl_certificate_error" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Download desktop", to: "/download" },
      { label: "Account & Sync", to: "/account#sync" },
      { label: "Contact support", to: SUPPORT_MAILTO },
    ],
  },
  ssl_certificate_error: {
    title: "SSL certificate error",
    summary:
      "Openbentt could not establish a secure connection to the Openbentt Sync servers.",
    steps: [
      "System time must be correct — wrong clocks break TLS.",
      "Corporate proxies that rewrite HTTPS often cause this. Trust the proxy CA or bypass inspection for openbentt.cogerphere.com.",
      "Antivirus HTTPS scanning can also interfere; allowlist Openbentt if needed.",
      "Retry sync after fixing the certificate trust path.",
      `Still blocked? Email ${SUPPORT_EMAIL} with the exact certificate error and your Openbentt version.`,
    ],
    related: [
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Download desktop", to: "/download" },
    ],
  },
  unknown_data_error: {
    title: "Unknown or invalid sync data",
    summary:
      "Some library data could not be applied during Openbentt Sync. Other items can still sync.",
    steps: [
      "Update Openbentt to the latest build from the Download page.",
      "Sync again after updating.",
      `If one library keeps failing, note whether it is My Library or a group, then contact ${SUPPORT_EMAIL} with your Openbentt version and the exact error.`,
    ],
    related: [
      { label: "Download Openbentt", to: "/download" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Contact support", to: SUPPORT_MAILTO },
    ],
  },
  encrypted_filenames: {
    title: "Encrypted filenames / file create error",
    summary:
      "Openbentt could not create a file under the library storage folder — often due to filesystem encryption or path limits.",
    steps: [
      "Confirm the Openbentt data directory is on a writable local disk (not a locked network share).",
      "Avoid placing the data directory inside a cloud-synced folder that encrypts or locks filenames.",
      "Shorten very long attachment filenames and try again.",
      "See also data-directory guidance under Sync help.",
    ],
    related: [
      { label: "Sync overview", to: "/support/sync" },
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "Download desktop", to: "/download" },
    ],
  },
  corrupted_database: {
    title: "Database integrity / repair",
    summary: "Openbentt detected problems in the local library database.",
    steps: [
      "Quit Openbentt completely.",
      "Back up your Openbentt data directory before trying repairs.",
      "Restart Openbentt and allow any built-in integrity check to run.",
      `If the library still will not open, restore from a recent backup or contact ${SUPPORT_EMAIL} with your Openbentt version and Report ID.`,
    ],
    related: [
      { label: "Account & backups", to: "/account#sync" },
      { label: "Contact support", to: SUPPORT_MAILTO },
      { label: "Download desktop", to: "/download" },
    ],
  },
  preferences: {
    title: "Preferences help",
    summary: "Openbentt preferences control sync, export, cite, and advanced options.",
    steps: [
      "Open Edit → Preferences (Openbentt → Settings on macOS).",
      "Sync / Account: sign in to Openbentt Sync for the secured cloud database.",
      "General & Advanced: data directory, file renaming, and resets.",
      "For sync troubleshooting, start with the Sync guide.",
    ],
    related: [
      { label: "Sync overview", to: "/support/sync" },
      { label: "Account settings", to: "/account" },
      { label: "Download desktop", to: "/download" },
    ],
  },
  connector: {
    title: "Browser connector",
    summary:
      "The Openbentt browser extension saves the page you are reading into the desktop library, or into your account when the desktop app is closed.",
    steps: [
      "Install the Openbentt extension in Chrome, Edge, or Firefox.",
      "Leave Openbentt desktop running. The extension talks only to 127.0.0.1 port 23119.",
      "Click the toolbar button. Choose the collection and add tags in the save popup.",
      "If the desktop app is not running, use Save to Openbentt account. The item arrives on the desktop at the next sync.",
    ],
    related: [
      { label: "Download desktop", to: "/download" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Account", to: "/account#sync" },
    ],
  },
  "pdf-tools": {
    title: "PDF tools",
    summary:
      "Openbentt reads PDF text with the tools shipped in the desktop app. There is no separate download from another site.",
    steps: [
      "Install the desktop app from the Download page.",
      "Open a PDF in the reader. Text extraction uses the bundled tools.",
      "If a PDF has no selectable text, it is a scan. Openbentt does not send it to a third-party OCR service.",
    ],
    related: [
      { label: "Download desktop", to: "/download" },
      { label: "Help home", to: "/support" },
    ],
  },
};

const ALIASES: Record<string, string> = {
  connection_error: "connection_error",
  ssl_certificate_error: "ssl_certificate_error",
  unknown_data_error: "unknown_data_error",
  encrypted_filenames: "encrypted_filenames",
  corrupted_database: "corrupted_database",
  sync: "sync",
  sync_reset_options: "sync",
  locating_missing_zotero_data: "sync",
  data_directory_in_cloud_storage_folder: "encrypted_filenames",
  linux_keyring: "preferences",
  attachment_title_vs_filename: "preferences",
  files_not_syncing: "sync",
  missing_linked_file: "sync",
  newer_db_version: "unknown_data_error",
  unable_to_load_translators_and_styles: "preferences",
  general: "preferences",
  export: "preferences",
  cite: "preferences",
  advanced: "preferences",
  reset: "sync",
  connector: "connector",
  "pdf-tools": "pdf-tools",
};

function resolveTopic(slug?: string): { key: string; topic: Topic } {
  if (!slug) return { key: "", topic: TOPICS[""] };
  const mapped = ALIASES[slug] ?? (TOPICS[slug] ? slug : "");
  return { key: mapped, topic: TOPICS[mapped] ?? TOPICS[""] };
}

function slugFromPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/support") return "";
  const kb = clean.match(/^\/support\/kb\/([^/]+)$/);
  if (kb) return kb[1];
  const pref = clean.match(/^\/support\/preferences\/([^/]+)$/);
  if (pref) return pref[1];
  const topic = clean.match(/^\/support\/([^/]+)$/);
  if (topic) return topic[1];
  return "";
}

function crumbLabel(key: string, title: string) {
  if (!key) return "Help";
  return title;
}

export default function SupportPage() {
  const { pathname } = useLocation();
  const slug = useMemo(() => slugFromPath(pathname), [pathname]);
  const { key, topic } = useMemo(() => resolveTopic(slug), [slug]);

  useEffect(() => {
    applyPageSeo({
      title: `${topic.title} — Openbentt`,
      description: topic.summary,
      path: pathname.replace(/\/+$/, "") || "/support",
    });
  }, [topic, pathname]);

  return (
    <PortalShell title={topic.title} layout="support">
      <div className="ob-support">
        <nav className="ob-support__crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          {key ? (
            <>
              <Link to="/support">Help</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{crumbLabel(key, topic.title)}</span>
            </>
          ) : (
            <span aria-current="page">Help</span>
          )}
        </nav>

        <p className="ob-support__summary">{topic.summary}</p>

        <ol className="ob-support__steps">
          {topic.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {topic.related?.length ? (
          <div className="ob-support__related">
            <p className="ob-support__related-label">Related</p>
            <ul>
              {topic.related.map((item) => (
                <li key={`${item.label}:${item.to}`}>
                  {item.to.startsWith("http") || item.to.startsWith("mailto:") ? (
                    <a href={item.to} {...(item.to.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.to}>{item.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="ob-support__cta">
          <a href={supportMailto(`Openbentt support — ${topic.title}`)} className="ob-portal__btn-primary">
            Email {SUPPORT_EMAIL}
          </a>
          <a href={CONTACT_PAGE_URL} className="ob-portal__btn-secondary" target="_blank" rel="noreferrer">
            Contact form
          </a>
          <Link to="/download" className="ob-portal__btn-secondary">
            Download desktop
          </Link>
          <Link to="/account" className="ob-portal__btn-secondary">
            Open account
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
