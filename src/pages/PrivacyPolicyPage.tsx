import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { LegalDocLayout } from "@/components/marketing/LegalDocLayout";
import { applyPageSeo, marketingSeo } from "@/lib/seo/pageSeo";
import { CONTACT_PAGE_URL, SUPPORT_EMAIL } from "@/lib/feedback";
import { GITHUB_REPO } from "@/config/releaseDownloads";

const UPDATED = "3 December 2026";

/**
 * Privacy Policy grounded in implemented portal/Sync behavior.
 * Does not invent legal entity names, addresses, DPOs, or jurisdictions.
 */
const PrivacyPolicyPage: React.FC = () => {
  useEffect(() => {
    applyPageSeo(marketingSeo.privacy);
  }, []);

  const githubUrl = GITHUB_REPO ? `https://github.com/${GITHUB_REPO}` : null;

  return (
    <LegalDocLayout
      title="Privacy Policy"
      updated={UPDATED}
      other={{ label: "Terms of Service", to: "/terms" }}
    >
      <p>
        This Privacy Policy describes how the operator of Openbentt / Cogerphere (“we”, “us”)
        handles information when you use the Openbentt web portal and marketing site at{" "}
        <strong>openbentt.cogerphere.com</strong>, optional Openbentt Sync, and related account
        features. The Openbentt desktop application can run largely offline; Sync and portal
        accounts are optional.
      </p>
      <p>
        This is a product disclosure based on how the service is built today—not legal advice. If
        something here conflicts with a feature you see in the product, the implemented controls in
        Account and Help take precedence until this page is updated.
      </p>

      <h2>1. Who this covers</h2>
      <ul>
        <li>
          Visitors to the marketing pages (home, download, news, help) and this legal content.
        </li>
        <li>People who create an Openbentt portal account (username + password; email optional).</li>
        <li>
          People who enable Openbentt Sync from the desktop client to store library{" "}
          <em>metadata</em> in Openbentt’s secured cloud database.
        </li>
        <li>
          People who optionally share an email for download / release notes (you can always skip).
        </li>
      </ul>

      <h2>2. What we collect</h2>
      <h3>Account data</h3>
      <p>When you register or use the portal, we store:</p>
      <ul>
        <li>Username, password hash (passwords are hashed before storage; we do not store plaintext passwords), optional email, optional display name.</li>
        <li>
          Web session records tied to an <code>ob_session</code> cookie (about 14 days), which may
          include session identifiers and, where recorded by the service, user-agent and IP
          associated with the session.
        </li>
        <li>
          Desktop Sync API keys issued when you link Openbentt Desktop to your account (used to
          authenticate Sync; revocable from Account → Security).
        </li>
        <li>
          Password-reset tokens when you request a reset (sent by email when mail delivery is
          configured).
        </li>
      </ul>

      <h3>Synced library metadata</h3>
      <p>
        Openbentt Sync uploads library metadata for your account over HTTPS—for example titles,
        authors, collections, notes, and tags—into Openbentt’s secured database (Neon / Postgres via{" "}
        <code>DATABASE_URL</code>). That data is private to your account.
      </p>
      <p>
        <strong>Attachments and PDFs stay on your computer</strong> with the desktop app. Hosted
        attachment / file storage is not offered yet; Sync file-storage endpoints are stubbed so the
        desktop client does not upload attachment binaries to our servers.
      </p>

      <h3>Optional download signup</h3>
      <p>
        If you choose to leave an email before downloading, we may store that email plus limited
        context (platform, asset id, source, version, optional interest tags, timestamp). Storage
        prefers the same database when configured; otherwise optional webhook destinations may be
        used. Skipping the dialog does not block the download.
      </p>

      <h3>Support messages</h3>
      <p>
        If you email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or use{" "}
        <a href={CONTACT_PAGE_URL} target="_blank" rel="noreferrer">
          cogerphere.com/contact
        </a>
        , we receive whatever you send (and any diagnostics you include).
      </p>

      <h3>What stays local on desktop</h3>
      <p>
        Chat history, Notebook / Paper Orchestra work, local GGUF weights, Research Labs files, and
        provider API tokens configured in the desktop app remain on your machine unless you
        deliberately send them through a third-party AI provider you configure yourself. Those
        providers are under <em>your</em> agreements with them—not Openbentt Sync.
      </p>

      <h2>3. Cookies, sessions, and analytics</h2>
      <ul>
        <li>
          <strong>Essential:</strong> the <code>ob_session</code> cookie keeps you signed in to the
          portal. Logging out, “Log out all sessions”, changing your password, or deleting your
          account clears or revokes these sessions and related desktop API keys as implemented in
          Account → Security.
        </li>
        <li>
          <strong>Marketing analytics:</strong> public marketing pages load Vercel Web Analytics.
          When a PostHog project key is configured for the build, PostHog may also run on marketing
          pages (page views; session recording disabled in our client config). These are for
          understanding site usage, not for reading your synced library.
        </li>
        <li>
          Optional download-signup preference flags may be stored in your browser’s{" "}
          <code>localStorage</code> so we do not keep asking after you sign up or skip.
        </li>
        <li>
          In-app workspace telemetry (separate from marketing) is opt-in via desktop Settings →
          Privacy when that surface is available.
        </li>
      </ul>
      <p>
        We do not maintain a separate “cookie wall” product; essential auth cookies are required for
        signed-in portal use. You can clear site data in your browser at any time.
      </p>

      <h2>4. How we use information</h2>
      <ul>
        <li>Provide accounts, Sync, password reset, and the library metadata browser on the portal.</li>
        <li>Secure the service (rate limits on auth and sensitive actions; session and API-key revocation).</li>
        <li>Respond to support requests.</li>
        <li>Optionally send release-related messages if you opted in via download signup.</li>
        <li>Operate and improve the marketing site using the analytics described above.</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>5. Infrastructure and processors we actually use</h2>
      <p>
        Depending on deployment configuration, Openbentt portal/Sync processing may involve:
      </p>
      <ul>
        <li>
          <strong>Vercel</strong> — hosting and serverless/API handlers for the site and portal; Web
          Analytics on marketing pages.
        </li>
        <li>
          <strong>Neon</strong> — Postgres database for accounts, sessions, API keys, and synced
          library metadata (and download-signup rows when that path is enabled).
        </li>
        <li>
          <strong>Resend</strong> — optional email delivery for password-reset messages when an API
          key is configured.
        </li>
        <li>
          <strong>PostHog</strong> — optional marketing analytics when a project key is configured.
        </li>
        <li>
          <strong>GitHub</strong> — public release artifacts and source hosting
          {githubUrl ? (
            <>
              {" "}
              (
              <a href={githubUrl} target="_blank" rel="noreferrer">
                {GITHUB_REPO}
              </a>
              )
            </>
          ) : null}
          . Downloading installers from GitHub is subject to GitHub’s own terms.
        </li>
      </ul>
      <p>
        Optional download-signup webhooks (generic or Discord) may exist in some environments; they
        only receive data if you submit the optional signup form.
      </p>

      <h2>6. Retention and deletion</h2>
      <ul>
        <li>
          <strong>Clear synced library</strong> (Account → Security) deletes cloud library metadata
          for your account. Local desktop libraries and files are not removed.
        </li>
        <li>
          <strong>Delete account</strong> permanently deletes the account, synced library metadata,
          sessions, and API keys as implemented in the portal. This cannot be undone from the UI.
        </li>
        <li>
          Web sessions expire (about 14 days) or end when you log out / log out everywhere.
        </li>
        <li>
          To request help with deletion or residual support mail, contact{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </li>
      </ul>

      <h2>7. Security</h2>
      <p>
        Sync and portal API traffic use HTTPS. Passwords are stored as hashes. Rate limiting applies
        to signup, login, password change, and account deletion. You can change your password,
        revoke all sessions and desktop keys, clear cloud metadata, or delete the account from the{" "}
        <Link to="/account">Account</Link> portal. No online service is perfectly secure; protect
        your password and desktop device.
      </p>

      <h2>8. Children</h2>
      <p>
        Openbentt is aimed at researchers and professionals. We do not knowingly create portal
        accounts for children under 16. If you believe a child’s data was submitted, contact{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>

      <h2>9. International users</h2>
      <p>
        The service is reachable over the internet. We have not published a specific corporate
        registration address or governing-law country on this page. Data may be processed in the
        regions used by our hosting and database providers. Contact us if you need regional
        processing details for your situation.
      </p>

      <h2>10. Changes</h2>
      <p>
        We may update this policy as the product changes. The “Last updated” date at the top will
        change when we do. Material changes that affect Sync or accounts will be reflected here and,
        where practical, noted in Help or News.
      </p>

      <h2>11. Contact</h2>
      <ul>
        <li>
          Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </li>
        <li>
          Contact form:{" "}
          <a href={CONTACT_PAGE_URL} target="_blank" rel="noreferrer">
            {CONTACT_PAGE_URL}
          </a>
        </li>
        <li>
          Help &amp; Sync: <Link to="/support">/support</Link>
        </li>
      </ul>
    </LegalDocLayout>
  );
};

export default PrivacyPolicyPage;
