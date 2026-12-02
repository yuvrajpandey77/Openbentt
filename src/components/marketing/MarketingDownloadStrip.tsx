import { Link } from "react-router-dom";
import { downloadStrip } from "@/config/marketingContent";
import { trackDownloadClick } from "@/lib/analytics/marketingAnalytics";
import { useSuggestedDownload } from "@/components/marketing/useSuggestedDownload";
import { useDownloadSignup } from "@/components/marketing/DownloadSignupProvider";
import { ArrowUpRight } from "lucide-react";

/** Compact download band between long-form features and news/CTA. */
export function MarketingDownloadStrip() {
  const suggested = useSuggestedDownload();
  const { requestDownload } = useDownloadSignup();

  const downloadHref = suggested?.href ?? downloadStrip.primaryCta.to;
  const downloadLabel = suggested?.label ?? downloadStrip.primaryCta.label;
  const downloadIsExternal = Boolean(suggested?.href);

  return (
    <section id="download" className="ov-download-strip" aria-labelledby="ov-download-strip-title">
      <div className="ov-container ov-download-strip__inner">
        <h2 id="ov-download-strip-title" className="font-hand">
          {downloadStrip.title}
        </h2>
        <p className="font-hand ov-download-strip__body">{downloadStrip.body}</p>
        <div className="ov-hero__cta">
          {downloadIsExternal ? (
            <button
              type="button"
              className="ov-btn-primary"
              onClick={() =>
                requestDownload({
                  href: downloadHref,
                  assetId: suggested?.platform ?? "desktop",
                  platform: suggested?.platform ?? "unknown",
                  source: "home_download_strip",
                })
              }
            >
              {downloadLabel}
            </button>
          ) : (
            <Link
              to={downloadHref}
              className="ov-btn-primary"
              onClick={() =>
                trackDownloadClick({
                  assetId: "download_page",
                  platform: suggested?.platform ?? "unknown",
                  source: "home_download_strip",
                })
              }
            >
              {downloadLabel}
            </Link>
          )}
          <Link
            to={downloadStrip.secondaryCta.to}
            className="ov-btn-text"
            onClick={() =>
              trackDownloadClick({
                assetId: "download_page",
                platform: suggested?.platform ?? "unknown",
                source: "home_download_strip",
              })
            }
          >
            {downloadStrip.secondaryCta.label}
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
