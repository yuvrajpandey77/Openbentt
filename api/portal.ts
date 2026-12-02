/**
 * Optional direct portal entry (auth + zotero prefer dedicated /api/auth and /api/zotero routes).
 * Kept for probes and backwards-compatible callers.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { portalNodeConfig, runPortalNode } from "./_lib/runPortalNode";

export const config = portalNodeConfig;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const host = String(req.headers.host || "localhost");
  const url = new URL(req.url || "/", `https://${host}`);
  if (url.searchParams.get("ping") === "1") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(
      JSON.stringify({
        ok: true,
        ping: true,
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      }),
    );
    return;
  }
  await runPortalNode(req, res, undefined, "[api/portal]");
}
