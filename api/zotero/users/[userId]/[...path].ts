export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "../../../_lib/portalRouter";

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let pathname = url.pathname;
  if (!pathname.startsWith("/api/zotero")) {
    pathname = `/api/zotero${pathname.startsWith("/") ? "" : "/"}${pathname}`.replace(/\/{2,}/g, "/");
  }
  return handlePortalRequest(request, pathname);
}
