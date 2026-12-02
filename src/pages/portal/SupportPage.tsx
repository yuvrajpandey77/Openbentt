import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { PortalShell } from "./PortalShell";
import { applyPageSeo } from "@/lib/seo/pageSeo";

type Topic = {
  title: string;
  summary: string;
  steps: string[];
  related?: { label: string; to: string }[];
};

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
      { label: "Account settings", to: "/account#sync" },
      { label: "All help topics", to: "/support" },
    ],
  },
  connection_error: {
    title: "Connection error",
    summary:
      "Openbentt could not reach the Openbentt Sync servers. This is an Openbentt network issue — not a Zotero.org problem.",
    steps: [
      "Confirm this computer is online (browser, other apps).",
      "Check firewalls, VPN, or proxy settings that might block https://openbentt.cogerphere.com.",
      "If you use a corporate SSL-inspecting proxy, trust the intermediate certificate or temporarily disable inspection for Openbentt.",
      "Sign out and sign back in under Preferences → Sync with your Openbentt account.",
      "Retry sync. If it still fails, note the exact error text and open a GitHub issue with your Openbentt version.",
    ],
    related: [
      { label: "SSL certificate errors", to: "/support/kb/ssl_certificate_error" },
      { label: "Sync overview", to: "/support/sync" },
      { label: "Report an issue", to: "https://github.com/yuvrajpandey77/Openbentt/issues" },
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
    ],
    related: [
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "Sync overview", to: "/support/sync" },
    ],
  },
  unknown_data_error: {
    title: "Unknown or invalid sync data",
    summary:
      "Some library data could not be applied during Openbentt Sync. Other items can still sync.",
    steps: [
      "Update Openbentt to the latest build from the Download page.",
      "Sync again after updating.",
      "If one library keeps failing, note whether it is My Library or a group, then report the error with your Openbentt version.",
    ],
    related: [
      { label: "Download Openbentt", to: "/download" },
      { label: "Sync overview", to: "/support/sync" },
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
    ],
  },
  corrupted_database: {
    title: "Database integrity / repair",
    summary:
      "Openbentt detected problems in the local library database.",
    steps: [
      "Quit Openbentt completely.",
      "Back up your Openbentt data directory before trying repairs.",
      "Restart Openbentt and allow any built-in integrity check to run.",
      "If the library still will not open, restore from a recent backup or contact support with your Openbentt version and Report ID.",
    ],
    related: [
      { label: "Account & backups", to: "/account#sync" },
      { label: "Report an issue", to: "https://github.com/yuvrajpandey77/Openbentt/issues" },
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

export default function SupportPage() {
  const { pathname } = useLocation();
  const slug = useMemo(() => slugFromPath(pathname), [pathname]);
  const { topic } = useMemo(() => resolveTopic(slug), [slug]);

  useEffect(() => {
    applyPageSeo({
      title: `${topic.title} — Openbentt`,
      description: topic.summary,
      path: pathname.replace(/\/+$/, "") || "/support",
    });
  }, [topic, pathname]);

  return (
    <PortalShell title={topic.title}>
      <div className="ob-support">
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
                <li key={item.to}>
                  {item.to.startsWith("http") ? (
                    <a href={item.to} target="_blank" rel="noreferrer">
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
        <div className="ob-portal__actions" style={{ marginTop: "1.25rem" }}>
          <Link to="/account" className="ob-portal__btn-primary">
            Open account
          </Link>
          <Link to="/download" className="ob-portal__btn-secondary">
            Download desktop
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}
