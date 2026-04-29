import { Router } from 'express';
import {
  scanPlugins,
  getPluginById,
  installPlugin,
  uninstallPlugin,
  updatePlugin,
} from '../services/copilot-plugin-manager.js';

const router = Router();

// GET /api/copilot/plugins - List all plugins
router.get('/', (_req, res) => {
  try {
    const plugins = scanPlugins();
    res.json(plugins);
  } catch (error) {
    res.status(500).json({ error: 'Failed to scan plugins' });
  }
});

// POST /api/copilot/plugins/install - Install a plugin
router.post('/install', async (req, res) => {
  try {
    const { spec } = req.body;
    if (!spec) {
      return res.status(400).json({ error: 'spec is required' });
    }
    await installPlugin(spec);
    res.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to install plugin';
    res.status(500).json({ error: message });
  }
});

// POST /api/copilot/plugins/:source/:pluginName/update - Update a plugin
router.post('/:source/:pluginName/update', async (req, res) => {
  try {
    const id = `${req.params.source}/${req.params.pluginName}`;
    const plugin = getPluginById(id);
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }
    await updatePlugin(plugin.name);
    res.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update plugin';
    res.status(500).json({ error: message });
  }
});

// GET /api/copilot/plugins/:source/:pluginName - Get plugin by id
router.get('/:source/:pluginName', (req, res) => {
  try {
    const id = `${req.params.source}/${req.params.pluginName}`;
    const plugin = getPluginById(id);
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }
    res.json(plugin);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get plugin' });
  }
});

// DELETE /api/copilot/plugins/:source/:pluginName - Uninstall a plugin
router.delete('/:source/:pluginName', async (req, res) => {
  try {
    const id = `${req.params.source}/${req.params.pluginName}`;
    const plugin = getPluginById(id);
    if (!plugin) {
      return res.status(404).json({ error: 'Plugin not found' });
    }
    await uninstallPlugin(plugin.name);
    res.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to uninstall plugin';
    res.status(500).json({ error: message });
  }
});

export default router;
