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

async function ensureSyncedLibraryTables(sql) {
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
  await sql`CREATE INDEX IF NOT EXISTS portal_synced_objects_ver_idx ON portal_synced_objects(user_id, object_type, version)`;
  await sql`CREATE INDEX IF NOT EXISTS portal_synced_objects_type_idx ON portal_synced_objects(user_id, object_type, deleted)`;
  await sql`
    CREATE TABLE IF NOT EXISTS portal_files (
      user_id BIGINT NOT NULL REFERENCES portal_users(id) ON DELETE CASCADE,
      object_key TEXT NOT NULL,
      md5 TEXT,
      filename TEXT,
      mtime BIGINT,
      body_b64 TEXT NOT NULL,
      PRIMARY KEY (user_id, object_key)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portal_file_uploads (
      upload_key TEXT PRIMARY KEY,
      user_id BIGINT NOT NULL,
      object_key TEXT NOT NULL,
      md5 TEXT,
      filename TEXT,
      mtime BIGINT,
      body_b64 TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS portal_file_downloads (
      token TEXT PRIMARY KEY,
      user_id BIGINT NOT NULL,
      object_key TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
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
      await ensureSyncedLibraryTables(sql);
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

/** Includes password_hash for authenticated account mutations. */
export async function findUserAuthById(databaseUrl, id) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT id, username, email, display_name, password_hash, created_at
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

/** @param {string} databaseUrl @param {number|string} userId @param {string} name */
export async function findNamedApiKey(databaseUrl, userId, name) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT key, user_id, name FROM portal_api_keys
    WHERE user_id = ${userId} AND name = ${name}
    ORDER BY created_at DESC
    LIMIT 1
  `;
  return rows[0] ?? null;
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

/** @param {string} databaseUrl @param {string} key */
export async function deleteApiKey(databaseUrl, key) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_api_keys WHERE key = ${key}`;
}

/** @param {string} databaseUrl @param {string|number} userId */
export async function deleteApiKeysForUser(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_api_keys WHERE user_id = ${userId}`;
}

/** Clear synced library objects for a user (web “delete library data”). */
export async function clearSyncedLibraryForUser(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_synced_objects WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_library_versions WHERE user_id = ${userId}`;
}

/** Permanently remove a portal user and related rows. */
export async function deleteUserAccount(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  await sql`DELETE FROM portal_synced_objects WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_library_versions WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_api_keys WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_sessions WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_password_resets WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_login_sessions WHERE user_id = ${userId}`;
  await sql`DELETE FROM portal_users WHERE id = ${userId}`;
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

/** @param {string} databaseUrl @param {number|string} userId */
export async function bumpLibraryVersion(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    INSERT INTO portal_library_versions (user_id, version, updated_at)
    VALUES (${userId}, 1, now())
    ON CONFLICT (user_id) DO UPDATE
      SET version = portal_library_versions.version + 1,
          updated_at = now()
    RETURNING version
  `;
  return Number(rows[0]?.version ?? 1);
}

/**
 * Active (non-deleted) synced object count for quota checks.
 * @param {string} databaseUrl
 * @param {number|string} userId
 */
