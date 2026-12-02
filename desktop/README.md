# Openbentt Desktop

Production desktop client for Openbentt Sync, library management, and local research workflows.

**Product:** Openbentt (not affiliated with any third-party citation brand)  
**License:** GNU Affero General Public License v3 — see `LICENSE` and `NOTICE`  
**Current package:** `11.0.1` (Linux x86_64)

## Download (users)

Compressed builds are published on GitHub Releases (not stored in git):

- Asset: `Openbentt-11.0.1-linux-x86_64.tar.zst` (~120 MB download)
- Portal: https://openbentt.cogerphere.com/download
- Support / bugs: https://openbentt.cogerphere.com/support · support@cogerphere.com

## Install from the archive

```bash
tar -I zstd -xf Openbentt-11.0.1-linux-x86_64.tar.zst
./Openbentt/openbentt
# or install to a fixed path:
# rsync -a Openbentt/ ~/.local/opt/OpenbenttV1/
```

## Develop / pack (maintainers)

```bash
# Patch chrome + install locally
./scripts/build-install-local.sh

# Build the compressed release artifact into desktop/dist/
./scripts/pack-release.sh
```

Runtime binaries (`omni.ja`, Gecko `.so` files, `dist/*.tar.zst`) are **gitignored**. Ship them via `gh release upload`.

## Updates & bug reports

- In-app: Help → sync/connection errors open Openbentt Support.
- Report a bug: https://openbentt.cogerphere.com/support (or email support@cogerphere.com with your Openbentt version / BuildID from Help → About).
- Update channel URL is configured in `app/application.ini` (`[AppUpdate]`).
