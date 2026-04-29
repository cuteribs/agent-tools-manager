# Technical Design Document
## Agent Tools Manager

---

## Architecture Overview

Agent Tools Manager is a **local full-stack web application** that runs as a single `npx` process. It consists of an Express HTTP server that manages AI assistant config files and a Vue 3 single-page application served from the same process.

```
┌─────────────────────────────────────┐
│  CLI (bin/cli.js)                   │
│  └─ commander: --port, --no-open    │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│  Express Server (src/server/)       │
│  ├─ REST API  /api/*                │
│  └─ Static   /  (Vue SPA in prod)   │
└──────┬────────────────────┬─────────┘
       │                    │
┌──────▼──────┐    ┌────────▼────────┐
│  Services   │    │  Vue 3 SPA      │
│  (FS ops +  │    │  (src/client/)  │
│   CLI exec) │    └────────┬────────┘
└──────┬──────┘             │
       │         ┌──────────┘
┌──────▼──────────▼──────────────────┐
│  ~/.claude/  (Claude Code)          │
│  ~/.copilot/ (Copilot CLI)          │
└────────────────────────────────────┘
```

In **development**, Vite serves the client on its own port (default `5173`) with HMR, proxying API calls to the Express server. In **production**, the built client files are served as static assets by Express.

---

## Tech Stack

### Server
| Package | Role |
|---|---|
| `express` | HTTP server, REST routing |
| `commander` | CLI argument parsing |
| `open` | Auto-open browser on start |
| `adm-zip` | Zipball extraction for skill installs |
| `node-fetch` | Download skills/agents/prompts from URLs |

### Client
| Package | Role |
|---|---|
| `vue` 3 | Reactivity, component model |
| `vue-router` | Client-side tab routing |
| `vite` | Dev server + production bundler |
| `tailwindcss` | Utility CSS |
| `typescript` | Type safety |

### Build
| Tool | Role |
|---|---|
| `tsup` | Bundles server TypeScript → `dist/server/` |
| `vite build` | Bundles client → `dist/client/` |
| `tsx` | Dev-mode server runner with watch |
| `concurrently` | Runs server + client watchers in parallel |

---

## Project Structure

```
agent-tools-manager/
├── bin/
│   └── cli.js                    # npx entry: import('../dist/server/index.js')
├── src/
│   ├── server/
│   │   ├── index.ts              # Express app, CLI parsing, port binding
│   │   ├── routes/
│   │   │   ├── plugins.ts        # GET /api/plugins[/:id], POST /install, DELETE /:id
│   │   │   ├── skills.ts         # GET /api/skills[/:id], POST /install|/:id/enable|disable, DELETE /:id
│   │   │   ├── agents.ts         # same pattern as skills
│   │   │   ├── prompts.ts        # same pattern as skills
│   │   │   ├── mcps.ts           # GET /api/mcps[/:id], POST /install|/:id/enable|disable, DELETE /:id
│   │   │   ├── marketplaces.ts   # GET /api/marketplaces, POST, DELETE /:id
│   │   │   ├── hooks.ts          # GET /api/hooks, POST /add|/:id/enable|disable, DELETE /:id
│   │   │   ├── copilot-plugins.ts   # GET /api/copilot/plugins[/:id], POST /install|/:id/update, DELETE /:id
│   │   │   ├── copilot-agents.ts    # GET /api/copilot/agents[/:id]
│   │   │   ├── copilot-skills.ts    # GET /api/copilot/skills[/:id]
│   │   │   └── copilot-settings.ts  # GET|PUT /api/copilot/settings
│   │   └── services/
│   │       ├── claude-config.ts  # Path helpers, settings.json + .mcp.json R/W
│   │       ├── plugin-scanner.ts # Read installed_plugins.json, scan cache/
│   │       ├── skill-manager.ts  # Scan ~/.claude/skills/, install/enable/disable/uninstall
│   │       ├── agent-manager.ts  # Scan ~/.claude/agents/, same ops
│   │       ├── prompt-manager.ts # Scan ~/.claude/prompts/, same ops
│   │       ├── mcp-manager.ts    # Read/write .mcp.json
│   │       ├── marketplace.ts    # Read/write known_marketplaces.json, scan catalog caches
│   │       ├── hook-manager.ts   # CRUD on hooks in settings.json
│   │       ├── copilot-config.ts       # Path helpers, ~/.copilot/settings.json R/W
│   │       ├── copilot-plugin-manager.ts  # Scan ~/.copilot/installed-plugins/, run CLI commands
│   │       ├── copilot-agent-scanner.ts   # Scan ~/.copilot/agents/*.agent.md
│   │       └── copilot-skill-scanner.ts   # Scan ~/.copilot/skills/*/SKILL.md
│   └── client/
│       ├── index.html
│       ├── main.ts               # Vue app bootstrap + router (inline)
│       ├── App.vue               # Layout: Header + TabBar + router-view
│       ├── views/
│       │   ├── PluginsView.vue
│       │   ├── SkillsView.vue
│       │   ├── AgentsView.vue
│       │   ├── PromptsView.vue
│       │   ├── McpsView.vue
│       │   ├── HooksView.vue
│       │   ├── CopilotPluginsView.vue
│       │   ├── CopilotAgentsView.vue
│       │   ├── CopilotSkillsView.vue
│       │   └── CopilotSettingsView.vue
│       ├── components/
│       │   ├── Header.vue        # App title, theme toggle
│       │   ├── TabBar.vue        # Two groups: Claude Code | Copilot CLI
│       │   ├── ItemCard.vue      # Reusable card: name, description, enable/disable/uninstall
│       │   ├── DetailModal.vue   # Full-screen modal for README / .md content
│       │   ├── InstallModal.vue  # File/URL install dialog
│       │   ├── ConfirmDialog.vue # Destructive action confirmation
│       │   └── SearchBar.vue     # Search input component
│       └── composables/
│           ├── useApi.ts         # Fetch wrapper (GET/POST/DELETE) with loading state
│           └── useTheme.ts       # Light/dark theme toggle, localStorage persistence
├── tsconfig.json                 # Client TypeScript config
├── tsconfig.server.json          # Server TypeScript config
├── vite.config.ts                # Client build config
├── tsup.config.ts                # Server build config
├── tailwind.config.js
└── postcss.config.js
```