export async function countSyncedObjects(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT COUNT(*)::int AS n
    FROM portal_synced_objects
    WHERE user_id = ${userId}
      AND deleted = false
  `;
  return Number(rows[0]?.n ?? 0);
}

/**
 * @param {string} databaseUrl
 * @param {number|string} userId
 * @param {string} objectType - item | collection | search | tag
 * @param {{ since?: number, keys?: string[], includeDeleted?: boolean, fullList?: boolean }} [opts]
 */
export async function listSyncedObjects(databaseUrl, userId, objectType, opts = {}) {
  const sql = neon(databaseUrl);
  const since = Number(opts.since || 0) || 0;
  const keys = Array.isArray(opts.keys) ? opts.keys.filter(Boolean) : null;
  const includeDeleted = !!opts.includeDeleted;
  const fullList = !!opts.fullList;

  if (keys && keys.length) {
    const rows = await sql`
      SELECT object_key, version, data, deleted
      FROM portal_synced_objects
      WHERE user_id = ${userId}
        AND object_type = ${objectType}
        AND object_key = ANY(${keys})
        AND (${includeDeleted} OR deleted = false)
      ORDER BY object_key
    `;
    return rows;
  }

  const rows = fullList
    ? await sql`
        SELECT object_key, version, data, deleted
        FROM portal_synced_objects
        WHERE user_id = ${userId}
          AND object_type = ${objectType}
          AND (${includeDeleted} OR deleted = false)
        ORDER BY object_key
      `
    : await sql`
        SELECT object_key, version, data, deleted
        FROM portal_synced_objects
        WHERE user_id = ${userId}
          AND object_type = ${objectType}
          AND version > ${since}
          AND (${includeDeleted} OR deleted = false)
        ORDER BY object_key
      `;
  return rows;
}

/** Zotero-compatible 8-char object key (A–Z / 2–9). */
export function randomObjectKey() {
  const alphabet = "23456789ABCDEFGHIJKLMNPQRSTUVWXYZ";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let out = "";
  for (let i = 0; i < 8; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function asObjectData(value) {
  if (!value) return {};
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === "object" && !Array.isArray(value) ? value : {};
}

/**
 * Upsert uploaded objects; returns { version, results } in Zotero write-response shape.
 * Missing keys are generated (web library posts templates without keys). Existing rows
 * are merged so partial POSTs/PATCHes do not wipe fields.
 * @param {string} databaseUrl
 * @param {number|string} userId
 * @param {string} objectType
 * @param {object[]} objects - uploaded JSON bodies
 * @param {{ username?: string, displayName?: string }} [meta]
 */
export async function upsertSyncedObjects(databaseUrl, userId, objectType, objects, meta = {}) {
  const sql = neon(databaseUrl);
  const version = await bumpLibraryVersion(databaseUrl, userId);
  const successful = {};
  const unchanged = {};
  const failed = {};
  const success = {};

  const incomingKeys = objects
    .map((o) => String(o?.key || "").trim())
    .filter((k) => /^[A-Z0-9]{8}$/i.test(k));
  const existingRows = incomingKeys.length
    ? await listSyncedObjects(databaseUrl, userId, objectType, {
        keys: incomingKeys,
        includeDeleted: true,
      })
    : [];
  const existingByKey = new Map(
    existingRows.map((row) => [String(row.object_key).toUpperCase(), row]),
  );

  for (let i = 0; i < objects.length; i++) {
    const raw = objects[i] || {};
    let key = String(raw.key || "").trim();
    if (!key) {
      key = randomObjectKey();
    } else if (!/^[A-Z0-9]{8}$/i.test(key)) {
      failed[String(i)] = { code: 400, message: "Invalid object key" };
      continue;
    }
    const prev = asObjectData(existingByKey.get(key.toUpperCase())?.data);
    const data = { ...prev, ...raw, key, version };
    try {
      await sql`
        INSERT INTO portal_synced_objects (user_id, object_type, object_key, version, data, deleted, updated_at)
        VALUES (
          ${userId},
          ${objectType},
          ${key},
          ${version},
          ${JSON.stringify(data)}::jsonb,
          false,
          now()
        )
        ON CONFLICT (user_id, object_type, object_key) DO UPDATE
          SET version = EXCLUDED.version,
              data = EXCLUDED.data,
              deleted = false,
              updated_at = now()
      `;
      const envelope = {
        key,
        version,
        library: {
          type: "user",
          id: Number(userId),
          name: meta.displayName || meta.username || String(userId),
        },
        links: {},
        meta: {},
        data,
      };
      successful[String(i)] = envelope;
      success[String(i)] = key;
      existingByKey.set(key.toUpperCase(), { object_key: key, data });
    } catch (err) {
      failed[String(i)] = {
        code: 500,
        message: String(err?.message || "write_failed").slice(0, 200),
      };
    }
  }

  return {
    version,
    results: { successful, success, unchanged, failed },
  };
}

/**
 * Soft-delete objects by key.
 * @param {string} databaseUrl
 * @param {number|string} userId
 * @param {string} objectType
 * @param {string[]} keys
 */
export async function softDeleteSyncedObjects(databaseUrl, userId, objectType, keys) {
  const sql = neon(databaseUrl);
  const clean = (keys || []).map((k) => String(k || "").trim()).filter(Boolean);
  if (!clean.length) {
    const version = await getLibraryVersion(databaseUrl, userId);
    return version;
  }
  const version = await bumpLibraryVersion(databaseUrl, userId);
  await sql`
    UPDATE portal_synced_objects
    SET deleted = true, version = ${version}, updated_at = now()
    WHERE user_id = ${userId}
      AND object_type = ${objectType}
      AND object_key = ANY(${clean})
  `;
  return version;
}

/**
 * Deleted-object map for Zotero /deleted endpoint.
 * @param {string} databaseUrl
 * @param {number|string} userId
 * @param {number} since
 */
export async function listDeletedSyncedObjects(databaseUrl, userId, since = 0) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT object_type, object_key
    FROM portal_synced_objects
    WHERE user_id = ${userId}
      AND deleted = true
      AND version > ${Number(since) || 0}
  `;
  const out = {
    collections: [],
    items: [],
    searches: [],
    tags: [],
    settings: [],
  };
  for (const row of rows) {
    const bucket =
      row.object_type === "collection"
        ? "collections"
        : row.object_type === "item"
          ? "items"
          : row.object_type === "search"
            ? "searches"
            : row.object_type === "tag"
              ? "tags"
              : null;
    if (bucket) out[bucket].push(row.object_key);
  }
  return out;
}

/**
 * Web portal library summary (session-auth friendly).
 * @param {string} databaseUrl
 * @param {number|string} userId
 */
