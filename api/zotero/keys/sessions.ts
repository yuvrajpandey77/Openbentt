import type { IncomingMessage, ServerResponse } from "node:http";
import { portalNodeConfig, runPortalNode } from "../../_lib/runPortalNode";

export const config = portalNodeConfig;

/** Explicit filesystem route so multi-segment /keys/sessions never falls through to SPA 404. */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await runPortalNode(req, res, "/api/zotero/keys/sessions", "[api/zotero/keys/sessions]");
}
