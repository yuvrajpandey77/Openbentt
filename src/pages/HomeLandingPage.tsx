import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { MarketingOverviewHero } from "@/components/marketing/MarketingOverviewHero";
import { MarketingMeetFeatures } from "@/components/marketing/MarketingMeetFeatures";
import { MarketingUseStrip } from "@/components/marketing/MarketingUseStrip";
import { MarketingDownloadStrip } from "@/components/marketing/MarketingDownloadStrip";
import { NewsStrip } from "@/components/marketing/NewsStrip";
import { useSuggestedDownload } from "@/components/marketing/useSuggestedDownload";
import { useDownloadSignup } from "@/components/marketing/DownloadSignupProvider";
import { mission } from "@/config/marketingContent";
import { trackDownloadClick } from "@/lib/analytics/marketingAnalytics";
import { applyPageSeo, marketingSeo } from "@/lib/seo/pageSeo";

const HomeLandingPage: React.FC = () => {
  useEffect(() => {
    applyPageSeo(marketingSeo.home);
  }, []);

  return (
    <MarketingShell homeAnchors overview>
      <main className="ov-main">
        <MarketingOverviewHero />
        <MarketingMeetFeatures />
        <MarketingUseStrip />
        <MarketingDownloadStrip />
        <NewsStrip compact />
        <HomeMissionCta />
      </main>
    </MarketingShell>
  );
};

/** Must render under MarketingShell → DownloadSignupProvider. */
function HomeMissionCta() {
  const suggested = useSuggestedDownload();
  const { requestDownload } = useDownloadSignup();

  const downloadHref = suggested?.href ?? "/download";
  const downloadLabel = suggested?.label ?? "Download Openbentt";
  const downloadIsExternal = Boolean(suggested?.href);

  return (
    <section className="ov-cta" aria-label="Get started">
      <div className="ov-container ov-cta__inner">
        <h2 className="font-hand">{mission.title}</h2>
        <p className="font-hand ov-cta__sub">{mission.body}</p>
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
                  source: "home_cta",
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
                  source: "home_cta",
                })
              }
            >
              {downloadLabel}
            </Link>
          )}
          <Link to="/login" className="ov-btn-text">
            Log in →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default HomeLandingPage;
