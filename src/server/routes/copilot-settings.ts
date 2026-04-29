import { Router } from 'express';
import {
  readCopilotSettings,
  writeCopilotSettings,
} from '../services/copilot-config.js';

const router = Router();

// GET /api/copilot/settings - Read settings
router.get('/', (_req, res) => {
  try {
    const settings = readCopilotSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Failed to read settings' });
  }
});

// PUT /api/copilot/settings - Write settings
router.put('/', (req, res) => {
  try {
    writeCopilotSettings(req.body);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to write settings' });
  }
});

export default router;
