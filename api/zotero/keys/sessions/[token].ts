export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "../../../_lib/portalRouter";

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const token = decodeURIComponent(parts[parts.length - 1] || "");
  return handlePortalRequest(request, `/api/zotero/keys/sessions/${token}`);
}
