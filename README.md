# Openbentt

**Research library · Sync · Local AI chat · Account portal**

Openbentt is an independent research workspace: a production **Desktop** client for your library and Sync, plus a web **portal** for account, security, and browsing synced metadata. Optional Sync stores library metadata in Openbentt’s secured cloud database; PDFs and attachments stay on your machine unless you enable separate file options later.

| | |
|--|--|
| **Desktop** | [Openbentt Desktop 11.0.6](https://github.com/yuvrajpandey77/Openbentt/releases/tag/desktop-v11.0.6) |
| **Portal** | [openbentt.cogerphere.com](https://openbentt.cogerphere.com) |
| **Download page** | [openbentt.cogerphere.com/download](https://openbentt.cogerphere.com/download) |
| **Support** | [support@cogerphere.com](mailto:support@cogerphere.com) · [cogerphere.com/contact](https://cogerphere.com/contact) · [/support](https://openbentt.cogerphere.com/support) |

Openbentt is **not affiliated with** any third-party citation brand. Desktop is AGPLv3 (`desktop/NOTICE` retains required legal attributions). Portal / API code in this monorepo is MIT unless a subdirectory says otherwise.

---

## Table of contents

1. [Download & install](#download--install)
2. [Desktop features](#desktop-features)
3. [Chat & local AI](#chat--local-ai)
4. [Sync](#sync)
5. [Web portal](#web-portal)
6. [Security & account controls](#security--account-controls)
7. [Architecture & tech](#architecture--tech)
8. [Rust native layer](#rust-native-layer)
9. [Repository layout](#repository-layout)
10. [Developers](#developers)
11. [Support & legal](#support--legal)

---

## Download & install

**Current production client:** Openbentt Desktop **11.0.6** · Linux x86_64 · Windows x86_64 · macOS

| Asset | Approx. size |
|-------|----------------|
| `Openbentt-11.0.6-linux-x86_64.tar.zst` | ~132 MB download |
| `Openbentt-11.0.6-windows-x86_64.zip` | ~183 MB download |
| `Openbentt-11.0.6-macos.zip` | ~246 MB download |
| Installed tree (Linux) | ~370 MB on disk |

```bash
# Linux — from the GitHub release asset
tar -I zstd -xf Openbentt-11.0.6-linux-x86_64.tar.zst
./Openbentt/openbentt

# Optional fixed install path
rsync -a Openbentt/ ~/.local/opt/OpenbenttV1/
```

Release: [`desktop-v11.0.6`](https://github.com/yuvrajpandey77/Openbentt/releases/tag/desktop-v11.0.6)  
Browser connector: `public/openbentt-connector-11.0.6.zip` (also on the site at `/openbentt-connector-11.0.6.zip`).  
Source for the client: [`desktop/`](./desktop/) (binaries ship on Releases, not in git).

---

## Desktop features

Openbentt Desktop is a full research-library client (Gecko shell) with Openbentt branding, Sync to Openbentt servers, and Openbentt Chat.

### Library & research workflow

- **Collections & items** — organize papers, books, notes, and attachments
- **PDF reader** — read and annotate in the desktop app
- **Notes & tags** — metadata stays with your library
- **Cite / export** — bibliography workflows from the desktop client
- **Search** — find items across your local library
- **Connector-compatible workflows** — save from the browser into your local library (as supported by the desktop stack)
- **Word / LibreOffice integration** — cite while you write (as supported by the desktop stack)

### Openbentt-specific desktop options

- **Preferences → Sync / Account** — sign in to Openbentt Sync (`openbentt.cogerphere.com`)
- **Account mismatch → Backup + Migrate** — keep the local library, reassign Sync to the signed-in account, upload metadata; local files are not wiped by that path
- **Help / connection errors** — open Openbentt Support pages (not third-party product docs)
- **Updates** — update channel configured for Openbentt (`application.ini` `[AppUpdate]`)
- **About** — version, BuildID, and native module info for bug reports

### What stays local

- PDF/attachment **files** live in your Openbentt data directory on this computer
- Chat / local AI (see below) talks to tools on your machine; library content is not uploaded unless you explicitly attach context for a cloud agent later

---

## Chat & local AI

Desktop **Tools → Chat** (toolbar entry) opens Openbentt Chat — a dark, branded pane for talking to local and CLI-backed models **without** shipping an Electron sidecar.

### Providers & runtimes (desktop Chat)

| Provider / agent | Role |
|------------------|------|
| **Ollama** | Local models via `127.0.0.1:11434` (`/api/tags`, `/api/chat`) — primary local path |
| **OpenCode** | PATH / known install locations; model list; standalone model selection (no silent OpenRouter fallthrough) |
| **Claude Code (`claude`)** | Detected on PATH / common install dirs when present |
| **Codex / Gemini CLIs** | Detected when installed (phased / as available on PATH) |
| **Other local bins** | Agent detect list includes common research CLIs as they land |

### Chat UX options

- Message thread + composer
- **Model / provider picker**
- Ollama status when the local server is up (graceful “start `ollama serve`” when not)
- **Optional library context** — selected items / folder names & counts can be attached; filesystem paths are not leaked; metadata is not sent unless you choose context
- Thread persistence in profile (small JSON)
- Security posture: library files/metadata stay on-device unless the user explicitly opts into a cloud-backed agent path later

### Roadmap (documented in `desktop/docs/`)

- Stronger agent approvals / spawn via in-process Rust
- Multi-step research agents with traces
- Light projects hub linked to collections

---

## Sync

Openbentt Sync is optional and account-scoped.

| Synced to Openbentt cloud | Stays on your computer |
|---------------------------|-------------------------|
| Titles, creators, collections, notes, tags, versions | PDFs / attachment **files** (file hosting stubbed for Sync protocol compatibility; metadata sync works) |
| Library structure for the portal browser | Local data directory, reader state |

- Transport: HTTPS to `openbentt.cogerphere.com`
- API: Zotero-compatible Sync protocol for the desktop client (Openbentt-hosted)
- Soft storage guidance: large libraries are rate-limited / capped on the server for abuse protection (see portal API)
- **Backup + Migrate** when the local DB was last synced under a different account

Portal **Library** browses synced **metadata** after a successful desktop Sync.

---

## Web portal

**https://openbentt.cogerphere.com**

| Area | What you get |
|------|----------------|
| **Marketing** | Long-form home, download, news, support |
| **Auth** | Sign up, log in, forgot / reset password |
| **Account** | Overview, Sync & data explanation, settings |
| **Library** | Three-pane metadata browser (collections · items · detail), search, loading skeleton |
| **Security** | Change password, log out all sessions/devices (revokes API keys), clear synced library, delete account |
| **Download** | Linux Sync desktop archive + checksum |
| **Support / KB** | Connection error, SSL, sync, preferences help |
| **Legal** | [/privacy](https://openbentt.cogerphere.com/privacy), [/terms](https://openbentt.cogerphere.com/terms) |

Footer and Support CTAs route issues to **support@cogerphere.com** or the **cogerphere.com/contact** form.

---

## Security & account controls

- Session cookie for the portal; desktop uses API keys issued through Sync login sessions
- Password change re-issues session and revokes other web sessions + API keys
- **Log out everywhere** — clears web sessions and desktop API keys
- **Clear synced library** — removes cloud metadata for the account (local desktop files untouched)
- **Delete account** — password-confirmed account removal
- Rate limits on auth, library, and Sync endpoints (per IP / per user windows; in-process on the edge)
- Privacy & Terms describe Neon / Vercel hosting and optional analytics only where implemented

---

## Architecture & tech

```
┌──────────────────────────────────────────────────────────┐
│  Openbentt Desktop (Gecko)                               │
│  Library UI · Reader · Cite · Chat · Sync client         │
│       │                                                  │
│       ├─ chrome patches (Openbentt branding, Sync, Chat) │
│       └─ libopenbentt_native.so  (Rust FFI, in-process)  │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTPS  /api/zotero/*  + auth
┌───────────────────────────▼──────────────────────────────┐
│  openbentt.cogerphere.com (this monorepo)                │
│  Portal (React) · Auth · Library browser · Support       │
│  Sync API (Zotero-compatible) · Neon Postgres            │
│  Deployed on Vercel                                      │
└──────────────────────────────────────────────────────────┘
```

| Layer | Stack |
|-------|--------|
| Desktop UI | Mozilla Gecko + Openbentt chrome (`desktop/chrome-src`) |
| Desktop native | Rust `cdylib` → `libopenbentt_native.so` |
| Portal | React / Vite |
| API | Node handlers (`server/` → `api/`) |
| Data | Neon (Lakebase) Postgres — portal users, sessions, synced objects |
| Hosting | Vercel |

Legacy **Electron** lab code may still exist on disk for reference; it is **not** the production Desktop download path.

---

## Rust native layer

Openbentt uses an **in-process** Rust library (same process as Desktop — no localhost “sidecar” on the hot path):

| Crate | Role |
|-------|------|
| `openbentt-native` | FFI: version, SHA-256 / MD5 file & bytes hashing, path-under-root helpers, micro-bench hooks → `libopenbentt_native.so` |
| `openbentt-core` | Shared domain types |
| `openbentt-db` | Read-oriented SQLite helpers (starter) |
| `openbentt-js` | QuickJS translator-host scaffolding (stub / evolving) |

**Design goal (docs):** accelerate cite / fulltext / storage hashing with batch FFI calls while keeping the full Gecko library UI.  
**Today:** the shipping native surface is primarily **integrity / hashing helpers** loaded from JS (`openbenttNative.js`). Broader hot-path routing (citeproc, search) is planned — do not treat Rust as a full rewrite of the desktop core yet.

---

## Repository layout

| Path | Role |
|------|------|
| [`desktop/`](./desktop/) | Production Sync Desktop source (AGPLv3) |
| [`desktop/chrome-src/`](./desktop/chrome-src/) | Chat, Sync, native loader, patches (migrate, support URLs, …) |
| [`desktop/crates/`](./desktop/crates/) | Rust workspace |
| [`desktop/docs/`](./desktop/docs/) | Architecture, AI chat plan, perf / legal notes |
| [`desktop/scripts/`](./desktop/scripts/) | `build-install-local.sh`, `pack-release.sh` |
| `src/` | Portal + marketing React app |
| `server/` · `api/` | Auth, Sync gateway, Vercel routes |
| `electron/` | Legacy (ignored for production Desktop shipping) |

---

## Developers

### Portal (this repo)

```bash
npm install
npm run dev          # local portal + API middleware as configured
```

Env: see `.env.example` (never commit secrets). Production deploys from `main` to Vercel.

### Desktop

```bash
cd desktop
./scripts/build-install-local.sh   # patch omni.ja → ~/.local/opt/OpenbenttV1
./scripts/pack-release.sh          # → desktop/dist/*.tar.zst (gitignored)
```

Upload packs with `gh release upload` (see [`desktop/README.md`](./desktop/README.md)).

### Sync API (high level)

- Auth: `/api/auth/*` (signup, login, me, password, library, account)
- Desktop Sync: `/api/zotero/users/{id}/…` (items, collections, versions, file/fulltext stubs for protocol compatibility)
- Key sessions: `/api/zotero/keys/sessions` for desktop login pairing

---

## Support & legal

- **Email:** [support@cogerphere.com](mailto:support@cogerphere.com)
- **Contact form:** [https://cogerphere.com/contact](https://cogerphere.com/contact)
- **Help center:** [https://openbentt.cogerphere.com/support](https://openbentt.cogerphere.com/support)
- Bug reports: include **version + BuildID** from Desktop **Help → About**

| Doc | URL / path |
|-----|------------|
| Privacy | [openbentt.cogerphere.com/privacy](https://openbentt.cogerphere.com/privacy) |
| Terms | [openbentt.cogerphere.com/terms](https://openbentt.cogerphere.com/terms) |
| Desktop license | [`desktop/LICENSE`](./desktop/LICENSE) (AGPLv3) |
| Desktop notices | [`desktop/NOTICE`](./desktop/NOTICE) |
| Portal / monorepo license | [`LICENSE`](./LICENSE) (MIT + note that `desktop/` is AGPL) |

---

## By

Openbentt · [Cogerphere](https://cogerphere.com)
