import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { execFileSync } from 'child_process';
import { getCopilotPluginsDir } from './copilot-config.js';

export interface CopilotPlugin {
  id: string;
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

interface PluginManifest {
  name?: string;
  description?: string;
  version?: string;
  author?: string;
  license?: string;
  keywords?: string[];
  [key: string]: unknown;
}

function readPluginManifest(dir: string): PluginManifest | null {
  const manifestPath = join(dir, 'plugin.json');
  if (!existsSync(manifestPath)) return null;
  try {
    const content = readFileSync(manifestPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function countAgents(dir: string): number {
  const agentsDir = join(dir, 'agents');
  if (!existsSync(agentsDir)) return 0;
  try {
    return readdirSync(agentsDir).filter(f => f.endsWith('.agent.md')).length;
  } catch {
    return 0;
  }
}

function countSkills(dir: string): number {
  const skillsDir = join(dir, 'skills');
  if (!existsSync(skillsDir)) return 0;
  try {
    const entries = readdirSync(skillsDir, { withFileTypes: true });
    return entries.filter(
      e => e.isDirectory() && existsSync(join(skillsDir, e.name, 'SKILL.md'))
    ).length;
  } catch {
    return 0;
  }
}

export function scanPlugins(): CopilotPlugin[] {
  const pluginsDir = getCopilotPluginsDir();
  const plugins: CopilotPlugin[] = [];
  if (!existsSync(pluginsDir)) return plugins;

  const topEntries = readdirSync(pluginsDir, { withFileTypes: true });

  for (const marketplaceEntry of topEntries) {
    if (!marketplaceEntry.isDirectory()) continue;
    const marketplaceName = marketplaceEntry.name;
    const marketplaceDir = join(pluginsDir, marketplaceName);

    let pluginEntries;
    try {
      pluginEntries = readdirSync(marketplaceDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const pluginEntry of pluginEntries) {
      if (!pluginEntry.isDirectory()) continue;
      const pluginDir = join(marketplaceDir, pluginEntry.name);
      const manifest = readPluginManifest(pluginDir);

      if (marketplaceName === '_direct') {
        plugins.push({
          id: `_direct/${pluginEntry.name}`,
          name: manifest?.name || pluginEntry.name,
          description: manifest?.description,
          version: manifest?.version,
          author: typeof manifest?.author === 'string' ? manifest.author : undefined,
          license: manifest?.license,
          keywords: manifest?.keywords,
          source: 'direct',
          path: pluginDir,
          agentCount: countAgents(pluginDir),
          skillCount: countSkills(pluginDir),
        });
      } else {
        plugins.push({
          id: `${marketplaceName}/${pluginEntry.name}`,
          name: manifest?.name || pluginEntry.name,
          description: manifest?.description,
          version: manifest?.version,
          author: typeof manifest?.author === 'string' ? manifest.author : undefined,
          license: manifest?.license,
          keywords: manifest?.keywords,
          source: 'marketplace',
          marketplace: marketplaceName,
          path: pluginDir,
          agentCount: countAgents(pluginDir),
          skillCount: countSkills(pluginDir),
        });
      }
    }
  }

  return plugins;
}

export function getPluginById(id: string): CopilotPlugin | null {
  const plugins = scanPlugins();
  return plugins.find(p => p.id === id) || null;
}

function checkCopilotCli(): void {
  try {
    execFileSync('which', ['copilot'], { encoding: 'utf-8' });
  } catch {
    throw new Error('copilot CLI not found on PATH');
  }
}

export async function installPlugin(spec: string): Promise<void> {
  checkCopilotCli();
  try {
    execFileSync('copilot', ['plugin', 'install', spec], { encoding: 'utf-8', timeout: 60000 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to install plugin: ${msg}`);
  }
}

export async function uninstallPlugin(name: string): Promise<void> {
  checkCopilotCli();
  try {
    execFileSync('copilot', ['plugin', 'uninstall', name], { encoding: 'utf-8', timeout: 60000 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to uninstall plugin: ${msg}`);
  }
}

export async function updatePlugin(name: string): Promise<void> {
  checkCopilotCli();
  try {
    execFileSync('copilot', ['plugin', 'update', name], { encoding: 'utf-8', timeout: 60000 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to update plugin: ${msg}`);
  }
}
