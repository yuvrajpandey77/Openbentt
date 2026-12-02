export const config = { runtime: "edge" };

export default async function handler(request: Request): Promise<Response> {
  const { handlePortalRequest } = await import("../../server/portalRouter.mjs");
  return handlePortalRequest(request, "/api/auth/signup");
}
