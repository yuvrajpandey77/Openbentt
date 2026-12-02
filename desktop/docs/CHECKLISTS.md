# Openbentt Master Checklists

Print or copy per release. Details: `NEXT_PHASES.md`, `MD_TESTING.md`, `MD_SECURITY.md`.

---

## A. Daily driver smoke (5–10 min)

- [ ] `./run-openbentt.sh` starts  
- [ ] Dark theme visible (Cursor-like)  
- [ ] Library shows items from test-data  
- [ ] Open one PDF  
- [ ] Edit one note  
- [ ] About = Openbentt  
- [ ] Help link ≠ zotero.org support site  

---

## B. Theme QA

- [ ] Main window `#1e1e1e` / sidebar darker `#181818`  
- [ ] Text contrast OK  
- [ ] Prefs dark  
- [ ] Menus readable  
- [ ] No blinding white flashes on startup  

---

## C. Rust native

- [ ] `libopenbentt_native.so` present beside launcher  
- [ ] `cargo test -p openbentt-native` green  
- [ ] (W1+) About or debug shows Rust version  
- [ ] (W2+) Hash path uses Rust; goldens match  

---

## D. Tier A functionality

- [ ] Collections CRUD  
- [ ] Items CRUD  
- [ ] Tags  
- [ ] Attachments add/open  
- [ ] Import BibTeX/RIS  
- [ ] Export bibliography  
- [ ] Search finds known item  
- [ ] Prefs persist after restart  

---

## E. Security gate (before share build)

- [ ] SEC-N1–N5  
- [ ] SEC-C1–C2 (if connector on)  
- [ ] SEC-L1–L4  
- [ ] No secrets in git (`prefs` with tokens?)  

---

## F. Release

- [ ] Version bumped  
- [ ] Tag matches source  
- [ ] LICENSE + NOTICE  
- [ ] Test sign-off attached  
- [ ] Security sign-off attached  
- [ ] Perf numbers noted  
- [ ] Rollback tag identified  

---

## G. Explicit non-goals this milestone

- [ ] No Electron  
- [ ] No full Tauri UI rewrite  
- [ ] No AGPL stripping  
- [ ] No claiming “clean-room unrelated to Zotero source”  
