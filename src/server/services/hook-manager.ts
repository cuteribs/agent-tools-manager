import { readSettings, writeSettings, ClaudeSettings } from './claude-config.js';

export type HookEvent = 'PreToolUse' | 'PostToolUse' | 'Stop' | 'SubagentStop' | 'PreCompact';

export const HOOK_EVENTS: HookEvent[] = ['PreToolUse', 'PostToolUse', 'Stop', 'SubagentStop', 'PreCompact'];

export interface Hook {
  id: string;
  event: HookEvent;
  matcher: string;
  command: string;
  type: 'command';
  enabled: boolean;
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getRawHooks(settings: ClaudeSettings): NonNullable<ClaudeSettings['hooks']> & Record<string, Array<{ matcher: string; hooks: Array<{ _id?: string; type: 'command'; command: string; disabled?: boolean }> }>> {
  return (settings.hooks as NonNullable<ClaudeSettings['hooks']> & Record<string, Array<{ matcher: string; hooks: Array<{ _id?: string; type: 'command'; command: string; disabled?: boolean }> }>>) || {};
}

export function scanHooks(): Hook[] {
  const settings = readSettings();
  const rawHooks = getRawHooks(settings);
  const result: Hook[] = [];
  let dirty = false;

  for (const event of HOOK_EVENTS) {
    const entries = rawHooks[event] || [];
    for (const entry of entries) {
      for (const hook of entry.hooks || []) {
        if (!hook._id) {
          hook._id = generateId();
          dirty = true;
        }
        result.push({
          id: hook._id,
          event: event as HookEvent,
          matcher: entry.matcher || '',
          command: hook.command,
          type: 'command',
          enabled: !hook.disabled,
        });
      }
    }
  }

  if (dirty) {
    settings.hooks = rawHooks;
    writeSettings(settings);
  }

  return result;
}

export function getHookById(id: string): Hook | null {
  return scanHooks().find(h => h.id === id) || null;
}

export function addHook(event: HookEvent, matcher: string, command: string): Hook {
  const settings = readSettings();
  const rawHooks = getRawHooks(settings);

  if (!rawHooks[event]) {
    rawHooks[event] = [];
  }

  const entries = rawHooks[event];
  let entry = entries.find(e => e.matcher === matcher);
  if (!entry) {
    entry = { matcher, hooks: [] };
    entries.push(entry);
  }

  const id = generateId();
  entry.hooks.push({ _id: id, type: 'command', command });

  settings.hooks = rawHooks;
  writeSettings(settings);

  return { id, event, matcher, command, type: 'command', enabled: true };
}

export function enableHook(id: string): void {
  const settings = readSettings();
  const rawHooks = getRawHooks(settings);

  for (const entries of Object.values(rawHooks)) {
    for (const entry of entries) {
      for (const hook of entry.hooks) {
        if (hook._id === id) {
          delete hook.disabled;
          settings.hooks = rawHooks;
          writeSettings(settings);
          return;
        }
      }
    }
  }
}

export function disableHook(id: string): void {
  const settings = readSettings();
  const rawHooks = getRawHooks(settings);

  for (const entries of Object.values(rawHooks)) {
    for (const entry of entries) {
      for (const hook of entry.hooks) {
        if (hook._id === id) {
          hook.disabled = true;
          settings.hooks = rawHooks;
          writeSettings(settings);
          return;
        }
      }
    }
  }
}

export function removeHook(id: string): void {
  const settings = readSettings();
  const rawHooks = getRawHooks(settings);

  for (const [event, entries] of Object.entries(rawHooks)) {
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i];
      entry.hooks = entry.hooks.filter(h => h._id !== id);
      if (entry.hooks.length === 0) {
        entries.splice(i, 1);
      }
    }
    if (entries.length === 0) {
      delete rawHooks[event];
    }
  }

  settings.hooks = rawHooks;
  writeSettings(settings);
}
