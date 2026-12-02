export const config = { runtime: "nodejs", maxDuration: 30 };

export default async function handler(request: Request): Promise<Response> {
  try {
    const { handlePortalRequest } = await import("../../server/portalRouter.mjs");
    return await handlePortalRequest(request, "/api/auth/signup");
  } catch (err) {
    console.error("[api/auth/signup]", err);
    return new Response(JSON.stringify({ ok: false, error: "internal" }), {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}
