import { Router } from 'express';
import {
  scanCopilotAgents,
  getCopilotAgentContent,
} from '../services/copilot-agent-scanner.js';

const router = Router();

// GET /api/copilot/agents - List all agents
router.get('/', (_req, res) => {
  try {
    const agents = scanCopilotAgents();
    res.json(agents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to scan agents' });
  }
});

// GET /api/copilot/agents/:id - Get agent with content
router.get('/:id', (req, res) => {
  try {
    const id = decodeURIComponent(req.params.id);
    const agents = scanCopilotAgents();
    const agent = agents.find(a => a.id === id);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    const content = getCopilotAgentContent(agent.path);
    res.json({ ...agent, content });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get agent' });
  }
});

export default router;
