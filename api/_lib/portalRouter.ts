/**
 * Shared HTTP router for portal auth + Zotero-compatible desktop sync login.
 * Used by Vite middleware and Vercel Node handlers.
 */

import {
  ensurePortalSchema,
  createUser,
  findUserByUsername,
  findUserById,
  findUserAuthById,
  findUserByAccount,
  createWebSession,
  getWebSession,
  deleteWebSession,
  deleteAllWebSessionsForUser,
  createApiKey,
  findApiKey,
  findNamedApiKey,
  deleteApiKey,
  deleteApiKeysForUser,
  clearSyncedLibraryForUser,
  deleteUserAccount,
  createLoginSession,
  getLoginSession,
  completeLoginSession,
  cancelLoginSession,
  getLibraryVersion,
  bumpLibraryVersion,
  listSyncedObjects,
  upsertSyncedObjects,
  softDeleteSyncedObjects,
  listDeletedSyncedObjects,
  getLibraryBrowserPayload,
  getStoredFile,
  createFileUpload,
  saveUploadBody,
  registerFileUpload,
  createFileDownload,
  takeFileDownload,
  countSyncedObjects,
  createPasswordReset,
  findValidPasswordReset,
  markPasswordResetUsed,
  invalidatePasswordResetsForUser,
  updateUserPassword,
} from "./portalDb";
import { authorizeDecision, parseUploadForm, MAX_FILE_BYTES } from "./zfsFlow.mjs";
import {
  hashPassword,
  verifyPassword,
  randomToken,
  randomApiKey,
  rateLimit,
  clientIp,
  publicOrigin,
  parseCookies,
  sessionCookie,
  clearCookie,
  sha256Base64Url,
} from "./portalSecurity";
import {
  signupSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  deleteAccountSchema,
} from "./portalSchemas";
import { sendPasswordResetEmail } from "./portalMail";
import {
  parseLibrarySubpath,
  itemMatchesScope,
  itemMatchesQuery,
  paginateSlice,
  aggregateTagsFromItems,
  countChildItems,
  withTotalResults,
} from "./portalLibraryRead";

const COOKIE = "ob_session";
const SESSION_DAYS = 14;
const RESET_TTL_MS = 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** Soft cap on active synced objects per user (metadata only; prevents unbounded growth). */
const SYNC_OBJECT_SOFT_CAP = 50_000;
/** Max objects accepted in a single sync write body (desktop MAX_OBJECTS_PER_REQUEST is 100). */
const SYNC_WRITE_BATCH_MAX = 100;
/** Per-user sync ceilings — must tolerate full library uploads on a single Edge isolate. */
const SYNC_USER_READ_PER_MIN = 2_000;
const SYNC_USER_WRITE_PER_MIN = 600;
const SYNC_IP_READ_PER_MIN = 4_000;
const SYNC_IP_WRITE_PER_MIN = 1_200;

/**
 * Web auth / portal rate limits (per-IP unless noted).
 * Desktop Sync shares /api/zotero/* — keep those generous enough for legitimate sync.
 */
function portalRateLimited(rl) {
  return json(429, { ok: false, error: "rate_limited", retryAfter: rl.retryAfter }, {
    "Retry-After": String(rl.retryAfter ?? 60),
  });
}

function syncRateLimited(rl) {
  return json(429, { error: "Rate limit exceeded", retryAfter: rl.retryAfter }, {
    "Retry-After": String(rl.retryAfter ?? 60),
  });
}

function takeLimit(key, limit, windowMs) {
  return rateLimit(key, { limit, windowMs });
}

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function databaseUrl() {
  return process.env.DATABASE_URL?.trim() || "";
}

async function readJson(request, max = 8192) {
  const raw = await request.text();
  if (raw.length > max) {
    const err = new Error("too_large");
    err.status = 413;
    throw err;
  }
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    const err = new Error("invalid_json");
    err.status = 400;
    throw err;
  }
}

function secureCookies(request) {
  const origin = publicOrigin(request);
  return origin.startsWith("https://");
}

function databaseUnavailableError(cause) {
  const err = new Error("database_unavailable");
  err.status = 503;
  if (cause) err.cause = cause;
  return err;
}

async function requireDb() {
  const url = databaseUrl();
  if (!url) throw databaseUnavailableError();
  try {
    await ensurePortalSchema(url);
  } catch (cause) {
    console.error("[portal] schema/bootstrap failed", cause?.message || cause);
    throw databaseUnavailableError(cause);
  }
  return url;
}

async function userFromRequest(request, db) {
  const cookies = parseCookies(request.headers.get("cookie"));
  const sid = cookies[COOKIE];
  if (!sid) return null;
  const session = await getWebSession(db, sid);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() < Date.now()) {
    await deleteWebSession(db, sid);
    return null;
  }
  return {
    id: session.user_id,
    username: session.username,
    email: session.email,
    displayName: session.display_name,
    sessionId: session.id,
  };
}

