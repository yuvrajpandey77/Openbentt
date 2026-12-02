/**
 * Fallback portal entry (also used by local tooling). Prefer dedicated
 * /api/auth/* and /api/zotero/* Node handlers in production.
 */
export const config = { runtime: "nodejs", maxDuration: 30 };

function resolvePath(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery;
  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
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
