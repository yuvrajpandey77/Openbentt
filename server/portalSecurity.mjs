/**
 * Password hashing, tokens, and in-process rate limits for the portal APIs.
 * Uses Web Crypto so handlers can run on Vercel Edge (same as download-signup).
 * bcryptjs is loaded lazily — top-level import breaks some Edge bundles.
 */

const BCRYPT_ROUNDS = 12;
const buckets = new Map();

async function bcryptApi() {
  const mod = await import("bcryptjs");
  return mod.default || mod;
}

function randomBytes(size) {
  const out = new Uint8Array(size);
  crypto.getRandomValues(out);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  const bcrypt = await bcryptApi();
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, hash) {
  const bcrypt = await bcryptApi();
  return bcrypt.compare(password, hash);
}

/** @param {number} bytes */
export function randomToken(bytes = 32) {
  return bytesToBase64Url(randomBytes(bytes));
}

/** Desktop API keys look like Zotero keys (24+ chars alphanumeric). */
export function randomApiKey() {
  return bytesToBase64Url(randomBytes(18)).replace(/[^a-zA-Z0-9]/g, "A").slice(0, 24);
}

/**
 * Fixed-window rate limit per key.
 * @param {string} key
 * @param {{ limit?: number; windowMs?: number }} [opts]
 */
export function rateLimit(key, opts = {}) {
  const limit = opts.limit ?? 20;
  const windowMs = opts.windowMs ?? 60_000;
  const now = Date.now();
  let entry = buckets.get(key);
  if (!entry || now - entry.start >= windowMs) {
    entry = { start: now, count: 0 };
    buckets.set(key, entry);
  }
  entry.count += 1;
  if (entry.count > limit) {
    const retryAfter = Math.ceil((entry.start + windowMs - now) / 1000);
    return { ok: false, retryAfter };
  }
  return { ok: true, remaining: limit - entry.count };
}

/** Best-effort client IP from request headers. */
export function clientIp(request) {
  const xf = request.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim().slice(0, 80);
  return request.headers.get("x-real-ip")?.slice(0, 80) || "unknown";
}

export function publicOrigin(request) {
  const env = process.env.VITE_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (env) return env;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "127.0.0.1:8080";
  const proto = request.headers.get("x-forwarded-proto") || (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function sessionCookie(name, value, { maxAgeSec, secure }) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearCookie(name, { secure }) {
  const parts = [`${name}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function timingSafeStringEqual(a, b) {
  const sa = String(a);
  const sb = String(b);
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i += 1) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}
