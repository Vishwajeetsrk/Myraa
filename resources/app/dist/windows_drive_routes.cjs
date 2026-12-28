'use strict';
/**
 * MYRAA — Express Routes for Windows File, Drive & System Control Agent
 * All routes enforce least-privilege permissions, protected-path blocking,
 * audit logging, and honest verification. Zero emojis.
 */

const express = require('express');
const router = express.Router();
const agent = require('./windows_drive_agent.cjs');
const indexer = require('./windows_drive_indexer.cjs');

router.get('/api/drive-agent/status', (_req, res) => {
  res.json({
    ok: true,
    permissions: agent.getPermissions(),
    activeJobs: agent.getActiveJobs(),
    reusesControlMatrix: agent.hasExistingControlMatrix,
    reusesFileOrganizer: agent.hasExistingFileOrganizer,
    settingsSections: Object.keys(agent.SETTINGS_URIS),
    controlPanelApplets: Object.keys(agent.CONTROL_PANEL_APPLETS),
  });
});

// ---- Permissions Dashboard ----
router.get('/api/drive-agent/permissions', (_req, res) => {
  res.json({ ok: true, permissions: agent.getPermissions(), defaults: agent.DEFAULT_PERMISSIONS });
});

router.post('/api/drive-agent/permissions', (req, res) => {
  res.json(agent.updatePermissions(req.body || {}));
});

router.post('/api/drive-agent/permissions/reset', (_req, res) => {
  res.json(agent.resetPermissions());
});

// ---- Audit & Job Control ----
router.get('/api/drive-agent/audit', (req, res) => {
  res.json({ ok: true, events: agent.getAuditLog(req.query.limit || 100) });
});

router.post('/api/drive-agent/cancel', (req, res) => {
  res.json(agent.cancelJobs((req.body && req.body.jobId) || null));
});

