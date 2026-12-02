# Legal Baseline (Blocking Gates)

Complete before any public or private **redistribution** of Openbentt binaries.

## A. License restoration & notices

- [ ] Add root `LICENSE` containing full **GNU AGPLv3** text  
- [ ] Add root `NOTICE` with:
  - Copyright Corporation for Digital Scholarship / CHNM (upstream)
  - Copyright Openbentt contributors (new code)
  - “Modified from Zotero; **not affiliated** with CDS / Zotero”
  - Pointer to source repository + how to obtain corresponding source  
- [ ] **Do not distribute** notice-stripped `app/omni.ja`  
  - If Gecko reference build is shared at all: restore AGPL/copyright headers first  
- [ ] About dialog / Licenses pane shows AGPL + “Source code” action  
- [ ] Mark modifications (AGPL §5): date + summary in NOTICE / CHANGELOG  

## B. Trademark

- [ ] Complete `docs/TRADEMARK.md` searches  
- [ ] No Zotero wordmark/logo in UI, installer, `.desktop`, store listing  
- [ ] Update/updater URLs not pointing at zotero.org product update channels  
- [ ] App ID / package names use Openbentt (internal Gecko ID migration tracked separately)  

## C. Third-party

- [ ] Create `docs/MD_LICENSES.md` inventory (JS deps, PDF stack, Tauri, QuickJS, CSL)  
- [ ] In-app licenses list matches inventory  

## D. Sync & privacy

- [ ] v1 sync = local / WebDAV / self-host only (no zotero.org product)  
- [ ] If hosted sync later: AGPL source offer for network users + privacy policy  

## E. Counsel (recommended)

- [ ] Attorney review of NOTICE, About text, trademark filing, sync copy  

## Sign-off

| Role | Name | Date | OK |
|------|------|------|----|
| Engineering | | | |
| Project lead | | | |
| Counsel (optional) | | | |
