import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { useDownloadSignup } from "@/components/marketing/DownloadSignupProvider";
import {
  OPENBENTT_DESKTOP_DOWNLOAD_LABEL,
  OPENBENTT_DESKTOP_VERSION,
  desktopLinuxArchiveUrl,
  desktopLinuxSha256Url,
  desktopReleasePageUrl,
  desktopSourceUrl,
} from "@/config/desktopRelease";
import { SUPPORT_EMAIL, CONTACT_PAGE_URL } from "@/lib/feedback";
import { applyPageSeo, marketingSeo } from "@/lib/seo/pageSeo";

const DownloadPage: React.FC = () => {
  const { requestDownload } = useDownloadSignup();
  const version = OPENBENTT_DESKTOP_VERSION;
  const archiveUrl = desktopLinuxArchiveUrl(version);
  const shaUrl = desktopLinuxSha256Url(version);
  const releaseUrl = desktopReleasePageUrl(version);
  const sourceUrl = desktopSourceUrl();

  useEffect(() => {
    applyPageSeo(marketingSeo.download);
  }, []);

  return (
    <MarketingShell>
      <main className="ov-dl">
        <div className="ov-container">
          <header className="ov-dl__head">
            <p className="ov-dl__version">Openbentt Desktop · v{version}</p>
            <h1 className="font-hand">Download</h1>
            <p className="ov-dl__hint">
              Production Sync desktop for Linux. {OPENBENTT_DESKTOP_DOWNLOAD_LABEL}. Free and open
              source (AGPLv3).
            </p>
          </header>

          <article className="ov-dl__card ov-dl__card--here" style={{ maxWidth: "36rem", marginBottom: "2rem" }}>
            <div className="ov-dl__card-top">
              <h2 className="font-hand">Linux</h2>
              <span>x86_64</span>
            </div>
            <p className="ov-dl__meta">Compressed archive · install locally in minutes</p>
            <ul>
              <li>
                <span>Openbentt-{version}-linux-x86_64.tar.zst</span>
                {archiveUrl ? (
                  <button
                    type="button"
                    className="ov-dl__dl-btn"
                    onClick={() =>
                      requestDownload({
                        href: archiveUrl,
                        assetId: "desktop_linux_zst",
                        platform: "linux",
                        version,
                        source: "download_page",
                      })
                    }
                  >
                    Download
                  </button>
                ) : (
                  <span className="ov-dl__soon">Unavailable</span>
                )}
              </li>
              {shaUrl ? (
                <li>
                  <span>SHA-256 checksum</span>
                  <a className="ov-dl__dl-btn" href={shaUrl} target="_blank" rel="noreferrer">
                    Verify
                  </a>
                </li>
              ) : null}
            </ul>
          </article>

          <section className="ov-dl__hint" style={{ maxWidth: "40rem", marginBottom: "2rem" }}>
            <h2 className="font-hand" style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
              Install
            </h2>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                background: "rgba(255,255,255,0.04)",
                padding: "1rem",
                borderRadius: "0.5rem",
                fontSize: "0.85rem",
              }}
            >{`tar -I zstd -xf Openbentt-${version}-linux-x86_64.tar.zst
./Openbentt/openbentt`}</pre>
            <p style={{ marginTop: "0.75rem" }}>
              Prefer a fixed install path:{" "}
              <code>rsync -a Openbentt/ ~/.local/opt/OpenbenttV1/</code>
            </p>
          </section>

          <section className="ov-dl__hint" style={{ maxWidth: "40rem", marginBottom: "2rem" }}>
            <h2 className="font-hand" style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
              Updates &amp; bugs
            </h2>
            <ul style={{ paddingLeft: "1.1rem", lineHeight: 1.6 }}>
              <li>
                Help &amp; Sync troubleshooting: <Link to="/support">openbentt.cogerphere.com/support</Link>
              </li>
              <li>
                Report a bug: email{" "}
                <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Openbentt Desktop bug v${version}`)}`}>
                  {SUPPORT_EMAIL}
                </a>{" "}
                (include version + BuildID from Help → About) or{" "}
                <a href={CONTACT_PAGE_URL} target="_blank" rel="noreferrer">
                  contact form
                </a>
              </li>
              <li>
                Account &amp; Sync security: <Link to="/account">Portal</Link>
              </li>
            </ul>
          </section>

          <article className="ov-dl__card" style={{ maxWidth: "36rem", marginBottom: "2rem" }}>
            <div className="ov-dl__card-top">
              <h2 className="font-hand">Browser extension</h2>
              <span>Chrome, Edge, Brave</span>
            </div>
            <p className="ov-dl__meta">Openbentt Connector 11.0.3 · saves into the desktop app on this computer</p>
            <ul>
              <li>
                <span>openbentt-connector-11.0.3.zip</span>
                <a className="ov-dl__dl-btn" href="/openbentt-connector-11.0.3.zip">
                  Download
                </a>
              </li>
            </ul>
            <p className="ov-dl__hint">
              Unzip it, open the browser’s extensions page, turn on Developer mode, and choose Load
              unpacked. The extension talks only to 127.0.0.1 port 23119. When the desktop app is
              closed, sign in at Account and the save goes to your library for the next sync.
            </p>
          </article>

          <p className="ov-dl__hint" style={{ maxWidth: "40rem" }}>
            Windows and macOS builds of this Sync desktop are not published yet. Source for the
            Linux client:{" "}
            {sourceUrl ? (
              <a href={sourceUrl} target="_blank" rel="noreferrer">
                github.com/…/desktop
              </a>
            ) : (
              <code>desktop/</code>
            )}
            . License notices: see <code>desktop/NOTICE</code> in the archive.
          </p>

          {releaseUrl && (
            <a className="ov-link ov-dl__more" href={releaseUrl} target="_blank" rel="noreferrer">
              GitHub release files →
            </a>
          )}
        </div>
      </main>
    </MarketingShell>
  );
};

export default DownloadPage;
