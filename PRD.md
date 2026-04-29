# Product Requirements Document
## Agent Tools Manager

---

## Overview

**Agent Tools Manager** is a local web UI that lets developers manage AI assistant extensions for both **Claude Code** and **GitHub Copilot CLI** through a browser interface, eliminating the need to manually edit config files.

```bash
npx agent-tools-manager
```

---

## Problem Statement

Both Claude Code and GitHub Copilot CLI support growing ecosystems of extensions. Managing these today requires:

- Manually editing `~/.claude/settings.json` or `~/.copilot/settings.json`
- Manually extracting zipballs into `~/.claude/skills/`
- Directly editing `~/.claude/.mcp.json` to add or remove MCP servers
- Editing hook command pipelines in raw JSON
- Running `copilot plugin install/uninstall` CLI commands without a catalog view
- No unified view of what is installed or enabled across either tool

This creates friction, especially for users who are not comfortable editing JSON or running CLI commands.

---

## Goals

- **G1** — Provide a single UI to view, install, enable/disable, and uninstall all Claude Code extension types
- **G2** — Eliminate the need to manually edit config files for any supported operation
- **G3** — Support installing skills and agents from URLs or local files without command-line tooling
- **G4** — Work offline for local operations; only require network access for marketplace browsing and URL installs
- **G5** — Ship as a zero-config `npx` command that auto-opens a browser
- **G6** — Provide a unified view of GitHub Copilot CLI plugins, agents, skills, and settings alongside Claude Code extensions

---

## Non-Goals

- Cloud sync or remote management
- Publishing extensions to a marketplace
- Claude Code authentication or session management
- Replacing the Claude Code CLI itself

---

## Target Users

| User | Description |
|---|---|
| **Developer** | Uses Claude Code regularly, wants a GUI to manage their skills and agents without touching JSON |
| **Power user** | Installs skills from external URLs or zipballs, manages multiple MCPs |
| **Casual user** | Wants to toggle extensions on/off without understanding the file structure |

---

## Features

### F1 — Plugin Management
- View all installed plugins with name, version, description, author
- Install plugins from configured marketplace sources
- Uninstall plugins
- View plugin README

### F2 — Skill Management
- View all installed skills (user-installed and plugin-provided)
- Install from a `.zip` file (local file path or URL)
- Enable/disable individual skills (writes to `settings.json`)
- Uninstall user-installed skills (removes directory from `~/.claude/skills/`)
- View skill content (`SKILL.md`)
- Only user-installed skills can be uninstalled (plugin skills are managed through the plugin)

### F3 — Agent Management
- View all installed agents (user-installed and plugin-provided)
- Install from a `.md` file (local file path or URL)
- Enable/disable individual agents
- Uninstall user-installed agents
- View agent definition file content

### F4 — Prompt Management
- View all installed prompts (user-installed and plugin-provided)
- Install from a `.md` file (local file path or URL)
- Enable/disable individual prompts
- Uninstall user-installed prompts
- View prompt content

### F5 — MCP Server Management
- View all configured MCP servers with name, command, args, and env vars
- Add a new MCP server (name + command + optional args + optional env)
- Enable/disable MCP servers (sets `disabled: true/false` in `.mcp.json`)
- Remove MCP servers

### F6 — Marketplace Management
- View configured marketplace sources
- Add a new marketplace by URL
- Remove a marketplace
- Browse available plugins from each marketplace

### F7 — UI Features
- Tab-based navigation with two groups: **Claude Code** (Plugins | Skills | Agents | Prompts | MCPs | Hooks) and **Copilot CLI** (Plugins | Agents | Skills | Settings)
- Real-time search/filter within each tab
- Item cards with status badge (enabled/disabled), source badge (user/plugin/marketplace)
- Detail modal showing full content (README or `.md` file)
- Install modal with File / URL radio options
- Confirm dialog for destructive actions (uninstall/remove)
- Light/dark theme toggle, persisted across sessions

### F8 — CLI
- `--port, -p <number>` — Port to listen on (default: `3000`, auto-increments on conflict)
- `--no-open` — Do not auto-open browser
- `--help` / `--version`

