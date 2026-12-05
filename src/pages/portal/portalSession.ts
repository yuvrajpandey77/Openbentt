export type PortalUser = {
  id: string;
  username: string;
  email: string | null;
  displayName: string;
};

/** Fetch the web portal session user (ob_session cookie via /api/auth/me). */
export async function fetchPortalUser(): Promise<PortalUser | null> {
  try {
    const res = await fetch("/api/auth/me", { credentials: "include" });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: PortalUser;
    };
    if (!res.ok || !data.ok || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
}

export const PORTAL_PANELS = ["account", "sync", "security", "settings", "library", "download"] as const;
export type PortalPanel = (typeof PORTAL_PANELS)[number];

export function panelFromHash(hash: string): PortalPanel {
  const id = hash.replace(/^#/, "").trim().toLowerCase();
  if (!id) return "library";
  return (PORTAL_PANELS as readonly string[]).includes(id) ? (id as PortalPanel) : "library";
}

export const SYNC_INSTRUCTIONS = [
  "1. Open Openbentt desktop → Sync / Account.",
  "2. Choose Sign in (or Create account).",
  "3. Approve the browser login that opens — that links this web account.",
  "4. If prompted about a different previous account, choose Backup + Migrate (not wipe).",
  "5. Return to the desktop app and Sync — library metadata uploads to Openbentt’s secured database.",
  "6. Open Account → Library on the web portal to browse synced metadata.",
].join("\n");

export async function postJson(
  url: string,
  body?: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; error?: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return { ok: Boolean(res.ok && data.ok !== false), status: res.status, error: data.error };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}

export async function deleteJson(
  url: string,
  body?: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; error?: string }> {
  try {
    const res = await fetch(url, {
      method: "DELETE",
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    return { ok: Boolean(res.ok && data.ok !== false), status: res.status, error: data.error };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}
