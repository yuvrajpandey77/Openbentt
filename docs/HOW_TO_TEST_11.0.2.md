# How to test Openbentt 11.0.2

This is the check you run before treating the release as finished. Windows and macOS builds are not in this release. Linux is.

## Desktop

1. Quit Openbentt completely.
2. Start it again. Help → About must show **11.0.2**.
3. Open Chat. The provider chip must say **Detecting agents…** and Send must stay disabled until that text changes.
4. After detection, pick a local agent that is installed (Ollama, OpenCode, Claude, or Codex) and send one short message. Confirm a reply appears.
5. Open Help → Support, or any help link. It must open an Openbentt page, not zotero.org.

## Sync

1. Sign in from the desktop Sync / Account screen.
2. Sync once.
3. Open https://openbentt.cogerphere.com/account and the library view.
4. A signed-in library with an API key shows **Sync on** and a last-sync time. While a sync is running the badge is busy. A failure shows the error. An account with sync off shows **Sync off**.

The live site shows this only after the portal deploy of `main` finishes. Until then, the badge exists in the repo and not yet on the public site.

## Connector

1. Download `openbentt-connector-11.0.3.zip` from the download page, or from the GitHub release `desktop-v11.0.2`.
2. Unzip it. In Brave, Chrome, or Edge open the extensions page, turn on Developer mode, and choose **Load unpacked**.
3. Restart the browser after this install. Brave on this machine also loads the extension from `~/.config/chromium-flags.conf` on the next launch.
4. With Openbentt running, open any normal web page. Click the Openbentt button. Choose a collection, add a tag, and save.
5. The item must appear in that collection in the desktop library.
6. Quit Openbentt. The button should say the desktop app is not running. Connect the account from https://openbentt.cogerphere.com/account?connector=1 while signed in, then save again. That item is stored on the account and arrives on the desktop at the next sync.

## What is not part of this test

- Windows and macOS installs. Those binaries were not built.
- Chrome Web Store listing. The connector is a zip you load unpacked.
- A signed “all clear” news post. That waits until these checks pass.
