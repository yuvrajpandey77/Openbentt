# MD00 — Foundation (Phase 0)

## Purpose

Bootstrap the hybrid Openbentt stack: Rust workspace, Tauri 2 shell, stub QuickJS host, legal baseline, UI stack decision.

## Prerequisites

- Rust stable (`cargo`, `rustc`)
- Node 20+ / npm
- Linux: `webkit2gtk-4.1` and Tauri [prerequisites](https://tauri.app/start/prerequisites/) before `npm run tauri dev`

## Layout

```
Cargo.toml                 # workspace
crates/openbentt-core/     # domain types
crates/openbentt-db/       # sqlite read (fixture)
crates/openbentt-js/       # translator host stub
desktop/                   # Tauri 2 + React TS
docs/UI_STACK.md           # why Tauri (not GPUI/Electron-first)
LICENSE / NOTICE           # AGPLv3 + attribution
```

## Test steps

1. `cargo test -p openbentt-core -p openbentt-db -p openbentt-js`
2. Confirm fixture DB read (uses `test-data/zotero.sqlite.bak`)
3. `cd desktop && npm install` (when developing UI)
4. Install WebKitGTK, then `npm run tauri dev`
5. UI shows Openbentt name/version from Rust `get_app_info`

## Exit criteria

- [x] Workspace compiles library crates
- [x] Tauri app scaffolded and branded Openbentt
- [x] UI stack decision documented (Tauri 2 only; Electron rejected)
- [x] LICENSE + NOTICE present
- [ ] `tauri dev` runs on this machine (needs webkit2gtk)
- [ ] QuickJS embedded (not stub) — Phase 0.x remaining
- [ ] Trademark search rows filled in `TRADEMARK.md`

## Rollback

Remove `desktop/` and `crates/`; Gecko `./run-openbentt.sh` unchanged.

## Sign-off

| Role | Date | OK |
|------|------|----|
| Engineering | 2026-12-02 | Phase 0 scaffold started |
