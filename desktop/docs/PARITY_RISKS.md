# Full Parity Reality Check — What Breaks, What’s Missing, What’s Slow

**Purpose:** Make the hybrid plan honest enough to ship **full Openbentt UI + full functionality**, not a demo.  
**Inventory basis:** `app/omni.ja` ≈ **3050 JS + 420 MJS + 58 XHTML + 6 XUL + 198 xpcom paths**; **749 translators**; connector/sync/integration/reader stacks present.  
**Date:** 2026-12-02  

---

## 1. Verdict (blunt)

The **architecture is right** (Tauri + Rust core + JS translators, no Electron).  
The **current 12-phase timeline is not**. As written it delivers a **strong hybrid core**, not “fully Zotero UI and every feature.”

| Claim in old plan | Reality |
|-------------------|---------|
| “Same UI” via Tauri in ~2 weeks (Phase 4) | Gecko chrome ≠ drop-in WebView. Privileged `chrome://` + XPCOM must be **rewired to IPC**. Months, not weeks. |
| QuickJS runs all 750 translators in ~3 weeks | Many translators need a **DOM / browser document** or connector page. QuickJS has **no DOM**. Need dual path: QuickJS *or* WebView sandbox + connector. |
| Drop Gecko in 1 week (Phase 9) | Only after **feature-complete** UI + connector + cite + reader. Treat as a **release gate**, not a calendar week. |
| RSS &lt; 80MB with full UI + PDF.js + React | Likely **unrealistic** once reader/note-editor load. Keep as stretch; gate on “beat Gecko,” not a hard 80. |
| WebDAV-only sync = full functionality | **No** — groups, zotero.org sync, publication sharing are major products. Need an explicit **API-compat sync tier** (Openbentt-branded, not trademarked as Zotero). |
| 12–20 months → full parity | Credible for **MVP → usable daily driver**. **Full parity** closer to **24–36 months** solo/small team unless scope is cut. |

**Best Openbentt** = match Zotero workflows **and** win on speed, memory, packaging, sync flexibility, and polish — not “70% clone in year one.”

---

## 2. Dangerous assumptions (fix these or you will rewrite the plan later)

### A. “We keep the Zotero UI files and they just run”

**Breaks:** Anything that calls XPCOM, `mozStorage`, `nsI*`, chrome privileges, or Gecko-only APIs.

**Fix:** Split UI into:

1. **Presentation** (XHTML/React/CSS) → port into Tauri WebView  
2. **Controller** (today: `Zotero.*` in chrome) → **Rust IPC + thin JS SDK** (`Openbentt.library.*`, etc.)  
3. Internal translator shim may still expose `Zotero.*` **inside the translator sandbox only**

### B. “QuickJS = translator ecosystem preserved”

**Breaks:** Web translators that scrape `document` / use browser APIs; anything assuming SpiderMonkey + chrome HTTP stack identically.

**Fix — dual translator runtime (mandatory for full parity):**

| Path | Use |
|------|-----|
| **Connector + WebView/page sandbox** | Site translators (majority of “Save to …”) |
| **QuickJS (or similar)** | Import translators, search, non-DOM utilities, offline formats |
| **HTTP connector server in Rust** | Browser extensions talk to Openbentt (parity with Zotero Connector) |

Phase 2 must not be “QuickJS only.” Rename to **Translator + Connector platform**.

### C. “Phase 4 screenshot = UI done”

**Missing panes (non-exhaustive):** item pane, collections tree, tags, feed reader, style manager, advanced search, prefs (all tabs), sync prefs, cite dialogs, citation explorer, reader, note editor, file renamer, locate menu, retract banner, PDF tools, duplicate detection, trash, publications, group libraries UI.

**Fix:** UI parity **checklist with owners**; Phase 4 = *first vertical slice*; full UI = multi-phase program (see tiers below).

### D. “WebDAV sync is enough”

**Missing vs Zotero:** account sync, groups, file storage quota UX, reset forms, conflict UX users know.

**Fix for “full functionality” without trademark fuckups:**