async function issueWebSession(request, db, userId) {
  const id = randomToken(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
  await createWebSession(db, {
    id,
    userId,
    expiresAt: expires,
    userAgent: request.headers.get("user-agent")?.slice(0, 240) || "",
    ip: clientIp(request),
  });
  return sessionCookie(COOKIE, id, {
    maxAgeSec: SESSION_DAYS * 86400,
    secure: secureCookies(request),
  });
}

async function maybeCompleteDesktopSession(db, desktopSession, user) {
  if (!desktopSession) return null;
  const row = await getLoginSession(db, desktopSession);
  if (!row) return { error: "desktop_session_missing" };
  if (row.status !== "pending") return { error: "desktop_session_not_pending" };
  if (new Date(row.expires_at).getTime() < Date.now()) return { error: "desktop_session_expired" };

  const apiKey = randomApiKey();
  await createApiKey(db, { key: apiKey, userId: user.id, name: "Openbentt Desktop" });
  await completeLoginSession(db, {
    token: desktopSession,
    userId: user.id,
    apiKey,
    username: user.username,
  });
  return { ok: true };
}

async function handleSignup(request) {
  const ip = clientIp(request);
  const rlMin = takeLimit(`signup:${ip}`, 5, 60_000);
  if (!rlMin.ok) return portalRateLimited(rlMin);
  const rlDay = takeLimit(`signup-day:${ip}`, 20, DAY_MS);
  if (!rlDay.ok) return portalRateLimited(rlDay);

  const db = await requireDb();
  const body = await readJson(request);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", issues: parsed.error.flatten() });
  }
  const { username, password, email, displayName, desktopSession } = parsed.data;
  const existing = await findUserByUsername(db, username);
  if (existing) return json(409, { ok: false, error: "username_taken" });

  const passwordHash = await hashPassword(password);
  const user = await createUser(db, {
    username,
    email: email || null,
    passwordHash,
    displayName: displayName || username,
  });
  const setCookie = await issueWebSession(request, db, user.id);
  const desktop = await maybeCompleteDesktopSession(db, desktopSession || "", {
    id: user.id,
    username: user.username,
  });
  return json(
    201,
    {
      ok: true,
      user: {
        id: String(user.id),
        username: user.username,
        email: user.email,
        displayName: user.display_name,
      },
      desktopLinked: Boolean(desktop?.ok),
    },
    { "Set-Cookie": setCookie }
  );
}

async function handleLogin(request) {
  const ip = clientIp(request);
  const rlMin = takeLimit(`login:${ip}`, 10, 60_000);
  if (!rlMin.ok) return portalRateLimited(rlMin);
  const rlDay = takeLimit(`login-day:${ip}`, 120, DAY_MS);
  if (!rlDay.ok) return portalRateLimited(rlDay);

  const db = await requireDb();
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", issues: parsed.error.flatten() });
  }
  const { username, password, desktopSession } = parsed.data;
  const user = await findUserByUsername(db, username);
  if (!user) return json(401, { ok: false, error: "invalid_credentials" });
  const good = await verifyPassword(password, user.password_hash);
  if (!good) return json(401, { ok: false, error: "invalid_credentials" });

  const setCookie = await issueWebSession(request, db, user.id);
  const desktop = await maybeCompleteDesktopSession(db, desktopSession || "", {
    id: user.id,
    username: user.username,
  });
  if (desktop?.error) {
    return json(
      400,
      { ok: false, error: desktop.error },
      { "Set-Cookie": setCookie }
    );
  }

  return json(
    200,
    {
      ok: true,
      user: {
        id: String(user.id),
        username: user.username,
        email: user.email,
        displayName: user.display_name,
      },
      desktopLinked: Boolean(desktop?.ok),
    },
    { "Set-Cookie": setCookie }
  );
}

async function handleLogout(request) {
  const db = await requireDb();
  const cookies = parseCookies(request.headers.get("cookie"));
  if (cookies[COOKIE]) await deleteWebSession(db, cookies[COOKIE]);
  return json(
    200,
    { ok: true },
    { "Set-Cookie": clearCookie(COOKIE, { secure: secureCookies(request) }) }
  );
}

/**
 * Always returns a generic 200 so callers cannot probe account existence.
 * Creates a single-use hashed token (TTL ~1h) when the account is found.
 */
async function handleForgotPassword(request) {
  const ip = clientIp(request);
  const rlMin = takeLimit(`forgot:${ip}`, 4, 60_000);
  if (!rlMin.ok) return portalRateLimited(rlMin);
  const rlDay = takeLimit(`forgot-day:${ip}`, 15, DAY_MS);
  if (!rlDay.ok) return portalRateLimited(rlDay);

  const generic = json(200, {
    ok: true,
    message: "If an account matches, a password reset link was issued.",
  });

  const db = await requireDb();
  const body = await readJson(request);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) return generic;

  const account = (
    parsed.data.account ||
    parsed.data.email ||
    parsed.data.username ||
    ""
  ).trim();
  if (!account) return generic;

  const user = await findUserByAccount(db, account);
  if (!user) return generic;

  await invalidatePasswordResetsForUser(db, user.id);
  const rawToken = randomToken(32);
  const tokenHash = await sha256Base64Url(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS).toISOString();
  await createPasswordReset(db, {
    userId: user.id,
    tokenHash,
    expiresAt,
    requestIp: ip,
  });

  const origin = publicOrigin(request);
  const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const mail = await sendPasswordResetEmail({
    to: user.email || "",
    resetUrl,
    username: user.username,
  });
  if (!mail.sent) {
    console.info("[portal] password reset pending delivery", {
      userId: String(user.id),
      username: user.username,
      channel: mail.channel,
      hasEmail: Boolean(user.email),
    });
  }

  return generic;
}

