/**
 * Diagnostic/fallback portal entry. Production auth uses /api/auth/* and
 * /api/zotero/* Node handlers (same pattern as the last healthy deploy).
 */
export const config = { runtime: "nodejs", maxDuration: 30 };

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.searchParams.get("ping") === "1") {
    return new Response(
      JSON.stringify({
        ok: true,
        ping: true,
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }

  try {
    const { handlePortalRequest } = await import("../server/portalRouter.mjs");
    const pathname = url.searchParams.get("obpath") || url.pathname;
    return await handlePortalRequest(request, pathname);
  } catch (err) {
    console.error("[api/portal]", err);
    return new Response(JSON.stringify({ ok: false, error: "internal" }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}
