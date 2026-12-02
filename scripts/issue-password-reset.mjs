#!/usr/bin/env node
/**
 * Operator one-shot: issue a single-use password reset URL for a portal user.
 *
 * Usage (never prints the account password):
 *   node --env-file=.env.local scripts/issue-password-reset.mjs --account yuvraj
 *   node --env-file=.env.local scripts/issue-password-reset.mjs --account yuvraj032006@gmail.com
 *
 * Env:
 *   DATABASE_URL (required)
 *   APP_ORIGIN or VITE_PUBLIC_SITE_URL (default https://openbentt.cogerphere.com)
 *
 * Prefer this over setting a known temporary password. The user opens the URL
 * and chooses their own password (migrates legacy bcrypt → PBKDF2).
 */

import { neon } from "@neondatabase/serverless";
import { createHash, randomBytes } from "node:crypto";

function arg(name) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return "";
}

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

const account = (arg("--account") || arg("-a") || "").trim();
const databaseUrl = process.env.DATABASE_URL?.trim();
const origin = (
  process.env.APP_ORIGIN ||
  process.env.VITE_PUBLIC_SITE_URL ||
  "https://openbentt.cogerphere.com"
)
  .trim()
  .replace(/\/$/, "");

if (!account) {
  console.error("Usage: node --env-file=.env.local scripts/issue-password-reset.mjs --account <username|email>");
  process.exit(1);
}
if (!databaseUrl) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const sql = neon(databaseUrl);

await sql`
  CREATE TABLE IF NOT EXISTS portal_password_resets (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    request_ip TEXT
  )
`;

const isEmail = account.includes("@");
const users = isEmail
  ? await sql`
      SELECT id, username, email
      FROM portal_users
      WHERE email IS NOT NULL AND lower(email) = ${account.toLowerCase()}
      LIMIT 1
    `
  : await sql`
      SELECT id, username, email
      FROM portal_users
      WHERE lower(username) = ${account.toLowerCase()}
      LIMIT 1
    `;

const user = users[0];
if (!user) {
  console.error("No portal_users row matched that account");
  process.exit(2);
}

await sql`
  UPDATE portal_password_resets
  SET used_at = now()
  WHERE user_id = ${user.id} AND used_at IS NULL
`;

const rawToken = b64url(randomBytes(32));
const tokenHash = b64url(createHash("sha256").update(rawToken).digest());
const expiresAt = new Date(Date.now() + 60 * 60_000).toISOString();

await sql`
  INSERT INTO portal_password_resets (user_id, token_hash, expires_at, request_ip)
  VALUES (${user.id}, ${tokenHash}, ${expiresAt}::timestamptz, 'operator-script')
`;

const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;

console.log("Issued single-use password reset (TTL ~1h)");
console.log(`  user: ${user.username}${user.email ? ` <${user.email}>` : ""}`);
console.log(`  expires: ${expiresAt}`);
console.log(`  url: ${resetUrl}`);
console.log("Open the URL, set a new password (≥10 chars). Do not share the token after use.");
