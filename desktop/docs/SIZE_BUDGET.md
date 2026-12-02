# Size Budget — Keep Openbentt Small

**Goal:** Ship a lean desktop app. Do not balloon with Electron, duplicate shells, or build junk.

## Hard rules

| Rule | Why |
|------|-----|
| **No Electron** | +80–200MB installer / huge RSS |
| **No shipping Tauri + Gecko together** | `desktop/` is optional future; not in Gecko release tarball |
| **No `target/`, `.git/`, `node_modules/` in releases** | Dev-only |
| **No `*.bak` / duplicate `omni.ja` in releases** | Easy +40MB waste |
| **Rust `cdylib`**: `opt-level=z`, LTO, strip | Keep `libopenbentt_native.so` ≪ 1MB |
| **In-process Rust** | No sidecar Node/Python runtimes |

## Current footprint (dev tree, approximate)

| Path | Size | Ship? |
|------|------|-------|
| `libxul.so` + Gecko libs | ~200MB+ | Yes (engine) |
| `app/omni.ja` | ~41MB | Yes |
| `libopenbentt_native.so` | ~0.3MB | Yes |
| `test-data/` | ~59MB | Dev / optional demo |
| `desktop/` (Tauri scaffold) | ~92MB | **No** (until Tauri product) |
| `target/` | ~350MB | **No** |
| `.git/` | ~247MB | **No** |
| `app/omni.ja.bak-*` | ~41MB | **No** |

**Release tarball target:** Gecko runtime + `app/` + native `.so` + launcher + icons + LICENSE/NOTICE — **not** the whole git workspace.

## Budgets

| Artifact | Budget | Gate |
|----------|--------|------|
| `libopenbentt_native.so` | &lt; 1.5MB stripped | Fail CI if larger without waiver |
| Extra vs stock Gecko Zotero-class build | &lt; +5MB (native + brand bits) | Review |
| Full installer/tarball | As small as Gecko allows; never Electron-sized | Reject Electron PRs |

## Slim pack

```bash
./scripts/pack-slim.sh
```

Produces `dist/openbentt-linux-x86_64-slim.tar.zst` without git/target/desktop/test-data/backups.

## Ongoing

- Prefer deleting unused ML/onnx libs only if reader still works (measure before remove)
- Don’t vendor second PDF engines
- Compress release with zstd  