---

## Data Layer

### Files Read & Written

| File | Format | Operations | Notes |
|---|---|---|---|
| `~/.claude/settings.json` | JSON | R/W | Enable/disable state for skills, agents, prompts; hooks definitions |
| `~/.claude/.mcp.json` | JSON | R/W | MCP server definitions |
| `~/.claude/plugins/installed_plugins.json` | JSON | Read | Plugin registry |
| `~/.claude/plugins/known_marketplaces.json` | JSON | R/W | Marketplace source list |
| `~/.claude/plugins/marketplaces/<id>/catalog.json` | JSON | Read | Cached marketplace catalog |
| `~/.claude/plugins/cache/<id>/` | Directory | Read/Delete | Installed plugin files |
| `~/.claude/skills/<name>/SKILL.md` | Markdown | Read | Skill content |
| `~/.claude/agents/<name>/*.md` | Markdown | Read | Agent definition |
| `~/.claude/prompts/<name>/*.md` | Markdown | Read | Prompt content |
| `~/.copilot/settings.json` | JSON | R/W | Copilot CLI model + effortLevel settings |
| `~/.copilot/installed-plugins/` | Directory | Read | Copilot CLI plugin directories (install/uninstall via CLI) |
| `~/.copilot/agents/*.agent.md` | Markdown | Read | Copilot CLI personal agent definitions |
| `~/.copilot/skills/*/SKILL.md` | Markdown | Read | Copilot CLI personal skill definitions |

### Key TypeScript Interfaces

