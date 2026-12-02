import type { IncomingMessage, ServerResponse } from "node:http";

export const config = { runtime: "nodejs" as const, maxDuration: 10 };

/** Soft stub: translators are shipped with the desktop; empty list avoids 404 noise. */
export default async function handler(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end("[]");
}
