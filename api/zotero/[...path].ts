export const config = { runtime: "edge" };

export default async function handler(request: Request): Promise<Response> {
  const { handlePortalRequest } = await import("../../server/portalRouter.mjs");
  const url = new URL(request.url);
  let pathname = url.pathname;
  if (!pathname.startsWith("/api/zotero")) {
    pathname = `/api/zotero${pathname.startsWith("/") ? "" : "/"}${pathname.replace(/^\/api\/zotero\/?/, "")}`;
  }
  return handlePortalRequest(request, pathname);
}