### F9 — Hook Management (Claude Code)
- View all configured hooks from `~/.claude/settings.json`
- Add a new hook: select lifecycle event (PreToolUse, PostToolUse, Stop, SubagentStop, PreCompact), optional tool matcher, shell command
- Enable/disable individual hooks (sets `disabled: true` on hook entry)
- Remove hooks with confirmation dialog
- Event-colored badges (blue, green, red, orange, purple per event type)
- Search/filter by event, matcher, or command

### F10 — Copilot CLI Plugin Management
- View all installed Copilot CLI plugins from `~/.copilot/installed-plugins/`
- Show: name, version, description, author, marketplace vs. direct-install badge, agent/skill counts
- Install a plugin by spec (GitHub `owner/repo`, local path `./my-plugin`, marketplace `plugin@marketplace`)
- Update a plugin in-place
- Uninstall a plugin
- Warning banner when `copilot` CLI is not found on PATH

### F11 — Copilot CLI Agent Browsing
- View all agents from `~/.copilot/agents/*.agent.md`
- Show: name, description, tools list (as badges)
- Expand card to view full `.agent.md` content

### F12 — Copilot CLI Skill Browsing
- View all skills from `~/.copilot/skills/*/SKILL.md`
- Show: name, description
- Expand card to view full `SKILL.md` content

### F13 — Copilot CLI Settings
- View and edit `~/.copilot/settings.json`
- **Model** field: text input for model string (e.g. `gpt-5.3-codex`, `claude-sonnet-4.6`)
- **Effort Level** field: dropdown (unset / low / medium / high)
- Save with success/error feedback

---

## Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | The app MUST start with `npx agent-tools-manager` with no additional setup |
| FR-02 | The app MUST auto-open the browser on start unless `--no-open` is passed |
| FR-03 | If the configured port is in use, the app MUST try the next port |
| FR-04 | Installing a skill from a URL MUST download and extract the zipball, then clean up the temp file |
| FR-05 | Enabling/disabling a Claude Code item MUST immediately write to `~/.claude/settings.json` |
| FR-06 | Uninstalling a user skill/agent/prompt MUST remove its directory from the filesystem |
| FR-07 | Removing an MCP MUST delete its entry from `~/.claude/.mcp.json` |
| FR-08 | If `~/.claude/` does not exist, the app MUST show an informative error |
| FR-09 | If `settings.json` is malformed, the app MUST still allow browsing |
| FR-10 | Plugin-sourced skills/agents/prompts MUST NOT be uninstallable via this UI |
| FR-11 | Search MUST filter by name and description, case-insensitively |
| FR-12 | Theme selection MUST persist across sessions (localStorage) |
| FR-13 | Hooks MUST be stored in `~/.claude/settings.json` under the `hooks` key with stable `_id` fields |
| FR-14 | Hook enable/disable MUST immediately update `settings.json` via the hooks API |
| FR-15 | Copilot CLI plugin install/uninstall MUST invoke the `copilot` CLI binary on PATH |
| FR-16 | If `copilot` CLI is not on PATH, Copilot plugin install/uninstall MUST surface a clear error; browsing installed plugins MUST still work |
| FR-17 | Copilot settings save MUST write to `~/.copilot/settings.json` (or `$COPILOT_HOME/settings.json`) |

---

## Error Scenarios

| Scenario | Required Behavior |
|---|---|
| `~/.claude/` missing | Show error page with setup instructions |
| `settings.json` malformed | Warn but allow read-only view |
| Marketplace URL unreachable | Show error toast, skip that marketplace |
| Zipball extraction fails | Show error, clean up partial files |
| URL download fails | Show error with HTTP status code |
| File path not found | Show "File not found" error |
| Plugin already installed | Show "Already installed" warning |
| MCP name already exists | Return 500 with "MCP already exists" message |
| Port already in use | Auto-retry next port (up to reasonable limit) |
| Hook ID not found | Return 404 from hooks API |
| `copilot` CLI not on PATH | Copilot plugin install/uninstall returns 500 with clear error; plugin list still shows directory scan results |
| `~/.copilot/` missing | Copilot tabs show empty state; Settings tab shows empty form (creates file on save) |

---

## Success Metrics

- A user can install a skill from a URL in under 30 seconds with no CLI commands
- A user can toggle 5 skills on/off without opening a terminal
- Zero config files need to be manually edited for any supported operation
- A user can add a Claude Code hook without writing JSON by hand
- A user can install a Copilot CLI plugin without memorizing the `copilot plugin install` syntax