// ---- Phase 1: Read-Only Discovery ----
router.get('/api/drive-agent/drives', async (_req, res) => {
  try { res.json(await agent.discoverDrives()); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.get('/api/drive-agent/system-info', async (_req, res) => {
  try { res.json(await agent.getSystemInfo()); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.get('/api/drive-agent/apps', async (req, res) => {
  try { res.json(await agent.listInstalledApps(req.query.q || '')); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.get('/api/drive-agent/startup', async (_req, res) => {
  try { res.json(await agent.listStartupApps()); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.get('/api/drive-agent/processes', async (req, res) => {
  try { res.json(await agent.listProcesses(req.query.limit || 25)); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Phase 2 & 3: Search, Analysis & Duplicates ----
router.post('/api/drive-agent/search', async (req, res) => {
  try { res.json(await agent.searchFiles(req.body || {})); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.post('/api/drive-agent/analyze', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.path) return res.status(400).json({ ok: false, error: 'path is required' });
    res.json(await agent.analyzeStorage(body.path, body));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.post('/api/drive-agent/duplicates', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.path) return res.status(400).json({ ok: false, error: 'path is required' });
    res.json(await agent.findDuplicates(body.path, body));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Phase 4: Path Protection Check & Preview ----
router.post('/api/drive-agent/check-path', (req, res) => {
  const target = (req.body && req.body.path) || '';
  res.json({ ok: true, path: target, ...agent.isProtectedPath(target) });
});

// ---- Phase 5 & 6: File Operations & Safe Recycle Bin Delete ----
router.post('/api/drive-agent/file/open', (req, res) => {
  res.json(agent.openPath((req.body && req.body.path) || ''));
});

router.post('/api/drive-agent/file/reveal', (req, res) => {
  res.json(agent.revealInExplorer((req.body && req.body.path) || ''));
});

router.post('/api/drive-agent/file/mkdir', (req, res) => {
  res.json(agent.createFolder((req.body && req.body.path) || ''));
});

router.post('/api/drive-agent/file/copy', (req, res) => {
  const { source, destination } = req.body || {};
  res.json(agent.copyFileSafe(source, destination));
});

router.post('/api/drive-agent/file/move', (req, res) => {
  const { source, destination } = req.body || {};
  res.json(agent.moveFileSafe(source, destination));
});

router.post('/api/drive-agent/file/rename', (req, res) => {
  const { path: targetPath, newName } = req.body || {};
  res.json(agent.renameSafe(targetPath, newName));
});

router.post('/api/drive-agent/file/recycle', async (req, res) => {
  const { path: targetPath, confirmed } = req.body || {};
  res.json(await agent.sendToRecycleBin(targetPath, Boolean(confirmed)));
});

// ---- Phase 10 & 11: Windows Settings & Control Panel ----
router.post('/api/drive-agent/settings/open', (req, res) => {
  res.json(agent.openWindowsSettings((req.body && req.body.section) || 'system'));
});

router.post('/api/drive-agent/control-panel/open', (req, res) => {
  res.json(agent.openControlPanel((req.body && req.body.applet) || 'home'));
});

// ---- Phase 4 & 30: Cleanup Preview, Manifests & Undo ----
router.post('/api/drive-agent/preview', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.path) return res.status(400).json({ ok: false, error: 'path is required' });
    res.json(await agent.previewCleanup(body.path, body));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.get('/api/drive-agent/manifests', (req, res) => {
  res.json({ ok: true, manifests: agent.listManifests(req.query.limit || 50) });
});

router.post('/api/drive-agent/undo', async (req, res) => {
  try { res.json(await agent.undoOperation((req.body && req.body.opId) || '')); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Phase 37: Safe Read-Only Archive Inspection ----
router.post('/api/drive-agent/archive/inspect', async (req, res) => {
  try { res.json(await agent.inspectArchive((req.body && req.body.path) || '')); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Phase 9: Installer Inspection & Registered Install / Uninstall ----
router.post('/api/drive-agent/installer/inspect', async (req, res) => {
  try { res.json(await agent.inspectInstaller((req.body && req.body.path) || '')); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.post('/api/drive-agent/installer/run', async (req, res) => {
  try {
    const body = req.body || {};
    res.json(await agent.runInstaller(body.path, Boolean(body.confirmed), { allowUnsigned: Boolean(body.allowUnsigned) }));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.post('/api/drive-agent/apps/uninstall', async (req, res) => {
  try {
    const body = req.body || {};
    res.json(await agent.uninstallApp(body.appName, Boolean(body.confirmed)));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Phase 13: Safe Process Termination ----
router.post('/api/drive-agent/processes/terminate', async (req, res) => {
  try {
    const body = req.body || {};
    res.json(await agent.terminateProcess(body.pid, Boolean(body.confirmed)));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Section 55 & 46: Trusted Rules & Exclusions ----
router.get('/api/drive-agent/rules', (_req, res) => {
  res.json({ ok: true, rules: agent.getRules() });
});

router.post('/api/drive-agent/rules', (req, res) => {
  res.json(agent.addRule(req.body || {}));
});

router.delete('/api/drive-agent/rules/:id', (req, res) => {
  res.json(agent.removeRule(req.params.id));
});

router.get('/api/drive-agent/exclusions', (_req, res) => {
  res.json({ ok: true, exclusions: agent.getExclusions() });
});

router.post('/api/drive-agent/exclusions', (req, res) => {
  const out = agent.setExclusions((req.body && req.body.exclusions) || []);
  indexer.setExclusions(out.exclusions);
  res.json(out);
});

// ---- Live File Explorer Selection Awareness ----
router.get('/api/drive-agent/explorer/selection', async (_req, res) => {
  try { res.json(await agent.getExplorerSelection()); }
  catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

// ---- Background Storage Metadata Indexer (with fs.watch) ----
router.get('/api/drive-agent/index/status', (_req, res) => {
  res.json(indexer.status());
});

router.post('/api/drive-agent/index/build', async (req, res) => {
  try {
    const body = req.body || {};
    res.json(await indexer.build(body.roots, body));
  } catch (e) { res.status(500).json({ ok: false, error: e.message }); }
});

router.post('/api/drive-agent/index/search', (req, res) => {
  const body = req.body || {};
  res.json(indexer.search(body.query || '', body));
});

router.post('/api/drive-agent/index/pause', (_req, res) => res.json(indexer.pause()));
router.post('/api/drive-agent/index/resume', (_req, res) => res.json(indexer.resume()));
router.post('/api/drive-agent/index/clear', (_req, res) => res.json(indexer.clear()));

module.exports = router;
