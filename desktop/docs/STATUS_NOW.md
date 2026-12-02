# What Just Shipped / What’s Next

Updated: 2026-12-02

## Strategy locked

| Choice | Detail |
|--------|--------|
| Shell | **Keep Gecko** — full UI + features |
| Rust | **In-process** `libopenbentt_native.so` — **no** HTTP/RPC bridge on hot paths |
| Electron | Rejected |
| Tauri | Deferred (optional later) |
| License | AGPL + NOTICE kept |

## Done now

### Branding / links
- `app/application.ini` — update URL → `updates.openbentt.app` (not zotero.org)
- `updater.ini` — Openbentt Update strings
- `resource/config.mjs` inside `omni.ja` — help/support/start/changelog → GitHub Openbentt; CLIENT_NAME Openbentt
- Sync **API wire URLs** (`api.zotero.org`, stream, repo, dictionaries) **kept** so sync/translators still function (protocol, not product chrome)
- `openbentt.desktop` added; scheme `openbentt` + legacy `zotero`
- Launcher sets `LD_LIBRARY_PATH` + `OPENBENTT_NATIVE_LIB`

### Direct Rust
- Crate `crates/openbentt-native` (`cdylib`)
- Exports: `ob_version`, `ob_sha256_file`, `ob_sha256_bytes`, `ob_bench_sha256_1mib`, `ob_string_free`
- Tests green; release `.so` copied to app root as `libopenbentt_native.so`
- Docs: `docs/DIRECT_RUST.md`, `docs/FAST_PATH.md`

## Intentionally not removed (would break the app)

- Internal JS namespace `Zotero.*`
- Pref branch `extensions.zotero.*` / DB id
- App GUID `zotero@zotero.org` (Gecko)
- CSL style IDs hosted on zotero.org/styles
- Sync API hosts (until Openbentt hosts its own)

### Theme (W0.5) — Cursor dark
- `profile/user.js`: force dark (`browser.theme.toolbar-theme=0`)
- `profile/chrome/userChrome.css`: `#1e1e1e` / `#181818` / accent `#0078d4`
- userChrome enabled via legacy stylesheets pref

### Planning docs
- `docs/NEXT_PHASES.md` — W0→W6 in depth
- `docs/MD_TESTING.md` — Rule of 10 + suites
- `docs/MD_SECURITY.md` — SEC-* controls
- `docs/CHECKLISTS.md` — daily/release gates
- `docs/MD_PERF.md` — perf log

## Next (performance wins)

1. **Chrome ctypes loader** — call `ob_version()` from About (prove in-app)  
2. **Route attachment hashing** through `ob_sha256_file` (measured vs JS)  
3. **citeproc-rs** behind batch FFI (biggest cite win)  
4. **Full-text search** in Rust  

```bash
cargo build -p openbentt-native --release
cp -f target/release/libopenbentt_native.so ./libopenbentt_native.so
./run-openbentt.sh
```