export async function getLibraryBrowserPayload(databaseUrl, userId) {
  const sql = neon(databaseUrl);
  const [collections, items, versionRows, keyRows] = await Promise.all([
    listSyncedObjects(databaseUrl, userId, "collection"),
    listSyncedObjects(databaseUrl, userId, "item"),
    sql`SELECT version, updated_at FROM portal_library_versions WHERE user_id = ${userId} LIMIT 1`,
    sql`SELECT count(*)::int AS n FROM portal_api_keys WHERE user_id = ${userId}`,
  ]);
  const version = Number(versionRows[0]?.version ?? 0);

  const collectionList = collections.map((row) => {
    const d = row.data || {};
    return {
      key: row.object_key,
      version: row.version,
      name: d.name || "Untitled collection",
      parentCollection: d.parentCollection || false,
    };
  });

  const itemList = items
    .filter((row) => {
      const t = row.data?.itemType;
      // Skip annotations for the MVP browser; keep notes/attachments listed lightly
      return t !== "annotation";
    })
    .map((row) => {
      const d = row.data || {};
      const creators = Array.isArray(d.creators)
        ? d.creators
            .map((c) => {
              if (c.name) return c.name;
              return [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
            })
            .filter(Boolean)
        : [];
      return {
        key: row.object_key,
        version: row.version,
        itemType: d.itemType || "document",
        title: d.title || d.name || d.filename || "(Untitled)",
        creators,
        date: d.date || d.year || "",
        year: (d.date || "").match(/\b(19|20)\d{2}\b/)?.[0] || "",
        collections: Array.isArray(d.collections) ? d.collections : [],
        parentItem: d.parentItem || null,
        abstractNote: d.abstractNote || "",
        url: d.url || "",
        DOI: d.DOI || d.doi || "",
        publicationTitle: d.publicationTitle || d.bookTitle || "",
        tags: Array.isArray(d.tags) ? d.tags.map((t) => t.tag || t).filter(Boolean) : [],
        hasAttachmentMeta: d.itemType === "attachment" || !!d.filename || !!d.md5,
      };
    });

  return {
    version: Number(version) || 0,
    sync: {
      on: Number(keyRows[0]?.n || 0) > 0,
      lastSyncAt: versionRows[0]?.updated_at || null,
      version: Number(version) || 0,
    },
    collections: collectionList,
    items: itemList,
  };
}

export async function getStoredFile(databaseUrl, userId, objectKey) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT md5, filename, mtime, body_b64 FROM portal_files
    WHERE user_id = ${userId} AND object_key = ${objectKey} LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function createFileUpload(databaseUrl, row) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_file_uploads (upload_key, user_id, object_key, md5, filename, mtime)
    VALUES (${row.uploadKey}, ${row.userId}, ${row.objectKey}, ${row.md5}, ${row.filename}, ${row.mtime})
  `;
}

export async function saveUploadBody(databaseUrl, uploadKey, bodyB64) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    UPDATE portal_file_uploads SET body_b64 = ${bodyB64} WHERE upload_key = ${uploadKey}
    RETURNING upload_key, user_id, object_key, md5, filename, mtime
  `;
  return rows[0] ?? null;
}

export async function registerFileUpload(databaseUrl, userId, uploadKey) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT user_id, object_key, md5, filename, mtime, body_b64
    FROM portal_file_uploads WHERE upload_key = ${uploadKey} LIMIT 1
  `;
  const row = rows[0];
  if (!row || String(row.user_id) !== String(userId) || !row.body_b64) return null;
  await sql`
    INSERT INTO portal_files (user_id, object_key, md5, filename, mtime, body_b64)
    VALUES (${row.user_id}, ${row.object_key}, ${row.md5}, ${row.filename}, ${row.mtime}, ${row.body_b64})
    ON CONFLICT (user_id, object_key) DO UPDATE
      SET md5 = EXCLUDED.md5, filename = EXCLUDED.filename, mtime = EXCLUDED.mtime, body_b64 = EXCLUDED.body_b64
  `;
  await sql`DELETE FROM portal_file_uploads WHERE upload_key = ${uploadKey}`;
  return row;
}

export async function createFileDownload(databaseUrl, userId, objectKey, token) {
  const sql = neon(databaseUrl);
  await sql`
    INSERT INTO portal_file_downloads (token, user_id, object_key, expires_at)
    VALUES (${token}, ${userId}, ${objectKey}, now() + interval '10 minutes')
  `;
}

export async function takeFileDownload(databaseUrl, token) {
  const sql = neon(databaseUrl);
  const rows = await sql`
    SELECT d.user_id, d.object_key, f.body_b64, f.md5, f.mtime, f.filename
    FROM portal_file_downloads d
    JOIN portal_files f ON f.user_id = d.user_id AND f.object_key = d.object_key
    WHERE d.token = ${token} AND d.expires_at > now()
    LIMIT 1
  `;
  return rows[0] ?? null;
}