async function handleResetPassword(request) {
  const ip = clientIp(request);
  const rlMin = takeLimit(`reset:${ip}`, 6, 60_000);
  if (!rlMin.ok) return portalRateLimited(rlMin);
  const rlDay = takeLimit(`reset-day:${ip}`, 30, DAY_MS);
  if (!rlDay.ok) return portalRateLimited(rlDay);

  const db = await requireDb();
  const body = await readJson(request);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", issues: parsed.error.flatten() });
  }

  const { token, newPassword, desktopSession } = parsed.data;
  const tokenHash = await sha256Base64Url(token);
  const row = await findValidPasswordReset(db, tokenHash);
  if (!row) return json(400, { ok: false, error: "invalid_or_expired_token" });

  const passwordHash = await hashPassword(newPassword);
  await updateUserPassword(db, { userId: row.user_id, passwordHash });
  await markPasswordResetUsed(db, row.id);
  await invalidatePasswordResetsForUser(db, row.user_id);
  await deleteAllWebSessionsForUser(db, row.user_id);

  const setCookie = await issueWebSession(request, db, row.user_id);
  const desktop = await maybeCompleteDesktopSession(db, desktopSession || "", {
    id: row.user_id,
    username: row.username,
  });
  if (desktop?.error) {
    return json(
      400,
      { ok: false, error: desktop.error },
      { "Set-Cookie": setCookie }
    );
  }

  return json(
    200,
    {
      ok: true,
      user: {
        id: String(row.user_id),
        username: row.username,
        email: row.email,
        displayName: row.display_name,
      },
      desktopLinked: Boolean(desktop?.ok),
    },
    { "Set-Cookie": setCookie }
  );
}

async function handleMe(request) {
  const ip = clientIp(request);
  const rl = takeLimit(`me:${ip}`, 60, 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  return json(200, {
    ok: true,
    user: {
      id: String(user.id),
      username: user.username,
      email: user.email,
      displayName: user.displayName,
    },
  });
}

async function handleChangePassword(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = rateLimit(`pwchange:${ip}:${user.id}`, { limit: 8, windowMs: 15 * 60_000 });
  if (!rl.ok) return json(429, { ok: false, error: "rate_limited" });
  const body = await readJson(request);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { ok: false, error: "invalid", details: parsed.error.flatten() });
  }
  const full = await findUserAuthById(db, user.id);
  if (!full || !(await verifyPassword(parsed.data.currentPassword, full.password_hash))) {
    return json(401, { ok: false, error: "invalid_credentials" });
  }
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await updateUserPassword(db, { userId: user.id, passwordHash });
  await invalidatePasswordResetsForUser(db, user.id);
  await deleteAllWebSessionsForUser(db, user.id);
  await deleteApiKeysForUser(db, user.id);
  const setCookie = await issueWebSession(request, db, user.id);
  return json(200, { ok: true }, { "Set-Cookie": setCookie });
}

async function handleLogoutAll(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = takeLimit(`logoutall:${ip}:${user.id}`, 10, 60 * 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  await deleteAllWebSessionsForUser(db, user.id);
  await deleteApiKeysForUser(db, user.id);
  return json(
    200,
    { ok: true },
    { "Set-Cookie": clearCookie(COOKIE, { secure: secureCookies(request) }) },
  );
}

async function handleClearLibrary(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = takeLimit(`libclear:${ip}:${user.id}`, 5, 60 * 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  await clearSyncedLibraryForUser(db, user.id);
  return json(200, { ok: true });
}

async function handleDeleteAccount(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = rateLimit(`acctdel:${ip}:${user.id}`, { limit: 5, windowMs: 60 * 60_000 });
  if (!rl.ok) return json(429, { ok: false, error: "rate_limited" });
  const body = await readJson(request);
  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { ok: false, error: "invalid", details: parsed.error.flatten() });
  }
  const full = await findUserAuthById(db, user.id);
  if (!full || !(await verifyPassword(parsed.data.password, full.password_hash))) {
    return json(401, { ok: false, error: "invalid_credentials" });
  }
  await deleteUserAccount(db, user.id);
  return json(
    200,
    { ok: true },
    { "Set-Cookie": clearCookie(COOKIE, { secure: secureCookies(request) }) },
  );
}

/** POST /api/zotero/keys/sessions — desktop starts login */
async function handleCreateKeySession(request) {
  const ip = clientIp(request);
  const rlMin = takeLimit(`keysessions:${ip}`, 20, 60_000);
  if (!rlMin.ok) return syncRateLimited(rlMin);
  const rlDay = takeLimit(`keysessions-day:${ip}`, 200, DAY_MS);
  if (!rlDay.ok) return syncRateLimited(rlDay);

  const db = await requireDb();
  const token = randomToken(24);
  const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
  await createLoginSession(db, { token, expiresAt });
  const origin = publicOrigin(request);
  return json(201, {
    sessionToken: token,
    loginURL: `${origin}/login?session=${encodeURIComponent(token)}`,
  });
}

/** GET /api/zotero/keys/sessions/:token */
async function handleCheckKeySession(request, token) {
  const ip = clientIp(request);
  const rl = takeLimit(`keypoll:${ip}`, 180, 60_000);
  if (!rl.ok) return syncRateLimited(rl);
  const db = await requireDb();
  const row = await getLoginSession(db, token);
  if (!row) return json(404, { error: "Not found" });
  if (new Date(row.expires_at).getTime() < Date.now() && row.status === "pending") {
    return json(410, { error: "Expired" });
  }
  if (row.status === "cancelled") return json(410, { error: "Cancelled" });
  if (row.status !== "completed") {
    return json(200, { status: "pending" });
  }
  return json(200, {
    status: "completed",
    apiKey: row.api_key,
    userID: Number(row.user_id),
    username: row.username,
  });
}

async function handleCancelKeySession(_request, token) {
  const db = await requireDb();
  await cancelLoginSession(db, token);
  return json(204, {});
}

function apiKeyFromRequest(request) {
  const auth = request.headers.get("authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  return (
    request.headers.get("openbentt-api-key")?.trim() ||
    request.headers.get("zotero-api-key")?.trim() ||
    ""
  );
}

/** Map branded web sync paths to the desktop-compatible router surface. */
function normalizePortalPathname(pathname) {
  if (pathname === "/api/sync" || pathname.startsWith("/api/sync/")) {
    return pathname.replace(/^\/api\/sync/, "/api/zotero");
  }
  return pathname;
}

