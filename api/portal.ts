/**
 * Backup catch-all for portal auth + Zotero-compatible sync login.
 * Preferred deploy path is the dedicated handlers under api/auth/* and api/zotero/[...path].ts.
 * Keep this file as a fallback if a single Node entry is needed; original path may be in
 * x-invoke-path / referer / query when rewritten here.
 */
import { handlePortalRequest } from "../server/portalRouter.mjs";

export const config = { runtime: "nodejs" };

function resolvePath(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery;

  // Vercel may keep the original path on rewrite via these headers.
  const invoke =
    request.headers.get("x-invoke-path") ||
    request.headers.get("x-matched-path") ||
    request.headers.get("x-vercel-original-path") ||
    "";
  if (invoke.startsWith("/api/auth/") || invoke.startsWith("/api/zotero/")) return invoke;

  // Fallback: pathname is already /api/auth/... when deployed as separate functions.
  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
  }

  return url.pathname;
}

export default async function handler(request: Request): Promise<Response> {
  return handlePortalRequest(request, resolvePath(request));
}
