/**
 * Legacy / mistaken paths → real destinations.
 * Used by NotFound and optional <Navigate> aliases.
 */
export const ROUTE_ALIASES: Record<string, string> = {
  "/voice": "/agent",
  "/scheduled": "/tasks",
  "/research": "/labs",
  "/library": "/account",
  "/editor": "/notebook",
  "/compile": "/notebook",
  "/terminal": "/diagnostics",
  "/search": "/labs",
  "/help": "/support",
  "/privacy-policy": "/privacy",
  "/tos": "/terms",
  "/terms-of-service": "/terms",
  // /account is the web portal page (not aliased to in-app /settings)
  // /setup is desktop-only; web aliases should not land there.
  "/integrations": "/download",
  "/models": "/settings",
  "/computer": "/diagnostics",
};

export function resolveRouteAlias(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return ROUTE_ALIASES[clean] ?? null;
}