/** Proxy public Zotero schema/template GETs for the web library SPA. */
async function proxyZoteroMeta(request, metaPath) {
  const incoming = new URL(request.url);
  const upstream = new URL(`https://api.zotero.org${metaPath}`);
  incoming.searchParams.forEach((value, key) => {
    upstream.searchParams.set(key, value);
  });
  try {
    const res = await fetch(upstream.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Zotero-API-Version": "3",
      },
    });
    const body = await res.arrayBuffer();
    const headers = new Headers();
    const ct = res.headers.get("content-type");
    if (ct) headers.set("Content-Type", ct);
    headers.set("Cache-Control", "public, max-age=86400");
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(body, { status: res.status, headers });
  } catch (err) {
    console.error("[portal] meta proxy failed", err);
    return json(502, { ok: false, error: "meta_upstream_unavailable" });
  }
}

const CONNECTOR_KEY_NAME = "Openbentt Connector";
const WEB_LIBRARY_KEY_NAME = "Openbentt Web Library";

async function handleConnectorKey(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = takeLimit(`connectorkey:${ip}:${user.id}`, 20, 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  let row = await findNamedApiKey(db, user.id, CONNECTOR_KEY_NAME);
  if (!row) {
    const apiKey = randomApiKey();
    await createApiKey(db, { key: apiKey, userId: user.id, name: CONNECTOR_KEY_NAME });
    row = { key: apiKey, user_id: user.id };
  }
  return json(200, { ok: true, apiKey: row.key, userId: String(row.user_id) });
}

/** Session-gated config for the Openbentt web library shell (userId + API key). */
async function handleWebLibraryConfig(request) {
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const ip = clientIp(request);
  const rl = takeLimit(`weblibcfg:${ip}:${user.id}`, 30, 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  let row = await findNamedApiKey(db, user.id, WEB_LIBRARY_KEY_NAME);
  if (!row) {
    const apiKey = randomApiKey();
    await createApiKey(db, { key: apiKey, userId: user.id, name: WEB_LIBRARY_KEY_NAME });
    row = { key: apiKey, user_id: user.id };
  }
  const origin = publicOrigin(request);
  let syncAuthority = "127.0.0.1:8080/api/sync";
  try {
    const o = new URL(origin);
    syncAuthority = `${o.host}/api/sync`;
  } catch {
  /* keep default for tests */
  }
  const slug = String(user.username || user.display_name || user.id)
    .trim()
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const config = {
    apiKey: row.key,
    userId: String(row.user_id),
    userSlug: slug || String(user.id),
    libraries: { includeMyLibrary: true, includeUserGroups: false, include: [] },
    apiConfig: {
      apiAuthorityPart: syncAuthority,
      apiScheme: (() => {
        try {
          return new URL(origin).protocol.replace(":", "");
        } catch {
          return "http";
        }
      })(),
      retry: 2,
    },
    websiteUrl: `${origin.replace(/\/$/, "")}/`,
    streamingApiUrl: "",
    isRecognizerAvailable: false,
    menus: { desktop: [], mobile: [] },
    containterClassName: "openbentt-wl",
  };
  return json(200, { ok: true, config });
}

async function handleGetKey(request) {
  const ip = clientIp(request);
  const rl = takeLimit(`apikey:${ip}`, 60, 60_000);
  if (!rl.ok) return syncRateLimited(rl);
  const db = await requireDb();
  const key = apiKeyFromRequest(request);
  if (!key) return json(403, { error: "Forbidden" });
  const row = await findApiKey(db, key);
  if (!row) return json(403, { error: "Forbidden" });
  return json(200, {
    key: row.key,
    userID: Number(row.user_id),
    username: row.username,
    displayName: row.display_name,
    access: { user: { library: true, notes: true, write: true, files: true } },
  });
}

/** Desktop clears the previous key during account switch / re-login. */
async function handleDeleteKey(request) {
  const db = await requireDb();
  const key = apiKeyFromRequest(request);
  if (key) {
    await deleteApiKey(db, key);
  }
  return new Response(null, {
    status: 204,
    headers: { ...corsHeaders(request), "Cache-Control": "no-store" },
  });
}

function libraryHeaders(version, extra = {}) {
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Last-Modified-Version": String(version ?? 0),
    "Cache-Control": "no-store",
    ...extra,
  };
}

function envelopeFromRow(row, userId, username, displayName, extraMeta = {}) {
  const data = row.data || {};
  return {
    key: row.object_key,
    version: Number(row.version) || 0,
    library: {
      type: "user",
      id: Number(userId),
      name: displayName || username || String(userId),
    },
    links: {},
    meta: { ...extraMeta },
    data: { ...data, key: row.object_key, version: Number(row.version) || 0 },
  };
}

async function authorizeLibraryUser(request, userId) {
  const db = await requireDb();
  const key = apiKeyFromRequest(request);
  if (!key) return { error: json(403, { error: "Forbidden" }) };
  const row = await findApiKey(db, key);
  if (!row || String(row.user_id) !== String(userId)) {
    return { error: json(403, { error: "Forbidden" }) };
  }
  return { db, row };
}

/**
 * Zotero file storage for attachments up to 8 MB. Larger files stay on WebDAV.
 */
async function handleFileStorage(request, db, userId, objectKey, version) {
  const headers = libraryHeaders(version);
  const origin = new URL(request.url).origin;
  if (request.method === "GET" || request.method === "HEAD") {
    const file = await getStoredFile(db, userId, objectKey);
    if (!file) return new Response(null, { status: 404, headers });
    const token = randomToken(24);
    await createFileDownload(db, userId, objectKey, token);
    const loc = `${origin}/api/zotero/file-download/${token}`;
    return new Response(null, {
      status: 302,
      headers: {
        ...headers,
        Location: loc,
        "Zotero-File-MD5": file.md5 || "",
        "Zotero-File-Modification-Time": String(file.mtime || 0),
        "Zotero-File-Compressed": "No",
      },
    });
  }
  if (request.method === "DELETE") {
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed" }, headers);
  const text = await request.text();
  const parsed = parseUploadForm(text);
  if (parsed.kind === "register") {
    const row = await registerFileUpload(db, userId, parsed.upload);
    if (!row) return json(400, { error: "upload missing" }, headers);
    const next = await bumpLibraryVersion(db, userId);
    return new Response(null, { status: 204, headers: libraryHeaders(next) });
  }
  if (parsed.kind !== "authorize") return json(400, { error: "bad upload" }, headers);
  const stored = await getStoredFile(db, userId, objectKey);
  const uploadKey = randomToken(24);
  const decision = authorizeDecision({
    storedMd5: stored?.md5 || "",
    requestMd5: parsed.md5,
    ifMatch: request.headers.get("if-match") || "",
    uploadKey,
    uploadUrl: `${origin}/api/zotero/uploads/${uploadKey}`,
    filesize: parsed.filesize,
  });
  if (decision.status === 200 && decision.json.uploadKey) {
    await createFileUpload(db, {
      uploadKey,
      userId,
      objectKey,
      md5: parsed.md5,
      filename: parsed.filename,
      mtime: parsed.mtime,
    });
  }
  return new Response(JSON.stringify(decision.json), {
    status: decision.status,
    headers: libraryHeaders(version),
  });
}

async function handleUploadBody(request, uploadKey) {
  if (request.method !== "POST") return json(405, { error: "Method not allowed" });
  const buf = Buffer.from(await request.arrayBuffer());
  if (buf.length > MAX_FILE_BYTES) return json(413, { error: "file too large" });
  const saved = await saveUploadBody(await requireDb(), uploadKey, buf.toString("base64"));
  if (!saved) return json(404, { error: "upload not found" });
  return new Response(saved.upload_key, { status: 201, headers: { "Cache-Control": "no-store" } });
}

async function handleFileDownload(token) {
  const row = await takeFileDownload(await requireDb(), token);
  if (!row) return json(404, { error: "not_found" });
  const bytes = Buffer.from(row.body_b64, "base64");
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(bytes.length),
      "Cache-Control": "no-store",
    },
  });
}

