import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SyncStatusBadge } from "@/components/sync/SyncStatusBadge";

export type LibraryCollection = {
  key: string;
  version: number;
  name: string;
  parentCollection: string | false;
};

export type LibraryItem = {
  key: string;
  version: number;
  itemType: string;
  title: string;
  creators: string[];
  date: string;
  year: string;
  collections: string[];
  parentItem: string | null;
  abstractNote: string;
  url: string;
  DOI: string;
  publicationTitle: string;
  tags: string[];
  hasAttachmentMeta: boolean;
};

type LibraryPayload = {
  version: number;
  collections: LibraryCollection[];
  items: LibraryItem[];
  sync?: { on?: boolean; lastSyncAt?: string | null; version?: number };
};

type Props = {
  onOpenSync?: () => void;
};

function creatorsLabel(creators: string[]) {
  if (!creators.length) return "—";
  if (creators.length <= 2) return creators.join(", ");
  return `${creators[0]} et al.`;
}

function collectionDepth(
  collection: LibraryCollection,
  byKey: Map<string, LibraryCollection>,
  seen = new Set<string>(),
): number {
  if (!collection.parentCollection || typeof collection.parentCollection !== "string") return 0;
  if (seen.has(collection.key)) return 0;
  seen.add(collection.key);
  const parent = byKey.get(collection.parentCollection);
  if (!parent) return 0;
  return 1 + collectionDepth(parent, byKey, seen);
}

