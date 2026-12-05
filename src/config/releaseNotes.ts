/**
 * Marketing release notes shown on /news and linked from the landing News strip.
 * Keep in sync with docs/releases/v*.md and CHANGELOG.md.
 */

export type ReleaseNoteSection = {
  heading: string;
  bullets: string[];
};

export type ReleaseNote = {
  version: string;
  date: string;
  title: string;
  summary: string;
  highlight?: string;
  sections: ReleaseNoteSection[];
  cta?: { label: string; to: string };
};

export const releaseNotes: ReleaseNote[] = [
  {
    version: "11.0.6",
    date: "Dec 6, 2026",
    title: "Openbentt Desktop 11.0.6 · Linux · Windows · macOS",
    summary:
      "Openbentt Desktop 11.0.6 ships for Linux x86_64, Windows x86_64, and macOS. The portal download page points at GitHub release desktop-v11.0.6, and the Openbentt Connector 11.0.6 zip is served from the site.",
    highlight:
      "Desktop v11.0.6 · tag desktop-v11.0.6 · Linux / Windows / macOS · Connector 11.0.6",
    sections: [
      {
        heading: "Desktop 11.0.6",
        bullets: [
          "Help → About shows version 11.0.6 on Linux, Windows, and macOS",
          "GitHub assets: Openbentt-11.0.6-linux-x86_64.tar.zst, -windows-x86_64.zip, -macos.zip (+ .tar.zst on the release)",
          "SHA-256 sidecar files on the release for verification",
        ],
      },
      {
        heading: "Portal and connector",
        bullets: [
          "Download page lists all three desktop platforms with GitHub direct links",
          "openbentt-connector-11.0.6.zip hosted at openbentt.cogerphere.com for Chrome, Edge, and Brave",
          "Account page connector download matches 11.0.6",
        ],
      },
    ],
    cta: { label: "Download 11.0.6", to: "/download" },
  },
  {
    version: "11.0.2",
    date: "Dec 3, 2026",
    title: "Openbentt Desktop 11.0.2 · Linux · connector · sync status",
    summary:
      "Linux x86_64 desktop 11.0.2 is the current download. Chat shows a loading state while local agents are detected. The portal shows sync status, stores attachment files up to 8 MB, and offers the browser connector.",
    highlight: "Desktop v11.0.2 · ~120 MB .tar.zst · tag desktop-v11.0.2 · Linux x86_64 only",
    sections: [
      {
        heading: "Desktop 11.0.2",
        bullets: [
          "Help → About shows version 11.0.2 on Linux x86_64",
          "Chat stays on Detecting agents until the first local scan finishes, then loads models in the background",
          "Sync does not open a connection to stream.zotero.org",
          "Windows and macOS builds are not in this release",
        ],
      },
      {
        heading: "Portal and connector",
        bullets: [
          "Account and library show Sync on, Sync off, or the sync error",
          "Attachment files up to 8 MB can sync; larger files stay on WebDAV",
          "Download page includes Openbentt Connector 11.0.5 for Chrome, Edge, and Brave",
          "Connector saves into the desktop app on 127.0.0.1 port 23119",
        ],
      },
    ],
    cta: { label: "Download 11.0.2", to: "/download" },
  },
  {
    version: "11.0.1",
    date: "Dec 3, 2026",
    title: "Openbentt Desktop · Sync · portal · Research that stays yours",
    summary:
      "Production Openbentt Desktop 11.0.1 for Linux is the Sync client: full library UI, Openbentt branding, Backup + Migrate, local Chat, and Sync to openbentt.cogerphere.com. The portal covers account security, library metadata, Support, Privacy/Terms, and download.",
    highlight:
      "Desktop v11.0.1 · ~114 MB .tar.zst · tag desktop-v11.0.1 · hero: “Research that stays yours.”",
    sections: [
      {
        heading: "Desktop 11.0.1",
        bullets: [
          "Openbentt-branded Sync desktop (Linux x86_64) — Help/About show version 11.0.1",
          "Sync to Openbentt’s secured cloud database; PDFs/attachments stay local",
          "Account mismatch → Backup + Migrate (keep local library; reassign Sync)",
          "Connection / sync help opens Openbentt Support (not third-party product docs)",
          "In-app Chat: Ollama and CLI agents (OpenCode, Claude, …) with local-first privacy",
          "Release asset: Openbentt-11.0.1-linux-x86_64.tar.zst on GitHub desktop-v11.0.1",
        ],
      },
      {
        heading: "Portal & Sync API",
        bullets: [
          "Account: change password, log out everywhere, clear synced library, delete account",
          "Web Library three-pane metadata browser + loading skeleton",
          "Privacy Policy and Terms of Service; Support KB (connection error, SSL, Sync)",
          "File/fulltext Sync stubs for protocol compatibility; metadata sync live",
        ],
      },
      {
        heading: "Site & branding",
        bullets: [
          "Landing hero: “Research that stays yours.” with sketch brush underline",
          "Openbentt logos / wordmarks; footer Support → support@cogerphere.com + contact form",
          "Download page points at Desktop 11.0.1 (not the legacy Electron AppImage story)",
        ],
      },
    ],
    cta: { label: "Download 11.0.1", to: "/download" },
  },
  {
    version: "2.6.4",
    date: "Nov 27, 2026",
    title: "Legacy Electron lab · overview landing (superseded)",
    summary:
      "Earlier Electron/AppImage line (v2.6.x). Production download is now Openbentt Desktop 11.0.6 — kept here for history.",
    highlight: "Historical only — prefer Desktop 11.0.6 for Sync",
    sections: [
      {
        heading: "Marketing (at the time)",
        bullets: [
          "Overview chrome: muted nav, white Download pill",
          "Hero mode tabs and Notebook screenshot",
        ],
      },
    ],
    cta: { label: "Download Desktop 11.0.6", to: "/download" },
  },
  {
    version: "2.6.3",
    date: "Nov 27, 2026",
    title: "Product landing · Notebook hero · real desktop surfaces",
    summary:
      "The site now sells what Openbentt actually ships: Notebook + live PDF, Paper Orchestra, Meridian, OpenCode agents, Model Arena, Research Labs, local GGUF, and Task Center — with a real compiled-paper Notebook screenshot in the hero.",
    highlight:
      "Eight named desktop surfaces on the landing; hero shows LaTeX editor beside compiled PDF",
    sections: [
      {
        heading: "Marketing",
        bullets: [
          "Capability map links to Notebook, Paper Orchestra, Meridian, OpenCode, Arena, Labs, GGUF, Task Center",
          "Product deep-dives replace generic principle / provider / explore filler",
          "Hero screenshot: dark Notebook with compiled research paper",
        ],
      },
      {
        heading: "App",
        bullets: ["Settings Appearance / theme toggle removed (dark-first)"],
      },
    ],
    cta: { label: "Download 2.6.3", to: "/download" },
  },
  {
    version: "2.6.2",
    date: "Nov 26, 2026",
    title: "Thinking while you wait · Paper logs across Chat · job cues",
    summary:
      "OpenCode no longer leaves a blank reply pane — Thinking and agent activity show immediately. Paper live engine logs survive navigating to Chat and back. Job strip shows brief done chips; real OpenCode errors surface in the bubble.",
    highlight:
      "Empty streaming assistants stay visible with Thinking / agent logs; Paper run console rehydrates from the desktop process",
    sections: [
      {
        heading: "Fixes",
        bullets: [
          "Chat wait pane shows Thinking / OpenCode activity instead of a blank bubble while Stop is active",
          "OpenCode failures show the real error and force-expand agent logs",
          "PaperOrchestra live logs + stage persist across /notebook → /chat → Paper",
          "TaskCenter paper chip keeps updating while Notebook is unmounted",
        ],
      },
      {
        heading: "Polish",
        bullets: [
          "Global job strip briefly shows completed jobs; TaskCenter toasts auto-dismiss",
          "Answer ready toast when a reply finishes while the window is in the background",
          "Packaged sql.js trimmed to the WASM runtime only",
        ],
      },
    ],
    cta: { label: "Download 2.6.2", to: "/download" },
  },
  {
    version: "2.6.1",
    date: "Nov 26, 2026",
    title: "OpenCode connection fix · model list · title bar chrome",
    summary:
      "Chat through OpenCode works again when another OpenCode service holds the default port; the model picker lists real OpenCode models (free first); Edit/View/Help stay visible above the sidebar.",
    highlight:
      "OpenCode ask/models use --standalone so a busy managed port no longer yields empty replies or a stuck “auto” model",
    sections: [
      {
        heading: "Fixes",
        bullets: [
          "agent:ask and model listing no longer fail silently when OpenCode’s managed port is in use",
          "Provider/auth budget errors surface as clear messages instead of “returned no answer”",
          "Default model prefers opencode/* free ids when the list loads",
          "Left/right sidebars start below the frameless title bar so Edit / View / Help are never covered",
        ],
      },
    ],
    cta: { label: "Download 2.6.1", to: "/download" },
  },
  {
    version: "2.6.0",
    date: "Nov 26, 2026",
    title: "Calmer chrome · center status pill · workspace history",
    summary:
      "Less clutter in chat and notebook: one status pill opens controls, the composer + menu stays lean, workspace picks show recent folders, and the empty chat greets you with a bigger Ready when you are.",
    highlight:
      "Center status pill for runtime / approvals — click to open Controls, Files, and Activity",
    sections: [
      {
        heading: "What’s new for you",
        bullets: [
          "Header and notebook chat decluttered: one intelligent center pill instead of Approvals / bug / sidebar icon clusters",
          "Composer + menu: attach and Tools only — Mode, Approvals, and runtime live in the right Controls card",
          "Set workspace shows recent folders under Browse; Browse is a high-contrast action",
          "Empty chat: larger “Ready when you are.” — logo removed from the composer welcome",
          "Gentleface icons for chrome and sidebar (line idle / solid when selected)",
          "Tools dialog trimmed to Research, Math, Debug, and Calculator",
        ],
      },
      {
        heading: "Stability",
        bullets: [
          "Local install launcher no longer overwrites the Electron binary via symlink",
          "Permission and question prompts stay in chat — nothing is auto-approved",
        ],
      },
    ],
    cta: { label: "Download 2.6.0", to: "/download" },
  },
  {
    version: "2.5.9",
    date: "Nov 26, 2026",
    title: "Unified desktop chrome · agent picker · clearer approvals",
    summary:
      "One dark surface from title bar to chat, window controls in the app, pick OpenCode or Claude from the composer, and approvals that stay visible when an agent needs you.",
    highlight:
      "Frameless Linux title bar with minimize / maximize / close on the same background as the rest of the workspace",
    sections: [
      {
        heading: "What’s new for you",
        bullets: [
          "Window looks like one piece: same background from the top strip through chat and sidebar",
          "Close, minimize, and maximize sit in the app header (Linux) — no separate system title color strip",
          "Composer runtime menu: choose OpenCode, Claude Code, Codex, and other local agents for chat work",
          "When an agent asks for permission or options, a sticky bar appears above the composer so you never miss it",
          "Voice capture and Paper Orchestra screens updated to the same card / border language as the rest of the app",
          "Projects hub and menus use a proper pointer cursor on actions",
        ],
      },
      {
        heading: "Stability",
        bullets: [
          "Fixed a white-screen crash on startup caused by an experimental UI package loading too early",
          "Permission and question prompts stay in chat — nothing is auto-approved",
        ],
      },
    ],
    cta: { label: "Download 2.5.9", to: "/download" },
  },
  {
    version: "2.5.3",
    date: "Nov 23, 2026",
    title: "Desktop UX overhaul · native window integration · chat experience",
    summary:
      "Comprehensive desktop experience upgrade with ChatGPT-style empty state, native title bar controls, unified design system, and performance optimizations. Local-first AI app with ChatGPT Desktop-level interaction discipline.",
    highlight:
      "New ChatGPT desktop-style empty chat with welcome state, suggested actions, and smooth first-message transition",
    sections: [
      {
        heading: "Highlights",
        bullets: [
          "ChatGPT desktop-style empty chat: 'Ready when you are.' heading, composer, and 4 suggested actions (Summarize, Analyze, Start project, Search library)",
          "First-message transition: welcome state fades out, composer repositions, messages reveal progressively",
          "Native window integration: platform-specific title bars (Windows hidden + overlay, macOS hiddenInset, Linux frameless/safe mode)",
          "Unified dark design system: consistent background (#171717), sidebar, header, composer (#353535), active (#303030), primary text (#F5F5F5), secondary (#999999)",
          "PermissionPill in header: one-click access to approve any OpenCode permission requests globally",
          "Notebook lag fix: restructured ResearchProjectContext initialization to avoid blocking UI during load",
          "New chat behavior: creates empty conversation with proper routing to ChatHome welcome state",
          "All prior fixes maintained: VoiceDock crash, duplicate mic, PDF display, device independence",
        ],
      },
      {
        heading: "PermissionPill — Global Approval Access",
        bullets: [
          "Persistent amber badge in header shows pending OpenCode permission requests",
          "Clickable to open approvals drawer with task/question details",
          "Debounced check (250ms) for performance — no flicker on every render",
          "Keyboard accessible (Enter/Space to open)",
          "Jumps to the active task drawer when a pending request is found",
        ],
      },
      {
        heading: "Notebook Performance Fix",
        bullets: [
          "Reduced initialization blocking: `setLoading(false)` now triggers after project loads, not after all async operations",
          "No more whole-app lag when opening Notebook — UI becomes interactive progressively",
          "Skeleton loading state allows browsing while project data fetches in background",
          "Fixed ResearchProjectContext useEffect to avoid blocking UI chain of initResearchDesktop → refreshProjects → listResearchProjects → loadActive",
        ],
      },
      {
        heading: "Design System & Appearance",
        bullets: [
          "APP_SHELL_BG: #1f1f1f → #171717 (matches dark palette throughout)",
          "Background: #171717 | Sidebar: #171717 | Header: #171717",
          "Elevated surface: #202020 | Composer: #353535 | Hover: #292929",
          "Active: #303030 | Primary text: #F5F5F5 | Secondary text: #999999",
          "Border: #303030 | All tokens consistent across light/dark modes",
        ],
      },
    ],
    cta: { label: "Download 2.5.3", to: "/download" },
  },
  {
    version: "2.5.0",
    date: "Nov 22, 2026",
    title: "Prism migration · multi-agent desktop · one-click import",
    summary:
      "Final Openbentt release focused on replacing OpenAI Prism before its shutdown, with ZIP/folder import, PATH-detected AI agents beyond OpenCode, stronger Settings updates, and Bombadil browser QA.",
    highlight: "Switch from OpenAI Prism before ~1 Jan — import your ZIP in one click.",
    sections: [
      {
        heading: "Highlights",
        bullets: [
          "One-click import from Overleaf / Prism ZIP, Codex/Cursor folders, or raw .tex / .bib (Zotero still available).",
          "Auto-detect OpenCode, Claude Code, Codex CLI, Cursor Agent, Aider, and Gemini CLI on PATH — prefer any agent in Settings → Agents.",
          "Desktop updates card on Settings: check → download → restart & install via electron-updater.",
          "Bombadil property-based browser QA in the release gate (caught a Settings Integrations crash before ship).",
          "Hybrid RAG and compile cascade hardening for large local corpora.",
        ],
      },
      {
        heading: "Migrating from OpenAI Prism",
        bullets: [
          "Export your Prism (or Overleaf) project as a ZIP, or copy the project folder.",
          "Open Openbentt → Projects → New → Import → ZIP or folder.",
          "Compile with the BusyTeX → local TeX → HTTP → text PDF cascade.",
          "Keep citations in .bib or connect Zotero under Notebook Tools.",
        ],
      },
    ],
    cta: { label: "Download 2.5.0", to: "/download" },
  },
  {
    version: "2.4.6",
    date: "Sep 2026",
    title: "Production hardening",
    summary: "Stability and packaging polish for desktop installers and auto-update metadata.",
    sections: [
      {
        heading: "Notes",
        bullets: [
          "Installer and download asset version alignment.",
          "Continued Linux GPU / Wayland safe-mode improvements from the 2.4.x line.",
        ],
      },
    ],
    cta: { label: "Download", to: "/download" },
  },
];

export const latestReleaseNote = releaseNotes[0];
