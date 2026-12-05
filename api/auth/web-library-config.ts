import { runPortalNode, portalNodeConfig } from "../_lib/runPortalNode";

export const config = portalNodeConfig;

export default async function handler(
  req: import("node:http").IncomingMessage,
  res: import("node:http").ServerResponse,
) {
  return runPortalNode(req, res, "/api/auth/web-library-config", "[api/auth/web-library-config]");
}