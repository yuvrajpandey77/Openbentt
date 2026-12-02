/**
 * Shared Node (req, res) adapter for portal auth + Zotero sync handlers.
 * Edge cannot bundle the portal router; Web-API Node handlers crash on Vercel.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { handlePortalRequest } from "../../server/portalRouter.mjs";

export const portalNodeConfig = {
  runtime: "nodejs" as const,
  maxDuration: 30,
  // Ensure portal ESM modules ship with each serverless function (NFT + glob).
  includeFiles: ["server/portal*.mjs", "server/portalDb.mjs", "server/portalRouter.mjs", "server/portalSchemas.mjs", "server/portalSecurity.mjs"],
};

function resolvePath(
  reqUrl: string,
  headers: IncomingMessage["headers"],
  fixedPath?: string,
): string {
  if (fixedPath) return fixedPath;

  const host = String(headers.host || "localhost");
  const url = new URL(reqUrl, `https://${host}`);
  const fromQuery = url.searchParams.get("obpath");
  if (fromQuery?.startsWith("/api/")) return fromQuery.split("?")[0];

  const headerPath = String(
    headers["x-invoke-path"] ||
      headers["x-matched-path"] ||
      headers["x-vercel-original-path"] ||
      headers["x-forwarded-uri"] ||
      "",
  ).split("?")[0];
  if (headerPath.startsWith("/api/auth/") || headerPath.startsWith("/api/zotero/")) {
    return headerPath;
  }

  if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/api/zotero/")) {
    return url.pathname;
  }

  // Catch-all under /api/zotero/[...path] may only see the suffix.
  if (url.pathname && !url.pathname.startsWith("/api/")) {
    return `/api/zotero${url.pathname.startsWith("/") ? "" : "/"}${url.pathname}`.replace(
      /\/{2,}/g,
      "/",
    );
  }

  return url.pathname;
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function runPortalNode(
  req: IncomingMessage,
  res: ServerResponse,
  fixedPath?: string,
  logLabel = "[api/portal]",
): Promise<void> {
  try {
    const host = String(req.headers.host || "localhost");
    const proto = String(req.headers["x-forwarded-proto"] || "https");
    const reqUrl = req.url || "/";
    const absolute = `${proto}://${host}${reqUrl}`;
    const method = (req.method || "GET").toUpperCase();

    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === "string") headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(","));
    }

    const body = ["GET", "HEAD"].includes(method) ? undefined : await readBody(req);
    const request = new Request(absolute, { method, headers, body });
    const pathname = resolvePath(reqUrl, req.headers, fixedPath);
    const response = await handlePortalRequest(request, pathname);

    res.statusCode = response.status;
    const cookies: string[] = [];
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") cookies.push(value);
      else res.setHeader(key, value);
    });
    if (cookies.length === 1) res.setHeader("set-cookie", cookies[0]);
    else if (cookies.length > 1) res.setHeader("set-cookie", cookies);

    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(logLabel, err);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ ok: false, error: "internal" }));
  }
}
