/**
 * Single Edge entry for portal auth + Zotero-compatible desktop sync.
 * Routed via vercel.json rewrites from /api/auth/* and /api/zotero/*.
 */
export const config = { runtime: "edge" };

function resolvePath(request: Request): string {
  const url = new URL(request.url);

  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery;

  const headerPath =
    request.headers.get("x-invoke-path") ||
    request.headers.get("x-matched-path") ||
    request.headers.get("x-vercel-original-path") ||
    request.headers.get("x-forwarded-uri") ||
    "";
  if (headerPath.startsWith("/api/auth/") || headerPath.startsWith("/api/zotero/")) {
    return headerPath.split("?")[0];
  }

  // After rewrite, Vercel often keeps the original path on request.url.
  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
  }

  // Fallback when rewritten to /api/portal — use referer path only if it is portal API.
  const referer = request.headers.get("referer") || "";
  try {
    const refPath = new URL(referer).pathname;
    if (refPath.startsWith("/api/auth/") || refPath.startsWith("/api/zotero/")) return refPath;
  } catch {
    /* ignore */
  }

  return url.pathname;
}

export default async function handler(request: Request): Promise<Response> {
  try {
    const { handlePortalRequest } = await import("../server/portalRouter.mjs");
    return await handlePortalRequest(request, resolvePath(request));
  } catch (err) {
    console.error("[api/portal]", err);
    return new Response(JSON.stringify({ ok: false, error: "internal" }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}
