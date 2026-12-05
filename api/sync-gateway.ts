export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "./_lib/portalRouter";

/**
 * Branded Openbentt sync API (`/api/sync/...`). Rewritten from vercel.json via ?ob_path=…
 * Internally aliases to the same handlers as `/api/zotero/*`.
 */
export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rest = url.searchParams.get("ob_path");
  let pathname = url.pathname;
  if (rest != null && rest !== "") {
    pathname = `/api/sync/${rest}`.replace(/\/{2,}/g, "/");
    if (pathname.length > "/api/sync".length && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
  } else if (!pathname.startsWith("/api/sync")) {
    pathname = `/api/sync${pathname.startsWith("/") ? "" : "/"}${pathname}`.replace(
      /\/{2,}/g,
      "/",
    );
  }
  return handlePortalRequest(request, pathname);
}