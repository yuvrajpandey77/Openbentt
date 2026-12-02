import type { IncomingMessage, ServerResponse } from "node:http";

export const config = { runtime: "nodejs", maxDuration: 30 };

/**
 * Temporary production probe: prove Node auth routes boot before importing portal ESM.
 * Replace with runPortalNode once the import path is confirmed healthy on Vercel.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(
    JSON.stringify({
      ok: true,
      probe: "auth-me-node-boot",
      method: req.method || "GET",
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
    }),
  );
}
