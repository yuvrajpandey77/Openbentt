# Openbentt Next Phases — In-Depth Plan

**Strategy:** Keep Gecko UI (full features) · Openbentt branding · **in-process Rust** for hot paths · Cursor-dark chrome  
**No Electron.** Tauri only as a far-future option.  
**Updated:** 2026-12-02  

Related: `FAST_PATH.md`, `DIRECT_RUST.md`, `MD_TESTING.md`, `MD_SECURITY.md`, `CHECKLISTS.md`, `LEGAL_BASELINE.md`

---

## Phase map (near-term)

```
W0 Branding ──► W0.5 Dark UI ──► W1 Native load in chrome
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
              W2 Hash/files     W3 Citeproc-rs    W4 Search/FTS
                    │                 │                 │
                    └────────────► W5 Sync polish / connector verify
                                      │
                                      ▼
                               W6 Perf + security gates → public tag
```

Each phase has: **goal · work · tests · security · exit · rollback**.

---

## W0 — Branding & legal (status: largely done)

**Goal:** User never thinks this is “Zotero product.”

| Done | Item |
|------|------|
| ✓ | CLIENT_NAME Openbentt; help URLs → GitHub |
| ✓ | Update URL / updater.ini Openbentt |
| ✓ | NOTICE + LICENSE (AGPL) |
| ✓ | Desktop entry `openbentt.desktop` |
| ◧ | Deep omni string audit (menus already rebranded earlier) |
| ☐ | Trademark search log filled (`TRADEMARK.md`) |
| ☐ | Do not redistribute notice-stripped builds |

**Exit:** About + Help links Openbentt; AGPL visible; no zotero.org **product** chrome.  
**Rollback:** restore `omni.ja.bak-before-config`, `application.ini`.

---

## W0.5 — Cursor-dark theme (in progress)

**Goal:** Default appearance matches Cursor dark (`#1e1e1e` / `#181818` / accent `#0078d4`).

| Work | Location |
|------|----------|
| Force dark | `profile/user.js` → `browser.theme.toolbar-theme=0` |
| Token override | `profile/chrome/userChrome.css` |
| Content | `profile/chrome/userContent.css` |
| Enable userChrome | `toolkit.legacyUserProfileCustomizations.stylesheets` |

**Tests:** Visual checklist in `CHECKLISTS.md` § Theme.  
**Exit:** Main window dark on cold start without toggling Settings.  
**Rollback:** delete/rename `user.js` + `chrome/userChrome.css`.

---

## W1 — Load Rust in-process from chrome (DONE scaffold)

**Goal:** Gecko process calls `libopenbentt_native.so` with **zero** network hop.

### Work
1. ✓ `chrome/content/zotero/openbenttNative.js` via ctypes  
2. ✓ Hook in `initComplete` + `include.js`  
3. ✓ About shows `Native: Openbentt x.y.z`  
4. ✓ Fail soft if `.so` missing  
5. ✓ Size budget + `scripts/pack-slim.sh` (`docs/SIZE_BUDGET.md`)

### Tests (`MD_TESTING.md` W1)
- Unit: existing Rust tests  
- Integration: About shows `Openbentt 0.1.0` from Rust  
- Perf: `ob_bench_sha256_1mib(8)` &lt; 20ms on this machine  
- Negative: rename `.so` → app still starts  

### Security
- Load library only from app dir (`OPENBENTT_NATIVE_LIB` / `$CALLDIR`)  
- No `dlopen` of user-chosen paths  
- See `MD_SECURITY.md` § Native code  

### Exit
ctypes load success on Linux x86_64; version visible; no extra processes.

### Rollback
Remove chrome loader; keep `.so` unused.

---

## W2 — File hashing / storage hot path

**Goal:** Attachment integrity hashing via Rust; beat JS baseline.

### Work
- Intercept storage hash path → `ob_sha256_file`  
- Batch API if multiple files  
- Feature pref: `extensions.openbentt.native.hash` (default true)

### Tests
- Golden hash vs `sha256sum` for 1K / 10MB / 100MB fixtures  
- Sync/upload still accepts hashes  
- No UI jank during hash (async worker if needed — still in-process)

### Security
- Path allowlist: only under dataDir / storage  
- Reject `..` and absolute paths outside dataDir  

### Exit
Measured ≥20% faster on 100MB file **or** equal speed + lower main-thread block time.

---

## W3 — citeproc-rs (batch bibliography)

**Goal:** Bibliography generation in Rust; largest user-visible CPU win after sync.

### Work
- Add `citeproc-rs` (or equivalent) behind `ob_cite_batch`  
- Input: CSL JSON items + style; output: HTML/text  
- Keep JS citeproc as fallback  

### Tests
- Golden bibs for APA / Chicago / Nature on fixture library  
- Diff &lt; agreed whitespace tolerance vs reference  
- Perf: N=100 items p95  

### Security
- Treat CSL/style XML as untrusted input (parser hardening)  
- No network from cite crate  

### Exit
Default-on for in-app bibliography; Word/LO still JS until W3b.

---

## W4 — Full-text search / FTS

**Goal:** Snappy search on large libraries.

### Work
- Rust FTS index (SQLite FTS5 or tantivy) beside `fulltext.sqlite`  
- Incremental update on item change  

### Tests
- Query correctness vs reference sample  
- Index rebuild time; query p95  
- Corruption recovery  

### Security
- Index files only under profile/dataDir  
- No content exfiltration APIs  

---

## W5 — Connector + sync verification (keep working)

**Goal:** Prove we didn’t break full functionality while accelerating.

### Work
- Smoke browser connector save  
- WebDAV / optional API sync round-trip  
- LibreOffice cite open (if installed)  

### Tests
Full Tier A checklist in `CHECKLISTS.md`.

### Security
- Connector localhost bind 127.0.0.1 only  
- Auth token for connector unchanged/hardened  
- See `MD_SECURITY.md` § Connector  

---

## A1 — Local AI Chat (started)

See `docs/AI_INTEGRATION_PLAN.md`.

- Tools → **Chat** + toolbar **Chat**
- Monorepo-inspired “Ready when you are.” empty state
- Ollama at `127.0.0.1:11434` (direct fetch, no Electron)
- Providers listed for OpenCode / Claude / Codex / Gemini (A2)
- Selected items → chat context

## W6 — Release gate

**Goal:** Taggable build: branded, dark, Rust loaded, tests green, security checklist signed.

Artifacts:
- Source tag matching binary  
- `NOTICE` / `LICENSE`  
- Perf numbers published in `MD_PERF.md`  
- Security checklist complete  

---

## Parallel tracks (don’t block W1–W2)

| Track | Cadence |
|-------|---------|
| Trademark clearance | This week |
| Legal: no stripped redistrib | Continuous |
| Screenshot / theme QA | Every UI change |
| CI: `cargo test` + hash goldens | As soon as W2 exists |

---

## What “best Openbentt” means at end of W6

1. Looks like Cursor dark by default  
2. Named Openbentt everywhere users look  
3. Full Zotero-class workflows still work (Gecko)  
4. At least one Rust hot path with published numbers  
5. AGPL + security baseline honest and testable  
