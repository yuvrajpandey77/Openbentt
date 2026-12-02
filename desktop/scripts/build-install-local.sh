#!/usr/bin/env bash
# Rebuild Openbentt chrome (omni.ja patches) and install to ~/.local/opt/OpenbenttV1
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OMNI="$ROOT/app/omni.ja"
INI="$ROOT/app/application.ini"
INSTALL_DIR="${OPENBENTT_INSTALL_DIR:-$HOME/.local/opt/OpenbenttV1}"
STAMP="$(date +%Y%m%d%H%M%S)"
VERSION="${OPENBENTT_VERSION:-11.0.1}"
BUILD_ID="${OPENBENTT_BUILD_ID:-$STAMP}"

if [[ ! -f "$OMNI" ]]; then
  echo "Missing $OMNI" >&2
  exit 1
fi

echo "==> Version $VERSION (BuildID $BUILD_ID)"
python3 - "$INI" "$VERSION" "$BUILD_ID" <<'PY'
from pathlib import Path
import sys
ini = Path(sys.argv[1])
version, build_id = sys.argv[2], sys.argv[3]
out = []
for line in ini.read_text().splitlines():
    if line.startswith("Version="):
        out.append(f"Version={version}")
    elif line.startswith("BuildID="):
        out.append(f"BuildID={build_id}")
    else:
        out.append(line)
ini.write_text("\n".join(out) + "\n")
PY

echo "==> Backup omni.ja"
cp -a "$OMNI" "$OMNI.bak-build-$STAMP"

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

# Stage chrome-src chat / sync / native
mkdir -p \
  "$workdir/chrome/content/zotero/xpcom/sync" \
  "$workdir/chrome/skin/default/zotero" \
  "$workdir/chrome/content/zotero/preferences" \
  "$workdir/chrome/locale/en-US/zotero" \
  "$workdir/resource"

cp -a "$ROOT/chrome-src/openbenttNative.js" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/openbenttChat.html" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/openbenttChat.js" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/openbenttChatPage.js" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/openbenttSync.js" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/openbenttChat.css" "$workdir/chrome/skin/default/zotero/"

# Read-aloud disable patches
cp -a "$ROOT/chrome-src/patches/reader.js" "$workdir/chrome/content/zotero/xpcom/reader.js"
cp -a "$ROOT/chrome-src/patches/preferences_general.xhtml" "$workdir/chrome/content/zotero/preferences/preferences_general.xhtml"
cp -a "$ROOT/chrome-src/patches/readAloudFirstRunDialog.js" "$workdir/chrome/content/zotero/"
cp -a "$ROOT/chrome-src/patches/readAloudVoicesDialog.js" "$workdir/chrome/content/zotero/"

# Support-URL purge: user-facing help/error links → openbentt.cogerphere.com/support
SU="$ROOT/chrome-src/patches/support-urls"
if [[ -d "$SU/chrome" ]]; then
  # Preserve directory structure under chrome/
  (cd "$SU" && find chrome -type f -print0 | while IFS= read -r -d '' f; do
    mkdir -p "$workdir/$(dirname "$f")"
    cp -a "$SU/$f" "$workdir/$f"
  done)
fi

# Account migration / Backup+Migrate / portal config
AM="$ROOT/chrome-src/patches/account-migration"
cp -a "$AM/chrome/content/zotero/preferences/preferences_account.js" "$workdir/chrome/content/zotero/preferences/"
cp -a "$AM/chrome/content/zotero/xpcom/sync/syncLocal.js" "$workdir/chrome/content/zotero/xpcom/sync/"
cp -a "$AM/chrome/content/zotero/xpcom/sync/syncRunner.js" "$workdir/chrome/content/zotero/xpcom/sync/"
cp -a "$AM/chrome/content/zotero/hardConfirmationDialog.js" "$workdir/chrome/content/zotero/"
cp -a "$AM/chrome/content/zotero/hardConfirmationDialog.xhtml" "$workdir/chrome/content/zotero/"
cp -a "$AM/chrome/skin/default/zotero/hardConfirmationDialog.css" "$workdir/chrome/skin/default/zotero/"
cp -a "$AM/chrome/locale/en-US/zotero/zotero.properties" "$workdir/chrome/locale/en-US/zotero/"
cp -a "$AM/chrome/locale/en-US/zotero/zotero.dtd" "$workdir/chrome/locale/en-US/zotero/"
cp -a "$AM/chrome/locale/en-US/zotero/preferences.ftl" "$workdir/chrome/locale/en-US/zotero/"
cp -a "$AM/resource/config.mjs" "$workdir/resource/config.mjs"
# Keep editable mirror in sync
cp -a "$AM/resource/config.mjs" "$ROOT/resource/config.mjs"

# Version sync: application.ini Version, resource/version, and _buildVersion must match
# or Openbentt shows the incomplete-update startup screen.
VF="$ROOT/chrome-src/patches/version-fix"
mkdir -p "$workdir/chrome/content/zotero/xpcom" "$workdir/localization/en-US" "$workdir/defaults/preferences"
printf '%s\n' "$VERSION" > "$workdir/resource/version"
[[ -d "$VF" ]] && printf '%s\n' "$VERSION" > "$VF/version"
# Prefer support-urls zotero.js (KB URL fixes); else extract from omni.
if [[ -f "$SU/chrome/content/zotero/xpcom/zotero.js" ]]; then
  cp -a "$SU/chrome/content/zotero/xpcom/zotero.js" "$workdir/chrome/content/zotero/xpcom/zotero.js"
