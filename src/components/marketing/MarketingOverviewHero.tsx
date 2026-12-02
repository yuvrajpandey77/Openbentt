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
          {hero.headlineBefore}
          <span className="ov-hero__emphasis">{hero.headlineEmphasis}</span>
          {hero.headlineAfter}
        </h1>

        {(hero.subhead || hero.subheadEmphasis) && (
          <p className="ov-hero__subhead font-hand">
            {hero.subhead}
            {hero.subheadEmphasis ? (
              <span className="ov-hero__sub-mark">{hero.subheadEmphasis}</span>
            ) : null}
          </p>
        )}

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
