import { Router } from 'express';
import {
  scanHooks,
  getHookById,
  addHook,
  enableHook,
  disableHook,
  removeHook,
  HOOK_EVENTS,
  HookEvent,
} from '../services/hook-manager.js';

const router = Router();

// GET /api/hooks
router.get('/', (_req, res) => {
  try {
    res.json(scanHooks());
  } catch {
    res.status(500).json({ error: 'Failed to scan hooks' });
  }
});

// GET /api/hooks/:id
router.get('/:id', (req, res) => {
  try {
    const hook = getHookById(req.params.id);
    if (!hook) return res.status(404).json({ error: 'Hook not found' });
    res.json(hook);
  } catch {
    res.status(500).json({ error: 'Failed to get hook' });
  }
});

// POST /api/hooks/add
router.post('/add', (req, res) => {
  try {
    const { event, matcher = '', command } = req.body as { event: HookEvent; matcher?: string; command: string };
    if (!event || !command) {
      return res.status(400).json({ error: 'event and command are required' });
    }
    if (!(HOOK_EVENTS as string[]).includes(event)) {
      return res.status(400).json({ error: `event must be one of: ${HOOK_EVENTS.join(', ')}` });
    }
    const hook = addHook(event, matcher, command);
    res.json(hook);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to add hook';
    res.status(500).json({ error: message });
  }
});

// POST /api/hooks/:id/enable
router.post('/:id/enable', (req, res) => {
  try {
    const hook = getHookById(req.params.id);
    if (!hook) return res.status(404).json({ error: 'Hook not found' });
    enableHook(req.params.id);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to enable hook' });
  }
});

// POST /api/hooks/:id/disable
router.post('/:id/disable', (req, res) => {
  try {
    const hook = getHookById(req.params.id);
    if (!hook) return res.status(404).json({ error: 'Hook not found' });
    disableHook(req.params.id);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to disable hook' });
  }
});

// DELETE /api/hooks/:id
router.delete('/:id', (req, res) => {
  try {
    const hook = getHookById(req.params.id);
    if (!hook) return res.status(404).json({ error: 'Hook not found' });
    removeHook(req.params.id);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to remove hook' });
  }
});

export default router;
