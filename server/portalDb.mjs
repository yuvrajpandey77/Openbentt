/**
 * Neon-backed Openbentt account + desktop sync login store.
 * Passwords are stored only as PBKDF2 (or legacy bcrypt) hashes. Never log plaintext secrets.
 *
 * Prisma is intentionally not used: @neondatabase/serverless tagged templates
 * already parameterize every query (SQL-injection safe), and ensurePortalSchema
 * covers bootstrap. Add Prisma only if we later need typed relations or
 * migration tooling that this thin layer cannot provide.
 */

import { neon } from "@neondatabase/serverless";

/** @type {Promise<void> | null} */
let schemaEnsurePromise = null;

/** @param {string} databaseUrl */
export function sqlClient(databaseUrl) {
  return neon(databaseUrl);
}

/**
 * Bootstrap portal tables once per isolate.
 * Production already has the schema — fast-path with a single SELECT to avoid
 * multi-round-trip CREATE storms that time out Vercel Edge/Node functions.
 * @param {string} databaseUrl
 */
async function ensurePasswordResetTable(sql) {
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
  await sql`CREATE INDEX IF NOT EXISTS portal_password_resets_user_idx ON portal_password_resets(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS portal_password_resets_expires_idx ON portal_password_resets(expires_at)`;
}

export async function ensurePortalSchema(databaseUrl) {
  if (!schemaEnsurePromise) {
    schemaEnsurePromise = (async () => {
      const sql = neon(databaseUrl);
      let usersReady = false;
      try {
        await sql`SELECT 1 FROM portal_users LIMIT 1`;
        usersReady = true;
      } catch {
        /* tables missing — create below */
      }

      if (!usersReady) {
        await sql`
          CREATE TABLE IF NOT EXISTS portal_users (
            id BIGSERIAL PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            email TEXT,
            password_hash TEXT NOT NULL,
            display_name TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portal_sessions (
            id TEXT PRIMARY KEY,
            user_id BIGINT NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
            expires_at TIMESTAMPTZ NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            user_agent TEXT,
            ip TEXT
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portal_api_keys (
            key TEXT PRIMARY KEY,
            user_id BIGINT NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
            name TEXT NOT NULL DEFAULT 'Openbentt Desktop',
            access TEXT NOT NULL DEFAULT 'user',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            last_used_at TIMESTAMPTZ
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portal_login_sessions (
            token TEXT PRIMARY KEY,
            user_id BIGINT REFERENCES portal_users(id) ON DELETE SET NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            api_key TEXT,
            username TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            expires_at TIMESTAMPTZ NOT NULL,
            completed_at TIMESTAMPTZ
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portal_library_versions (
            user_id BIGINT PRIMARY KEY REFERENCES portal_users(id) ON DELETE CASCADE,
            version INTEGER NOT NULL DEFAULT 0,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
          )
        `;

        await sql`
          CREATE TABLE IF NOT EXISTS portal_synced_objects (
            user_id BIGINT NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
            object_type TEXT NOT NULL,
            object_key TEXT NOT NULL,
            version INTEGER NOT NULL,
            data JSONB NOT NULL,
            deleted BOOLEAN NOT NULL DEFAULT false,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (user_id, object_type, object_key)
          )
        `;

        await sql`CREATE INDEX IF NOT EXISTS portal_sessions_user_idx ON portal_sessions(user_id)`;
        await sql`CREATE INDEX IF NOT EXISTS portal_api_keys_user_idx ON portal_api_keys(user_id)`;
        await sql`CREATE INDEX IF NOT EXISTS portal_synced_objects_ver_idx ON portal_synced_objects(user_id, object_type, version)`;
      }

      // Additive tables must still be created when the core schema already exists.
      await ensurePasswordResetTable(sql);
    })().catch((err) => {
      schemaEnsurePromise = null;
      throw err;
    });
  }
  await schemaEnsurePromise;
}

/** @param {string} databaseUrl */
export async function createUser(databaseUrl, { username, email, passwordHash, displayName }) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    INSERT INTO portal_users (username, email, password_hash, display_name)
    VALUES (
      ${username},
      ${email || null},
      ${passwordHash},
      ${displayName || username}
    )
    RETURNING id, username, email, display_name, created_at
  `;
  const user = rows[0];
  await sql`
    INSERT INTO portal_library_versions (user_id, version)
    VALUES (${user.id}, 0)
    ON CONFLICT (user_id) DO NOTHING
  `;
  return user;
}

/** @param {string} databaseUrl @param {string} username */
export async function findUserByUsername(databaseUrl, username) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT id, username, email, password_hash, display_name, created_at
    FROM portal_users
    WHERE lower(username) = lower(${username})
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** @param {string} databaseUrl @param {string} email */
export async function findUserByEmail(databaseUrl, email) {
  const sql = neon(databaseUrl);
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;
  const rows = await sql`
    SELECT id, username, email, password_hash, display_name, created_at
    FROM portal_users
    WHERE email IS NOT NULL AND lower(email) = ${normalized}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/**
 * Lookup by username or email (forgot-password).
 * @param {string} databaseUrl
 * @param {string} account
 */
