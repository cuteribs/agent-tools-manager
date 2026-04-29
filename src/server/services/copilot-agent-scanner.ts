import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, basename } from 'path';
import { getCopilotAgentsDir } from './copilot-config.js';

export interface CopilotAgent {
  id: string;
  name: string;
  description?: string;
  tools?: string[];
  path: string;
}

function parseFrontmatter(content: string): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  const match = content.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!match) return result;

  const frontmatter = match[1];

  const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
  if (nameMatch) result['name'] = nameMatch[1].trim();

  const descMatch = frontmatter.match(/^description:\s*(.+)$/m);
  if (descMatch) result['description'] = descMatch[1].trim();

  const toolsMatch = frontmatter.match(/^tools:\s*(.+)$/m);
  if (toolsMatch) {
    const raw = toolsMatch[1].trim();
    if (raw.startsWith('[') && raw.endsWith(']')) {
      result['tools'] = raw
        .slice(1, -1)
        .split(',')
        .map(s => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else {
      result['tools'] = raw.split(',').map(s => s.trim()).filter(Boolean);
    }
  }

  return result;
}

export function scanCopilotAgents(): CopilotAgent[] {
  const agentsDir = getCopilotAgentsDir();
  const agents: CopilotAgent[] = [];

  if (!existsSync(agentsDir)) return agents;

  const entries = readdirSync(agentsDir);

  for (const file of entries) {
    if (!file.endsWith('.agent.md')) continue;
    const filePath = join(agentsDir, file);
    const id = basename(file, '.agent.md');

    let content = '';
    try {
      content = readFileSync(filePath, 'utf-8');
    } catch {
      continue;
    }

    const fm = parseFrontmatter(content);
    agents.push({
      id,
      name: typeof fm['name'] === 'string' ? fm['name'] : id,
      description: typeof fm['description'] === 'string' ? fm['description'] : undefined,
      tools: Array.isArray(fm['tools']) ? fm['tools'] : undefined,
      path: filePath,
    });
  }

  return agents;
}

export function getCopilotAgentContent(path: string): string {
  if (existsSync(path)) {
    return readFileSync(path, 'utf-8');
  }
  return '';
}
