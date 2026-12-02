import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Bot,
  FileStack,
  GitCompare,
  HardDrive,
  Library,
  Sparkles,
  Workflow,
} from "lucide-react";

export type NewsItem = {
  title: string;
  date: string;
  href?: string;
  to?: string;
};

export type ShowcaseBlock = {
  id: string;
  title: string;
  paragraphs: string[];
  primaryCta: { label: string; to: string };
  secondaryCta?: { label: string; to: string };
  icon: LucideIcon;
  reverse?: boolean;
};

export type PunchStat = {
  headline: string;
  subline: string;
};

export type HeroPrinciple = {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

/** Real desktop captures. Local has no separate GGUF shot, so it reuses the chat screen. */
export const productShots = {
  notebook: {
    src: "/marketing/notebook-editor.png",
    alt: "Openbentt Notebook — main.tex beside the compiled Attention Is All You Need PDF",
    width: 1024,
    height: 544,
  },
  paper: {
    src: "/marketing/paper-orchestra.png",
    alt: "Paper Orchestra for Research_Front — Outline through PDF stages and the live engine log",
    width: 1024,
    height: 539,
  },
  chat: {
    src: "/marketing/agents-chat.png",
    alt: "Openbentt chat with OpenCode — Ready when you are, Research_Front project, local only",
    width: 1024,
    height: 538,
  },
  projects: {
    src: "/marketing/projects.png",
    alt: "Openbentt projects — LaTeX templates and the project library",
    width: 1024,
    height: 541,
  },
  chatWide: {
    src: "/marketing/chat-composer.png",
    alt: "Openbentt chat composer — Ready when you are",
    width: 1024,
    height: 539,
  },
} as const;

export const appCardHero = productShots.notebook;

export const launchHero = appCardHero;

/** Overview hero — punchy like a research-assistant tagline, Openbentt product truth */
export const hero = {
  brand: "Openbentt",
  headlineBefore: "Your research library, Sync, and local AI — ",
  headlineEmphasis: "all in Openbentt",
  headlineAfter: ".",
  /** Hand-style subhead under the Caveat hero title */
  subhead: "Collect and organize on your machine. Optional Sync keeps metadata in a secured cloud — ",
  subheadEmphasis: "files stay local.",
  platforms: "Desktop for Linux · Portal on the web",
  terminalLine: "> openbentt · library · sync · chat",
  primaryCta: { label: "Download Openbentt", to: "/download" },
  secondaryCta: { label: "Open portal", to: "/login" },
};

/** Long-form “Meet Openbentt” blocks — product-depth sections */
export type MeetFeature = {
  id: string;
  title: string;
  body: string;
  cta?: { label: string; to: string };
  shot?: { src: string; alt: string; width: number; height: number };
  reverse?: boolean;
};

export const meetIntro = {
  title: "Meet Openbentt.",
  lead: "A full research library on your desktop, optional Sync to Openbentt’s secured database, local AI chat, and a web portal for your account — without giving up control of your files.",
} as const;

export const meetFeatures: MeetFeature[] = [
  {
    id: "write",
    title: "Write papers in one place.",
    body: "Notebook keeps main.tex beside a live PDF. Use BusyTeX in the browser path, or tectonic and pdflatex on desktop. Meridian prompts apply straight into source — abstracts, outlines, captions, and citation hygiene with your chat model.",
    shot: productShots.notebook,
    cta: { label: "Download for Notebook", to: "/download" },
  },
  {
    id: "paper",
    title: "Run the full paper workflow.",
    body: "Paper Orchestra stages materials, drafts, and artifacts end to end, then lands results in Notebook. Engine logs survive when you leave for Chat and come back — so long runs stay inspectable.",
    shot: productShots.paper,
    reverse: true,
    cta: { label: "Download for Paper", to: "/download" },
  },
  {
    id: "agents",
    title: "Hand work to local agents.",
    body: "OpenCode runs beside Chat with approvals and an activity terminal. Openbentt auto-detects Claude, Codex, Cursor, Aider, and Gemini. Model Arena compares two to four models on one prompt with latency and tokens per second.",
    shot: productShots.chat,
    cta: { label: "Get desktop agents", to: "/download" },
  },
  {
    id: "local",
    title: "Keep research on your machine.",
    body: "Research Labs hold PDFs, BibTeX, and library connections on disk with local theme synthesis — not a hosted paper dump. Pull Hugging Face GGUF quants and chat through bundled llama-server without installing llama.cpp yourself.",
    shot: productShots.projects,
    reverse: true,
    cta: { label: "Install desktop", to: "/download" },
  },
  {
    id: "sync",
    title: "Stay in sync when you want.",
    body: "Optional Openbentt Sync stores library metadata — titles, authors, collections, notes, and tags — in Openbentt’s secured cloud database over HTTPS. Data stays private to your account. PDFs and attachments remain with the desktop app; the web portal browses synced metadata.",
    cta: { label: "Create an account", to: "/signup" },
  },
  {
    id: "portal",
    title: "Desktop app and web portal.",
    body: "The full lab lives in the desktop app on Windows, Linux, and macOS — Notebook, Paper Orchestra, agents, Arena, Labs, and offline GGUF. Sign in on the web portal to manage your account, link desktop Sync, and browse library metadata from any browser.",
    cta: { label: "Open the portal", to: "/login" },
    reverse: true,
  },
  {
    id: "local-first",
    title: "Local-first by design.",
    body: "Openbentt is free and open source. Chat history, compiles, and weights stay on your machine. Provider tokens use OS-backed secrets. Sync is optional — you stay in control of your own data.",
    cta: { label: "Read the latest news", to: "/news" },
  },
];

export const downloadStrip = {
  title: "Download Openbentt",
  body: "Free and open source. Desktop for Linux today; portal on the web. Optional email for release notes — you can always skip.",
  primaryCta: { label: "Download Openbentt", to: "/download" },
  secondaryCta: { label: "Open portal", to: "/login" },
} as const;

export const syncCallout = {
  title: "Sync & storage",
  body: "Openbentt Sync uploads library metadata to Openbentt’s secured database. File storage stays local on desktop; the portal reads metadata only.",
  links: [
    { label: "Help & Sync", to: "/support" },
    { label: "Account", to: "/account" },
  ],
} as const;

export type OverviewMode = {
  id: string;
  tab: string;
  title: string;
  blurb: string;
  body: string;
  visual: string;
  shot: string;
  shotAlt: string;
  cta: { label: string; to: string };
};

/** Mode switcher — mirrors ChatGPT chat / work / code */
export const overviewModes: OverviewMode[] = [
  {
    id: "write",
    tab: "write",
    title: "Notebook",
    blurb: "For LaTeX, live PDF, and Meridian writing.",
    body: "Edit main.tex beside a compiled preview. BusyTeX or desktop tectonic/pdflatex. Meridian prompts apply straight into source. Import Prism/Overleaf ZIPs in one click.",
    visual: "notebook",
    shot: productShots.notebook.src,
    shotAlt: productShots.notebook.alt,
    cta: { label: "Download for Notebook", to: "/download" },
  },
  {
    id: "paper",
    tab: "paper",
    title: "Paper Orchestra",
    blurb: "For multi-stage research papers end to end.",
    body: "Run a staged paper graph — materials, drafts, artifacts — then land results in Notebook. Engine logs survive when you leave for Chat and come back.",
    visual: "research",
    shot: productShots.paper.src,
    shotAlt: productShots.paper.alt,
    cta: { label: "Download for Paper", to: "/download" },
  },
  {
    id: "agents",
    tab: "agents",
    title: "Agents",
    blurb: "For OpenCode, multi-CLI agents, and Model Arena.",
    body: "Hand work to OpenCode with approvals and an activity terminal. Auto-detect Claude, Codex, Cursor, Aider, Gemini. Compare 2–4 models on one prompt with latency and tokens/s.",
    visual: "model-arena",
    shot: productShots.chat.src,
    shotAlt: productShots.chat.alt,
    cta: { label: "Get desktop agents", to: "/download" },
  },
  {
    id: "local",
    tab: "local",
    title: "Local",
    blurb: "For GGUF, Research Labs, and on-disk libraries.",
    body: "Pull Hugging Face quants and chat through bundled llama-server. Labs keep PDFs, Zotero, BibTeX, and local theme synthesis on your machine — not a hosted RAG SaaS.",
    visual: "desktop-gguf",
    shot: productShots.chat.src,
    shotAlt: productShots.chat.alt,
    cta: { label: "Install desktop", to: "/download" },
  },
];

export type UseCase = {
  id: string;
  label: string;
  title: string;
  detail: string;
  proof: string;
};

export const overviewUseCases: UseCase[] = [
  {
    id: "latex",
    label: "Notebook",
    title: "LaTeX & PDF",
    detail: "main.tex beside the compiled PDF.",
    proof: "BusyTeX in the browser, or tectonic and pdflatex on the desktop.",
  },
  {
    id: "papers",
    label: "Paper Orchestra",
    title: "Paper writing",
    detail: "Outline, literature, sections, refine, PDF.",
    proof: "The staged run lands in Notebook. Logs stay when you leave for Chat.",
  },
  {
    id: "compare",
    label: "Model Arena",
    title: "Model compare",
    detail: "Two to four models, one prompt.",
    proof: "Tiled streams with latency and tokens per second.",
  },
  {
    id: "agents",
    label: "OpenCode",
    title: "Local agents",
    detail: "Approvals and an activity terminal beside Chat.",
    proof: "Detects Claude, Codex, Cursor, Aider, and Gemini.",
  },
  {
    id: "offline",
    label: "On this machine",
    title: "Offline GGUF",
    detail: "Hugging Face quants through bundled llama-server.",
    proof: "No separate llama.cpp install.",
  },
  {
    id: "labs",
    label: "Research Labs",
    title: "Research library",
    detail: "PDFs, BibTeX, and library connections on disk.",
    proof: "Local theme synthesis. Not a hosted paper dump.",
  },
  {
    id: "sync",
    label: "Openbentt Sync",
    title: "Sync metadata",
    detail: "Library metadata in Openbentt’s secured database.",
    proof: "Desktop Sync + web portal. Files stay local.",
  },
];

export type ProductCapability = {
  id: string;
  name: string;
  route: string;
  line: string;
  detail: string;
  icon: LucideIcon;
};

/** Marketing deep-links go to /download — app-shell routes are desktop-only. */
export const productCapabilities: ProductCapability[] = [
  {
    id: "notebook",
    name: "Notebook",
    route: "/download",
    line: "LaTeX ↔ live PDF in one split",
    detail: "BusyTeX WASM or desktop tectonic/pdflatex. Apply AI into main.tex.",
    icon: BookOpen,
  },
  {
    id: "paper",
    name: "Paper Orchestra",
    route: "/download",
    line: "Multi-stage paper pipeline",
    detail: "Materials → staged graph → artifacts into Notebook. Logs survive Chat.",
    icon: Workflow,
  },
  {
    id: "meridian",
    name: "Meridian 0.1",
    route: "/download",
    line: "Writing prompts that land in source",
    detail: "Abstracts, outlines, captions, \\cite{} hygiene — your chat model.",
    icon: Sparkles,
  },
  {
    id: "opencode",
    name: "OpenCode + agents",
    route: "/download",
    line: "Local agents with approvals",
    detail: "Detect OpenCode, Claude, Codex, Cursor, Aider, Gemini. Activity terminal.",
    icon: Bot,
  },
  {
    id: "arena",
    name: "Model Arena",
    route: "/download",
    line: "2–4 models, one prompt",
    detail: "Tiled streams with latency and tokens/s. Cloud + local side by side.",
    icon: GitCompare,
  },
  {
    id: "labs",
    name: "Research Labs",
    route: "/download",
    line: "PDFs, BibTeX, Zotero, themes",
    detail: "Local TF-IDF synthesis and hybrid retrieval — no cloud paper dump.",
    icon: Library,
  },
  {
    id: "gguf",
    name: "Local GGUF",
    route: "/download",
    line: "HF quants + bundled llama-server",
    detail: "Offline chat without installing llama.cpp yourself.",
    icon: HardDrive,
  },
  {
    id: "tasks",
    name: "Task Center",
    route: "/download",
    line: "Compile, paper, agent jobs",
    detail: "Global job strip, Thinking-on-wait, Answer ready when you’re elsewhere.",
    icon: FileStack,
  },
];

export type ProductStory = {
  id: string;
  kicker: string;
  title: string;
  body: string[];
  proof: string[];
  visual: string;
  cta: { label: string; to: string };
  reverse?: boolean;
};

export const productStories: ProductStory[] = overviewModes.map((m, i) => ({
  id: m.id,
  kicker: m.tab,
  title: `${m.title}: ${m.blurb}`,
  body: [m.body],
  proof: [],
  visual: m.visual,
  cta: m.cta,
  reverse: i % 2 === 1,
}));

export const localBoundary = {
  eyebrow: "Local by design",
  title: "Prompts, papers, and weights stay on your machine.",
  body: "No account wall for the desktop lab. Optional Sync stores library metadata only in Openbentt’s secured database.",
  lines: [
    "chat history on disk",
    "GGUF via bundled llama-server",
    "Notebook compile without shipping source",
    "OS-backed secrets for provider tokens",
    "Sync: metadata in Openbentt’s secured DB",
  ],
} as const;

export const workspaceStages = overviewModes.map((m, i) => ({
  id: m.id,
  kicker: `${String(i + 1).padStart(2, "0")} · ${m.tab}`,
  title: m.title,
  lead: m.blurb,
  bullets: [m.body],
  visual: m.visual,
  cta: m.cta,
}));

export const heroPrinciples: HeroPrinciple[] = productCapabilities.slice(0, 5).map((c) => ({
  title: c.name,
  description: c.line,
  icon: c.icon,
  iconClassName: "bg-primary/10 text-primary",
}));

export const meridianAnnouncement = {
  eyebrow: "v2.6.4",
  title: "Overview landing · ChatGPT-style dark minimal desktop lab",
  href: "/news",
} as const;

export const latestNews: NewsItem[] = [
  {
    title: "v2.6.4: ChatGPT-overview landing — dark minimal write/paper/agents/local",
    date: "Nov 27, 2026",
    to: "/news",
  },
  {
    title: "v2.6.3: Product landing rewrite — Notebook, Paper Orchestra, agents, GGUF",
    date: "Nov 27, 2026",
    to: "/news",
  },
  {
    title: "v2.6.2: Live Thinking, Paper log persistence, job strip polish",
    date: "Nov 26, 2026",
    to: "/news",
  },
  {
    title: "v2.6.1: OpenCode standalone ask/models + title bar no longer covered by sidebar",
    date: "Nov 26, 2026",
    to: "/news",
  },
  {
    title: "v2.6.0: Center status pill, lean composer, workspace recent folders",
    date: "Nov 26, 2026",
    to: "/news",
  },
  {
    title: "v2.5.0: Prism migration, multi-agent detect, one-click ZIP/folder import",
    date: "Nov 2026",
    to: "/news",
  },
];

export type ExploreItem = {
  id: string;
  title: string;
  summary: string;
  href: string;
  icon: LucideIcon;
  iconClassName: string;
};

export const exploreItems: ExploreItem[] = productCapabilities.map((c) => ({
  id: c.id,
  title: c.name,
  summary: c.line,
  href: c.route,
  icon: c.icon,
  iconClassName: "bg-primary/10 text-primary",
}));

export const showcaseBlocks: ShowcaseBlock[] = productStories.map((s) => ({
  id: s.id,
  title: s.title,
  paragraphs: s.body,
  primaryCta: s.cta,
  icon: BookOpen,
  reverse: s.reverse,
}));

export const punchStats: PunchStat[] = [
  { headline: "Notebook", subline: "LaTeX + live PDF + Meridian" },
  { headline: "Paper Orchestra", subline: "Multi-stage paper graph" },
  { headline: "OpenCode", subline: "Local agents + multi-CLI detect" },
  { headline: "Local GGUF", subline: "HF hub + bundled llama-server" },
];

export const desktopHighlights = [
  "Notebook: LaTeX, live PDF, Meridian, Prism/Overleaf ZIP import",
  "Paper Orchestra multi-stage paper engine with persistent run logs",
  "OpenCode + Claude/Codex/Cursor/Aider/Gemini detection",
  "Model Arena: compare up to four models per prompt",
  "Research Labs: PDFs, Zotero, local theme synthesis",
  "Bundled llama-server for offline GGUF chat",
];

export const comparePaths = {
  desktop: {
    id: "desktop" as const,
    title: "Full desktop workspace",
    description:
      "Offline GGUF, Research Labs, Paper Orchestra, tiled Model Arena, and long PDF sessions.",
    cta: { label: "Download desktop", to: "/download" },
  },
};

export const providerStrip = [
  "OpenRouter",
  "OpenAI",
  "Anthropic",
  "Google",
  "Hugging Face",
  "Local GGUF",
  "OpenCode",
] as const;

export const cogerphereWebsite = "https://cogerphere.com" as const;

export const mission = {
  eyebrow: "Try Openbentt",
  title: "Install Openbentt Desktop today",
  body: "Linux Sync desktop plus the web portal — library metadata in Openbentt’s secured database, files stay local. Need help? Email support@cogerphere.com or use cogerphere.com/contact.",
  cta: { label: "Download Openbentt", to: "/download" },
};

/** Footer link: internal route, mailto, or absolute/external URL (incl. GitHub releases sentinel). */
export type FooterLink =
  | { label: string; to: string }
  | { label: string; external: string | "releases" };

export const footerColumns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Download desktop", to: "/download" },
      { label: "News", to: "/news" },
      { label: "GitHub Releases", external: "releases" },
      { label: "Source", external: "https://github.com/yuvrajpandey77/Openbentt" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", to: "/login" },
      { label: "Register", to: "/signup" },
      { label: "Account portal", to: "/account" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help & Sync", to: "/support" },
      { label: "Connection errors", to: "/support/kb/connection_error" },
      { label: "Email support", external: "mailto:support@cogerphere.com?subject=Openbentt%20support" },
      { label: "Contact form", external: "https://cogerphere.com/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
      { label: "Cogerphere", external: cogerphereWebsite },
    ],
  },
];
