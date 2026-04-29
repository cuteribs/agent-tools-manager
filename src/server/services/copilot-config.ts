import { homedir } from 'os';
import { join } from 'path';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';

export interface CopilotSettings {
  model?: string;
  effortLevel?: string;
  [key: string]: unknown;
}

export function getCopilotDir(): string {
  return process.env.COPILOT_HOME || join(homedir(), '.copilot');
}

export function getCopilotSettingsPath(): string {
  return join(getCopilotDir(), 'settings.json');
}

export function getCopilotAgentsDir(): string {
  return join(getCopilotDir(), 'agents');
}

export function getCopilotSkillsDir(): string {
  return join(getCopilotDir(), 'skills');
}

export function getCopilotPluginsDir(): string {
  return join(getCopilotDir(), 'installed-plugins');
}

export function readCopilotSettings(): CopilotSettings {
  const settingsPath = getCopilotSettingsPath();
  if (!existsSync(settingsPath)) {
    return {};
  }
  try {
    const content = readFileSync(settingsPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return {};
  }
}

export function writeCopilotSettings(settings: CopilotSettings): void {
  const settingsPath = getCopilotSettingsPath();
  const dir = getCopilotDir();
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
}

export function ensureDir(path: string): void {
  if (!existsSync(path)) {
    mkdirSync(path, { recursive: true });
  }
}
