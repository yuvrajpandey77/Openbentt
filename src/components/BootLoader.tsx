import { cn } from "@/lib/utils";

type BootLoaderProps = {
  /** Shorter copy for route suspense; longer for app config restore */
  variant?: "boot" | "route" | "workspace";
  className?: string;
};

const COPY = {
  boot: {
    line: "Openbentt",
    sub: "write papers · run agents · local models",
  },
  route: {
    line: "Openbentt",
    sub: "Loading this view…",
  },
  workspace: {
    line: "Openbentt",
    sub: "Restoring settings and chat history…",
  },
} as const;

/**
 * Calm branded loader — Openbentt logo mark + sans copy.
 * Used for Suspense fallbacks and workspace config restore.
 */
export function BootLoader({ variant = "route", className }: BootLoaderProps) {
  const copy = COPY[variant];
  return (
    <div
      className={cn(
        "ob-boot flex min-h-[50vh] w-full flex-col items-center justify-center gap-4 bg-[#0c0c0c] px-6 text-center",
        variant !== "route" && "min-h-screen",
        className
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <img
        className="ob-boot__logo"
        src="/openbentt-logo.svg"
        alt=""
        width={52}
        height={52}
      />
      <p className="ob-boot__title">{copy.line}</p>
      <p className="ob-boot__sub">{copy.sub}</p>
      <span className="sr-only">Loading</span>
    </div>
  );
}