- Ship **Openbentt Sync** protocol compatible with **Zotero Web API** *as a user-configured optional backend* (document as third-party API compatibility), **or**  
- Ship self-hosted Openbentt sync server (AGPL source offer)  
- Never brand it “Zotero Sync”; never use Zotero logos  

WebDAV remains tier-1 offline/power-user path — not the only path if you promise full functionality.

---

## 3. Feature parity matrix (what the plan omitted)

Status key: **P0** must for daily driver · **P1** full parity · **P2** best-in-class extras · **Gap** = not in phase plan today

| Area | Zotero today | In current phases? | Risk if skipped | Tier |
|------|--------------|--------------------|-----------------|------|
| Library / collections / items CRUD | Yes | Phase 1 | App useless | P0 |
| Attachments + storage paths | Yes | Partial | Data loss | P0 |
| Notes + note editor | Yes | Vague | Core UX break | P0 |
| PDF/EPUB reader + annotations | Yes | Vague | Core UX break | P0 |
| Full-text search | Yes | Mentioned lightly | Feels broken | P0 |
| Cite / CSL / bibliography | Yes | citeproc-rs named | Word users leave | P0 |
| Word / LibreOffice / Google Docs cite | Yes | **Missing** | Deal-breaker for many | P0/P1 |
| Browser connector + local server | Yes | **Missing** | No “save from web” | P0 |
| 749 translators (DOM + import) | Yes | QuickJS-only (wrong) | Ecosystem lie | P0 |
| Feeds | Yes | **Missing** | Power users | P1 |
| Styles manager / citeproc styles | Yes | Weak | Cite incomplete | P0 |
| Sync (account/groups) | Yes | WebDAV only | Parity fail | P1 |
| Proxies / access | Yes | **Missing** | Campus users | P1 |
| Locate / resolver | Yes | **Missing** | Library users | P1 |
| Retracted item detection | Yes | **Missing** | Niche but visible | P2 |
| Duplicate detection / merge | Yes | **Missing** | Library hygiene | P1 |
| PDF retrieve / DOI magic | Yes | **Missing** | Expected UX | P1 |
| Tags selector / colored tags | Yes | **Missing** | Daily UX | P0 |
| Saved searches | Yes | Schema only | Power users | P1 |
| Locales (1500+ ftl/properties) | Yes | Rules-of-10 only | i18n break | P1 |
| Updater | Yes | Mentioned | Stale installs | P1 |
| Import/export (RIS, BibTeX, RDF…) | Yes | Weak | Migration path | P0 |
| Group libraries UI | Yes | Sync gap | Collab fail | P1 |
| Keyboard shortcuts / a11y | Yes | **Missing** | Pro users | P1 |
| Dark mode / density | Partial | **Missing** | “Best” polish | P2 |
| Startup/memory better than Gecko | Goal | Optimistic numbers | Credibility | P0 |

---

## 4. What will take too long if you do it naively

| Work | Naive estimate (old plan) | Honest estimate | How to not drown |
|------|---------------------------|-----------------|------------------|
| Port all chrome UI | Phase 4–9 weeks | **6–12+ months** | Vertical slices; freeze visual tokens; automate screenshot diffs |
| XPCOM → Rust IPC surface | “UI bridge” | **Ongoing entire project** | Generate IPC from a single `openbentt-api.json` schema |
| Translator parity | 3 weeks | **3–9 months** | Connector-first; measure pass rate; don’t block UI on 100% |
| Reader + annotations | “keep JS” | **2–4 months** to stabilize in WebView | Run reader as same bundled web app; test WebKit early on Linux |
| Note editor | “keep TinyMCE” | **1–2 months** | Same; license inventory |
| Word/LO integration | Absent | **2–4 months** | Reuse protocol; rewrite native glue against Openbentt IPC |
| Sync groups/API | WebDAV 3 weeks | **3–6 months** | Separate crate; fixtures from recorded traffic (your accounts) |
| Locale parity | One test row | **1–2 months** | Keep `.ftl` pipeline; don’t reinvent strings early |
| “Best” polish (a11y, shortcuts, perf) | Phase 5 one week | **Continuous** | Perf budgets every release |

