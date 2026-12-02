# Openbentt Hybrid Migration Plan

**Status:** Planning (authoritative) — revised for fastest win  
**Date:** 2026-12-02  
**Near-term approach (PRIMARY):** Keep existing Gecko UI/stack → Openbentt brand purge → Rust for hot paths only. See `docs/FAST_PATH.md`.  
**Long-term optional:** Tauri shell migration (`docs/UI_STACK.md`) — only after Openbentt is already usable; **no Electron**.  
**Legal posture:** AGPL-compliant fork/port + Openbentt trademark; no license stripping  
**Parity truth:** Full UI/functionality is already in Gecko; don’t rebuild it to “keep” it. Tauri parity risks: `docs/PARITY_RISKS.md`.  

> This is engineering/compliance planning, not legal advice. Have a lawyer review before public distribution, trademark filing, or offering a hosted sync service.

---

## 1. Product definition

Openbentt is an **AGPLv3 reference-manager desktop app**:

- Same user-facing workflows as today’s Gecko build (library, collections, items, readers, cite, translators).
- **Rust** owns data, sync orchestration, files, search/fulltext, citeproc, IPC, packaging.
- **JS** (WebView UI + QuickJS for translators) remains where it is costly to rewrite.
- **Brand:** Openbentt only — no Zotero product branding, logos, or implication of affiliation.
- **License:** AGPLv3 for the distributed work (required for Zotero-derived UI/translators/API surface).

The current Gecko/`omni.ja` tree is a **behavior reference + temporary runtime**, not the long-term product binary.

---

## 2. Legal & trademark — complete checklist

### 2.1 Copyright / AGPL (must)

| Rule | Openbentt action |
|------|------------------|
| Keep AGPLv3 | Ship `LICENSE` / `COPYING` with full AGPLv3 text |
| Keep copyright notices | Preserve CDS / CHNM / contributor copyrights; add Openbentt copyright for new code |
| Mark modifications | `NOTICE` + About dialog: “Modified from Zotero; not affiliated with CDS” |
| Offer corresponding source | Every binary/release links to matching source tag; easy “Source code” in About |
| Interactive legal notices | About / Licenses pane with AGPL + third-party licenses |
| No license stripping | **Remediate** prior AGPL boilerplate removal from `omni.ja` before any public release |
| Entire work as distributed | Hybrid app that ships AGPL JS is AGPL as a whole for distribution purposes |

**Payment:** AGPL does not require royalties. Cost = compliance (source hosting, notices), not fees to CDS.

### 2.2 Trademark — Zotero (must avoid)

