# Read Aloud disabled (Openbentt)

Zotero-era Standard/Premium cloud TTS and the first-run voice modal are disabled.

Packed paths in `app/omni.ja`:
- `chrome/content/zotero/xpcom/reader.js` — `enableReadAloud: false`, dialog openers stubbed
- `chrome/content/zotero/preferences/preferences_general.xhtml` — Read Aloud prefs groupbox `hidden="true"`
- `chrome/content/zotero/readAloudFirstRunDialog.js` / `readAloudVoicesDialog.js` — cancel immediately if opened

Local OS voices on this Linux install do not support English, so the feature is removed from UI rather than left broken.
