/**
 * Single Edge entry for portal auth + Zotero-compatible desktop sync.
 * Same runtime as /api/download-signup. Imports TypeScript modules under api/_lib
 * (not server/*.mjs) so the Edge bundler can resolve them reliably.
 */
export const config = { runtime: "edge" };

function resolvePath(request: Request): string {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery.split("?")[0];

  const headerPath = (
    request.headers.get("x-invoke-path") ||
    request.headers.get("x-matched-path") ||
    request.headers.get("x-vercel-original-path") ||
    ""
  ).split("?")[0];
  if (headerPath.startsWith("/api/auth/") || headerPath.startsWith("/api/zotero/")) {
    return headerPath;
  }

  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
  }

  return url.pathname;
}

export default async function handler(request: Request): Promise<Response> {
  const pathname = resolvePath(request);

  if (new URL(request.url).searchParams.get("ping") === "1") {
    return new Response(
      JSON.stringify({
        ok: true,
        ping: true,
        pathname,
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }

  try {
    const { handlePortalRequest } = await import("./_lib/portalRouter");
    return await handlePortalRequest(request, pathname);
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error("[api/portal]", pathname, message);
    return new Response(
      JSON.stringify({ ok: false, error: "internal", detail: message.slice(0, 240) }),
      {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }
}
