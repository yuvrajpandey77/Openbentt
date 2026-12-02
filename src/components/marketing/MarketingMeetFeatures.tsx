import { Link } from "react-router-dom";
import { meetFeatures, meetIntro, syncCallout } from "@/config/marketingContent";
import { cn } from "@/lib/utils";

/**
 * Zotero-like long-form feature rows: one job per section, real product shots,
 * Openbentt sync/portal messaging where it belongs.
 */
export function MarketingMeetFeatures() {
  return (
    <section id="meet" className="ov-meet" aria-labelledby="ov-meet-title">
      <div className="ov-container">
        <header className="ov-meet__intro">
          <h2 id="ov-meet-title" className="font-hand">
            {meetIntro.title}
          </h2>
          <p className="ov-meet__lead">{meetIntro.lead}</p>
        </header>

        <div className="ov-meet__stack">
          {meetFeatures.map((feature) => (
            <article
              key={feature.id}
              id={feature.id}
              className={cn(
                "ov-meet__row",
                feature.reverse && "ov-meet__row--reverse",
                !feature.shot && "ov-meet__row--text"
              )}
            >
              <div className="ov-meet__copy">
                <h3 className="font-hand">{feature.title}</h3>
                <p>{feature.body}</p>
                {feature.cta ? (
                  <Link to={feature.cta.to} className="ov-link">
                    {feature.cta.label} →
                  </Link>
                ) : null}
              </div>

              {feature.shot ? (
                <figure className="ov-meet__figure">
                  <div className="ov-window ov-window--panel">
                    <div className="ov-window__chrome" aria-hidden>
                      <span />
                      <span />
                      <span />
                      <p className="ov-window__title">{feature.title.replace(/\.$/, "")}</p>
                    </div>
                    <img
                      src={feature.shot.src}
                      alt={feature.shot.alt}
                      width={feature.shot.width}
                      height={feature.shot.height}
                      loading="lazy"
                      decoding="async"
                      className="ov-window__img"
                    />
                  </div>
                </figure>
              ) : null}
            </article>
          ))}
        </div>

        <aside className="ov-sync-callout" aria-label="Sync and storage">
          <div className="ov-sync-callout__inner">
            <h3 className="font-hand">{syncCallout.title}</h3>
            <p>{syncCallout.body}</p>
            <div className="ov-sync-callout__links">
              {syncCallout.links.map((link) => (
                <Link key={link.to} to={link.to} className="ov-link">
                  {link.label} →
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
