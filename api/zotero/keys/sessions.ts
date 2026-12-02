export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "../../_lib/portalRouter";

/** Explicit Edge route so desktop Sync login never hits SPA/rewrite 404. */
export default async function handler(request: Request): Promise<Response> {
  return handlePortalRequest(request, "/api/zotero/keys/sessions");
}