```typescript
// claude-config.ts
interface ClaudeSettings {
  permissions?: { allow?: string[]; deny?: string[] };
  enabledSkills?: string[];
  disabledSkills?: string[];
  enabledAgents?: string[];
  disabledAgents?: string[];
  enabledPrompts?: string[];
  disabledPrompts?: string[];
  mcpServers?: Record<string, McpServerConfig>;
  hooks?: Partial<Record<string, Array<{
    matcher: string;
    hooks: Array<{ _id?: string; type: 'command'; command: string; disabled?: boolean }>;
  }>>>;
}

interface McpServerConfig {
  command: string;
  args?: string[];
  env?: Record<string, string>;
  disabled?: boolean;
}

// hook-manager.ts
type HookEvent = 'PreToolUse' | 'PostToolUse' | 'Stop' | 'SubagentStop' | 'PreCompact';

interface Hook {
  id: string;       // stable _id stored inside settings.json hook entry
  event: HookEvent;
  matcher: string;  // "" means "any tool"
  command: string;
  type: 'command';
  enabled: boolean;
}

// plugin-scanner.ts
interface Plugin {
  id: string;          // e.g. "superpowers@claude-plugins-official"
  name: string;
  version: string;
  description: string;
  author: { name: string; email?: string };
  enabled: boolean;
  installPath: string;
  installedAt: string;
  source: 'marketplace';
}

// skill-manager.ts (same shape for Agent, Prompt)
interface Skill {
  id: string;          // e.g. "local:my-skill" or "superpowers:brainstorming"
  name: string;
  description: string;
  enabled: boolean;
  path: string;
  source: 'plugin' | 'user';
  pluginId?: string;
}

// mcp-manager.ts
interface MCP {
  id: string;          // same as name
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
  enabled: boolean;    // derived from !config.disabled
  source: 'plugin' | 'user';
}

// copilot-config.ts
interface CopilotSettings {
  model?: string;
  effortLevel?: string;
  [key: string]: unknown;
}

// copilot-plugin-manager.ts
interface CopilotPlugin {
  id: string;           // "marketplace/name" or "_direct/source-id"
  name: string;
  description?: string;
  version?: string;
  author?: string;
  license?: string;
  keywords?: string[];
  source: 'marketplace' | 'direct';
  marketplace?: string;
  path: string;
  agentCount: number;
  skillCount: number;
}

// copilot-agent-scanner.ts
interface CopilotAgent {
  id: string;           // basename of .agent.md without extension
  name: string;
  description?: string;
  tools?: string[];
  path: string;
}

// copilot-skill-scanner.ts
interface CopilotSkill {
  id: string;           // directory name
  name: string;
  description?: string;
  path: string;
}
```

---

## API Reference

### Config
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/config` | Returns `{ claudeDir, status }` — used to verify `~/.claude/` exists |

### Plugins (Claude Code)
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/plugins` | — | List all installed plugins |
| `GET` | `/api/plugins/:id` | — | Get plugin details + README |
| `POST` | `/api/plugins/install` | `{ marketplaceId, pluginId }` | Install from marketplace |
| `DELETE` | `/api/plugins/:id` | — | Uninstall plugin |

### Skills (same pattern for `/agents`, `/prompts`)
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/skills` | — | List all skills |
| `GET` | `/api/skills/:id` | — | Get skill details + content |
| `POST` | `/api/skills/install` | `{ url? }` or `{ filePath? }` | Install from URL or local zip |
| `POST` | `/api/skills/:id/enable` | — | Enable skill |
| `POST` | `/api/skills/:id/disable` | — | Disable skill |
| `DELETE` | `/api/skills/:id` | — | Uninstall (removes directory) |

### MCPs
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/mcps` | — | List all MCP servers |
| `GET` | `/api/mcps/:id` | — | Get MCP details |
| `POST` | `/api/mcps/install` | `{ name, command, args?, env? }` | Add MCP server |
| `POST` | `/api/mcps/:id/enable` | — | Enable MCP |
| `POST` | `/api/mcps/:id/disable` | — | Disable MCP |
| `DELETE` | `/api/mcps/:id` | — | Remove MCP |

### Marketplaces
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/marketplaces` | — | List known marketplaces with cached plugin catalogs |
| `POST` | `/api/marketplaces` | `{ id, name, url }` | Add marketplace |
| `DELETE` | `/api/marketplaces/:id` | — | Remove marketplace |

### Hooks (Claude Code)
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/hooks` | — | List all hooks (flattened from settings.json) |
| `GET` | `/api/hooks/:id` | — | Get hook by stable `_id` |
| `POST` | `/api/hooks/add` | `{ event, matcher?, command }` | Add new hook |
| `POST` | `/api/hooks/:id/enable` | — | Enable hook (removes `disabled`) |
| `POST` | `/api/hooks/:id/disable` | — | Disable hook (sets `disabled: true`) |
| `DELETE` | `/api/hooks/:id` | — | Remove hook; cleans up empty outer entry |

