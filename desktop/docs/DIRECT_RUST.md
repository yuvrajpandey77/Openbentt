# Direct Rust Performance Model (No Laggy Bridge)

## Rule

**In-process Rust.** Same process as the app. C ABI / thin FFI.  
**Not allowed for hot paths:** localhost HTTP, JSON-RPC chat per keystroke, Node/Electron bridges, out-of-process “sidecar” round-trips on the critical path.

UI JS may call into Rust the way Cursor calls native code: **one FFI call, bulk data, Rust does the work, one result back.**

```
Gecko UI (keep)
    │  rare, coarse FFI calls (batch)
    ▼
libopenbentt_native.so   ← Rust, same process
    │
    ├─ citeproc / bibliography
    ├─ fulltext index + search
    ├─ file hash / storage ops
    └─ (later) sync helpers, import parsers
```

## Why this isn’t “a laggy bridge”

| Pattern | Latency | Our stance |
|---------|---------|------------|
| HTTP to `127.0.0.1` per op | ms–tens of ms + serialization | **Forbidden** on hot path |
| Chatty JSON IPC per field | GC + parse overhead | **Forbidden** |
| In-process `extern "C"` + bytes/slices | ~ns–µs | **Required** |
| Batch: “format 200 citations” in one call | Amortized | **Required** |

Any JS glue is only a **thin loader** (`ctypes` / WebAssembly-free native binding), not an architecture layer.

## API design for speed

1. **Batch interfaces** — pass arrays/buffers, not one item at a time  
2. **Borrowing / length-prefixed buffers** — avoid extra copies where possible  
3. **No locks on read-mostly paths** — or sharded state  
4. **Feature flags** — Rust path on by default; JS fallback only if load fails  
5. **Measure** — `criterion` benches + wall-clock in About → Debug  

## Crate

`crates/openbentt-native` → `cdylib` + `rlib`  
Artifacts: `libopenbentt_native.so` (Linux), `.dylib` / `.dll` later  

Exported starters:

- `ob_version()`  
- `ob_sha256_file(path)` — storage hot path sample  
- `ob_search_stub` / cite hooks as they land  

## Load plan (Gecko)

1. Build `.so` next to the app binary  
2. Load via Chrome `ctypes` or a tiny XPCOM wrapper **once at startup**  
3. Call Rust for cite/search/hash — UI stays Gecko  

## Perf gates

- Startup: Rust lib load &lt; 20ms  
- Hash 100MB file: beat or match JS baseline  
- Bibliography N=100: beat JS citeproc path  
- No extra process in `ps` for hot path  

## Non-goals

- Electron  
- Per-request RPC microservices inside the desktop app  
- Rewriting UI in Rust before brand + native wins ship  
