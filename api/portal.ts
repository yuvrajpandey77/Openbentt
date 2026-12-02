/**
 * Optional Edge ping/probe entry. Desktop Sync uses dedicated Node routes under
 * /api/auth/* and /api/zotero/* — do not rewrite those paths through here.
 */
export const config = { runtime: "edge" };

import { handlePortalRequest } from "./_lib/portalRouter";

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
    return await handlePortalRequest(request, url.pathname);
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error("[api/portal]", message);
    return new Response(
      JSON.stringify({ ok: false, error: "internal", detail: message.slice(0, 240) }),
      {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      },
    );
  }
}