/** Full-text index sync stubs (metadata sync must not 404 here). */
async function handleFulltextStub(request, db, userId, version, format) {
  const headers = libraryHeaders(version);
  if (request.method === "GET" || request.method === "HEAD") {
    const body = format === "versions" ? {} : [];
    return new Response(JSON.stringify(body), { status: 200, headers });
  }
  if (request.method === "POST" || request.method === "PUT" || request.method === "PATCH") {
    const ifUnmod = request.headers.get("if-unmodified-since-version");
    if (ifUnmod != null && String(ifUnmod) !== String(version)) {
      return new Response(JSON.stringify({ error: "Library version mismatch" }), {
        status: 412,
        headers,
      });
    }
    const payload = await readJson(request, 2_000_000).catch(() => []);
    const objects = Array.isArray(payload) ? payload : [payload];
    const next = await bumpLibraryVersion(db, userId);
    const successful = {};
    const success = {};
    for (let i = 0; i < objects.length; i++) {
      const key = String(objects[i]?.key || "").trim();
      if (!/^[A-Z0-9]{8}$/i.test(key)) continue;
      successful[String(i)] = { key, version: next };
      success[String(i)] = key;
    }
    return new Response(
      JSON.stringify({ successful, success, unchanged: {}, failed: {} }),
      { status: 200, headers: libraryHeaders(next) },
    );
  }
  return json(405, { error: "Method not allowed" }, headers);
}

