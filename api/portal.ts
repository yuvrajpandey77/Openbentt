import type { IncomingMessage, ServerResponse } from "node:http";

export const config = { runtime: "nodejs" as const, maxDuration: 30 };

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

  try {
    const { runPortalNode } = await import("./_lib/runPortalNode");
    await runPortalNode(req, res, undefined, "[api/portal]");
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error("[api/portal]", message);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ ok: false, error: "internal", detail: message.slice(0, 240) }));
  }
}
