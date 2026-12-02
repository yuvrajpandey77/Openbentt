# Version sync + update UX

Keep these three equal or Openbentt shows “update wasn’t installed completely”:

1. `app/application.ini` → `Version=`
2. `resource/version` (in omni.ja)
3. `var _buildVersion` in `chrome/content/zotero/xpcom/zotero.js`

Also:
- `defaults/preferences/zotero.js` — `app.update.auto=false`, manual URL → openbentt.cogerphere.com/download
- incomplete-update FTL copy (no “A Openbentt”)
