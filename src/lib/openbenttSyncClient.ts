/** Openbentt web sync client — same protocol surface as desktop, branded headers on web. */

export type WebLibraryConfig = {
  apiKey: string;
  userId: string;
  userSlug: string;
  apiConfig: { apiAuthorityPart: string; retry: number };
  websiteUrl: string;
  streamingApiUrl: string;
  isRecognizerAvailable: boolean;
  containterClassName: string;
  libraries: {
    includeMyLibrary: boolean;
    includeUserGroups: boolean;
    include: unknown[];
  };
};

export async function fetchWebLibraryConfig(): Promise<WebLibraryConfig | null> {
  const res = await fetch("/api/auth/web-library-config", { credentials: "include" });
  if (!res.ok) return null;
  const data = (await res.json()) as { ok?: boolean; config?: WebLibraryConfig };
  return data.ok && data.config ? data.config : null;
}

function syncBaseFromAuthority(authorityPart: string): string {
  const trimmed = authorityPart.replace(/\/+$/, "");
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return `${trimmed}/`;
  }
  if (typeof window !== "undefined" && window.location?.protocol) {
    return `${window.location.protocol}//${trimmed}/`;
  }
  return `https://${trimmed}/`;
}

export function syncRequestInit(
  config: WebLibraryConfig,
  init: RequestInit = {},
): RequestInit {
  const headers = new Headers(init.headers);
  headers.set("Openbentt-API-Key", config.apiKey);
  headers.set("Openbentt-API-Version", "3");
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  return { ...init, headers, credentials: "omit" };
}

export async function syncGet<T>(
  config: WebLibraryConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const base = syncBaseFromAuthority(config.apiConfig.apiAuthorityPart);
  const url = new URL(path.replace(/^\//, ""), base).toString();
  const res = await fetch(url, syncRequestInit(config, { ...init, method: "GET" }));
  if (!res.ok) {
    throw new Error(`sync ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function listTopItems(config: WebLibraryConfig) {
  return syncGet<unknown[]>(config, `users/${config.userId}/items/top?limit=100`);
}