export function LibraryBrowser({ onOpenSync }: Props) {
  const [library, setLibrary] = useState<LibraryPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [collectionKey, setCollectionKey] = useState<string>("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/auth/library", { credentials: "include" });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          library?: LibraryPayload;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.library) {
          if (!cancelled) {
            setError(data.error === "unauthorized" ? "Sign in required." : "Could not load library.");
            setLibrary(null);
          }
          return;
        }
        if (!cancelled) setLibrary(data.library);
      } catch {
        if (!cancelled) setError("Could not load library.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const topLevelItems = useMemo(() => {
    if (!library) return [];
    return library.items.filter((item) => !item.parentItem);
  }, [library]);

  const collectionsByKey = useMemo(() => {
    const map = new Map<string, LibraryCollection>();
    for (const c of library?.collections || []) map.set(c.key, c);
    return map;
  }, [library]);

  const nameCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of library?.collections || []) {
      const name = c.name.trim() || "Untitled collection";
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return counts;
  }, [library]);

  const orderedCollections = useMemo(() => {
    const list = [...(library?.collections || [])];
    list.sort((a, b) => {
      const depthA = collectionDepth(a, collectionsByKey);
      const depthB = collectionDepth(b, collectionsByKey);
      if (depthA !== depthB) return depthA - depthB;
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });
    return list;
  }, [library, collectionsByKey]);

  const collectionLabel = (c: LibraryCollection) => {
    const name = c.name.trim() || "Untitled collection";
    if ((nameCounts.get(name) || 0) > 1) {
      return `${name} (${c.key.slice(0, 4).toUpperCase()})`;
    }
    return name;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topLevelItems.filter((item) => {
      if (collectionKey !== "all" && !item.collections.includes(collectionKey)) {
        return false;
      }
      if (!q) return true;
      const hay = [
        item.title,
        item.itemType,
        item.year,
        item.publicationTitle,
        item.DOI,
        ...item.creators,
        ...item.tags,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [topLevelItems, query, collectionKey]);

  const selected = useMemo(
    () => (selectedKey ? library?.items.find((i) => i.key === selectedKey) || null : null),
    [library, selectedKey],
  );

  const selectedCollectionName =
    collectionKey === "all"
      ? "All items"
      : collectionsByKey.get(collectionKey)
        ? collectionLabel(collectionsByKey.get(collectionKey)!)
        : "Collection";

  if (loading) {
    const sideRows = [0.72, 0.58, 0.64, 0.48, 0.66, 0.54];
    const itemRows = [0.88, 0.76, 0.82, 0.7, 0.78, 0.64, 0.8, 0.72];
    return (
      <section
        className="ob-portal__library ob-portal__library--loading"
        aria-busy="true"
        aria-labelledby="library-heading"
      >
        <p className="sr-only">Loading library…</p>
        <div className="ob-portal__library-toolbar">
          <div className="ob-portal__library-toolbar-text">
            <h2 id="library-heading">Library</h2>
            <SyncStatusBadge loading />
          </div>
          <div className="ob-portal__library-toolbar-actions" aria-hidden="true">
            <span className="ob-portal__skel ob-portal__skel--btn" />
            <span className="ob-portal__skel ob-portal__skel--btn" />
          </div>
        </div>

        <div className="ob-portal__skel ob-portal__skel--banner" aria-hidden="true" />

        <div className="ob-portal__library-layout" aria-hidden="true">
          <aside className="ob-portal__library-side">
            <span className="ob-portal__skel ob-portal__skel--label" />
            {sideRows.map((width, i) => (
              <span
                key={`side-${i}`}
                className="ob-portal__skel ob-portal__skel--side-row"
                style={{ width: `${width * 100}%` }}
              />
            ))}
          </aside>

          <div className="ob-portal__library-main">
            <div className="ob-portal__library-main-head">
              <span className="ob-portal__skel ob-portal__skel--label" />
              <span className="ob-portal__skel ob-portal__skel--search" />
            </div>
            <div className="ob-portal__library-list">
              {itemRows.map((width, i) => (
                <div key={`item-${i}`} className="ob-portal__skel-row">
                  <span
                    className="ob-portal__skel ob-portal__skel--title"
                    style={{ width: `${width * 100}%` }}
                  />
                  <span
                    className="ob-portal__skel ob-portal__skel--sub"
                    style={{ width: `${Math.max(0.42, width - 0.18) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <span className="ob-portal__skel ob-portal__skel--foot" />
          </div>

          <aside className="ob-portal__library-detail">
            <span className="ob-portal__skel ob-portal__skel--label" />
            <span className="ob-portal__skel ob-portal__skel--detail-title" />
            <span className="ob-portal__skel ob-portal__skel--detail-line" />
            <span className="ob-portal__skel ob-portal__skel--detail-line" style={{ width: "72%" }} />
            <span className="ob-portal__skel ob-portal__skel--detail-line" style={{ width: "58%" }} />
            <span className="ob-portal__skel ob-portal__skel--detail-block" />
          </aside>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="ob-portal__pane" aria-labelledby="library-heading">
        <h2 id="library-heading">Library</h2>
        <SyncStatusBadge error={error} />
        <p className="ob-portal__error">{error}</p>
        <div className="ob-portal__actions">
          <Link to="/login" className="ob-portal__btn-primary">
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const empty = !library || (library.collections.length === 0 && topLevelItems.length === 0);

  if (empty) {
    return (
      <section className="ob-portal__library-empty" aria-labelledby="library-heading">
        <h2 id="library-heading">Your web library</h2>
        <SyncStatusBadge sync={library?.sync} />
        <p className="ob-portal__pane-body">
          No synced items yet. Sync from Openbentt desktop to upload library metadata to your
          secured Openbentt account, then refresh this page.
        </p>
        <ul className="ob-portal__library-empty-steps">
          <li>Open Openbentt desktop → Sync / Account and sign in.</li>
          <li>If prompted about a previous account, choose Backup + Migrate.</li>
          <li>Run Sync, then return here to browse titles, creators, and collections.</li>
        </ul>
        <p className="ob-portal__hint">
          Files up to 8 MB sync with the library. Larger files can use WebDAV in desktop preferences.
        </p>
        <div className="ob-portal__actions">
          {onOpenSync ? (
            <button type="button" className="ob-portal__btn-primary" onClick={onOpenSync}>
              View sync status
            </button>
          ) : null}
          <Link to="/download" className="ob-portal__btn-secondary">
            Download desktop
          </Link>
          <Link to="/support/sync" className="ob-portal__btn-secondary">
            Sync help
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="ob-portal__library" aria-labelledby="library-heading">
      <div className="ob-portal__library-toolbar">
        <div className="ob-portal__library-toolbar-text">
          <h2 id="library-heading">Library</h2>
          <SyncStatusBadge sync={library!.sync} />
          <p className="ob-portal__library-meta">
            Sync version {library!.version}
            <span aria-hidden="true"> · </span>
            {topLevelItems.length.toLocaleString()} items
            <span aria-hidden="true"> · </span>
            {library!.collections.length.toLocaleString()} collections
          </p>
        </div>
        <div className="ob-portal__library-toolbar-actions">
          {onOpenSync ? (
            <button type="button" className="ob-portal__btn-secondary" onClick={onOpenSync}>
              Sync status
            </button>
          ) : null}
          <Link to="/download" className="ob-portal__btn-secondary">
            Download desktop
          </Link>
        </div>
      </div>

      <p className="ob-portal__library-banner">
        Metadata from Openbentt Sync. PDFs and attachments open in the desktop app.
      </p>

      <div className="ob-portal__library-layout">
        <aside className="ob-portal__library-side" aria-label="Collections">
          <p className="ob-portal__library-pane-label">Collections</p>
          <button
            type="button"
            className={collectionKey === "all" ? "is-active" : undefined}
            onClick={() => {
              setCollectionKey("all");
              setSelectedKey(null);
            }}
          >
            <span>All items</span>
            <span className="ob-portal__library-count">{topLevelItems.length}</span>
          </button>
          {orderedCollections.map((c) => {
            const depth = collectionDepth(c, collectionsByKey);
            const count = topLevelItems.filter((item) => item.collections.includes(c.key)).length;
            return (
              <button
                key={c.key}
                type="button"
                className={collectionKey === c.key ? "is-active" : undefined}
                style={{ paddingLeft: `${0.55 + depth * 0.7}rem` }}
                title={
                  (nameCounts.get(c.name.trim() || "Untitled collection") || 0) > 1
                    ? `${c.name} · key ${c.key}`
                    : c.name
                }
                onClick={() => {
                  setCollectionKey(c.key);
                  setSelectedKey(null);
                }}
              >
                <span>{collectionLabel(c)}</span>
                <span className="ob-portal__library-count">{count}</span>
              </button>
            );
          })}
        </aside>

        <div className="ob-portal__library-main">
          <div className="ob-portal__library-main-head">
            <p className="ob-portal__library-pane-label">{selectedCollectionName}</p>
            <label className="ob-portal__library-search">
              <span className="sr-only">Search library</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search library…"
                autoComplete="off"
              />
            </label>
          </div>

          <div className="ob-portal__library-list" role="list">
            {filtered.length === 0 ? (
              <div className="ob-portal__library-empty-inline">
                <p className="ob-portal__library-empty-title">No matching items</p>
                <p className="ob-portal__hint">
                  {query.trim()
                    ? "Try a different title, creator, year, or tag."
                    : "This collection has no top-level items yet. Sync from desktop or pick All items."}
                </p>
                {query.trim() ? (
                  <button
                    type="button"
                    className="ob-portal__btn-secondary"
                    onClick={() => setQuery("")}
                  >
                    Clear search
                  </button>
                ) : null}
              </div>
            ) : (
              filtered.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="listitem"
                  className={
                    selectedKey === item.key
                      ? "ob-portal__library-row is-active"
                      : "ob-portal__library-row"
                  }
                  onClick={() => setSelectedKey(item.key)}
                >
                  <span className="ob-portal__library-title">{item.title}</span>
                  <span className="ob-portal__library-sub">
                    {creatorsLabel(item.creators)}
                    {item.year ? ` · ${item.year}` : ""}
                    {` · ${item.itemType}`}
                  </span>
                </button>
              ))
            )}
          </div>
          <p className="ob-portal__library-list-foot">
            {filtered.length.toLocaleString()} shown
            {query.trim() ? " (filtered)" : ""}
          </p>
        </div>

        <aside className="ob-portal__library-detail" aria-label="Item detail">
          <p className="ob-portal__library-pane-label">Info</p>
          {selected ? (
            <>
              <h3>{selected.title}</h3>
              <dl className="ob-portal__meta">
                <div>
                  <dt>Type</dt>
                  <dd>{selected.itemType}</dd>
                </div>
                <div>
                  <dt>Creators</dt>
                  <dd>{creatorsLabel(selected.creators)}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>{selected.date || "—"}</dd>
                </div>
                {selected.publicationTitle ? (
                  <div>
                    <dt>Publication</dt>
                    <dd>{selected.publicationTitle}</dd>
                  </div>
                ) : null}
                {selected.DOI ? (
                  <div>
                    <dt>DOI</dt>
                    <dd>{selected.DOI}</dd>
                  </div>
                ) : null}
                {selected.url ? (
                  <div>
                    <dt>URL</dt>
                    <dd>
                      <a href={selected.url} target="_blank" rel="noreferrer">
                        {selected.url}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {selected.tags.length ? (
                  <div>
                    <dt>Tags</dt>
                    <dd>{selected.tags.join(", ")}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>Key</dt>
                  <dd className="ob-portal__mono">{selected.key}</dd>
                </div>
              </dl>
              {selected.abstractNote ? (
                <p className="ob-portal__library-abstract">{selected.abstractNote}</p>
              ) : null}
              <p className="ob-portal__hint">
                {selected.hasAttachmentMeta
                  ? "Attachment metadata is synced; file download is not available on the web."
                  : "Metadata only — open the desktop app for PDFs and notes."}
              </p>
            </>
          ) : (
            <div className="ob-portal__library-empty-inline">
              <p className="ob-portal__library-empty-title">Select an item</p>
              <p className="ob-portal__hint">
                Choose a title from the list to view creators, dates, tags, and other metadata.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
