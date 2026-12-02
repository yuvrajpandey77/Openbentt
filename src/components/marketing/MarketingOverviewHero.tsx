import { Link } from "react-router-dom";
import { appCardHero, hero } from "@/config/marketingContent";
import { trackDownloadClick } from "@/lib/analytics/marketingAnalytics";
import { ArrowUpRight } from "lucide-react";

/**
 * Simple colorful hero: brand-forward headline, CTAs, one product shot.
 * Mode tabs / chat-mock windows live elsewhere (or not at all).
 */
export function MarketingOverviewHero() {
  return (
    <section className="ov-hero" aria-labelledby="ov-hero-title">
      <div className="ov-hero__inner">
        <h1 id="ov-hero-title" className="ov-hero__title font-hand">
          <span className="ov-hero__mark">
            {hero.headlineBefore}
            <span className="ov-hero__emphasis">{hero.headlineEmphasis}</span>
            {hero.headlineAfter}
            {/* Sketch brush underline — sits below glyphs, not through them */}
            <svg
              className="ov-hero__brush"
              viewBox="0 0 320 18"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 11c28-6 52 4 78 1 26-3 44-8 72-5 30 3 48 8 78 4 22-3 44-7 64-2 8 2 14 4 20 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M10 13.5c36-3 70 2 106-1 34-3 58-6 90-2 26 3 52 5 78 1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.55"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </span>
        </h1>

        {hero.subhead ? <p className="ov-hero__subhead">{hero.subhead}</p> : null}

        {hero.platforms ? <p className="ov-hero__platforms">{hero.platforms}</p> : null}

        <div className="ov-hero__cta">
          <Link
            to={hero.primaryCta.to}
            className="ov-btn-primary"
            onClick={() =>
              trackDownloadClick({
                assetId: "download_page",
                source: "hero_cta",
                platform: "nav",
              })
            }
          >
            {hero.primaryCta.label}
          </Link>
          <Link
            to={hero.secondaryCta.to}
            className="ov-btn-text"
            onClick={() =>
              trackDownloadClick({
                assetId: "download_page",
                source: "hero_cta",
                platform: "nav",
              })
            }
          >
            {hero.secondaryCta.label}
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <figure className="ov-hero__figure">
          <div className="ov-window">
            <div className="ov-window__chrome" aria-hidden>
              <span />
              <span />
              <span />
              <p className="ov-window__title">Openbentt</p>
            </div>
            <img
              src={appCardHero.src}
              alt={appCardHero.alt}
              width={appCardHero.width}
              height={appCardHero.height}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              className="ov-window__img"
            />
          </div>
        </figure>
      </div>
    </section>
  );
}
