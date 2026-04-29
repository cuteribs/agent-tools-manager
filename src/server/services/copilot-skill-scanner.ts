import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { getCopilotSkillsDir } from './copilot-config.js';

export interface CopilotSkill {
  id: string;
  name: string;
  description?: string;
  path: string;
}

export function scanCopilotSkills(): CopilotSkill[] {
  const skillsDir = getCopilotSkillsDir();
  const skills: CopilotSkill[] = [];

  if (!existsSync(skillsDir)) return skills;

  const entries = readdirSync(skillsDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillPath = join(skillsDir, entry.name);
    const skillMdPath = join(skillPath, 'SKILL.md');

    if (!existsSync(skillMdPath)) continue;

    let content = '';
    try {
      content = readFileSync(skillMdPath, 'utf-8');
    } catch {
      continue;
    }

    const nameMatch = content.match(/^#\s+(.+)$/m);
    const descMatch = content.match(/^#.+\n+(.+?)(\n|$)/);

    skills.push({
      id: entry.name,
      name: nameMatch ? nameMatch[1].trim() : entry.name,
      description: descMatch ? descMatch[1].trim() : undefined,
      path: skillPath,
    });
  }

  return skills;
}

export function getCopilotSkillContent(path: string): string {
  const skillMdPath = join(path, 'SKILL.md');
  if (existsSync(skillMdPath)) {
    return readFileSync(skillMdPath, 'utf-8');
  }
  return '';
}
