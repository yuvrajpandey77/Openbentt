/**
 * Zotero Web Library read-model helpers (items, tags, collections GET).
 */

export type LibraryScope = {
  topOnly?: boolean;
  trash?: boolean;
  publications?: boolean;
  collectionKey?: string;
  parentItemKey?: string;
};

export type ParsedLibraryPath =
  | { kind: "root" }
  | { kind: "deleted" }
  | { kind: "settings" }
  | { kind: "groups" }
  | { kind: "publications" }
  | { kind: "fulltext" }
  | { kind: "file"; objectType: string; objectKey: string }
  | { kind: "itemFulltext"; objectKey: string }
  | { kind: "children"; objectKey: string }
  | { kind: "tags"; scope: LibraryScope }
  | { kind: "objects"; objectType: string; objectKey?: string; scope?: LibraryScope }
  | { kind: "unknown" };

const OBJECT_KEY_RE = /^[A-Z0-9]{8}$/i;

/**
 * Parse Zotero-style library subpaths (sync writes + web-library reads).
 */
export function parseLibrarySubpath(restPath: string): ParsedLibraryPath {
  const parts = String(restPath || "")
    .split("?")[0]
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter(Boolean);
  const top = parts[0] || "";
  if (!top) return { kind: "root" };
  if (top === "deleted") return { kind: "deleted" };
  if (top === "settings") return { kind: "settings" };
  if (top === "groups") return { kind: "groups" };
  if (top === "publications") return { kind: "publications" };
  if (top === "fulltext") return { kind: "fulltext" };

  if (top === "tags") {
    return { kind: "tags", scope: {} };
  }

  if (top === "items") {
    if (parts[1] === "top" && parts[2] === "tags") {
      return { kind: "tags", scope: { topOnly: true } };
    }
    if (parts[1] === "trash" && parts[2] === "tags") {
      return { kind: "tags", scope: { trash: true } };
    }
    if (parts[1] === "publications") {
      if (parts[2] === "tags") {
        return { kind: "tags", scope: { publications: true } };
      }
      return {
        kind: "objects",
        objectType: "item",
        scope: { publications: true, topOnly: parts[2] === "top" },
      };
    }
    if (parts[1] === "top") {
      return { kind: "objects", objectType: "item", scope: { topOnly: true } };
    }
    if (parts[1] === "trash") {
      return { kind: "objects", objectType: "item", scope: { trash: true } };
    }
    if (parts.length >= 2 && OBJECT_KEY_RE.test(parts[1])) {
      const objectKey = parts[1];
      const sub = parts[2] || "";
      if (sub === "file") return { kind: "file", objectType: "item", objectKey };
      if (sub === "fulltext") return { kind: "itemFulltext", objectKey };
      if (sub === "children") return { kind: "children", objectKey };
      return { kind: "objects", objectType: "item", objectKey };
    }
    return { kind: "objects", objectType: "item" };
  }

  if (top === "collections") {
    if (parts.length >= 2 && OBJECT_KEY_RE.test(parts[1]) && parts[2] === "items") {
      const collectionKey = parts[1];
      const itemPart = parts[3] || "";
      if (itemPart === "top" && parts[4] === "tags") {
        return { kind: "tags", scope: { collectionKey, topOnly: true } };
      }
      if (itemPart === "top") {
        return {
          kind: "objects",
          objectType: "item",
          scope: { collectionKey, topOnly: true },
        };
      }
      if (itemPart === "tags") {
        return { kind: "tags", scope: { collectionKey, topOnly: true } };
      }
    }
    if (parts.length >= 2 && OBJECT_KEY_RE.test(parts[1])) {
      const objectKey = parts[1];
      const sub = parts[2] || "";
      if (sub === "items") {
        return {
          kind: "objects",
          objectType: "item",
          scope: { collectionKey: objectKey, topOnly: parts[3] === "top" },
        };
      }
      return { kind: "objects", objectType: "collection", objectKey };
    }
    return { kind: "objects", objectType: "collection" };
  }

  const typeMap: Record<string, string> = {
    searches: "search",
  };
  const objectType = typeMap[top];
  if (objectType) {
    if (parts.length >= 2 && OBJECT_KEY_RE.test(parts[1])) {
      return { kind: "objects", objectType, objectKey: parts[1] };
    }
    return { kind: "objects", objectType };
  }

  return { kind: "unknown" };
}

function itemData(row: { data?: Record<string, unknown> }) {
  return row.data || {};
}

function isTrashed(data: Record<string, unknown>) {
  return data.deleted === true || data.deleted === 1 || data.deleted === "1";
}