else
  unzip -p "$OMNI" chrome/content/zotero/xpcom/zotero.js > "$workdir/chrome/content/zotero/xpcom/zotero.js"
fi
python3 - "$workdir/chrome/content/zotero/xpcom/zotero.js" "$VERSION" <<'PY'
from pathlib import Path
import re, sys
p, ver = Path(sys.argv[1]), sys.argv[2]
t2, n = re.subn(r'var _buildVersion = "[^"]+";', f'var _buildVersion = "{ver}";', p.read_text(), count=1)
if n != 1:
    raise SystemExit('_buildVersion patch failed')
p.write_text(t2)
PY
if [[ -f "$VF/defaults-preferences-zotero.js" ]]; then
  cp -a "$VF/defaults-preferences-zotero.js" "$workdir/defaults/preferences/zotero.js"
fi
if [[ -f "$VF/zotero.ftl" ]]; then
  cp -a "$VF/zotero.ftl" "$workdir/chrome/locale/en-US/zotero/zotero.ftl"
fi
if [[ -f "$VF/localization-zotero.ftl" ]]; then
  cp -a "$VF/localization-zotero.ftl" "$workdir/localization/en-US/zotero.ftl"
fi
# Merge en-US properties: start from version-fix (download/error URL fixes),
# then re-apply account-migration keys so Backup+Migrate strings always win.
if [[ -f "$VF/zotero.properties" ]]; then
  python3 - "$VF/zotero.properties" "$AM/chrome/locale/en-US/zotero/zotero.properties" \
    "$workdir/chrome/locale/en-US/zotero/zotero.properties" <<'PY'
from pathlib import Path
import sys
base, overlay, out = map(Path, sys.argv[1:4])
keys = {}
order = []
for path in (base, overlay):
    for line in path.read_text().splitlines():
        if not line.strip() or line.lstrip().startswith('#') or '=' not in line:
            # preserve comments/blank only from base pass
            continue
        key = line.split('=', 1)[0].rstrip()
        # normalize trailing whitespace/tabs in key portion
        key_norm = key.rstrip()
        if key_norm not in keys:
            order.append(key_norm)
        keys[key_norm] = line if line.startswith(key_norm) else f"{key_norm}={line.split('=',1)[1]}"
# Prefer writing overlay account.* from overlay file verbatim
ov = {}
for line in overlay.read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k = line.split('=', 1)[0].rstrip()
        ov[k] = line
for k, line in ov.items():
    keys[k] = line
    if k not in order:
        order.append(k)
# Reconstruct from base file to keep comment layout, overlay matching keys
out_lines = []
seen = set()
for line in base.read_text().splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k = line.split('=', 1)[0].rstrip()
        out_lines.append(keys.get(k, line))
        seen.add(k)
    else:
        out_lines.append(line)
for k, line in ov.items():
    if k not in seen:
        out_lines.append(line)
out.write_text('\n'.join(out_lines) + '\n')
PY
fi

echo "==> Update omni.ja"
# Collect every staged file under workdir (chat, migration, support-urls, prefs, …)
mapfile -t ZIP_ARGS < <(cd "$workdir" && find . -type f | sed 's|^\./||' | sort)
(
  cd "$workdir"
  zip -u -q "$OMNI" "${ZIP_ARGS[@]}"
)

echo "==> Install → $INSTALL_DIR"
mkdir -p "$INSTALL_DIR/app"
# Prefer rsync of runtime bits; keep existing Gecko libs
cp -a "$ROOT/openbentt" "$INSTALL_DIR/openbentt"
cp -a "$INI" "$INSTALL_DIR/app/application.ini"
cp -a "$OMNI" "$INSTALL_DIR/app/omni.ja"
if [[ -f "$ROOT/libopenbentt_native.so" ]]; then
  cp -a "$ROOT/libopenbentt_native.so" "$INSTALL_DIR/libopenbentt_native.so"
fi
chmod +x "$INSTALL_DIR/openbentt"

# Launcher symlink
mkdir -p "$HOME/.local/bin"
cat > "$HOME/.local/bin/openbentt" <<EOF
#!/usr/bin/env bash
exec "$INSTALL_DIR/openbentt" "\$@"
EOF
chmod +x "$HOME/.local/bin/openbentt"

echo "==> Clear startup caches"
rm -rf "$HOME/.openbentt"/*/startupCache "$HOME/.openbentt/startupCache" 2>/dev/null || true
find "$HOME" -maxdepth 4 -type d -name startupCache 2>/dev/null | while read -r d; do
  case "$d" in
    *Openbentt*|*openbentt*|*Zotero*|*zotero*) rm -rf "$d" ;;
  esac
done

echo "==> Verify"
unzip -t "$INSTALL_DIR/app/omni.ja" >/dev/null
grep -E '^(Version|BuildID)=' "$INSTALL_DIR/app/application.ini"
unzip -p "$INSTALL_DIR/app/omni.ja" resource/config.mjs | grep -E 'API_URL|CLIENT_NAME' | head -5
unzip -p "$INSTALL_DIR/app/omni.ja" chrome/content/zotero/xpcom/sync/syncLocal.js | grep -c 'backupAndMigrate' >/dev/null \
  && echo "Backup+Migrate: present" || echo "Backup+Migrate: MISSING" >&2
echo "Installed Openbentt $VERSION ($BUILD_ID) → $INSTALL_DIR"
echo "Restart the app (fully quit first) to load the new build."
