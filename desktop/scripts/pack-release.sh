#!/usr/bin/env bash
# Pack ~/.local/opt/OpenbenttV1 (or OPENBENTT_INSTALL_DIR) into desktop/dist/*.tar.zst
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
INSTALL_DIR="${OPENBENTT_INSTALL_DIR:-$HOME/.local/opt/OpenbenttV1}"
VERSION="${OPENBENTT_VERSION:-11.0.1}"
OUT_DIR="$ROOT/dist"
ARCHIVE="$OUT_DIR/Openbentt-${VERSION}-linux-x86_64.tar.zst"

if [[ ! -x "$INSTALL_DIR/openbentt" && ! -f "$INSTALL_DIR/app/application.ini" ]]; then
  echo "Install missing at $INSTALL_DIR — run ./scripts/build-install-local.sh first" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

rsync -a \
  --exclude 'app/omni.ja.bak*' \
  --exclude 'omni.ja.bak*' \
  --exclude 'updates/' \
  "$INSTALL_DIR/" "$TMP/Openbentt/"

cp -a "$ROOT/LICENSE" "$ROOT/NOTICE" "$TMP/Openbentt/"
# Ensure About/source pointers stay product-correct
if [[ -f "$ROOT/app/application.ini" ]]; then
  cp -a "$ROOT/app/application.ini" "$TMP/Openbentt/app/application.ini"
fi

echo "==> Writing $ARCHIVE"
tar -C "$TMP" -I 'zstd -T0 -19' -cf "$ARCHIVE" Openbentt
sha256sum "$ARCHIVE" | tee "$ARCHIVE.sha256"
ls -lah "$ARCHIVE"
echo "Upload with: gh release upload <tag> '$ARCHIVE' '$ARCHIVE.sha256' --clobber"
