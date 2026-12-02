/**
 * Backup catch-all for portal auth + Zotero-compatible sync login.
 * Preferred deploy path is the dedicated handlers under api/auth/* and api/zotero/[...path].ts.
 */
export const config = { runtime: "edge" };

function resolvePath(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery;

  const invoke =
    request.headers.get("x-invoke-path") ||
    request.headers.get("x-matched-path") ||
    request.headers.get("x-vercel-original-path") ||
    "";
  if (invoke.startsWith("/api/auth/") || invoke.startsWith("/api/zotero/")) return invoke;

  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
  }

  return url.pathname;
}

export default async function handler(request: Request): Promise<Response> {
  const { handlePortalRequest } = await import("../server/portalRouter.mjs");
  return handlePortalRequest(request, resolvePath(request));
}
