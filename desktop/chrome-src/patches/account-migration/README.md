# Account migration + error-report destination patch

- Soft Switch Accounts (prefs): clears Sync credentials and restarts without wiping the local data directory.
- **Backup + Migrate** (sync username mismatch dialog in `syncLocal.js`): primary Accept button when the local DB was last synced as a different account:
  1. Copies `zotero.sqlite*` + `storage/` into a timestamped `Openbentt-backup-YYYYMMDD-HHMMSS` folder next to the data directory
  2. Reassigns local Sync association (`userID` / username / relations / notes) to the new account
  3. Marks the user library unsynced and sets `sync.pendingRestoreToServer` so the next sync runs restore-to-server (full upload)
- Destructive wipe is **hidden** under **Advanced…** (nested dialog: checkbox + type `remove local data`).
- `hardConfirmationDialog` uses Cancel + Backup + Migrate on the toolkit button row; **More Information** / **Advanced…** are content-pane actions so labels never crush.
- Messaging explains that Sync uploads library metadata to Openbentt’s secured cloud database; local files are not deleted on migrate.
- Error report / help URLs point at https://github.com/yuvrajpandey77/Openbentt/issues.

## Apply

Preferred (packs dialog CSS/JS/XUL + merges strings correctly):

```bash
# From openbentt desktop tree
./scripts/build-install-local.sh
```

Manual omni update:

```bash
OMNI=/path/to/openbentt/app/omni.ja
cp -a "$OMNI" "${OMNI}.bak-account-migration-$(date +%Y%m%d%H%M%S)"
(cd chrome-src/patches/account-migration && zip -u "$OMNI" \
  chrome/content/zotero/preferences/preferences_account.js \
  chrome/content/zotero/xpcom/sync/syncLocal.js \
  chrome/content/zotero/xpcom/sync/syncRunner.js \
  chrome/content/zotero/hardConfirmationDialog.js \
  chrome/content/zotero/hardConfirmationDialog.xhtml \
  chrome/skin/default/zotero/hardConfirmationDialog.css \
  chrome/locale/en-US/zotero/zotero.properties \
  chrome/locale/en-US/zotero/zotero.dtd \
  chrome/locale/en-US/zotero/preferences.ftl \
  resource/config.mjs)
cp -a "$OMNI" ~/.local/opt/OpenbenttV1/app/omni.ja
rm -rf ~/.openbentt/*/startupCache ~/.openbentt/startupCache 2>/dev/null || true
```

Restart Openbentt desktop after applying (fully quit first).