Per [Zotero trademark policy](https://www.zotero.org/support/terms/trademark):

- AGPL grants **code** rights, **not** rights to use the Zotero trademark on derivatives.
- Do **not** name the product Zotero, use Zotero logos, or imply official affiliation.
- User-visible strings, installers, store listings, domains, sync product names → **Openbentt**.
- Allowed in legal/attribution contexts: “based on / derived from Zotero source code (AGPLv3)” in NOTICE/About — factual, not branding.
- Internal JS identifiers (`Zotero.*` for translator compatibility) stay **inside code only**, never in UI chrome.

### 2.3 Trademark — Openbentt (must clear)

| Step | Action | Gate |
|------|--------|------|
| 1 | Search USPTO TESS + EUIPO + WIPO + Indian trademarks for “Openbentt” / confusingly similar | Before public launch / store listing |
| 2 | Search domains, GitHub orgs, app stores | Same |
| 3 | If clear: file application in primary markets (at least IN + US or EU) | Before heavy marketing |
| 4 | Consistent branding: `application.ini`, desktop entry, About, website, GitHub | Continuous |
| 5 | Do not reuse Zotero icons/wordmarks; commission or license original Openbentt marks | Before release |

### 2.4 Third-party components (inventory → `docs/MD_LICENSES.md`)

Track and display for each: name, version, license, source URL.

Examples that will appear in the hybrid stack:

- Translators / chrome JS derived from Zotero → AGPLv3  
- PDF.js, epub.js, TinyMCE (or replacements) → their upstream licenses  
- citeproc-rs, rusqlite, Tauri, QuickJS → their licenses  
- CSL styles → often CC licenses  

Gate: no release without `MD_LICENSES.md` + in-app Licenses UI.

### 2.5 Sync / privacy / AGPL network clause

**Safest default:** no zotero.org account branding or “official Zotero sync” product.

| Option | Risk | Recommendation |
|--------|------|----------------|
| A. Local + WebDAV / self-host only | Lowest trademark + dependency risk | **Default for v1** |
| B. Later Openbentt-hosted sync | AGPL §13 if you modify and offer network service — provide source to users | OK if source offer is automated |
| C. Optional user-typed Zotero API endpoint | Trademark/confusion risk if marketed as Zotero; technical third-party use only | Only if clearly “user-configured third-party API”, never marketed as Zotero |

Privacy: if any cloud sync ships → privacy policy, GDPR/CCPA basics, opt-out.

### 2.6 Pre-release legal remediation (blocking)

Before GitHub public/private distribution of binaries:

1. Restore AGPL/`COPYING`/`LICENSE` and copyright headers in any distributed tree (including undoing notice stripping in `omni.ja` if that build is redistributed).
2. Add root `NOTICE` (attribution + “not affiliated with Zotero/CDS”).
3. Fix `application.ini` update URL away from zotero.org if shipping Openbentt updates.
4. Replace Zotero logos/icons with Openbentt assets.
5. About dialog: AGPL + Source + third-party + modification notice.
6. Lawyer pass (recommended) on NOTICE, trademark, and sync wording.

**Do not push a license-stripped binary as the Openbentt product.**

---

## 3. Architecture (hybrid)

```
┌──────────────────────────────────────────────────────────┐
│  Openbentt UI (same UX)                                  │
│  HTML / CSS / React in Tauri WebView                     │
│  Branding: Openbentt only                                │
└────────────────────────────┬─────────────────────────────┘
                             │ IPC (typed JSON commands)
┌────────────────────────────▼─────────────────────────────┐
│  Rust core (new + clean boundaries)                      │
│  openbentt-db · storage · fulltext · sync · prefs        │
│  citeproc-rs · search · profile · updater                │
└──────────────┬─────────────────────────┬─────────────────┘
               │                         │
    ┌──────────▼──────────┐   ┌──────────▼──────────┐
    │ QuickJS host        │   │ Native I/O          │
    │ Translators (AGPL)  │   │ HTTP, files, PDF    │
    │ Zotero.* shim       │   │                     │
    │ (translators only)  │   │                     │
    └─────────────────────┘   └─────────────────────┘
```

### 3.1 Crate / package layout

```
openbentt/                          # monorepo (AGPLv3 LICENSE)
  LICENSE                           # AGPLv3
  NOTICE                            # attribution + non-affiliation
  COPYING                           # optional duplicate of AGPL text
  docs/
    HYBRID_MIGRATION_PLAN.md        # this file
    MD_LICENSES.md
    MD_RULES.md
    MD00_FOUNDATION.md …            # phase docs
  crates/
    openbentt-core/                 # domain types
    openbentt-db/                   # SQLite
    openbentt-schema/               # migrations + Zotero-format import
    openbentt-cite/
    openbentt-sync/
    openbentt-js/                   # QuickJS embed + translator runner
    openbentt-ipc/
    openbentt-app/                  # Tauri binary
  ui/                               # web frontend (ported panes)
  translators/                      # AGPL translators (source offered)
  fixtures/                         # anonymized DB / golden tests
  reference-gecko/                  # OPTIONAL local-only; not shipped
```

### 3.2 API surface

- **Public / UI / docs:** `Openbentt.*` (or IPC method names like `library.listItems`).
- **Translator compatibility only:** internal `Zotero.*` shim inside QuickJS so existing translators keep working.
- Never show “Zotero” in menus, window titles, installers, or sync product names.

### 3.3 UI host decision

| Host | Fit | Notes |
|------|-----|-------|
| **Tauri** (recommended default) | Best for “same UI” | WebView runs ported HTML/React; Rust backend |
| Dioxus | Heavier UI rewrite | More Rust, slower parity |
| Stay on Gecko | Phase 0–3 only | Exit criterion of migration is “no Gecko in release” |

**Default in this plan: Tauri.**

---

## 4. Migration phases (gates)

Each phase: **Rules of 10** tests (functional, perf, memory, compat, error, locale, translators sample, UI, sync-or-N/A, rollback). No phase exit on failed gate.

### Phase 0 — Foundation & legal baseline (2 weeks)

**Deliverables**

- Monorepo + `LICENSE` (AGPLv3) + `NOTICE` + `MD_LICENSES.md` stub  
- Legal remediation checklist started (restore notices if redistributing Gecko build)  
- Trademark search log for “Openbentt”  
- Rust workspace; QuickJS loads hello + 1 translator stub  
- `MD00_FOUNDATION.md`

**Exit**

- `cargo test` green  
- Source offer text drafted  
- No Zotero trademark in new UI chrome stubs  
- Decision recorded: Tauri + sync option A (WebDAV/local)

### Phase 1 — Rust data model (3 weeks)

- Read/write library compatible with existing sqlite (import path)  
- CRUD: libraries, collections, items, creators, tags, notes, attachments metadata  
- IPC: list/get/create/update/delete  

**Exit:** Round-trip your `test-data` without data loss; golden JSON diffs.

### Delivery tiers (read `docs/PARITY_RISKS.md`)

| Tier | Name | Meaning | Rough calendar (small team) |
|------|------|---------|-----------------------------|
| **A** | Daily driver | Live in Openbentt for personal library | ~6–9 months |
| **B** | Full functionality | Zotero-class feature checklist green | ~12–18 months |
| **C** | Best Openbentt | Clear wins vs Gecko + polish | ~24–36 months |

Do **not** market “full Zotero UI/features” before Tier B exit.

### Phase 2 — Translator + Connector platform (not QuickJS-only)

- Rust **connector HTTP server** (browser extension → Openbentt)  
- **DOM/WebView sandbox** for site translators + QuickJS for non-DOM/import  
- Internal `Zotero.*` shim in translator sandbox only  
- Pass-rate dashboard vs reference  

**Exit:** Save-from-browser works for a defined top-N site set; import translators green.

### Phase 3 — Sync

- **3a:** Local + WebDAV (Tier A)  
- **3b:** API-compatible sync / groups (Tier B), Openbentt-branded, no Zotero trademark  

**Exit 3a:** WebDAV round-trip. **Exit 3b:** group library sync fixtures pass.

### Phase 4 — UI program (parallel workstream; not “2 weeks”)

Track `docs/UI_PARITY.md`. Order:

1. Shell + collections + item list + item pane (IPC)  
2. Tags, trash, attachments  
3. Prefs (general/files)  
4. Reader + notes in WebView  
5. Cite dialogs / style manager  
6. Remaining P1 panes (feeds, duplicates, locate, …)  

**Exit Tier A UI:** main library workflows usable without Gecko.  
**Exit Tier B UI:** checklist complete.

### Parallel workstreams (start early — these break “full functionality” if late)

| Stream | Why |
|--------|-----|
| **W-Connector** | Without it, no web save — ecosystem failure |
| **W-Reader/Notes** | WebKit spike early; don’t discover PDF hell at Phase 8 |
| **W-Cite + Word/LO** | Deal-breaker for academic users |
| **W-Sync-API** | Required for Tier B “full” |

### Phase 5 — Performance (continuous + release gates)

| Metric | Gate |
|--------|------|
| Startup | **Beat Gecko** on same machine/library (publish numbers) |
| RSS | Beat Gecko; &lt;80MB is **stretch** after reader load |
| Translator/connector | p95 save latency competitive |
| Cite | citeproc-rs competitive with reference |

### Phase 6 — Errors & edge cases

Corrupt DB, cache wipe, OOM large library, profile migrate — graceful UX, no segfaults.

### Phase 7 — Cross-platform

Linux x86_64, macOS arm64, Windows x86_64 release binaries + signed where required.

### Phase 8 — E2E flows (Tier A then B)

Tier A: import → connector save → cite in-app → PDF annotate → prefs → WebDAV.  
Tier B: + Word/LO cite, groups sync, locales, updater.

### Phase 9 — Drop Gecko

**Tier B exit gate**, not a one-week chore. No XULRunner in release; locales load; connector + translator smoke green.

### Phase 10–12 — Docs, CI, rollout

Unchanged intent: rules docs, CI gates, canary→stable with source-matching tags.

---

## 5. What is in Rust vs JS

| Rust (own) | JS / WebView (keep/port) |
|------------|---------------------------|
| SQLite model, migrations, import | React/XHTML panes (ported) |
| Attachment storage, hashing | Note editor (until replaced) |
| Full-text index | PDF/EPUB reader (deps or port) |
| Sync engine (WebDAV / future) | 750 translators in QuickJS |
| citeproc-rs | Translate UI glue |
| Prefs, profile, updater, IPC | CSL picker UI |
| Packaging (Tauri) | |

---

## 6. Repository & distribution policy

1. **Public source** on GitHub (or equivalent) under AGPLv3 — required for a compliant open distribution story.  
2. Every release asset must reference the **exact commit/tag** and source archive.  
3. Do not publish the current notice-stripped `omni.ja` as an Openbentt release.  
4. `reference-gecko/` (if kept) = local engineering only, or redistribute only with restored licenses.  
5. README: Openbentt branding + “Derived from Zotero source (AGPLv3); not affiliated with Corporation for Digital Scholarship.”

---

## 7. Immediate next actions (ordered)

1. **Legal baseline:** add `LICENSE` (AGPLv3), `NOTICE`, start `MD_LICENSES.md`; plan remediation of stripped notices before any binary publish.  
2. **Trademark:** run Openbentt clearance searches; log results in `docs/TRADEMARK.md`.  
3. **Scaffold** `crates/` + Tauri app stub + QuickJS hello.  
4. **Freeze decisions:** Tauri; sync option A (WebDAV/local); public API `Openbentt` / IPC; internal translator shim `Zotero.*`.  
5. **Phase 0 exit tests** per Rules of 10 (subset).  
6. Optional: attorney review of NOTICE + About + sync copy.

---

## 8. Decisions log

| Decision | Choice | Date |
|----------|--------|------|
| Architecture | Hybrid Rust + QuickJS + Tauri WebView UI | 2026-12-02 |
| License of distributed app | AGPLv3 | 2026-12-02 |
| Product trademark | Openbentt (clearance pending) | 2026-12-02 |
| Zotero trademark | Not used in product branding | 2026-12-02 |
| Sync Tier A | Local + WebDAV / self-host | 2026-12-02 |
| Sync Tier B | API-compatible sync (Openbentt-branded; optional) | 2026-12-02 |
| Near-term shell | **Keep Gecko** (full UI/features) | 2026-12-02 |
| Rust near-term | In-process FFI (`openbentt-native`) — no RPC | 2026-12-02 |
| UI host long-term | Tauri 2 optional later (`docs/UI_STACK.md`) | 2026-12-02 |
| Electron | **Rejected** (too slow / heavy) | 2026-12-02 |
| Translators | Connector + DOM sandbox + QuickJS (not QuickJS-only) | 2026-12-02 |
| Full parity marketing | Only after Tier B (`PARITY_RISKS.md`) | 2026-12-02 |
| Not chosen for v1 | GPUI / Slint / iced / Dioxus (full UI rewrite) | 2026-12-02 |

---

## 9. Explicit non-goals

- Relicensing Zotero-derived UI/translators as MIT/Apache  
- Stripping AGPL or copyright notices  
- Using Zotero name/logo as the product identity  
- Claiming Openbentt is unrelated clean-room code while shipping Zotero UI/translators  
- Pure Rust rewrite of all translators in v1  
- Electron  
- Claiming “full Zotero UI/features” before Tier B checklist is green  

## 10. Related docs

- `docs/FAST_PATH.md` — **primary near-term plan** (keep Gecko + brand + Rust)  
- `docs/NEXT_PHASES.md` — W0–W6 depth + exits  
- `docs/MD_TESTING.md` / `docs/MD_SECURITY.md` / `docs/CHECKLISTS.md` / `docs/MD_PERF.md`  
- `docs/PARITY_RISKS.md` — Tauri full-rewrite risks (deferred)  
- `docs/UI_PARITY.md` — pane checklist (for later Tauri, if ever)  
- `docs/UI_STACK.md` — Tauri vs others (long-term only)  
- `docs/LEGAL_BASELINE.md` / `docs/TRADEMARK.md`  