### Copilot CLI — Plugins
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/copilot/plugins` | — | List installed plugins (directory scan) |
| `GET` | `/api/copilot/plugins/:id` | — | Get plugin details |
| `POST` | `/api/copilot/plugins/install` | `{ spec }` | Run `copilot plugin install <spec>` |
| `POST` | `/api/copilot/plugins/:id/update` | — | Run `copilot plugin update <name>` |
| `DELETE` | `/api/copilot/plugins/:id` | — | Run `copilot plugin uninstall <name>` |

### Copilot CLI — Agents
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/copilot/agents` | List all agents from `~/.copilot/agents/` |
| `GET` | `/api/copilot/agents/:id` | Get agent details + full file content |

### Copilot CLI — Skills
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/copilot/skills` | List all skills from `~/.copilot/skills/` |
| `GET` | `/api/copilot/skills/:id` | Get skill details + full file content |

### Copilot CLI — Settings
| Method | Path | Body | Description |
|---|---|---|---|
| `GET` | `/api/copilot/settings` | — | Read `~/.copilot/settings.json` |
| `PUT` | `/api/copilot/settings` | `CopilotSettings` | Write settings (model, effortLevel) |

---

## Client Architecture

### Routing (vue-router, defined inline in `main.ts`)
```
/                   → redirect to /plugins
/plugins            → PluginsView
/skills             → SkillsView
/agents             → AgentsView
/prompts            → PromptsView
/mcps               → McpsView
/hooks              → HooksView
/copilot/plugins    → CopilotPluginsView
/copilot/agents     → CopilotAgentsView
/copilot/skills     → CopilotSkillsView
/copilot/settings   → CopilotSettingsView
```

### TabBar Layout (two labeled groups)
```
Claude Code: [Plugins] [Skills] [Agents] [Prompts] [MCPs] [Hooks]  |  Copilot CLI: [Plugins] [Agents] [Skills] [Settings]
```

### View Pattern (all views follow the same structure)
```
View
├── State: items[], searchQuery, selectedItem, loading, showDetail, showInstall, showConfirm
├── Computed: filteredItems (search filter on name + description)
├── Methods: loadItems, viewDetails, toggle, install, confirmUninstall, uninstall
└── Template:
    ├── Header row: title + Install button + SearchBar
    ├── Loading spinner
    ├── Empty state message
    ├── Grid of <ItemCard> (or inline cards for Hooks)
    ├── <DetailModal> (show/hide)
    ├── <InstallModal> (show/hide)
    └── <ConfirmDialog> (show/hide)
```

**HooksView** uses inline cards (not `ItemCard`) — no install modal; uses an inline add form with event dropdown, matcher input, command input.

**CopilotPluginsView** uses inline cards with marketplace/direct badges and agent/skill count chips.

**CopilotAgentsView** and **CopilotSkillsView** use expand-on-click cards showing file content — read-only (no enable/disable).

**CopilotSettingsView** is a standalone settings form (model text field + effortLevel dropdown).

### Shared Components

| Component | Props | Emits | Purpose |
|---|---|---|---|
| `ItemCard` | `id, name, description, enabled, version?, source, canToggle?, canUninstall?` | `toggle, uninstall, viewDetails` | Reusable list card |
| `DetailModal` | `show, title, content?, path?` | `close` | Full-screen markdown viewer |
| `InstallModal` | `show, type` | `close, install(data)` | File/URL install form |
| `ConfirmDialog` | `show, title, message, confirmText` | `confirm, cancel` | Destructive action gate |
| `Header` | — | — | App title + theme toggle |
| `TabBar` | — | — | Navigation tabs |

### Composables

**`useApi.ts`**
```typescript
const { get, post, del, loading } = useApi()
// Wraps fetch with /api prefix, JSON parsing, and shared loading state
```

**`useTheme.ts`**
```typescript
const { initTheme, toggleTheme } = useTheme()
// Reads/writes 'theme' from localStorage
// Applies 'dark' class to document.documentElement
```

---

## Skill/Agent/Prompt Install Flow

```
User submits URL or file path
        │
        ▼
