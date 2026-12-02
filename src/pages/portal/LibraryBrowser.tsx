import React, { useEffect, useMemo, useState } from "react";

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
};

type Props = {
  onOpenSync?: () => void;
};

function creatorsLabel(creators: string[]) {
  if (!creators.length) return "—";
  if (creators.length <= 2) return creators.join(", ");
  return `${creators[0]} et al.`;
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

  if (loading) {
    return <p className="ob-portal__hint">Loading library…</p>;
  }

  if (error) {
    return <p className="ob-portal__error">{error}</p>;
  }

  const empty = !library || (library.collections.length === 0 && topLevelItems.length === 0);

  if (empty) {
    return (
      <section className="ob-portal__pane" aria-labelledby="library-heading">
        <h2 id="library-heading">Library</h2>
        <p className="ob-portal__pane-body">
          No synced items yet. Use Backup + Migrate (or a normal Sync) from Openbentt desktop to
          upload your library, then refresh this page.
        </p>
        <div className="ob-portal__actions">
          {onOpenSync ? (
            <button type="button" className="ob-portal__btn-secondary" onClick={onOpenSync}>
              View sync status
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="ob-portal__library" aria-labelledby="library-heading">
      <div className="ob-portal__library-toolbar">
        <h2 id="library-heading">Library</h2>
        <p className="ob-portal__library-meta">
          Version {library!.version} · {topLevelItems.length} items · {library!.collections.length}{" "}
          collections
        </p>
      </div>

      <div className="ob-portal__library-layout">
        <aside className="ob-portal__library-side" aria-label="Collections">
          <button
            type="button"
            className={collectionKey === "all" ? "is-active" : undefined}
            onClick={() => setCollectionKey("all")}
          >
            All items
          </button>
          {library!.collections.map((c) => (
            <button
              key={c.key}
              type="button"
              className={collectionKey === c.key ? "is-active" : undefined}
              onClick={() => setCollectionKey(c.key)}
            >
              {c.name}
            </button>
          ))}
        </aside>

        <div className="ob-portal__library-main">
          <label className="ob-portal__library-search">
            <span className="sr-only">Search library</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, creator, year…"
              autoComplete="off"
            />
          </label>

          <div className="ob-portal__library-list" role="list">
            {filtered.length === 0 ? (
              <p className="ob-portal__hint">No matching items.</p>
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
        </div>

        <aside className="ob-portal__library-detail" aria-label="Item detail">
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
              </dl>
              {selected.abstractNote ? (
                <p className="ob-portal__library-abstract">{selected.abstractNote}</p>
              ) : null}
              <p className="ob-portal__hint">
                {selected.hasAttachmentMeta
                  ? "Attachment metadata is synced; file download is not available on the web MVP."
                  : "Metadata only — open the desktop app for PDFs and notes."}
              </p>
            </>
          ) : (
            <p className="ob-portal__hint">Select an item to view metadata.</p>
          )}
        </aside>
      </div>
    </section>
  );
}
