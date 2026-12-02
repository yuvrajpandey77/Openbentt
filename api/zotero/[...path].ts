import { handlePortalRequest } from "../../server/portalRouter.mjs";

export const config = { runtime: "nodejs" };

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  // Ensure path always starts with /api/zotero/
  let pathname = url.pathname;
  if (!pathname.startsWith("/api/zotero")) {
    pathname = `/api/zotero${pathname.startsWith("/") ? "" : "/"}${pathname.replace(/^\/api\/zotero\/?/, "")}`;
  }
  return handlePortalRequest(request, pathname);
}