POST /api/skills/install { url } or { filePath }
        │
        ├─ URL path:
        │     fetch(url) → stream to temp file
        │     installSkillFromZip(tempPath, deleteAfter=true)
        │
        └─ File path:
              installSkillFromZip(filePath, deleteAfter=false)
                    │
                    ▼
              Open zip with adm-zip
              Find SKILL.md entry → extract skill name from path
              Extract all to ~/.claude/skills/<skillName>/
              Return scanned Skill object
```

---

## Hook Enable/Disable Mechanism

Hooks use `disabled: true` directly on the inner hook object (similar to MCPs). The `_id` field provides stable addressing so the UI can target individual hooks by ID rather than by array index.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "_id": "lf2abc-x9z1m", "type": "command", "command": "echo before" },
          { "_id": "lf2def-k2y4n", "type": "command", "command": "echo also before", "disabled": true }
        ]
      }
    ]
  }
}
```

- Hook is **enabled** if `disabled` is absent or `false`
- Enabling = `delete hook.disabled`
- Disabling = `hook.disabled = true`
- When a hook outer entry's `hooks[]` becomes empty after removal, the outer entry is removed. When an event's entries array becomes empty, the event key is removed.

---

## Copilot CLI Plugin Management

Plugins are **not** managed via JSON file edits — they require executing the `copilot` CLI:

```
Install:   execFileSync('copilot', ['plugin', 'install', spec])
Uninstall: execFileSync('copilot', ['plugin', 'uninstall', name])
Update:    execFileSync('copilot', ['plugin', 'update', name])
```

**Directory scan** (independent of CLI availability):
```
~/.copilot/installed-plugins/
  MARKETPLACE-NAME/
    PLUGIN-NAME/
      plugin.json     ← manifest
      agents/         ← optional
      skills/         ← optional
  _direct/
    SOURCE-ID/
      plugin.json
```

The `agentCount` and `skillCount` fields are populated by counting `*.agent.md` files in `agents/` and `SKILL.md` files in `skills/*/` subdirectories.

## Enable/Disable Mechanisms Summary

| Item type | Mechanism | Storage location |
|---|---|---|
| Skills, Agents, Prompts | `disabledSkills[]`, `disabledAgents[]`, `disabledPrompts[]` arrays | `~/.claude/settings.json` |
| MCPs | `disabled: true` property on the server entry | `~/.claude/.mcp.json` |
| Hooks | `disabled: true` property on the inner hook entry | `~/.claude/settings.json` |
| Copilot CLI agents/skills | No enable/disable supported | N/A |

---



### Development
```bash
npm run dev          # Runs tsx watch (server) + vite (client) concurrently
```

### Production Build
```bash
npm run build        # build:server (tsup → dist/server/) then build:client (vite → dist/client/)
```

`tsup` bundles `src/server/index.ts` and all imports into `dist/server/`.  
`vite build` outputs the Vue SPA to `dist/client/`.

In production mode, Express serves `dist/client/` as static files, with a `GET *` fallback to `index.html` for client-side routing.

### Publishing
```bash
npm run build
npm pack            # Creates agent-tools-manager-x.y.z.tgz
npm publish
```

The `files` field in `package.json` ensures only `dist/` and `bin/` are included in the published package.

```
bin/cli.js          # #!/usr/bin/env node → import('../dist/server/index.js')
dist/server/        # Bundled Express server
dist/client/        # Built Vue SPA (HTML + JS + CSS)
```

---

## Known Limitations / TODO

| Area | Note |
|---|---|
| Plugin enable/disable | `plugin-scanner.ts` has `enabled: true` hardcoded — does not yet read `settings.json` for plugin enable state |
| Plugin install | Routes are defined but the install logic for marketplace → zip download is not fully implemented |
| Skill source detection | Skills are always scanned as `source: 'user'` — no current logic to detect plugin-provided skills in `~/.claude/skills/` |
| MCP source | All MCPs are marked `source: 'user'` — plugin-provided MCPs not distinguished |
| Error toasts | Error states are `console.error` in views, not surfaced as user-visible toast notifications |
| URL path validation | Install from file path does not validate the path exists on the server side before attempting install |
| Copilot CLI requirement | Copilot plugin install/uninstall/update requires `copilot` CLI on PATH; browsing still works without it |
| Copilot agents/skills are read-only | No install/uninstall UI for Copilot agents and skills (must manage files directly) |
