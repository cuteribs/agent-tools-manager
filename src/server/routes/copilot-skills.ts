import { Router } from 'express';
import {
  scanCopilotSkills,
  getCopilotSkillContent,
} from '../services/copilot-skill-scanner.js';

const router = Router();

// GET /api/copilot/skills - List all skills
router.get('/', (_req, res) => {
  try {
    const skills = scanCopilotSkills();
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: 'Failed to scan skills' });
  }
});

// GET /api/copilot/skills/:id - Get skill with content
router.get('/:id', (req, res) => {
  try {
    const id = decodeURIComponent(req.params.id);
    const skills = scanCopilotSkills();
    const skill = skills.find(s => s.id === id);
    if (!skill) {
      return res.status(404).json({ error: 'Skill not found' });
    }
    const content = getCopilotSkillContent(skill.path);
    res.json({ ...skill, content });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get skill' });
  }
});

export default router;
