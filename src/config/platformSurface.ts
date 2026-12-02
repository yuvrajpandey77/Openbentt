import { isDesktopApp } from "@/lib/isDesktopApp";
import type { AiProvider, ApiKeyConfig } from "@/types/chat";
import { DEFAULT_MODEL_ID, DEPRECATED_DEFAULT_MODEL_IDS } from "@/types/chat";

/** Browser deployment (not Electron). */
export function isWebClient(): boolean {
  return !isDesktopApp();
}

/** AI providers exposed in web Settings / setup. */
export const WEB_AI_PROVIDERS: readonly AiProvider[] = [
  "openrouter",
  "openai_compatible",
] as const;

/** Workspace routes hidden from web sidebar and redirected to home. */
export const DESKTOP_ONLY_WORKSPACE_PATHS = new Set<string>([
  "/labs",
  "/write",
  "/benchmark",
  "/webgpu",
]);

/**
 * App-shell routes that are Electron first-run / onboarding only.
 * Web marketing must never render these — redirect to download or home.
 */
export const DESKTOP_ONLY_APP_SHELL_PATHS = new Set<string>([
  "/setup",
  "/welcome",
]);

export function webRedirectForDesktopOnlyPath(pathname: string): string | null {
  if (!isWebClient()) return null;
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/setup") return "/download";
  if (clean === "/welcome") return "/";
  if (DESKTOP_ONLY_APP_SHELL_PATHS.has(clean)) return "/";
  return null;
}

export function isWorkspacePathAllowedOnWeb(pathname: string): boolean {
  if (!isWebClient()) return true;
  return !DESKTOP_ONLY_WORKSPACE_PATHS.has(pathname);
}

export function isAiProviderAllowedOnWeb(provider: AiProvider): boolean {
  if (!isWebClient()) return true;
  return (WEB_AI_PROVIDERS as readonly string[]).includes(provider);
}

/** Downgrade desktop-only provider flags when config is loaded in the browser. */
export function coerceApiConfigForPlatform(cfg: ApiKeyConfig): ApiKeyConfig {
  if (!isWebClient()) return cfg;

  let next: ApiKeyConfig = { ...cfg };

  if (!isAiProviderAllowedOnWeb(next.aiProvider)) {
    next = {
      ...next,
      aiProvider: "openrouter",
      model:
        next.model && !next.model.startsWith("openbentt/")
          ? next.model
          : DEFAULT_MODEL_ID,
    };
  }

  if (next.aiProvider === "openrouter") {
    const modelStale =
      !next.model?.trim() || DEPRECATED_DEFAULT_MODEL_IDS.includes(next.model.trim());
    if (modelStale) {
      next = {
        ...next,
        model: DEFAULT_MODEL_ID,
        comparisonModelIds:
          next.comparisonModelIds.length > 0
            ? next.comparisonModelIds.map((id) =>
                DEPRECATED_DEFAULT_MODEL_IDS.includes(id) ? DEFAULT_MODEL_ID : id
              )
            : [DEFAULT_MODEL_ID],
      };
    }
  }

  return next;
}
