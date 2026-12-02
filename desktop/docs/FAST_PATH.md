# Fast Path — Keep Gecko UI, Rust Where It Wins, Openbentt Brand

**Decision:** For the fastest “real Openbentt” with **full UI + full functionality**, do **not** reinvent the wheel in Tauri first.  
**Do:** Ship the existing Gecko app as Openbentt → purge Zotero product branding/links → inject Rust for hot paths (Cursor-style).  
**Later:** Optional Tauri migration (Tier C), only after Openbentt is already the daily driver.

Date: 2026-12-02

---

## Why you *can* (and should) do this

| Goal | Full Tauri rewrite | Keep Gecko + Rust hot paths |
|------|--------------------|-----------------------------|
| Same UI tomorrow | No (months–years) | **Yes — already have it** |
| Same translators/connector/Word/LO | Rebuild | **Already works** |
| Fastest Openbentt brand | Slow | **Days–weeks for chrome** |
| Perf wins | Eventually big | **Incremental, real soon** |
| Leave Gecko forever | Yes (long) | Not yet — defer |
| Legal | AGPL either way | AGPL either way |

You asked for **fastest win + full functionality + branding**. That is **Gecko shell + brand purge + Rust accelerators**, not a UI rewrite.

Tauri remains a **future** option if Gecko size/startup becomes the main complaint. It is **not** the critical path for “Openbentt exists and works.”

---

## Why we talked Tauri before

Tauri answers: “kill Gecko, smaller binary, modern shell.”  
That is a **multi-year** project if you demand full parity.

Your actual near-term ask is: “Openbentt, not Zotero logos/links, keep the app, make the important bits better in Rust.”  
Different problem → different plan.

---

## Architecture (industry: Cursor-like)

```
┌─────────────────────────────────────────────┐
│  Existing Openbentt UI (Gecko / XUL / React) │  ← keep
│  Translators, connector, reader, cite UI     │  ← keep
└──────────────────┬──────────────────────────┘
                   │ JS ↔ Rust bridge (FFI / native msg / local RPC)
┌──────────────────▼──────────────────────────┐
│  Rust crates (accelerate, don’t replace UI) │
│  citeproc · search/fulltext · sync helpers  │
│  hashing/storage · later more               │
└─────────────────────────────────────────────┘
```

**Rule:** If it’s user-visible chrome or translator/connector behavior → keep JS.  
**Rule:** If it’s CPU/IO hot and has a clean boundary → Rust.

---

## Fastest win order

### W0 — Brand & link purge (days) ← do first

User-facing / product identity only. Keep AGPL + factual NOTICE attribution.

| Item | Action |
|------|--------|
| Window titles, menus, About | Openbentt (mostly done) |
| `zotero.desktop` → `openbentt.desktop` | Name, Exec, Icon |
| `updater.ini` | “Openbentt Update” |
| `application.ini` **AppUpdate URL** | Point to **your** update server or disable until you have one (currently zotero.org) |
| Prefs / sync UI strings | No “Zotero” product name; Openbentt Sync / account copy |
| Help links | openbentt docs / your site — not zotero.org support |
| Icons / logos | Openbentt assets only |
| `ID=zotero@zotero.org` | Keep for now if Gecko/extensions require it; **never show in UI**. Migrate ID only with a tested profile migration plan |
| Internal `Zotero.*` JS | **Keep** (runtime). Not branding |
| CSL style `zotero.org/styles/...` IDs | **Keep** (standard identifiers in CSL ecosystem) |
| LICENSE / NOTICE | **Keep / restore** — not “Zotero branding” |

**Not branding (do not “remove”):** copyright notices, AGPL text, `Zotero.` API, translator internals, CSL canonical URLs.

### W1 — Direct in-process Rust (not a laggy bridge)

See `docs/DIRECT_RUST.md`.

- Build `libopenbentt_native.so` (`crates/openbentt-native`)  
- Load **once** into the Gecko process (ctypes / thin loader)  
- **Forbidden on hot path:** localhost HTTP, JSON-RPC per call, sidecars  
- Prove: `ob_version()` + `ob_sha256_file()` from chrome  

### W2 — First measured Rust win (2–6 weeks)

Pick **one** high-ROI boundary (batch FFI):

1. **citeproc-rs** for bibliography, or  
2. **full-text / search** indexing, or  
3. **attachment hash / file ops** (starter already in native crate)

Default-on; JS fallback only if `.so` missing.

### W3 — More Rust only where measured

Sync client pieces, import parsers, etc. — only with before/after benchmarks.

### W4 — (Optional, later) Tauri

Only after Openbentt is branded, stable, and you’ve measured Gecko as the bottleneck you care about.

---

## What this does *not* fix (be honest)

- Gecko still large on disk / RAM vs Tauri dream  
- Still AGPL (correct — you’re shipping Zotero-derived code)  
- Still dependent on Firefox ESR packaging  
- Sync to zotero.org as a *product* still has trademark/confusion issues — brand as Openbentt; treat API as optional compatibility  

You trade long-term purity for **shipping**.

---

## Success criteria (near term)

1. User never sees “Zotero” as the product name or logo  
2. No product update/help links to zotero.org  
3. About shows Openbentt + AGPL + “derived from Zotero source; not affiliated”  
4. App still passes your real workflows (library, PDF, cite, connector)  
5. At least one Rust-accelerated path with a measured win  

That’s the fastest path to “best Openbentt” users can actually use.
