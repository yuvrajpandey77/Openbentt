#!/usr/bin/env bash
# Build a slim Openbentt runtime tarball (no git/target/desktop/test-data/backups).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

cargo build -p openbentt-native --release
cp -f target/release/libopenbentt_native.so "$ROOT/libopenbentt_native.so"
SIZE=$(stat -c%s libopenbentt_native.so)
if [ "$SIZE" -gt 1572864 ]; then
  echo "ERROR: libopenbentt_native.so is ${SIZE} bytes (>1.5MB budget)" >&2
  exit 1
fi

STAGING=$(mktemp -d)
NAME="openbentt-linux-x86_64-slim"
DEST="$STAGING/$NAME"
mkdir -p "$DEST"

# Runtime essentials only
rsync -a --delete \
  --exclude 'target' \
  --exclude '.git' \
  --exclude 'desktop' \
  --exclude 'crates' \
  --exclude 'test-data' \
  --exclude 'profile' \
  --exclude 'docs' \
  --exclude 'chrome-src' \
  --exclude 'agent-tools' \
  --exclude 'agent-transcripts' \
  --exclude '*.bak' \
  --exclude '*.bak-*' \
  --exclude 'app/omni.ja.bak*' \
  --exclude 'Cargo.toml' \
  --exclude 'Cargo.lock' \
  --exclude 'node_modules' \
  "$ROOT/" "$DEST/" 2>/dev/null || true

# Explicit copy of known runtime pieces (safer than full rsync of monorepo)
rm -rf "$DEST"
mkdir -p "$DEST"
cp -a \
  openbentt run-openbentt.sh zotero-bin omni.ja \
  libxul.so lib*.so dependentlibs.list \
  application.ini 2>/dev/null || true
# Prefer tree layout matching current app
mkdir -p "$DEST"
for p in \
  openbentt run-openbentt.sh openbentt.desktop set_launcher_icon \
  zotero-bin omni.ja updater.ini updater \
  LICENSE NOTICE \
  app icons fonts gmp-clearkey integration distribution \
  libopenbentt_native.so \
  libxul.so libgkcodecs.so libmozavcodec.so libmozavutil.so \
  libmozsqlite3.so libmozinference.so libnss3.so libnssutil3.so libsmime3.so \
  libssl3.so libsoftokn3.so libfreeblpriv3.so libnspr4.so \
  libmozsandbox.so libplc4.so libplds4.so liblgpllibs.so \
  libmozgtk.so libmozwayland.so libipcclientcerts.so \
  dependentlibs.list platform.ini precomplete \
  ; do
  if [ -e "$ROOT/$p" ]; then
    cp -a "$ROOT/$p" "$DEST/"
  fi
done
# Optional large ML runtime — include only if present (reader may need it)
if [ -e "$ROOT/libonnxruntime.so" ]; then
  cp -a "$ROOT/libonnxruntime.so" "$DEST/"
fi

mkdir -p "$ROOT/dist"
OUT="$ROOT/dist/${NAME}.tar.zst"
tar -C "$STAGING" -I 'zstd -T0 -19' -cf "$OUT" "$NAME"
rm -rf "$STAGING"

echo "Wrote $OUT"
du -h "$OUT" libopenbentt_native.so
ls -lh "$OUT"
