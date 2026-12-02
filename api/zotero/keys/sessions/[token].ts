import type { IncomingMessage, ServerResponse } from "node:http";
import { portalNodeConfig, runPortalNode } from "../../../_lib/runPortalNode";

export const config = portalNodeConfig;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const host = String(req.headers.host || "localhost");
  const url = new URL(req.url || "/", `https://${host}`);
  const parts = url.pathname.split("/").filter(Boolean);
  const token = decodeURIComponent(parts[parts.length - 1] || "");
  await runPortalNode(
    req,
    res,
    `/api/zotero/keys/sessions/${token}`,
    "[api/zotero/keys/sessions/token]",
  );
}
