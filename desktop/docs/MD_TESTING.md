# MD_TESTING — Openbentt Test Plan

**Rule of 10** (every phase exit): functional · performance · memory · compatibility · error · locale · translator sample · UI · sync-or-N/A · rollback  

Automate what you can; checklist the rest. Record results in `docs/test-results/YYYY-MM-DD.md` (create when first run).

---

## 0. Environments

| Env | Purpose |
|-----|---------|
| Linux x86_64 (this machine) | Primary |
| Isolated `profile/` + `test-data/` | Never touch personal Zotero data |
| Gecko reference binary | Behavior oracle |
| `cargo test` / `cargo bench` | Rust |

---

## 1. Continuous (every change)

```bash
cargo test -p openbentt-core -p openbentt-db -p openbentt-js -p openbentt-native
cargo build -p openbentt-native --release
cp -f target/release/libopenbentt_native.so ./libopenbentt_native.so
```

| ID | Test | Pass |
|----|------|------|
| C1 | All crate unit tests green | ☐ |
| C2 | `.so` builds and `ob_version` returns Openbentt | ☐ |
| C3 | `omni.ja` still `unzip -t` OK after patches | ☐ |
| C4 | App cold-starts with `./run-openbentt.sh` | ☐ |

---

## 2. Theme (W0.5)

| ID | Test | Pass |
|----|------|------|
| T1 | Cold start → main window dark without Settings change | ☐ |
| T2 | Collections / items / item pane readable (contrast) | ☐ |
| T3 | Prefs dialog dark | ☐ |
| T4 | About dialog dark + Openbentt naming | ☐ |
| T5 | PDF reader usable (content may stay light — note result) | ☐ |
| T6 | Rollback: remove userChrome → still starts | ☐ |

---

## 3. Branding

| ID | Test | Pass |
|----|------|------|
| B1 | Window title / About = Openbentt | ☐ |
| B2 | Help / Support opens non-zotero.org product URL | ☐ |
| B3 | Updater strings say Openbentt (if triggered) | ☐ |
| B4 | NOTICE/LICENSE present in tree | ☐ |
| B5 | No Zotero logo as app identity | ☐ |

---

## 4. Native Rust (W1+)

| ID | Test | Pass |
|----|------|------|
| N1 | Library loads only from app directory | ☐ |
| N2 | `ob_sha256_file` matches `sha256sum` | ☐ |
| N3 | Missing `.so` → app runs (degraded) | ☐ |
| N4 | Bench numbers recorded in MD_PERF | ☐ |
| N5 | No extra helper process in `ps` for hash/cite | ☐ |

---

## 5. Data / library

| ID | Test | Pass |
|----|------|------|
| D1 | Opens `test-data` library; item count stable | ☐ |
| D2 | Add item → quit → relaunch → item present | ☐ |
| D3 | Attachment open PDF | ☐ |
| D4 | Note create/edit | ☐ |
| D5 | Corrupt DB copy → graceful error (W6) | ☐ |

---

## 6. Translators / connector

| ID | Test | Pass |
|----|------|------|
| X1 | Import BibTeX fixture | ☐ |
| X2 | 10 random translators metadata load | ☐ |
| X3 | Connector handshake (if extension installed) | ☐ |
| X4 | Save from one known site | ☐ |

---

## 7. Sync

| ID | Test | Pass |
|----|------|------|
| S1 | WebDAV or local-only sync smoke | ☐ |
| S2 | No unexpected calls to zotero.org **except** explicit sync/API | ☐ |
| S3 | Disconnect sync → library still local | ☐ |

---

## 8. Performance gates

| Metric | Method | Gate |
|--------|--------|------|
| Cold start | stopwatch / journal | Beat prior Openbentt Gecko baseline |
| RSS after 2 min idle | `ps` | Record; trend down with Rust work |
| Hash 100MB | Rust vs JS | Rust ≤ JS wall time |
| Bib N=100 | W3 | Record p95 |

---

## 9. Locale smoke

| ID | Test | Pass |
|----|------|------|
| L1 | en-US full UI | ☐ |
| L2 | Switch to one other installed locale | ☐ |

---

## 10. Rollback drill

| ID | Test | Pass |
|----|------|------|
| R1 | Revert theme files → light/auto works | ☐ |
| R2 | Restore `omni.ja` backup → starts | ☐ |
| R3 | Tag previous known-good; relaunch &lt; 5 min | ☐ |

---

## Sign-off template

```
Date:
Phase:
Tester:
C1–C4: 
Theme:
Native:
Notes:
Ship? YES/NO
```
