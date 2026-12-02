import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { LegalDocLayout } from "@/components/marketing/LegalDocLayout";
import { applyPageSeo, marketingSeo } from "@/lib/seo/pageSeo";
import { CONTACT_PAGE_URL, SUPPORT_EMAIL } from "@/lib/feedback";
import { GITHUB_REPO } from "@/config/releaseDownloads";
import { cogerphereWebsite } from "@/config/marketingContent";

const UPDATED = "3 December 2026";

/**
 * Terms of Service grounded in the hosted portal/Sync product and LICENSE notes.
 * Avoids fabricating entity, venue, or warranty language beyond product facts.
 */
const TermsOfServicePage: React.FC = () => {
  useEffect(() => {
    applyPageSeo(marketingSeo.terms);
  }, []);

  const githubUrl = GITHUB_REPO ? `https://github.com/${GITHUB_REPO}` : null;
  const desktopSourceUrl = GITHUB_REPO
    ? `https://github.com/${GITHUB_REPO}/tree/main/desktop`
    : null;

  return (
    <LegalDocLayout
      title="Terms of Service"
      updated={UPDATED}
      other={{ label: "Privacy Policy", to: "/privacy" }}
    >
      <p>
        These Terms of Service (“Terms”) govern your use of the Openbentt website, web portal, and
        optional Openbentt Sync service operated at{" "}
        <strong>openbentt.cogerphere.com</strong> by the operator of Openbentt / Cogerphere (“we”,
        “us”). By creating an account, signing in, or using Sync against our servers, you agree to
        these Terms. If you do not agree, do not use the hosted service.
      </p>
      <p>
        The desktop application may also be used offline without an Openbentt account. Offline use
        is primarily governed by the applicable open-source licenses shipped with that software (see
        Licensing below), not by a requirement to accept these hosted-service Terms.
      </p>

      <h2>1. The service</h2>
      <p>Openbentt provides, among other things:</p>
      <ul>
        <li>A marketing and download site for the Openbentt desktop client.</li>
        <li>
          A web portal for account registration, sign-in, password reset, session management, and
          browsing synced library metadata.
        </li>
        <li>
          Optional Openbentt Sync: library metadata stored in Openbentt’s secured cloud database
          over HTTPS. Attachment/PDF binaries remain local unless a separate hosted file-storage
          feature exists (it does not, as of the date above).
        </li>
        <li>Help content at <Link to="/support">/support</Link>.</li>
      </ul>
      <p>
        Features may change. Beta or early Sync behavior may include stubs (for example file-storage
        API stubs) so desktop Sync can continue without uploading attachment files.
      </p>

      <h2>2. Accounts and security</h2>
      <ul>
        <li>You must provide accurate registration details you are entitled to use.</li>
        <li>You are responsible for safeguarding your password and desktop API keys.</li>
        <li>
          Use Account → Security to change your password, log out all sessions (clears web cookies
          and revokes desktop Sync API keys), clear synced library metadata, or delete your account.
        </li>
        <li>
          We apply rate limits to reduce abuse of signup, login, and sensitive account actions.
        </li>
        <li>
          We may suspend or terminate access that threatens the security or integrity of the service
          or other users (for example credential stuffing or attempted unauthorized access).
        </li>
      </ul>

      <h2>3. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Attempt to access another user’s account, Sync data, or API keys.</li>
        <li>Probe, overload, or disrupt the portal or Sync APIs beyond normal product use.</li>
        <li>Use the service to store or distribute unlawful content.</li>
        <li>Misrepresent affiliation with Zotero, CDS, or other third-party brands.</li>
        <li>Resell the hosted Sync service as your own without permission.</li>
      </ul>

      <h2>4. Your content</h2>
      <p>
        Library metadata you sync remains yours. You grant us a limited license to host, process,
        and display that metadata solely to provide Sync and the portal features you use. Clearing
        the synced library or deleting the account removes cloud copies as implemented in the
        product. Local desktop copies are under your control.
      </p>

      <h2>5. Privacy</h2>
      <p>
        Our <Link to="/privacy">Privacy Policy</Link> explains what the portal and Sync collect and
        how deletion works. Third-party AI providers you configure in the desktop app are separate
        from Openbentt Sync.
      </p>

      <h2>6. Licensing and source (including AGPL)</h2>
      <ul>
        <li>
          Portal, API, and other non-desktop portions of the monorepo are generally offered under the
          MIT License as described in the repository root <code>LICENSE</code> (unless a
          subdirectory states otherwise).
        </li>
        <li>
          The production Openbentt Desktop client under <code>desktop/</code> is licensed under the{" "}
          <strong>GNU Affero General Public License v3 (AGPLv3)</strong>. See{" "}
          <code>desktop/LICENSE</code> and <code>desktop/NOTICE</code>.
        </li>
        <li>
          Corresponding source for the AGPL desktop client is offered via the public repository
          {desktopSourceUrl ? (
            <>
              :{" "}
              <a href={desktopSourceUrl} target="_blank" rel="noreferrer">
                {desktopSourceUrl}
              </a>
            </>
          ) : githubUrl ? (
            <>
              :{" "}
              <a href={githubUrl} target="_blank" rel="noreferrer">
                {githubUrl}
              </a>
            </>
          ) : (
            " on the project’s public GitHub repository"
          )}
          . If you receive a binary and cannot locate source, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for how to obtain the
          corresponding source.
        </li>
        <li>
          Openbentt is not affiliated with the Corporation for Digital Scholarship / Zotero; any
          upstream attribution is factual licensing compliance, not endorsement.
        </li>
      </ul>

      <h2>7. Third-party services and downloads</h2>
      <p>
        Hosting and data storage rely on providers such as Vercel and Neon as described in the
        Privacy Policy. Installers may be distributed via GitHub Releases. Optional password-reset
        email may use Resend when configured. Your use of those providers’ public sites is also
        subject to their terms.
      </p>

      <h2>8. Disclaimers</h2>
      <p>
        THE HOSTED SERVICE AND SOFTWARE ARE PROVIDED “AS IS” AND “AS AVAILABLE”, WITHOUT WARRANTIES
        OF ANY KIND TO THE EXTENT PERMITTED BY LAW—INCLUDING MERCHANTABILITY, FITNESS FOR A
        PARTICULAR PURPOSE, AND NON-INFRINGEMENT. Sync may be unavailable; metadata sync does not
        replace backups of your local libraries or attachments.
      </p>
      <p>
        Open-source license texts (MIT / AGPLv3) also contain warranty and liability terms that
        apply to the licensed software distributions.
      </p>

      <h2>9. Limitation of liability</h2>
      <p>
        To the fullest extent permitted by applicable law, the operator of Openbentt / Cogerphere
        will not be liable for indirect, incidental, special, consequential, or lost-data damages
        arising from use of the portal, Sync, or related sites. Where liability cannot be excluded,
        it is limited to the greater of (a) amounts you paid us for the hosted service in the three
        months before the claim (currently the hosted Sync/portal offering is provided without a
        usage fee) or (b) zero if no fee was paid.
      </p>
      <p>
        Nothing in these Terms excludes liability that cannot be excluded under applicable law.
      </p>

      <h2>10. Governing law</h2>
      <p>
        We have not designated a specific governing-law country or exclusive court venue in these
        Terms. Dispute resolution will follow whatever mandatory rules apply to you and to the
        operator. For contractual questions, contact{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or{" "}
        <a href={CONTACT_PAGE_URL} target="_blank" rel="noreferrer">
          {CONTACT_PAGE_URL}
        </a>
        .
      </p>

      <h2>11. Changes</h2>
      <p>
        We may update these Terms as the product evolves. Continued use of the hosted portal or Sync
        after an update means you accept the revised Terms. The “Last updated” date will change when
        we publish revisions.
      </p>

      <h2>12. Contact</h2>
      <ul>
        <li>
          Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </li>
        <li>
          Contact:{" "}
          <a href={CONTACT_PAGE_URL} target="_blank" rel="noreferrer">
            {CONTACT_PAGE_URL}
          </a>
        </li>
        <li>
          Cogerphere:{" "}
          <a href={cogerphereWebsite} target="_blank" rel="noreferrer">
            {cogerphereWebsite}
          </a>
        </li>
        <li>
          Account: <Link to="/account">/account</Link>
        </li>
      </ul>
    </LegalDocLayout>
  );
};

export default TermsOfServicePage;