**Solo / small team:** ship **Tier A** in ~6–9 months, **Tier B** in ~12–18, **Tier C** in ~24–36. Parallelize only if people exist.

---

## 5. Revised delivery model — three tiers (this is the “best” plan)

### Tier A — Daily driver (must beat “can I live here?”)

**Goal:** Same main window workflows for personal library.

- Collections, items, item pane, tags, trash  
- Attachments open; notes edit; PDF read + annotate  
- Import BibTeX/RIS; export  
- Citeproc bibliographies in-app  
- Connector save from browser (top N sites green)  
- Local DB compatible with existing sqlite  
- WebDAV or local-only sync  
- Openbentt brand + AGPL notices  

**Exit:** You use Openbentt for a week without opening Gecko reference.

### Tier B — Full functionality (true Zotero-class)

Everything in Tier A plus:

- Word + LibreOffice citation integration  
- Translator pass rate ≥ 95% on upstream test suite / smoke corpus  
- Advanced search, saved searches, feeds, styles manager  
- Duplicate detection, PDF retrieve, proxies, locate  
- Group libraries + **API-compatible sync** (Openbentt-branded)  
- Full locale pack  
- Auto-update  

**Exit:** Side-by-side feature checklist 100% P0/P1 green vs reference.

### Tier C — Best Openbentt (why switch)

- Startup and RSS **clearly better than Gecko** on same library (publish numbers)  
- Faster search; rock-solid crash rate  
- Better PDF tools / rename / bulk ops  
- Optional self-hosted sync that doesn’t depend on CDS  
- Superior Linux packaging (Flatpak/AUR)  
- Accessibility and keyboard-first workflows  
- Clean plugin API for future connectors  

**Exit:** Blind user study + published benchmarks.

---

## 6. Plan changes to adopt (replace weak spots)

1. **Replace Phase 2** with **Translator + Connector platform** (Rust HTTP server + WebView/DOM sandbox + QuickJS for non-DOM).  
2. **Replace Phase 4 “2 weeks”** with **UI program**: A0 shell → A1 library → A2 item pane → A3 reader/notes → … tracked in `docs/UI_PARITY.md`.  
3. **Add explicit phases/workstreams** (parallel, not serial-only):  
   - W-Cite (citeproc + Word/LO)  
   - W-Connector  
   - W-Reader/Notes  
   - W-Sync-API (after WebDAV)  
4. **Phase 9 “drop Gecko”** = Tier B exit criterion, not a one-week task.  
5. **Perf targets:** primary gate = beat reference Gecko on startup + RSS; &lt;80MB = stretch after reader loads.  
6. **Parity CI:** golden screenshots + translator corpus + sqlite round-trip on every PR once Tier A exists.  
7. **Do not claim “full Zotero UI”** in public until Tier B UI checklist is green — claim “Openbentt hybrid preview” until then.

---

## 7. What already makes the plan strong (keep)

- Tauri-only (no Electron) — correct for speed  
- Rust owns DB/files/sync/cite — correct  
- AGPL + NOTICE + trademark separation — correct legal spine  
- Gecko kept as reference until drop — correct rollback  
- Fixture DB tests started (`openbentt-db`) — correct foundation  

---

## 8. Immediate priorities (next 4 weeks) — maximize “best”

1. Finish Phase 0: WebKit deps + `tauri dev` smoke  
2. Write `docs/UI_PARITY.md` checklist from real panes (from reference app)  
3. Design `openbentt-ipc` schema (library/items/collections first)  
4. Spike **connector server** in Rust (hello save) — prove “save from web” path early (highest ecosystem risk)  
5. Spike **one** React pane (collections + item list) on real sqlite via IPC  
6. Spike reader in WebView on Linux WebKit — fail fast if PDF.js is painful  
7. Fill trademark search log; don’t distribute stripped `omni.ja`  

If connector + reader + IPC list all three spikes pass, the hybrid plan is **validated**. If any fail hard, adjust before sinking months into polish.