/** Zotero-compatible user library sync surface (read + write). */
async function handleUserLibrary(request, userId, restPath) {
  const auth = await authorizeLibraryUser(request, userId);
  if (auth.error) return auth.error;
  const { db, row } = auth;

  const ip = clientIp(request);
  const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
  const rlUser = takeLimit(
    `syncul:${isWrite ? "w" : "r"}:${userId}`,
    isWrite ? SYNC_USER_WRITE_PER_MIN : SYNC_USER_READ_PER_MIN,
    60_000,
  );
  if (!rlUser.ok) return syncRateLimited(rlUser);
  const rlIp = takeLimit(
    `syncip:${isWrite ? "w" : "r"}:${ip}`,
    isWrite ? SYNC_IP_WRITE_PER_MIN : SYNC_IP_READ_PER_MIN,
    60_000,
  );
  if (!rlIp.ok) return syncRateLimited(rlIp);

  const url = new URL(request.url);
  const since = Number(url.searchParams.get("since") || 0) || 0;
  const format = url.searchParams.get("format") || "";
  const version = await getLibraryVersion(db, userId);
  const headers = libraryHeaders(version);
  const parsed = parseLibrarySubpath(restPath);

  // Conditional GET: nothing changed
  const ifMod = request.headers.get("if-modified-since-version");
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    ifMod != null &&
    String(ifMod) === String(version) &&
    parsed.kind !== "file"
  ) {
    return new Response(null, { status: 304, headers });
  }

  if (parsed.kind === "file") {
    return handleFileStorage(request, db, userId, parsed.objectKey, version);
  }

  if (parsed.kind === "fulltext") {
    return handleFulltextStub(request, db, userId, version, format);
  }

  if (parsed.kind === "itemFulltext") {
    if (request.method === "GET" || request.method === "HEAD") {
      return new Response(null, { status: 404, headers });
    }
    if (request.method === "PUT" || request.method === "POST") {
      await request.text().catch(() => "");
      const next = await bumpLibraryVersion(db, userId);
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: libraryHeaders(next),
      });
    }
    return json(405, { error: "Method not allowed" }, headers);
  }

  if (request.method === "GET" || request.method === "HEAD") {
    if (parsed.kind === "root") {
      return new Response(JSON.stringify([]), { status: 200, headers });
    }

    if (parsed.kind === "deleted") {
      const deleted = await listDeletedSyncedObjects(db, userId, since);
      return new Response(JSON.stringify(deleted), { status: 200, headers });
    }

    if (parsed.kind === "settings") {
      return new Response(JSON.stringify({}), { status: 200, headers });
    }

    if (parsed.kind === "groups") {
      // Openbentt portal MVP: no groups yet
      if (format === "versions") {
        return new Response(JSON.stringify({}), { status: 200, headers });
      }
      return new Response(JSON.stringify([]), { status: 200, headers });
    }

    if (parsed.kind === "publications") {
      return new Response(JSON.stringify(format === "versions" ? {} : []), {
        status: 200,
        headers,
      });
    }

    const origin = new URL(request.url).origin;
    const includeTrashed = url.searchParams.get("includeTrashed") === "1";
    const isIncremental = format === "versions" || since > 0;

    if (parsed.kind === "tags") {
      const itemRows = await listSyncedObjects(db, userId, "item", {
        fullList: true,
        includeDeleted: false,
      });
      const scoped = itemRows.filter((r) =>
        itemMatchesScope(r.data || {}, parsed.scope || {}, {
          includeTrashed: includeTrashed || parsed.scope?.trash,
        }),
      );
      const { body, totalResults } = aggregateTagsFromItems(scoped, url, origin, userId);
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: withTotalResults(headers, totalResults),
      });
    }

    if (parsed.kind === "children") {
      const itemRows = await listSyncedObjects(db, userId, "item", { fullList: true });
      const children = itemRows.filter((r) =>
        itemMatchesScope(r.data || {}, { parentItemKey: parsed.objectKey }, { includeTrashed }),
      );
      if (format === "versions") {
        const versions = {};
        for (const r of children) versions[r.object_key] = Number(r.version) || 0;
        return new Response(JSON.stringify(versions), {
          status: 200,
          headers: withTotalResults(headers, children.length),
        });
      }
      const queryFiltered = children.filter((r) => itemMatchesQuery(r.data || {}, url));
      const { slice, total } = paginateSlice(
        queryFiltered,
        Number(url.searchParams.get("start") || 0),
        Number(url.searchParams.get("limit") || 50),
      );
      const body = slice.map((r) => envelopeFromRow(r, userId, row.username, row.display_name));
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: withTotalResults(headers, total),
      });
    }

    if (parsed.kind !== "objects" || !parsed.objectType) {
      return json(404, { error: "Not found" }, headers);
    }

    const keyParam =
      url.searchParams.get(parsed.objectType + "Key") ||
      url.searchParams.get("itemKey") ||
      url.searchParams.get("collectionKey") ||
      url.searchParams.get("searchKey");
    const keys = keyParam
      ? keyParam.split(",").map((k) => k.trim()).filter(Boolean)
      : parsed.objectKey
        ? [parsed.objectKey]
        : null;

    const rows = await listSyncedObjects(db, userId, parsed.objectType, {
      since: isIncremental ? since : 0,
      fullList: !isIncremental && !keys,
      keys,
      includeDeleted: false,
    });

    if (format === "versions") {
      const versions = {};
      for (const r of rows) versions[r.object_key] = Number(r.version) || 0;
      return new Response(JSON.stringify(versions), { status: 200, headers });
    }

    if (parsed.objectKey && rows.length === 1) {
      let extraMeta = {};
      if (parsed.objectType === "item") {
        const allItems = await listSyncedObjects(db, userId, "item", { fullList: true });
        extraMeta = { numChildren: countChildItems(allItems, parsed.objectKey) };
      }
      return new Response(
        JSON.stringify(
          envelopeFromRow(rows[0], userId, row.username, row.display_name, extraMeta),
        ),
        { status: 200, headers },
      );
    }
    if (parsed.objectKey && rows.length === 0) {
      return new Response(null, { status: 404, headers });
    }

    let working = rows;
    let allItemsForMeta = null;
    if (parsed.objectType === "item" && !keys) {
      const scope = parsed.scope || {};
      if (Object.keys(scope).length > 0) {
        working = working.filter((r) =>
          itemMatchesScope(r.data || {}, scope, { includeTrashed }),
        );
      }
      if (!isIncremental) {
        working = working.filter((r) => itemMatchesQuery(r.data || {}, url));
      }
      allItemsForMeta = await listSyncedObjects(db, userId, "item", { fullList: true });
    }

    let totalResults = working.length;
    if (!isIncremental && !keys && !parsed.objectKey) {
      const start = Number(url.searchParams.get("start") || 0);
      const limit = Number(url.searchParams.get("limit") || 50);
      const page = paginateSlice(working, start, limit);
      working = page.slice;
      totalResults = page.total;
    }

    const body = working.map((r) => {
      let extraMeta = {};
      if (parsed.objectType === "item" && allItemsForMeta) {
        extraMeta = { numChildren: countChildItems(allItemsForMeta, r.object_key) };
      }
      return envelopeFromRow(r, userId, row.username, row.display_name, extraMeta);
    });
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: withTotalResults(headers, totalResults),
    });
  }

  // Writes: POST (multi) / PATCH|PUT (single) / DELETE
  const ifUnmod = request.headers.get("if-unmodified-since-version");

  if (parsed.kind === "settings") {
    // Accept settings writes as no-ops that bump version so desktop sync proceeds.
    if (ifUnmod != null && String(ifUnmod) !== String(version)) {
      return new Response(JSON.stringify({ error: "Library version mismatch" }), {
        status: 412,
        headers: libraryHeaders(version),
      });
    }
    if (request.method === "POST" || request.method === "PUT" || request.method === "PATCH") {
      await readJson(request, 256_000).catch(() => ({}));
      const next = await bumpLibraryVersion(db, userId);
      return new Response(null, { status: 204, headers: libraryHeaders(next) });
    }
    if (request.method === "DELETE") {
      const next = await bumpLibraryVersion(db, userId);
      return new Response(null, { status: 204, headers: libraryHeaders(next) });
    }
  }

  if (parsed.kind !== "objects" || !parsed.objectType) {
    return json(404, { error: "Not found" }, headers);
  }
  const objectType = parsed.objectType;
  const isSingleObjectWrite =
    Boolean(parsed.objectKey) &&
    (request.method === "PATCH" || request.method === "PUT");

  if (request.method === "POST" || request.method === "PATCH" || request.method === "PUT") {
    const payload = await readJson(request, 2_000_000);
    let objects = Array.isArray(payload) ? payload : [payload];
    // Single-object PATCH/PUT/POST under /items/KEY injects the path key when omitted.
    if (parsed.objectKey && objects.length === 1 && !String(objects[0]?.key || "").trim()) {
      objects = [{ ...objects[0], key: parsed.objectKey }];
    }

    if (isSingleObjectWrite) {
      // Zotero single-object PATCH/PUT: If-Unmodified-Since-Version is the *object* version.
      const existing = await listSyncedObjects(db, userId, objectType, {
        keys: [parsed.objectKey],
        includeDeleted: true,
      });
      const currentObjVersion = Number(existing[0]?.version || 0);
      if (ifUnmod != null && String(ifUnmod) !== String(currentObjVersion)) {
        return new Response(JSON.stringify({ error: "Object version mismatch" }), {
          status: 412,
          headers: libraryHeaders(version),
        });
      }
      const { version: next } = await upsertSyncedObjects(
        db,
        userId,
        objectType,
        objects,
        { username: row.username, displayName: row.display_name },
      );
      // 204 without a MultiWrite body — client uses SingleWriteResponse (body is an object).
      return new Response(null, { status: 204, headers: libraryHeaders(next) });
    }

    // Multi-object POST: If-Unmodified-Since-Version is the library version.
    if (ifUnmod != null && String(ifUnmod) !== String(version)) {
      return new Response(JSON.stringify({ error: "Library version mismatch" }), {
        status: 412,
        headers: libraryHeaders(version),
      });
    }

    if (objects.length > SYNC_WRITE_BATCH_MAX) {
      return new Response(
        JSON.stringify({
          error: "Batch too large",
          limit: SYNC_WRITE_BATCH_MAX,
        }),
        { status: 413, headers: libraryHeaders(version) },
      );
    }
    const existingCount = await countSyncedObjects(db, userId);
    if (existingCount >= SYNC_OBJECT_SOFT_CAP) {
      const incomingKeys = objects
        .map((o) => String(o?.key || "").trim())
        .filter((k) => /^[A-Z0-9]{8}$/i.test(k));
      const already = incomingKeys.length
        ? await listSyncedObjects(db, userId, objectType, { keys: incomingKeys })
        : [];
      const known = new Set(already.map((r) => r.object_key));
      const novel = incomingKeys.filter((k) => !known.has(k)).length;
      if (existingCount + novel > SYNC_OBJECT_SOFT_CAP) {
        return new Response(
          JSON.stringify({
            error: "Library storage limit reached",
            limit: SYNC_OBJECT_SOFT_CAP,
            count: existingCount,
          }),
          { status: 507, headers: libraryHeaders(version) },
        );
      }
    }
    const { version: next, results } = await upsertSyncedObjects(
      db,
      userId,
      objectType,
      objects,
      { username: row.username, displayName: row.display_name },
    );
    return new Response(JSON.stringify(results), {
      status: 200,
      headers: libraryHeaders(next),
    });
  }

  if (request.method === "DELETE") {
    const keyParam =
      url.searchParams.get(objectType + "Key") ||
      url.searchParams.get("itemKey") ||
      url.searchParams.get("collectionKey") ||
      url.searchParams.get("searchKey") ||
      url.searchParams.get("tag") ||
      "";
    const keys = keyParam
      ? keyParam.split(/,|\|\|/).map((k) => k.trim()).filter(Boolean)
      : parsed.objectKey
        ? [parsed.objectKey]
        : [];

    if (ifUnmod != null) {
      if (parsed.objectKey && keys.length === 1) {
        // Single-object DELETE: client sends the object version.
        const existing = await listSyncedObjects(db, userId, objectType, {
          keys: [parsed.objectKey],
          includeDeleted: true,
        });
        const currentObjVersion = Number(existing[0]?.version || 0);
        if (String(ifUnmod) !== String(currentObjVersion)) {
          return new Response(JSON.stringify({ error: "Object version mismatch" }), {
            status: 412,
            headers: libraryHeaders(version),
          });
        }
      } else if (String(ifUnmod) !== String(version)) {
        return new Response(JSON.stringify({ error: "Library version mismatch" }), {
          status: 412,
          headers: libraryHeaders(version),
        });
      }
    }

    const next = await softDeleteSyncedObjects(db, userId, objectType, keys);
    return new Response(null, { status: 204, headers: libraryHeaders(next) });
  }

  return json(405, { error: "Method not allowed" }, headers);
}

