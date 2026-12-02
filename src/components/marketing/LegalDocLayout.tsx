import React from "react";
import { Link } from "react-router-dom";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { MarketingReveal } from "@/components/marketing/MarketingReveal";
import { CONTACT_PAGE_URL, SUPPORT_EMAIL } from "@/lib/feedback";

type LegalDocLayoutProps = {
  title: string;
  updated: string;
  children: React.ReactNode;
  /** Other legal page for cross-link */
  other: { label: string; to: string };
};

/** Shared chrome for Privacy / Terms — dark overview MarketingShell + readable prose. */
export function LegalDocLayout({ title, updated, children, other }: LegalDocLayoutProps) {
  return (
    <MarketingShell>
      <main className="marketing-section">
        <div className="marketing-container max-w-3xl">
          <MarketingReveal>
            <p className="marketing-eyebrow">Legal</p>
            <h1 className="marketing-section-title mt-3 text-left">{title}</h1>
            <p className="marketing-section-lead mt-4 max-w-2xl text-left">
              Last updated {updated}. Operated for Openbentt at{" "}
              <a
                href="https://openbentt.cogerphere.com"
                className="text-primary underline-offset-4 hover:underline"
              >
                openbentt.cogerphere.com
              </a>{" "}
              by the operator of Openbentt / Cogerphere. Questions:{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary underline-offset-4 hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              or{" "}
              <a
                href={CONTACT_PAGE_URL}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                cogerphere.com/contact
              </a>
              .
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Also see{" "}
              <Link to={other.to} className="text-primary underline-offset-4 hover:underline">
                {other.label}
              </Link>
              .
            </p>
          </MarketingReveal>

          <MarketingReveal delay={40}>
            <article className="legal-doc prose prose-invert mt-10 max-w-none text-foreground/90 md:mt-12">
              {children}
            </article>
          </MarketingReveal>
        </div>
      </main>
    </MarketingShell>
  );
}
