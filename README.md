# Openbentt

**Your research library, Sync, and account — on your terms.**

Openbentt is an independent research workspace: a production **Desktop** Sync client that keeps your files local, plus a web **portal** for account, library browsing, and security controls. Optional Sync stores library metadata in Openbentt’s secured cloud database; PDFs and attachments stay on your machine.

**Product:** [Openbentt Desktop 11.0.1](https://github.com/yuvrajpandey77/Openbentt/releases/tag/desktop-v11.0.1) (Linux) · **Portal:** [openbentt.cogerphere.com](https://openbentt.cogerphere.com)

---

## Download Desktop

Current production client: **Openbentt Desktop 11.0.1** for Linux x86_64.

| | |
|--|--|
| **Release** | [`desktop-v11.0.1`](https://github.com/yuvrajpandey77/Openbentt/releases/tag/desktop-v11.0.1) |
| **Archive** | `Openbentt-11.0.1-linux-x86_64.tar.zst` (~114 MB compressed) |
| **Portal download** | [openbentt.cogerphere.com/download](https://openbentt.cogerphere.com/download) |

```bash
tar -I zstd -xf Openbentt-11.0.1-linux-x86_64.tar.zst
./Openbentt/openbentt
```

Source for the desktop client lives under [`desktop/`](./desktop/) (AGPLv3). Runtime binaries and packs are published on GitHub Releases, not stored in git.

---

## Portal

Sign in at **[openbentt.cogerphere.com](https://openbentt.cogerphere.com)** to:

- Manage your **account** and Sync credentials
- Browse your **synced library metadata** from any browser
- Use **security** controls: change password, log out everywhere, clear cloud library, delete account
- Read **Privacy** and **Terms**, and reach **Support**

---

## Sync — what leaves your machine

Openbentt Sync is optional and designed for trust:

- **Synced:** titles, authors, collections, notes, tags, and related library metadata — stored in Openbentt’s secured cloud database over HTTPS, private to your account
- **Local:** PDFs, attachments, and other files remain with the desktop app

The portal browses synced metadata; it does not become a dump of your local file storage.

---

## Support

- Email: [support@cogerphere.com](mailto:support@cogerphere.com)
- Contact form: [cogerphere.com/contact](https://cogerphere.com/contact)
- In-product: Help and Support pages on the portal ([/support](https://openbentt.cogerphere.com/support))

When reporting Sync or desktop issues, include your Openbentt version and BuildID from **Help → About**.

---

## Privacy & licenses

- Privacy: [openbentt.cogerphere.com/privacy](https://openbentt.cogerphere.com/privacy)
- Terms: [openbentt.cogerphere.com/terms](https://openbentt.cogerphere.com/terms)

| Component | License |
|-----------|---------|
| **Openbentt Desktop** (`desktop/`) | [AGPLv3](./desktop/LICENSE) — see also [`desktop/NOTICE`](./desktop/NOTICE) for required attributions |
| **Portal, API, and other monorepo code** | [MIT](./LICENSE) unless a subdirectory states otherwise |

Openbentt is an independent product. Required AGPL copyright notices for included components are retained in `desktop/NOTICE`; they are legal attributions, not product branding.

---

## Repository layout

| Path | Role |
|------|------|
| [`desktop/`](./desktop/) | Production Sync desktop client (current download story) |
| Portal / web app (this repo) | Account, Sync library browser, marketing, Privacy/Terms, Support |
| Legacy Electron tree | Not the production download path (ignored / not shipped as Desktop) |

Maintainer notes for packing Desktop: see [`desktop/README.md`](./desktop/README.md).
