/**
 * Zotero-compatible desktop sync surface.
 * POST /api/zotero/keys/sessions starts the portal login handshake.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { portalNodeConfig, runPortalNode } from "../_lib/runPortalNode";

export const config = portalNodeConfig;

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await runPortalNode(req, res, undefined, "[api/zotero]");
}
