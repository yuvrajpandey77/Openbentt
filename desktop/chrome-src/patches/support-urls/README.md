# Support URL purge (Openbentt)

User-facing help / “More Information” / preference wiki links that used to open
`zotero.org/support/...` now point at `https://openbentt.cogerphere.com/support/...`.

Portal routes live in the Openbentt monorepo (`SupportPage.tsx`):

- `/support` — hub
- `/support/sync` — Sync → secured Openbentt database
- `/support/kb/connection_error` — connection / network errors
- `/support/kb/ssl_certificate_error`, `unknown_data_error`, `encrypted_filenames`, `corrupted_database`
- `/support/preferences/*` — preference help stubs

## Intentionally left on zotero.org hosts

Protocol / asset compatibility (not product help branding):

- `repo.zotero.org` translator/style repository
- `www.zotero.org/styles/...` CSL style identifiers
- `download.zotero.org/dictionaries/`
- `stream.zotero.org` / `services.zotero.org` (unused or legacy wire; Sync API is Openbentt portal)
- `PDF_TOOLS_URL` xpdf binaries (functional download host)
- Internal GUID `zotero@zotero.org` / DB id `zotero`

## Pack

`scripts/build-install-local.sh` copies this tree into `omni.ja` and installs to
`~/.local/opt/OpenbenttV1`.
