# AI / Agents Integration Plan (Gecko Openbentt)

**Source of truth for product ideas:** Openbentt_Monorepo (chat, agents, notebook, projects)  
**Runtime:** Keep **Mozilla Gecko** Openbentt — same library UX  
**Local AI:** **Ollama** at `127.0.0.1:11434` (direct HTTP from chrome — not Electron, not a sidecar “bridge app”)  
**Agents (later):** OpenCode, Claude Code, Codex CLI, Gemini CLI, free research agents — PATH detect + spawn  

## What we take from the monorepo (concepts, not Electron)

| Monorepo | Gecko Openbentt |
|----------|-----------------|
| ChatHome “Ready when you are.” + suggestions | Same copy/layout in chrome chat tab |
| ChatProviderPicker (ollama / opencode / claude / codex / gemini) | Phase 1: Ollama live; others listed, phased |
| ChatMessages + composer | Native dark pane matching Zotero tokens |
| Sidebar / Projects / Notebook | Later phases — do **not** rip Electron shell in |
| LocalAI / ollamaProbe | `GET /api/tags`, `POST /api/chat` |

## Phases

### A1 — Chat (NOW)
- Tools → **Chat** + toolbar button  
- Tab: messages, composer, model picker, Ollama status  
- Context: optional selected library items  
- Persist threads in profile JSON (small)  
- Size: HTML/CSS/JS only in `omni.ja` (~tens of KB)

### A2 — Agents CLI
- Detect `opencode`, `claude`, `codex`, `gemini` on PATH  
- Composer runtime picker  
- Approvals bar (from monorepo AgentAwaitingBar idea)  
- Spawn via in-process Rust (`ob_spawn_*`) — still no Electron

### A3 — Research free agent
- Multi-step research with library + optional web  
- Trace steps in chat (monorepo `agentTrace`)

### A4 — Projects hub (light)
- Research projects linked to collections/items  

### A5 — Notebook assist (optional)
- Only if needed; keep reader/notes as Gecko  

## Hard constraints
- No Electron / Tauri for this feature  
- No shipping monorepo `node_modules`  
- Ollama optional — graceful “start ollama serve”  
- Library data never leaves machine unless user picks a cloud agent later  

## Exit A1
- Chat tab opens, dark, branded Openbentt  
- Lists Ollama models when server up  
- Round-trip chat works  
- Selected items can be attached as context  
