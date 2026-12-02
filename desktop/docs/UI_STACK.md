# UI / Shell Stack Decision

**Decision:** **Tauri 2 + React (TypeScript)** for the Openbentt desktop shell  
**Date:** 2026-12-02  
**Why:** Keep existing web UI; put industry-style Rust on the hot path — without rewriting every pane in a native toolkit.

---

## What famous apps actually do

| Product | Shell / UI | Rust role | Relevance to Openbentt |
|---------|------------|-----------|-------------------------|
| **Cursor** | **Electron** (VS Code fork) + TypeScript UI | Rust for indexing / perf; Node↔Rust bridge | Same pattern as “web UI + Rust core”, but **ships Chromium** (heavy) |
| **VS Code / Slack / Discord / Teams** | Electron | Little or no Rust in shell | Proven for complex editors; large RSS/disk |
| **Zed** | **GPUI** (custom Rust GPU UI) | Entire UI in Rust | Fast; **requires full UI rewrite** — wrong if we keep Zotero panes |
| **1Password, many indie tools** | **Tauri** or native | Rust backend + WebView frontend | Light binary; system WebView |
| **Lapce** | Floem (native Rust) | Full native UI | Editor-shaped; not a web-UI port |
| **Slint demos / embedded** | Slint DSL | Native rendering | Strong a11y; **new UI language** — rewrite |
| **egui / iced apps** | Immediate / Elm-style Rust | All UI in Rust | Great for tools/panels; **not** for porting XUL/React library UI |

**Cursor takeaway:** they did **not** pick “pure Rust UI.” They kept a web/Electron shell and used Rust where it pays off. Openbentt should do the analogue: **keep the reference-manager UI as web**, put DB/sync/translators orchestration in Rust.

---

## Options ranked for *our* constraints

Constraints: (1) same UI/flows, (2) hybrid translators in JS, (3) smaller/faster than Gecko, (4) AGPL-ok stack, (5) Linux/macOS/Windows.

| Rank | Stack | Keep existing HTML/React? | Binary / RAM | Risk | Verdict |
|------|-------|---------------------------|--------------|------|---------|
| **1** | **Tauri 2 + React/TS** | Yes (port into WebView) | Best in class for web+native | WebKitGTK quirks on Linux | **Chosen — only shell** |
| — | Electron (+ Rust) | Yes | Heavy Chromium; slow startup/RAM | Cursor-like but rejects our perf goals | **Rejected** |
| 2 | Dioxus desktop | Partial (rsx rewrite) | Similar WebView cost | UI re-authored in Rust | Only if we abandon HTML port |
| 3 | GPUI / Zed-style | No | Excellent perf | Multi-year UI rewrite | Non-goal for hybrid |
| 4 | Stay on Gecko | Already have it | Worst | Legacy | Bridge only until Phase 9 |

**Electron is out of scope** (startup, RSS, and installer size). Openbentt ships **Tauri 2 only**.

If WebKitGTK/WKWebView quirks hit PDF/reader panes: fix with feature detection, polyfills, or native Rust viewers — **not** by adding Electron.

---

## Chosen architecture

```
desktop/          # Tauri 2 app (React-TS frontend)
crates/
  openbentt-core/ # domain types
  openbentt-db/   # SQLite
  openbentt-js/   # QuickJS translator host (later)
  openbentt-ipc/  # shared command types (later)
```

- Frontend: React 18 (matches upstream complex views)
- Backend: Rust commands via Tauri IPC
- Translators: QuickJS inside Rust (not in the WebView), called from commands

---

## Linux system deps (Arch / Omarchy)

Tauri needs WebKitGTK + related packages before `cargo tauri build`. Install when ready (ask before system changes):

```bash
sudo pacman -S webkit2gtk-4.1 base-devel curl wget file openssl appmenu-gtk-module librsvg libsoup
```

---

## Non-goals

- **Electron** (any variant) — rejected for performance  
- Rewriting the library UI in GPUI/Slint for v1  
- Claiming Openbentt is “like Zed” (different problem)  
