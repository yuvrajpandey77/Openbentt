export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "./_lib/portalRouter";

/**
 * Vercel’s non-Next api/ dynamic routes only match a single `[param]` segment.
 * Multi-segment Sync URLs (users/22/items/top, collections/X/items/top, …) are
 * rewritten here via vercel.json with ?ob_path=…
 */
export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rest = url.searchParams.get("ob_path");
  let pathname = url.pathname;
  if (rest != null && rest !== "") {
    pathname = `/api/zotero/${rest}`.replace(/\/{2,}/g, "/");
    if (pathname.length > "/api/zotero".length && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
  } else if (!pathname.startsWith("/api/zotero")) {
    pathname = `/api/zotero${pathname.startsWith("/") ? "" : "/"}${pathname}`.replace(
      /\/{2,}/g,
      "/",
    );
  }
  return handlePortalRequest(request, pathname);
}
