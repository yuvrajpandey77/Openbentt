import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { useDownloadSignup } from "@/components/marketing/DownloadSignupProvider";
import {
  OPENBENTT_CONNECTOR_VERSION,
  OPENBENTT_DESKTOP_DOWNLOAD_LABEL,
  OPENBENTT_DESKTOP_VERSION,
  connectorZipSitePath,
  desktopLinuxArchiveUrl,
  desktopLinuxSha256Url,
  desktopMacZipSha256Url,
  desktopMacZipUrl,
  desktopReleasePageUrl,
  desktopSourceUrl,
  desktopWindowsZipSha256Url,
  desktopWindowsZipUrl,
} from "@/config/desktopRelease";
import { SUPPORT_EMAIL, CONTACT_PAGE_URL } from "@/lib/feedback";
import { applyPageSeo, marketingSeo } from "@/lib/seo/pageSeo";

const DownloadPage: React.FC = () => {
  const { requestDownload } = useDownloadSignup();
  const version = OPENBENTT_DESKTOP_VERSION;
  const connectorVersion = OPENBENTT_CONNECTOR_VERSION;
  const connectorZip = connectorZipSitePath(connectorVersion);
  const linuxUrl = desktopLinuxArchiveUrl(version);
  const linuxShaUrl = desktopLinuxSha256Url(version);
  const windowsUrl = desktopWindowsZipUrl(version);
  const windowsShaUrl = desktopWindowsZipSha256Url(version);
  const macUrl = desktopMacZipUrl(version);
  const macShaUrl = desktopMacZipSha256Url(version);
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
              Production Sync desktop for Linux, Windows, and macOS. {OPENBENTT_DESKTOP_DOWNLOAD_LABEL}.
              Free and open source (AGPLv3).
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
                {linuxUrl ? (
                  <button
                    type="button"
                    className="ov-dl__dl-btn"
                    onClick={() =>
                      requestDownload({
                        href: linuxUrl,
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
              {linuxShaUrl ? (
                <li>
                  <span>SHA-256 checksum</span>
                  <a className="ov-dl__dl-btn" href={linuxShaUrl} target="_blank" rel="noreferrer">
                    Verify
                  </a>
                </li>
              ) : null}
            </ul>
          </article>

          <article className="ov-dl__card" style={{ maxWidth: "36rem", marginBottom: "2rem" }}>
            <div className="ov-dl__card-top">
              <h2 className="font-hand">Windows</h2>
              <span>x86_64</span>
            </div>
            <p className="ov-dl__meta">Zip archive · unpack and run openbentt.exe</p>
            <ul>
              <li>
                <span>Openbentt-{version}-windows-x86_64.zip</span>
                {windowsUrl ? (
                  <button
                    type="button"
                    className="ov-dl__dl-btn"
                    onClick={() =>
                      requestDownload({
                        href: windowsUrl,
                        assetId: "desktop_windows_zip",
                        platform: "windows",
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
              {windowsShaUrl ? (
                <li>
                  <span>SHA-256 checksum</span>
                  <a className="ov-dl__dl-btn" href={windowsShaUrl} target="_blank" rel="noreferrer">
                    Verify
                  </a>
                </li>
              ) : null}
            </ul>
          </article>

          <article className="ov-dl__card" style={{ maxWidth: "36rem", marginBottom: "2rem" }}>
            <div className="ov-dl__card-top">
              <h2 className="font-hand">macOS</h2>
              <span>universal</span>
            </div>
            <p className="ov-dl__meta">Zip archive · Openbentt.app in the folder</p>
            <ul>
              <li>
                <span>Openbentt-{version}-macos.zip</span>
                {macUrl ? (
                  <button
                    type="button"
                    className="ov-dl__dl-btn"
                    onClick={() =>
                      requestDownload({
                        href: macUrl,
                        assetId: "desktop_mac_zip",
                        platform: "mac",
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
              {macShaUrl ? (
                <li>
                  <span>SHA-256 checksum</span>
                  <a className="ov-dl__dl-btn" href={macShaUrl} target="_blank" rel="noreferrer">
                    Verify
                  </a>
                </li>
              ) : null}
            </ul>
          </article>

          <section className="ov-dl__hint" style={{ maxWidth: "40rem", marginBottom: "2rem" }}>
            <h2 className="font-hand" style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
              Install (Linux)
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
            <p className="ov-dl__meta">
              Openbentt Connector {connectorVersion} · saves into the desktop app on this computer
            </p>
            <ul>
              <li>
                <span>openbentt-connector-{connectorVersion}.zip</span>
                <a className="ov-dl__dl-btn" href={connectorZip}>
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
            .tar.zst archives for Windows and macOS are on the GitHub release. Source for the Sync
            client:{" "}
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