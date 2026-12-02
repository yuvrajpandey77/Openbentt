import { handlePortalRequest } from "../../server/portalRouter.mjs";

export const config = { runtime: "nodejs" };

export default async function handler(request: Request): Promise<Response> {
  return handlePortalRequest(request, "/api/auth/logout");
}