export async function findUserByAccount(databaseUrl, account) {
  const value = String(account || "").trim();
  if (!value) return null;
  if (value.includes("@")) return findUserByEmail(databaseUrl, value);
  return findUserByUsername(databaseUrl, value);
}

/** @param {string} databaseUrl @param {number|string} id */
export async function findUserById(databaseUrl, id) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT id, username, email, display_name, created_at
    FROM portal_users
    WHERE id = ${id}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** @param {string} databaseUrl */
export async function updateUserPassword(databaseUrl, { userId, passwordHash }) {
  const sql = neon(databaseUrl);
  await sql`
    UPDATE portal_users
    SET password_hash = ${passwordHash}, updated_at = now()
    WHERE id = ${userId}
  `;
}

/** @param {string} databaseUrl @param {number|string} userId */
export async function deleteAllWebSessionsForUser(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_sessions WHERE user_id = ${userId}`;
}

/** Invalidate outstanding unused reset tokens for a user. */
export async function invalidatePasswordResetsForUser(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  await sql`
    UPDATE portal_password_resets
    SET used_at = now()
    WHERE user_id = ${userId} AND used_at IS NULL
  `;
}

/** @param {string} databaseUrl */
export async function createPasswordReset(databaseUrl, { userId, tokenHash, expiresAt, requestIp }) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_password_resets (user_id, token_hash, expires_at, request_ip)
    VALUES (${userId}, ${tokenHash}, ${expiresAt}::timestamptz, ${requestIp || null})
  `;
}

/** @param {string} databaseUrl @param {string} tokenHash */
export async function findValidPasswordReset(databaseUrl, tokenHash) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT r.id, r.user_id, r.token_hash, r.expires_at, r.used_at,
           u.username, u.email, u.display_name
    FROM portal_password_resets r
    JOIN portal_users u ON u.id = r.user_id
    WHERE r.token_hash = ${tokenHash}
      AND r.used_at IS NULL
      AND r.expires_at > now()
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** @param {string} databaseUrl @param {number|string} id */
export async function markPasswordResetUsed(databaseUrl, id) {
  const sql = neon(databaseUrl);
  await sql`
    UPDATE portal_password_resets
    SET used_at = now()
    WHERE id = ${id}
  `;
}

/** @param {string} databaseUrl */
export async function createWebSession(databaseUrl, { id, userId, expiresAt, userAgent, ip }) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_sessions (id, user_id, expires_at, user_agent, ip)
    VALUES (${id}, ${userId}, ${expiresAt}::timestamptz, ${userAgent || null}, ${ip || null})
  `;
}

/** @param {string} databaseUrl @param {string} id */
export async function getWebSession(databaseUrl, id) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT s.id, s.user_id, s.expires_at, u.username, u.email, u.display_name
    FROM portal_sessions s
    JOIN portal_users u ON u.id = s.user_id
    WHERE s.id = ${id}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** @param {string} databaseUrl @param {string} id */
export async function deleteWebSession(databaseUrl, id) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_sessions WHERE id = ${id}`;
}

/** @param {string} databaseUrl */
export async function createApiKey(databaseUrl, { key, userId, name }) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_api_keys (key, user_id, name)
    VALUES (${key}, ${userId}, ${name || "Openbentt Desktop"})
  `;
}

/** @param {string} databaseUrl @param {string} key */
export async function findApiKey(databaseUrl, key) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT k.key, k.user_id, k.name, u.username, u.display_name
    FROM portal_api_keys k
    JOIN portal_users u ON u.id = k.user_id
    WHERE k.key = ${key}
    LIMIT 1
  `;
  if (rows[0]) {
    await sql`UPDATE portal_api_keys SET last_used_at = now() WHERE key = ${key}`;
  }
  return rows[0] ?? null;
}

/** @param {string} databaseUrl */
export async function createLoginSession(databaseUrl, { token, expiresAt }) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_login_sessions (token, status, expires_at)
    VALUES (${token}, 'pending', ${expiresAt}::timestamptz)
  `;
}

/** @param {string} databaseUrl @param {string} token */
export async function getLoginSession(databaseUrl, token) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT token, user_id, status, api_key, username, expires_at, completed_at
    FROM portal_login_sessions
    WHERE token = ${token}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** @param {string} databaseUrl */
export async function completeLoginSession(databaseUrl, { token, userId, apiKey, username }) {
  const sql = neon(databaseUrl);
  await sql`
    UPDATE portal_login_sessions
    SET
      user_id = ${userId},
      status = 'completed',
      api_key = ${apiKey},
      username = ${username},
      completed_at = now()
    WHERE token = ${token}
  `;
}

/** @param {string} databaseUrl @param {string} token */
export async function cancelLoginSession(databaseUrl, token) {
  const sql = neon(databaseUrl);
  await sql`
    UPDATE portal_login_sessions
    SET status = 'cancelled'
    WHERE token = ${token} AND status = 'pending'
  `;
}

/** @param {string} databaseUrl @param {number|string} userId */
export async function getLibraryVersion(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT version FROM portal_library_versions WHERE user_id = ${userId} LIMIT 1
  `;
  return rows[0]?.version ?? 0;
}
