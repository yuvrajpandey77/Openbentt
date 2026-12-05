export const config = { runtime: "edge", maxDuration: 30 };

import { handlePortalRequest } from "../_lib/portalRouter";

export default async function handler(request: Request): Promise<Response> {
  return handlePortalRequest(request, "/api/auth/web-library-config");
}