/** Session-auth library browser for the web portal. */
async function handleAuthLibrary(request) {
  const ip = clientIp(request);
  const db = await requireDb();
  const user = await userFromRequest(request, db);
  if (!user) return json(401, { ok: false, error: "unauthorized" });
  const rl = takeLimit(`weblib:${ip}:${user.id}`, 60, 60_000);
  if (!rl.ok) return portalRateLimited(rl);
  const payload = await getLibraryBrowserPayload(db, user.id);
  return json(200, { ok: true, library: payload });
}

/**
 * @param {Request} request
 * @param {string} pathname already without query
 */
function corsHeaders(request) {
  // Desktop sync clients are non-browser or same-site; avoid invalid
  // Access-Control-Allow-Origin: * combined with credentials.
  const origin = request.headers.get("origin");
  const headers = {
    "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, Openbentt-API-Key, Openbentt-API-Version, Zotero-API-Key, If-Modified-Since-Version, If-Unmodified-Since-Version, Zotero-API-Version",
    "Vary": "Origin",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  } else {
    headers["Access-Control-Allow-Origin"] = "*";
  }
  return headers;
}

export async function handlePortalRequest(request, pathname) {
  try {
    pathname = normalizePortalPathname(pathname);
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request),
      });
    }

    if (pathname === "/api/auth/signup" && request.method === "POST") return handleSignup(request);
    if (pathname === "/api/auth/login" && request.method === "POST") return handleLogin(request);
    if (pathname === "/api/auth/logout" && request.method === "POST") return handleLogout(request);
    if (pathname === "/api/auth/me" && request.method === "GET") return handleMe(request);
    if (pathname === "/api/auth/library" && request.method === "GET") {
      return handleAuthLibrary(request);
    }
    if (pathname === "/api/auth/web-library-config" && request.method === "GET") {
      return handleWebLibraryConfig(request);
    }
    if (pathname === "/api/auth/connector/key" && request.method === "POST") {
      return handleConnectorKey(request);
    }
    if (pathname === "/api/auth/library" && request.method === "DELETE") {
      return handleClearLibrary(request);
    }
    if (pathname === "/api/auth/change-password" && request.method === "POST") {
      return handleChangePassword(request);
    }
    if (pathname === "/api/auth/logout-all" && request.method === "POST") {
      return handleLogoutAll(request);
    }
    if (pathname === "/api/auth/account" && request.method === "DELETE") {
      return handleDeleteAccount(request);
    }
    if (pathname === "/api/auth/forgot-password" && request.method === "POST") {
      return handleForgotPassword(request);
    }
    if (pathname === "/api/auth/reset-password" && request.method === "POST") {
      return handleResetPassword(request);
    }

    if (pathname === "/api/zotero/keys/sessions" && request.method === "POST") {
      return handleCreateKeySession(request);
    }
    const sessionMatch = pathname.match(/^\/api\/zotero\/keys\/sessions\/([^/]+)$/);
    if (sessionMatch) {
      const token = decodeURIComponent(sessionMatch[1]);
      if (request.method === "GET") return handleCheckKeySession(request, token);
      if (request.method === "DELETE") return handleCancelKeySession(request, token);
    }
    if (pathname === "/api/zotero/keys/current" && request.method === "GET") {
      return handleGetKey(request);
    }
    if (pathname === "/api/zotero/keys/current" && request.method === "DELETE") {
      return handleDeleteKey(request);
    }

    // Public metadata used by the web library (templates / field lists).
    // Served from api.zotero.org so item schema stays current without vendoring.
    if (
      (request.method === "GET" || request.method === "HEAD") &&
      (pathname === "/api/zotero/items/new" ||
        pathname === "/api/zotero/itemTypes" ||
        pathname === "/api/zotero/itemTypeFields" ||
        pathname === "/api/zotero/itemFields" ||
        pathname === "/api/zotero/itemTypeCreatorTypes" ||
        pathname === "/api/zotero/creatorFields" ||
        pathname === "/api/zotero/schema")
    ) {
      return proxyZoteroMeta(request, pathname.replace(/^\/api\/zotero/, ""));
    }

    const uploadMatch = pathname.match(/^\/api\/zotero\/uploads\/([^/]+)$/);
    if (uploadMatch && request.method === "POST") {
      return handleUploadBody(request, decodeURIComponent(uploadMatch[1]));
    }
    const downloadMatch = pathname.match(/^\/api\/zotero\/file-download\/([^/]+)$/);
    if (downloadMatch && request.method === "GET") {
      return handleFileDownload(decodeURIComponent(downloadMatch[1]));
    }
    const userLib = pathname.match(/^\/api\/zotero\/users\/(\d+)(?:\/(.*))?$/);
    if (
      userLib &&
      ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"].includes(request.method)
    ) {
      return handleUserLibrary(request, userLib[1], userLib[2] || "");
    }

    // Soft stubs for desktop background polls that must not 404.
    if (
      (pathname === "/api/zotero/retractions/list" ||
        pathname === "/api/zotero/retractions") &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      return json(200, []);
    }
    if (
      (pathname === "/api/zotero/translators" ||
        pathname.startsWith("/api/zotero/translators/")) &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      return json(200, []);
    }
    if (pathname === "/api/zotero/updated" && (request.method === "GET" || request.method === "HEAD")) {
      return json(200, { deleted: {}, modified: {} });
    }

    return json(404, { ok: false, error: "not_found" });
  } catch (err) {
    const msg = String(err?.message || "");
    const looksLikeDb =
      err?.status === 503 ||
      msg === "database_unavailable" ||
      /database|neon|postgres|ECONNREFUSED|ENOTFOUND|fetch failed|password authentication|connection/i.test(
        msg
      );
    const status = err?.status || (looksLikeDb ? 503 : 500);
    const code = looksLikeDb ? "database_unavailable" : msg || "internal";
    if (status >= 500 || looksLikeDb) console.error("[portal]", err);
    return json(status, { ok: false, error: code });
  }
}

export { COOKIE as PORTAL_COOKIE };
