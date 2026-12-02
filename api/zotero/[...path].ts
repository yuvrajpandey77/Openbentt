import type { IncomingMessage, ServerResponse } from "node:http";
import { portalNodeConfig, runPortalNode } from "../_lib/runPortalNode";

export const config = portalNodeConfig;

/** Catch-all for /api/zotero/* (library sync, leftovers) using stable Node (req, res). */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await runPortalNode(req, res, undefined, "[api/zotero]");
}
