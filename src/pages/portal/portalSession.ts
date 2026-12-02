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

export const PORTAL_PANELS = ["account", "sync", "download", "library"] as const;
export type PortalPanel = (typeof PORTAL_PANELS)[number];

export function panelFromHash(hash: string): PortalPanel {
  const id = hash.replace(/^#/, "").trim().toLowerCase();
  return (PORTAL_PANELS as readonly string[]).includes(id) ? (id as PortalPanel) : "account";
}

export const SYNC_INSTRUCTIONS = [
  "1. Open Openbentt desktop → Sync / Account.",
  "2. Choose Sign in (or Create account).",
  "3. Approve the browser login that opens — that links this web account.",
  "4. If prompted about a different previous account, choose Backup + Migrate (not wipe).",
  "5. Return to the desktop app and Sync — local items upload to this account.",
  "6. Open Account → Library on the web portal to browse synced metadata.",
].join("\n");