export function itemMatchesScope(
  data: Record<string, unknown>,
  scope: LibraryScope | undefined,
  { includeTrashed = false }: { includeTrashed?: boolean } = {},
) {
  if (!scope || Object.keys(scope).length === 0) return true;

  if (scope.parentItemKey) {
    return String(data.parentItem || "") === scope.parentItemKey;
  }

  if (scope.trash) {
    return isTrashed(data);
  }

  if (!includeTrashed && isTrashed(data)) {
    return false;
  }

  if (scope.publications) {
    return data.inPublications === true || data.inPublications === 1;
  }

  if (scope.topOnly) {
    const parent = data.parentItem;
    if (parent && parent !== false) return false;
  }

  if (scope.collectionKey) {
    const cols = Array.isArray(data.collections) ? data.collections : [];
    if (!cols.includes(scope.collectionKey)) return false;
  }

  return true;
}

function creatorText(data: Record<string, unknown>) {
  const creators = Array.isArray(data.creators) ? data.creators : [];
  return creators
    .map((c: Record<string, unknown>) => {
      if (c.name) return String(c.name);
      return [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
    })
    .filter(Boolean)
    .join(" ");
}

export function itemMatchesQuery(
  data: Record<string, unknown>,
  url: URL,
) {
  const q = url.searchParams.get("q")?.trim() || "";
  const tag = url.searchParams.get("tag")?.trim() || "";
  if (tag) {
    const tags = Array.isArray(data.tags) ? data.tags : [];
    const names = tags.map((t: { tag?: string } | string) =>
      typeof t === "string" ? t : t?.tag || "",
    );
    const hay = names.join(" ").toLowerCase();
    const filters = tag.split(/\s+/).filter(Boolean);
    for (const f of filters) {
      const neg = f.startsWith("-");
      const needle = (neg ? f.slice(1) : f).toLowerCase();
      const has = hay.includes(needle);
      if (neg ? has : !has) return false;
    }
  }
  if (!q) return true;
  const blob = [
    data.title,
    data.name,
    data.filename,
    creatorText(data),
    data.date,
    data.year,
    data.abstractNote,
    data.DOI,
    data.publicationTitle,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((t) => blob.includes(t));
}

export function paginateSlice<T>(items: T[], start: number, limit: number) {
  const s = Math.max(0, Number(start) || 0);
  const lim = Math.max(1, Math.min(100, Number(limit) || 100));
  return { slice: items.slice(s, s + lim), total: items.length, start: s, limit: lim };
}

type TagRow = { tag: string; meta: { type: number; numItems: number } };

export function aggregateTagsFromItems(
  rows: { data?: Record<string, unknown> }[],
  url: URL,
  origin: string,
  userId: string | number,
) {
  const itemTag = url.searchParams.get("itemTag")?.trim().toLowerCase() || "";
  const counts = new Map<string, { type: number; numItems: number }>();

  for (const row of rows) {
    const data = itemData(row);
    const tags = Array.isArray(data.tags) ? data.tags : [];
    for (const raw of tags) {
      const name = typeof raw === "string" ? raw : String((raw as { tag?: string })?.tag || "");
      if (!name) continue;
      if (itemTag && !name.toLowerCase().includes(itemTag)) continue;
      const type =
        typeof raw === "object" && raw && "type" in raw ? Number((raw as { type?: number }).type) || 0 : 0;
      const prev = counts.get(name) || { type, numItems: 0 };
      prev.numItems += 1;
      counts.set(name, prev);
    }
  }

  const sorted = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const tags: TagRow[] = sorted.map(([tag, meta]) => ({
    tag,
    links: {
      self: {
        href: `${origin}/api/sync/users/${userId}/tags/${encodeURIComponent(tag)}`,
        type: "application/json",
      },
      alternate: {
        href: `${origin}/users/${userId}/tags/${encodeURIComponent(tag)}`,
        type: "text/html",
      },
    },
    meta,
  }));

  const { slice, total } = paginateSlice(
    tags,
    Number(url.searchParams.get("start") || 0),
    Number(url.searchParams.get("limit") || 100),
  );
  return { body: slice, totalResults: total };
}

export function countChildItems(
  allItems: { object_key: string; data?: Record<string, unknown> }[],
  parentKey: string,
) {
  let n = 0;
  for (const row of allItems) {
    if (String(itemData(row).parentItem || "") === parentKey) n += 1;
  }
  return n;
}

export function withTotalResults(
  headers: Record<string, string>,
  total: number,
) {
  return { ...headers, "Total-Results": String(total) };
}