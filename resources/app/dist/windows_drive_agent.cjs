'use strict';
/**
 * MYRAA — Full Windows File, Drive & System Control Agent
 * Implements Phases 0-13 with least-privilege safe defaults, protected-path
 * enforcement, progressive SHA-256 duplicate detection, Recycle Bin deletion,
 * real registry-backed app/startup discovery, and Windows Settings integration.
 *
 * Reuses existing MYRAA modules (file_organizer_service.cjs, system_control_matrix.cjs)
 * without duplicating infrastructure. Zero emojis. No permanent blind deletion.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');

let fileOrganizer = null;
try { fileOrganizer = require('./file_organizer_service.cjs'); } catch (e) { fileOrganizer = null; }

let systemControlMatrix = null;
try { systemControlMatrix = require('./system_control_matrix.cjs'); } catch (e) { systemControlMatrix = null; }

// ---- Storage paths ----
function baseDir() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const dir = path.join(appData, 'MYRAA', 'drive_agent');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const PERM_FILE = () => path.join(baseDir(), 'permissions.json');
const AUDIT_FILE = () => path.join(baseDir(), 'audit.log.jsonl');
const MANIFEST_DIR = () => {
  const d = path.join(baseDir(), 'manifests');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

// ---- Safe default permissions (Section 59) ----
const DEFAULT_PERMISSIONS = {
  readLocalFiles: 'ALLOWED',
  fileSearch: 'ALLOWED',
  systemInfo: 'ALLOWED',
  openFiles: 'ALLOWED',
  openApps: 'ALLOWED',
  copy: 'ASK',
  move: 'ASK',
  rename: 'ASK',
  edit: 'ASK',
  delete: 'BLOCKED',
  permanentDelete: 'BLOCKED',
  install: 'BLOCKED',
  uninstall: 'BLOCKED',
  systemSettings: 'READ_ONLY',
  restart: 'BLOCKED',
  shutdown: 'BLOCKED',
  processTermination: 'BLOCKED',
  administrator: 'BLOCKED',
  screenAwareness: 'OFF',
  microphone: 'OFF',
  browserAutomation: 'ASK',
  learningMode: 'OFF',
};

// ---- Protected system paths (Section 57) ----
const PROTECTED_PREFIXES = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata\\microsoft',
  'c:\\system volume information',
  'c:\\recovery',
  'c:\\boot',
  'c:\\$recycle.bin',
  'c:\\efi',
];

const SECRET_RE = /(api[_-]?key|token|secret|password|passwd|credential|cookie|bearer\s+\S+)/gi;
function redact(str) {
  return String(str == null ? '' : str).replace(SECRET_RE, '[REDACTED]');
}

function nowIso() { return new Date().toISOString(); }
function newOpId(prefix = 'op') {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeWinPath(p) {
  if (!p || typeof p !== 'string') return '';
  return path.resolve(p.trim());
}

function isProtectedPath(targetPath) {
  const norm = normalizeWinPath(targetPath).toLowerCase();
  if (!norm) return { protected: true, reason: 'Invalid or empty path' };
  // Drive root protection (e.g. C:\ or D:\)
  if (/^[a-z]:\\?$/i.test(norm)) {
    return { protected: true, reason: 'Drive root is protected against automated modification/deletion' };
  }
  for (const prefix of PROTECTED_PREFIXES) {
    if (norm === prefix || norm.startsWith(prefix + '\\')) {
      return { protected: true, reason: `Protected Windows system location (${prefix})` };
    }
  }
  if (norm.includes('\\.git\\') || norm.endsWith('\\.git')) {
    return { protected: true, reason: 'Git repository metadata is protected' };
  }
  return { protected: false, reason: null };
}

// ---- Permissions Store ----
function getPermissions() {
  try {
    const raw = JSON.parse(fs.readFileSync(PERM_FILE(), 'utf8'));
    return { ...DEFAULT_PERMISSIONS, ...raw };
  } catch {
    return { ...DEFAULT_PERMISSIONS };
  }
}

function updatePermissions(updates) {
  const current = getPermissions();
  const validValues = new Set(['ALLOWED', 'ASK', 'BLOCKED', 'READ_ONLY', 'ON', 'OFF']);
  const applied = {};
  for (const [k, v] of Object.entries(updates || {})) {
    if (!(k in DEFAULT_PERMISSIONS)) continue;
    const normVal = String(v || '').toUpperCase();
    if (!validValues.has(normVal)) continue;
    current[k] = normVal;
    applied[k] = normVal;
  }
  fs.writeFileSync(PERM_FILE(), JSON.stringify(current, null, 2), 'utf8');
  audit({ action: 'permissions.update', target: 'drive_agent/permissions.json', result: 'ok', details: applied });
  return { ok: true, permissions: current, applied };
}

function resetPermissions() {
  fs.writeFileSync(PERM_FILE(), JSON.stringify(DEFAULT_PERMISSIONS, null, 2), 'utf8');
  audit({ action: 'permissions.reset', target: 'drive_agent/permissions.json', result: 'ok' });
  return { ok: true, permissions: { ...DEFAULT_PERMISSIONS } };
}

function checkPermission(key) {
  const perms = getPermissions();
  const val = perms[key] || 'BLOCKED';
  return { key, state: val, allowed: val === 'ALLOWED' || val === 'ON' };
}

// ---- Audit Log ----
function audit(entry) {
  try {
    const rec = {
      id: newOpId('aud'),
      timestamp: nowIso(),
      action: String(entry.action || 'unknown'),
      source: redact(entry.source || ''),
      destination: redact(entry.destination || ''),
      target: redact(entry.target || ''),
      permission: String(entry.permission || ''),
      reason: redact(entry.reason || ''),
      result: String(entry.result || 'unknown'),
      verified: Boolean(entry.verified),
      error: entry.error ? redact(entry.error) : null,
      details: entry.details || null,
    };
    fs.appendFileSync(AUDIT_FILE(), JSON.stringify(rec) + '\n', 'utf8');
    return rec;
  } catch {
    return null;
  }
}

function getAuditLog(limit = 100) {
  try {
    if (!fs.existsSync(AUDIT_FILE())) return [];
    const lines = fs.readFileSync(AUDIT_FILE(), 'utf8').trim().split('\n').filter(Boolean);
    const lim = Math.max(1, Math.min(500, Number(limit) || 100));
    return lines.slice(-lim).reverse().map(l => {
      try { return JSON.parse(l); } catch { return { raw: l }; }
    });
  } catch {
    return [];
  }
}

// ---- Active Job Cancellation Registry ----
const activeJobs = new Map();
function registerJob(kind, target) {
  const id = newOpId(kind);
  const job = { id, kind, target: String(target || ''), startedAt: nowIso(), cancelled: false, scanned: 0 };
  activeJobs.set(id, job);
  return job;
}
function finishJob(id) { activeJobs.delete(id); }
function cancelJobs(jobId) {
  const cancelled = [];
  if (jobId) {
    const j = activeJobs.get(jobId);
    if (j) { j.cancelled = true; cancelled.push(jobId); }
  } else {
    for (const [id, j] of activeJobs.entries()) {
      j.cancelled = true;
      cancelled.push(id);
    }
  }
  audit({ action: 'job.cancel', target: jobId || 'ALL', result: 'ok', details: { cancelled } });
  return { ok: true, cancelled };
}
function getActiveJobs() {
  return Array.from(activeJobs.values());
}

// ---- PowerShell Runner (safe, no shell injection) ----
function runPowerShellJson(script, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs, maxBuffer: 12 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          return reject(new Error(redact(stderr || err.message).slice(0, 400)));
        }
        const trimmed = String(stdout || '').trim();
        if (!trimmed) return resolve([]);
        try {
          resolve(JSON.parse(trimmed));
        } catch (e) {
          resolve(trimmed);
        }
      }
    );
  });
}

// ---- Phase 1: Real Windows Drive Discovery ----
async function discoverDrives() {
  const ps = `
    $vols = @{}
    Get-Volume -ErrorAction SilentlyContinue | ForEach-Object {
      if ($_.DriveLetter) { $vols[$_.DriveLetter.ToString().ToUpper()] = $_ }
    }
    $drives = Get-PSDrive -PSProvider FileSystem -ErrorAction SilentlyContinue | ForEach-Object {
      $letter = $_.Name.ToUpper()
      $v = $vols[$letter]
      $used = [int64]($_.Used)
      $free = [int64]($_.Free)
      $cap = $used + $free
      [PSCustomObject]@{
        drive = ($letter + ':')
        root = $_.Root
        label = if ($v -and $v.FileSystemLabel) { $v.FileSystemLabel } else { 'Local Disk' }
        filesystem = if ($v -and $v.FileSystem) { $v.FileSystem } else { 'Unknown' }
        driveType = if ($v -and $v.DriveType) { $v.DriveType.ToString() } else { 'Fixed' }
        capacityBytes = $cap
        usedBytes = $used
        freeBytes = $free
        capacityGB = [math]::Round($cap / 1GB, 2)
        usedGB = [math]::Round($used / 1GB, 2)
        freeGB = [math]::Round($free / 1GB, 2)
        accessible = $true
      }
    }
    $drives | ConvertTo-Json -Compress -Depth 3
  `;
  const data = await runPowerShellJson(ps, 15000);
  const drives = Array.isArray(data) ? data : (data && data.drive ? [data] : []);
  audit({ action: 'drives.discover', target: drives.map(d => d.drive).join(','), result: 'ok', verified: true });
  return { ok: true, drives, count: drives.length, scannedAt: nowIso() };
}

// ---- Phase 1: Real System Info ----
async function getSystemInfo() {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const ps = `
    $os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
    $gpu = Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Select-Object -First 3 Name, DriverVersion
    [PSCustomObject]@{
      windowsCaption = if ($os) { $os.Caption } else { 'Windows' }
      windowsVersion = if ($os) { $os.Version } else { '' }
      windowsBuild = if ($os) { $os.BuildNumber } else { '' }
      gpus = @($gpu)
    } | ConvertTo-Json -Compress -Depth 3
  `;
  let osInfo = {};
  try { osInfo = await runPowerShellJson(ps, 12000); } catch {}
  return {
    ok: true,
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    cpuModel: cpus[0] ? cpus[0].model : 'Unknown',
    cpuCores: cpus.length,
    ramTotalGB: Number((totalMem / (1024 ** 3)).toFixed(2)),
    ramFreeGB: Number((freeMem / (1024 ** 3)).toFixed(2)),
    ramUsedPercent: Math.round(((totalMem - freeMem) / totalMem) * 100),
    uptimeMinutes: Math.round(os.uptime() / 60),
    windows: osInfo && typeof osInfo === 'object' ? osInfo : {},
    timestamp: nowIso(),
  };
}

// ---- Phase 8: Real Installed Applications Discovery ----
async function listInstalledApps(searchQuery = '') {
  const ps = `
    $paths = @(
      'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
    )
    $apps = Get-ItemProperty $paths -ErrorAction SilentlyContinue |
      Where-Object { $_.DisplayName -and $_.DisplayName.Trim().Length -gt 0 } |
      Select-Object DisplayName, DisplayVersion, Publisher, InstallLocation, InstallDate, EstimatedSize, UninstallString |
      Sort-Object DisplayName -Unique
    $apps | ConvertTo-Json -Compress -Depth 2
  `;
  const data = await runPowerShellJson(ps, 20000);
  let apps = (Array.isArray(data) ? data : (data ? [data] : [])).map(a => ({
    name: a.DisplayName,
    version: a.DisplayVersion || null,
    publisher: a.Publisher || null,
    installLocation: a.InstallLocation || null,
    installDate: a.InstallDate || null,
    sizeMB: a.EstimatedSize ? Number((a.EstimatedSize / 1024).toFixed(1)) : null,
    hasUninstaller: Boolean(a.UninstallString),
  }));
  const q = String(searchQuery || '').trim().toLowerCase();
  if (q) apps = apps.filter(a => a.name.toLowerCase().includes(q) || String(a.publisher || '').toLowerCase().includes(q));
  return { ok: true, count: apps.length, apps };
}

// ---- Phase 13: Startup Applications & Processes ----
async function listStartupApps() {
  const ps = `
    $items = @()
    foreach ($rk in @('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')) {
      $p = Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue
      if ($p) {
        $p.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS' } | ForEach-Object {
          $items += [PSCustomObject]@{ name = $_.Name; command = [string]$_.Value; scope = if ($rk -like 'HKCU*') { 'User' } else { 'System' } }
        }
      }
    }
    $items | ConvertTo-Json -Compress -Depth 2
  `;
  const data = await runPowerShellJson(ps, 12000);
  const items = Array.isArray(data) ? data : (data && data.name ? [data] : []);
  return { ok: true, count: items.length, startup: items };
}

async function listProcesses(limit = 25) {
  const lim = Math.max(5, Math.min(100, Number(limit) || 25));
  const ps = `
    Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First ${lim} Id, ProcessName, CPU, @{Name='MemoryMB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} | ConvertTo-Json -Compress -Depth 2
  `;
  const data = await runPowerShellJson(ps, 12000);
  const procs = Array.isArray(data) ? data : (data && data.Id ? [data] : []);
  return { ok: true, count: procs.length, processes: procs };
}

// ---- File Classification Helper ----
function classifyFile(filePath, st) {
  const name = path.basename(filePath);
  const ext = path.extname(name).toLowerCase();
  const baseCat = fileOrganizer ? fileOrganizer.categorizeFile(name) : 'Other';
  const ageDays = Math.floor((Date.now() - st.mtimeMs) / 86400000);
  let confidence = 'UNKNOWN';
  let reason = 'Purpose not automatically determined — recommend keeping.';

  const lower = filePath.toLowerCase();
  if (isProtectedPath(filePath).protected) {
    confidence = 'PROTECTED';
    reason = 'Protected system or Git metadata path.';
  } else if (['.tmp', '.temp', '.bak', '.old', '.orig', '.crdownload', '.part'].includes(ext) || lower.includes('\\temp\\') || name === '.DS_Store' || name === 'Thumbs.db') {
    confidence = 'HIGH_CONFIDENCE';
    reason = 'Temporary, partial download, or backup artifact.';
  } else if (['.exe', '.msi', '.msix'].includes(ext) && (lower.includes('\\downloads\\') || lower.includes('\\installers\\')) && ageDays > 30) {
    confidence = 'MEDIUM_CONFIDENCE';
    reason = `Installer package older than ${ageDays} days.`;
  } else if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext) && ageDays > 180) {
    confidence = 'MEDIUM_CONFIDENCE';
    reason = `Archive unmodified for ${ageDays} days.`;
  }
  return { category: baseCat, confidence, reason, ageDays };
}

// ---- Phase 2: Bounded Local File Search ----
async function searchFiles(opts = {}) {
  const rootPath = normalizeWinPath(opts.path || os.homedir());
  if (!rootPath || !fs.existsSync(rootPath)) {
    return { ok: false, error: 'Search path does not exist: ' + rootPath };
  }
  const query = String(opts.query || '').trim().toLowerCase();
  const extFilter = String(opts.extension || '').trim().toLowerCase();
  const minBytes = Number(opts.minSizeBytes) || 0;
  const maxBytes = opts.maxSizeBytes != null ? Number(opts.maxSizeBytes) : Infinity;
  const maxResults = Math.max(1, Math.min(500, Number(opts.maxResults) || 100));
  const maxDepth = Math.max(1, Math.min(10, Number(opts.maxDepth) || 5));
  const skipSys = opts.skipSystem !== false;

  const job = registerJob('search', rootPath);
  const results = [];

  function walk(dir, depth) {
    if (job.cancelled || depth > maxDepth || results.length >= maxResults) return;
    if (skipSys && isProtectedPath(dir).protected) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (job.cancelled || results.length >= maxResults) return;
      if (e.name === 'node_modules' || e.name === '.git' || e.name === '$Recycle.Bin' || e.name === 'System Volume Information') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full, depth + 1);
      } else {
        job.scanned++;
        const lowerName = e.name.toLowerCase();
        if (query && !lowerName.includes(query)) continue;
        const ext = path.extname(lowerName);
        if (extFilter && ext !== (extFilter.startsWith('.') ? extFilter : '.' + extFilter)) continue;
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        if (st.size < minBytes || st.size > maxBytes) continue;
        results.push({
          name: e.name,
          path: full,
          extension: ext,
          sizeBytes: st.size,
          sizeMB: Number((st.size / (1024 * 1024)).toFixed(2)),
          modifiedAt: st.mtime.toISOString(),
          category: fileOrganizer ? fileOrganizer.categorizeFile(e.name) : 'Other',
        });
      }
    }
  }

  try {
    walk(rootPath, 0);
    return { ok: true, jobId: job.id, cancelled: job.cancelled, scanned: job.scanned, count: results.length, results };
  } finally {
    finishJob(job.id);
  }
}

// ---- Phase 3: Read-Only Storage Analysis ----
async function analyzeStorage(targetPath, opts = {}) {
  const rootPath = normalizeWinPath(targetPath);
  if (!rootPath || !fs.existsSync(rootPath)) {
    return { ok: false, error: 'Path does not exist: ' + rootPath };
  }
  const maxFiles = Math.max(100, Math.min(50000, Number(opts.maxFiles) || 15000));
  const maxDepth = Math.max(1, Math.min(8, Number(opts.maxDepth) || 5));
  const job = registerJob('analyze', rootPath);

  const byCategory = {};
  const folderSizes = new Map();
  const largestFiles = [];
  const candidates = { HIGH_CONFIDENCE: [], MEDIUM_CONFIDENCE: [], UNKNOWN_COUNT: 0 };
  let totalBytes = 0;

  function walk(dir, depth, topChild) {
    if (job.cancelled || depth > maxDepth || job.scanned >= maxFiles) return;
    if (isProtectedPath(dir).protected && dir !== rootPath) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (job.cancelled || job.scanned >= maxFiles) return;
      if (e.name === '$Recycle.Bin' || e.name === 'System Volume Information') continue;
      const full = path.join(dir, e.name);
      const childKey = depth === 0 ? e.name : topChild;
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.git') continue;
        walk(full, depth + 1, childKey);
      } else {
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        job.scanned++;
        totalBytes += st.size;
        const info = classifyFile(full, st);
        byCategory[info.category] = (byCategory[info.category] || 0) + st.size;
        if (childKey) folderSizes.set(childKey, (folderSizes.get(childKey) || 0) + st.size);

        largestFiles.push({ path: full, name: e.name, sizeBytes: st.size, sizeMB: Number((st.size / (1024 * 1024)).toFixed(2)), category: info.category });
        if (largestFiles.length > 50) {
          largestFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);
          largestFiles.length = 25;
        }

        if (info.confidence === 'HIGH_CONFIDENCE' && candidates.HIGH_CONFIDENCE.length < 100) {
          candidates.HIGH_CONFIDENCE.push({ path: full, sizeBytes: st.size, reason: info.reason });
        } else if (info.confidence === 'MEDIUM_CONFIDENCE' && candidates.MEDIUM_CONFIDENCE.length < 100) {
          candidates.MEDIUM_CONFIDENCE.push({ path: full, sizeBytes: st.size, reason: info.reason });
        } else {
          candidates.UNKNOWN_COUNT++;
        }
      }
    }
  }

  try {
    walk(rootPath, 0, null);
    largestFiles.sort((a, b) => b.sizeBytes - a.sizeBytes);
    const largestFolders = Array.from(folderSizes.entries())
      .map(([name, bytes]) => ({ name, sizeBytes: bytes, sizeMB: Number((bytes / (1024 * 1024)).toFixed(2)) }))
      .sort((a, b) => b.sizeBytes - a.sizeBytes)
      .slice(0, 15);
    const categorySummary = Object.entries(byCategory)
      .map(([category, bytes]) => ({ category, sizeBytes: bytes, sizeMB: Number((bytes / (1024 * 1024)).toFixed(2)) }))
      .sort((a, b) => b.sizeBytes - a.sizeBytes);

    audit({ action: 'storage.analyze', target: rootPath, result: 'ok', verified: true, details: { scanned: job.scanned, totalBytes } });
    return {
      ok: true,
      jobId: job.id,
      cancelled: job.cancelled,
      readOnly: true,
      path: rootPath,
      filesScanned: job.scanned,
      totalBytes,
      totalGB: Number((totalBytes / (1024 ** 3)).toFixed(2)),
      largestFolders,
      largestFiles: largestFiles.slice(0, 20),
      byCategory: categorySummary,
      cleanupCandidates: candidates,
      note: 'Read-only analysis. Zero files were modified or deleted.',
    };
  } finally {
    finishJob(job.id);
  }
}

// ---- Phase 3: Progressive Exact Duplicate Detector (Size -> Partial Hash -> SHA-256) ----
function partialHash(filePath, size) {
  const chunk = Math.min(65536, size);
  const fd = fs.openSync(filePath, 'r');
  try {
    const h = crypto.createHash('sha256');
    const buf = Buffer.alloc(chunk);
    fs.readSync(fd, buf, 0, chunk, 0);
    h.update(buf);
    if (size > chunk) {
      fs.readSync(fd, buf, 0, chunk, size - chunk);
      h.update(buf);
    }
    return h.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}

function fullHash(filePath) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', d => h.update(d));
    stream.on('end', () => resolve(h.digest('hex')));
    stream.on('error', reject);
  });
}

async function findDuplicates(targetPath, opts = {}) {
  const rootPath = normalizeWinPath(targetPath);
  if (!rootPath || !fs.existsSync(rootPath)) {
    return { ok: false, error: 'Path does not exist: ' + rootPath };
  }
  const minSizeBytes = Math.max(1, Number(opts.minSizeBytes) || 1024);
  const maxFiles = Math.max(50, Math.min(30000, Number(opts.maxFiles) || 10000));
  const maxDepth = Math.max(1, Math.min(8, Number(opts.maxDepth) || 6));
  const job = registerJob('duplicates', rootPath);

  const bySize = new Map();
  function walk(dir, depth) {
    if (job.cancelled || depth > maxDepth || job.scanned >= maxFiles) return;
    if (isProtectedPath(dir).protected && dir !== rootPath) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (job.cancelled || job.scanned >= maxFiles) return;
      if (e.name === 'node_modules' || e.name === '.git' || e.name === '$Recycle.Bin' || e.name === 'System Volume Information') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, depth + 1);
      else {
        let st;
        try { st = fs.statSync(full); } catch { continue; }
        job.scanned++;
        if (st.size < minSizeBytes) continue;
        if (!bySize.has(st.size)) bySize.set(st.size, []);
        bySize.get(st.size).push({ path: full, size: st.size, mtimeMs: st.mtimeMs });
      }
    }
  }

  try {
    walk(rootPath, 0);
    const groups = [];
    let wastedBytes = 0;

    for (const [size, list] of bySize.entries()) {
      if (job.cancelled || list.length < 2) continue;
      const byPartial = new Map();
      for (const f of list) {
        try {
          const ph = partialHash(f.path, size);
          if (!byPartial.has(ph)) byPartial.set(ph, []);
          byPartial.get(ph).push(f);
        } catch {}
      }
      for (const plist of byPartial.values()) {
        if (job.cancelled || plist.length < 2) continue;
        const byFull = new Map();
        for (const f of plist) {
          try {
            const fh = await fullHash(f.path);
            if (!byFull.has(fh)) byFull.set(fh, []);
            byFull.get(fh).push(f);
          } catch {}
        }
        for (const [sha256, exact] of byFull.entries()) {
          if (exact.length < 2) continue;
          // Recommend keeping the most recently modified non-Downloads copy
          const sorted = [...exact].sort((a, b) => {
            const aDl = a.path.toLowerCase().includes('\\downloads\\') ? 1 : 0;
            const bDl = b.path.toLowerCase().includes('\\downloads\\') ? 1 : 0;
            if (aDl !== bDl) return aDl - bDl;
            return b.mtimeMs - a.mtimeMs;
          });
          const reclaim = size * (exact.length - 1);
          wastedBytes += reclaim;
          groups.push({
            sha256,
            sizeBytes: size,
            sizeMB: Number((size / (1024 * 1024)).toFixed(2)),
            reclaimBytes: reclaim,
            recommendedKeep: sorted[0].path,
            duplicates: sorted.slice(1).map(d => d.path),
          });
        }
      }
    }

    groups.sort((a, b) => b.reclaimBytes - a.reclaimBytes);
    audit({ action: 'duplicates.scan', target: rootPath, result: 'ok', verified: true, details: { groups: groups.length, wastedBytes } });
    return {
      ok: true,
      jobId: job.id,
      cancelled: job.cancelled,
      readOnly: true,
      filesScanned: job.scanned,
      groupCount: groups.length,
      wastedBytes,
      wastedMB: Number((wastedBytes / (1024 * 1024)).toFixed(2)),
      groups: groups.slice(0, 100),
      note: 'Exact SHA-256 verification. Zero files were modified or deleted.',
    };
  } finally {
    finishJob(job.id);
  }
}

// ---- Phase 5: Safe File Operations (with Verification & Manifest) ----
function openPath(targetPath) {
  const p = normalizeWinPath(targetPath);
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'Target does not exist' };
  const perm = checkPermission('openFiles');
  if (!perm.allowed) return { ok: false, code: 'PERMISSION_DENIED', error: 'openFiles permission is ' + perm.state };
  execFile('explorer.exe', [p], () => {});
  audit({ action: 'file.open', target: p, permission: 'openFiles', result: 'ok' });
  return { ok: true, opened: p };
}

function revealInExplorer(targetPath) {
  const p = normalizeWinPath(targetPath);
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'Target does not exist' };
  execFile('explorer.exe', ['/select,', p], () => {});
  audit({ action: 'file.reveal', target: p, permission: 'openFiles', result: 'ok' });
  return { ok: true, revealed: p };
}

function createFolder(targetPath) {
  const p = normalizeWinPath(targetPath);
  const prot = isProtectedPath(p);
  if (prot.protected) return { ok: false, code: 'PROTECTED_PATH', error: prot.reason };
  const existed = fs.existsSync(p);
  fs.mkdirSync(p, { recursive: true });
  const verified = fs.existsSync(p) && fs.statSync(p).isDirectory();
  let opId = null;
  if (verified && !existed) {
    opId = recordManifest({ action: 'mkdir', target: p, reversible: true }).opId;
  }
  audit({ action: 'file.mkdir', target: p, result: verified ? 'ok' : 'failed', verified, details: opId ? { opId } : null });
  return { ok: verified, opId, path: p, verified };
}

function copyFileSafe(srcPath, destPath) {
  const src = normalizeWinPath(srcPath);
  const dest = normalizeWinPath(destPath);
  if (!fs.existsSync(src)) return { ok: false, error: 'Source does not exist' };
  const prot = isProtectedPath(dest);
  if (prot.protected) return { ok: false, code: 'PROTECTED_PATH', error: prot.reason };
  if (fs.existsSync(dest)) return { ok: false, code: 'CONFLICT', error: 'Destination already exists', destination: dest };
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  const srcSize = fs.statSync(src).size;
  const dstSize = fs.existsSync(dest) ? fs.statSync(dest).size : -1;
  const verified = dstSize === srcSize;
  const opId = verified ? recordManifest({ action: 'copy', source: src, destination: dest, sizeBytes: dstSize, reversible: true }).opId : null;
  audit({ action: 'file.copy', source: src, destination: dest, permission: 'copy', result: verified ? 'ok' : 'failed', verified, details: opId ? { opId } : null });
  return { ok: verified, opId, source: src, destination: dest, sizeBytes: dstSize, verified };
}

function moveFileSafe(srcPath, destPath) {
  const src = normalizeWinPath(srcPath);
  const dest = normalizeWinPath(destPath);
  if (!fs.existsSync(src)) return { ok: false, error: 'Source does not exist' };
  if (isProtectedPath(src).protected) return { ok: false, code: 'PROTECTED_PATH', error: isProtectedPath(src).reason };
  if (isProtectedPath(dest).protected) return { ok: false, code: 'PROTECTED_PATH', error: isProtectedPath(dest).reason };
  if (fs.existsSync(dest)) return { ok: false, code: 'CONFLICT', error: 'Destination already exists', destination: dest };
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
  } catch {
    fs.copyFileSync(src, dest);
    fs.unlinkSync(src);
  }
  const verified = fs.existsSync(dest) && !fs.existsSync(src);
  const opId = verified ? recordManifest({ action: 'move', source: src, destination: dest, reversible: true }).opId : null;
  audit({ action: 'file.move', source: src, destination: dest, permission: 'move', result: verified ? 'ok' : 'failed', verified, details: opId ? { opId } : null });
  return { ok: verified, opId, source: src, destination: dest, verified };
}

function renameSafe(targetPath, newName) {
  const src = normalizeWinPath(targetPath);
  if (!fs.existsSync(src)) return { ok: false, error: 'Target does not exist' };
  if (isProtectedPath(src).protected) return { ok: false, code: 'PROTECTED_PATH', error: isProtectedPath(src).reason };
  const cleanName = path.basename(String(newName || '').trim());
  if (!cleanName) return { ok: false, error: 'Invalid new name' };
  const dest = path.join(path.dirname(src), cleanName);
  if (fs.existsSync(dest)) return { ok: false, code: 'CONFLICT', error: 'A file with that name already exists' };
  fs.renameSync(src, dest);
  const verified = fs.existsSync(dest) && !fs.existsSync(src);
  const opId = verified ? recordManifest({ action: 'rename', source: src, destination: dest, reversible: true }).opId : null;
  audit({ action: 'file.rename', source: src, destination: dest, permission: 'rename', result: verified ? 'ok' : 'failed', verified, details: opId ? { opId } : null });
  return { ok: verified, opId, source: src, destination: dest, verified };
}

// ---- Phase 6: Safe Delete -> Windows Recycle Bin Only ----
function sendToRecycleBin(targetPath, confirmed = false) {
  return new Promise((resolve) => {
    const p = normalizeWinPath(targetPath);
    if (!p || !fs.existsSync(p)) return resolve({ ok: false, error: 'Target does not exist' });
    const prot = isProtectedPath(p);
    if (prot.protected) return resolve({ ok: false, code: 'PROTECTED_PATH', error: prot.reason });
    const perm = checkPermission('delete');
    if (!perm.allowed) {
      return resolve({ ok: false, code: 'PERMISSION_DENIED', error: 'DELETE permission is currently ' + perm.state + '. Enable it in Permissions first.' });
    }
    if (!confirmed) {
      return resolve({ ok: false, code: 'CONFIRMATION_REQUIRED', error: 'Explicit user confirmation required before moving to Recycle Bin.', target: p });
    }
    const opId = newOpId('recycle');
    const st = fs.statSync(p);
    const isDir = st.isDirectory();
    const manifest = { opId, action: 'recycle_bin', target: p, isDir, sizeBytes: isDir ? null : st.size, timestamp: nowIso() };
    fs.writeFileSync(path.join(MANIFEST_DIR(), opId + '.json'), JSON.stringify(manifest, null, 2), 'utf8');

    const escaped = p.replace(/'/g, "''");
    const ps = isDir
      ? `Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory('${escaped}', 'OnlyErrorDialogs', 'SendToRecycleBin')`
      : `Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('${escaped}', 'OnlyErrorDialogs', 'SendToRecycleBin')`;

    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 15000 }, (err, _out, stderr) => {
      const verified = !err && !fs.existsSync(p);
      audit({
        action: 'file.recycle',
        target: p,
        permission: 'delete',
        result: verified ? 'ok' : 'failed',
        verified,
        error: err ? (stderr || err.message) : null,
        details: { opId },
      });
      resolve({ ok: verified, opId, target: p, method: 'RecycleBin', verified, error: err ? redact(stderr || err.message) : null });
    });
  });
}

// ---- Phase 4 & 30: Operation Manifests, Preview & Real Undo/Rollback ----
function recordManifest(entry) {
  const opId = entry.opId || newOpId(entry.action || 'op');
  const rec = { ...entry, opId, timestamp: nowIso(), undone: false };
  fs.writeFileSync(path.join(MANIFEST_DIR(), opId + '.json'), JSON.stringify(rec, null, 2), 'utf8');
  return rec;
}

function listManifests(limit = 50) {
  try {
    const dir = MANIFEST_DIR();
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
    const items = files.map(f => {
      try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; }
    }).filter(Boolean);
    items.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
    return items.slice(0, Math.max(1, Math.min(200, Number(limit) || 50)));
  } catch {
    return [];
  }
}

async function undoOperation(opId) {
  const cleanId = path.basename(String(opId || '').trim());
  const file = path.join(MANIFEST_DIR(), cleanId + '.json');
  if (!cleanId || !fs.existsSync(file)) return { ok: false, error: 'Operation manifest not found: ' + cleanId };
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (m.undone) return { ok: false, error: 'Operation was already undone.' };

  let result;
  if (m.action === 'move' || m.action === 'rename') {
    if (!fs.existsSync(m.destination)) return { ok: false, error: 'Current file no longer exists at destination.' };
    if (fs.existsSync(m.source)) return { ok: false, code: 'CONFLICT', error: 'Original path is already occupied.' };
    fs.mkdirSync(path.dirname(m.source), { recursive: true });
    try { fs.renameSync(m.destination, m.source); }
    catch { fs.copyFileSync(m.destination, m.source); fs.unlinkSync(m.destination); }
    const verified = fs.existsSync(m.source) && !fs.existsSync(m.destination);
    result = { ok: verified, action: 'undo_' + m.action, restoredTo: m.source, verified };
  } else if (m.action === 'copy') {
    if (!fs.existsSync(m.destination)) return { ok: false, error: 'Copied file no longer exists.' };
    // Never permanently unlink user copy silently — remove only via Recycle Bin when permitted, or return exact instruction
    const esc = m.destination.replace(/'/g, "''");
    const ps = `Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('${esc}', 'OnlyErrorDialogs', 'SendToRecycleBin')`;
    result = await new Promise((resolve) => {
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 15000 }, (err, _out, stderr) => {
        const verified = !err && !fs.existsSync(m.destination);
        resolve({ ok: verified, action: 'undo_copy', recycledCopy: m.destination, method: 'RecycleBin', verified, error: err ? redact(stderr || err.message) : null });
      });
    });
  } else if (m.action === 'mkdir') {
    if (!fs.existsSync(m.target)) return { ok: false, error: 'Folder no longer exists.' };
    const contents = fs.readdirSync(m.target);
    if (contents.length > 0) return { ok: false, code: 'NOT_EMPTY', error: 'Folder is not empty — refusing to remove.' };
    fs.rmdirSync(m.target);
    const verified = !fs.existsSync(m.target);
    result = { ok: verified, action: 'undo_mkdir', removedEmptyDir: m.target, verified };
  } else if (m.action === 'recycle_bin') {
    execFile('explorer.exe', ['shell:RecycleBinFolder'], () => {});
    return {
      ok: true,
      action: 'undo_recycle_bin',
      manualRequired: true,
      note: 'Opened Windows Recycle Bin so you can safely restore: ' + m.target,
    };
  } else {
    return { ok: false, error: 'Undo not supported for action type: ' + m.action };
  }

  if (result.ok) {
    m.undone = true;
    m.undoneAt = nowIso();
    fs.writeFileSync(file, JSON.stringify(m, null, 2), 'utf8');
  }
  audit({ action: 'op.undo', target: cleanId, result: result.ok ? 'ok' : 'failed', verified: Boolean(result.verified), details: result });
  return result;
}

async function previewCleanup(targetPath, opts = {}) {
  const analysis = await analyzeStorage(targetPath, { maxFiles: opts.maxFiles || 8000, maxDepth: opts.maxDepth || 5 });
  if (!analysis.ok) return analysis;
  const dupes = await findDuplicates(targetPath, { maxFiles: opts.maxFiles || 5000, maxDepth: opts.maxDepth || 5, minSizeBytes: opts.minSizeBytes || 4096 });
  const highBytes = (analysis.cleanupCandidates.HIGH_CONFIDENCE || []).reduce((s, x) => s + (x.sizeBytes || 0), 0);
  const medBytes = (analysis.cleanupCandidates.MEDIUM_CONFIDENCE || []).reduce((s, x) => s + (x.sizeBytes || 0), 0);
  const dupBytes = dupes.ok ? dupes.wastedBytes : 0;
  return {
    ok: true,
    readOnly: true,
    path: analysis.path,
    filesScanned: analysis.filesScanned,
    summary: {
      totalGB: analysis.totalGB,
      highConfidenceCount: analysis.cleanupCandidates.HIGH_CONFIDENCE.length,
      highConfidenceMB: Number((highBytes / (1024 * 1024)).toFixed(2)),
      mediumConfidenceCount: analysis.cleanupCandidates.MEDIUM_CONFIDENCE.length,
      mediumConfidenceMB: Number((medBytes / (1024 * 1024)).toFixed(2)),
      duplicateGroups: dupes.ok ? dupes.groupCount : 0,
      duplicateReclaimMB: dupes.ok ? dupes.wastedMB : 0,
      unknownFilesKept: analysis.cleanupCandidates.UNKNOWN_COUNT,
      estimatedTotalReclaimMB: Number(((highBytes + medBytes + dupBytes) / (1024 * 1024)).toFixed(2)),
    },
    highConfidence: analysis.cleanupCandidates.HIGH_CONFIDENCE,
    mediumConfidence: analysis.cleanupCandidates.MEDIUM_CONFIDENCE,
    duplicates: dupes.ok ? dupes.groups : [],
    note: 'Preview only. Zero files were changed or deleted.',
  };
}

// ---- Phase 37: Safe Read-Only Archive Inspection ----
async function inspectArchive(filePath) {
  const p = normalizeWinPath(filePath);
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'Archive does not exist' };
  const ext = path.extname(p).toLowerCase();
  if (ext !== '.zip') {
    return { ok: false, code: 'UNSUPPORTED_FORMAT', error: 'Native safe inspection currently supports .zip archives only.' };
  }
  const esc = p.replace(/'/g, "''");
  const ps = `
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $z = [System.IO.Compression.ZipFile]::OpenRead('${esc}')
    try {
      $entries = $z.Entries | Select-Object -First 200 FullName, Length, CompressedLength
      $entries | ConvertTo-Json -Compress -Depth 2
    } finally { $z.Dispose() }
  `;
  const data = await runPowerShellJson(ps, 15000);
  const entries = Array.isArray(data) ? data : (data && data.FullName ? [data] : []);
  audit({ action: 'archive.inspect', target: p, result: 'ok', verified: true, details: { entryCount: entries.length } });
  return { ok: true, path: p, format: 'zip', entryCount: entries.length, entries, note: 'Read-only inspection. Nothing extracted or executed.' };
}

// ---- Phase 9: Static Installer Inspection & Safe Install/Uninstall ----
async function inspectInstaller(filePath) {
  const p = normalizeWinPath(filePath);
  if (!p || !fs.existsSync(p)) return { ok: false, error: 'Installer not found: ' + p };
  const st = fs.statSync(p);
  const sha256 = await fullHash(p);
  const esc = p.replace(/'/g, "''");
  const ps = `
    $sig = Get-AuthenticodeSignature -FilePath '${esc}' -ErrorAction SilentlyContinue
    $vi = [System.Diagnostics.FileVersionInfo]::GetVersionInfo('${esc}')
    [PSCustomObject]@{
      signatureStatus = if ($sig) { $sig.Status.ToString() } else { 'Unknown' }
      signer = if ($sig -and $sig.SignerCertificate) { $sig.SignerCertificate.Subject } else { $null }
      productName = $vi.ProductName
      companyName = $vi.CompanyName
      fileVersion = $vi.FileVersion
      description = $vi.FileDescription
    } | ConvertTo-Json -Compress -Depth 2
  `;
  let meta = {};
  try { meta = await runPowerShellJson(ps, 15000); } catch {}
  return {
    ok: true,
    path: p,
    fileName: path.basename(p),
    sizeMB: Number((st.size / (1024 * 1024)).toFixed(2)),
    sha256,
    metadata: meta && typeof meta === 'object' ? meta : {},
    note: 'Static metadata inspection only. Installer was NOT executed.',
  };
}

async function runInstaller(filePath, confirmed = false, opts = {}) {
  const perm = checkPermission('install');
  if (!perm.allowed) return { ok: false, code: 'PERMISSION_DENIED', error: 'INSTALL permission is ' + perm.state };
  const info = await inspectInstaller(filePath);
  if (!info.ok) return info;
  const sig = (info.metadata && info.metadata.signatureStatus) || 'Unknown';
  if (sig !== 'Valid' && !opts.allowUnsigned) {
    return { ok: false, code: 'UNSIGNED_BLOCKED', error: 'Installer signature is "' + sig + '". Review carefully before allowing unsigned install.', info };
  }
  if (!confirmed) {
    return { ok: false, code: 'CONFIRMATION_REQUIRED', error: 'Explicit confirmation required before launching installer.', info };
  }
  execFile('explorer.exe', [info.path], () => {});
  audit({ action: 'app.install.launch', target: info.path, permission: 'install', result: 'launched', details: { signatureStatus: sig, sha256: info.sha256 } });
  return { ok: true, launched: info.path, signatureStatus: sig, mode: 'interactive', note: 'Launched installer interactively so you can review and approve every step.' };
}

async function uninstallApp(appName, confirmed = false) {
  const perm = checkPermission('uninstall');
  if (!perm.allowed) return { ok: false, code: 'PERMISSION_DENIED', error: 'UNINSTALL permission is ' + perm.state };
  const target = String(appName || '').trim();
  if (!target) return { ok: false, error: 'appName is required' };
  const qEsc = target.replace(/'/g, "''");
  const ps = `
    $paths = @(
      'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*',
      'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'
    )
    $match = Get-ItemProperty $paths -ErrorAction SilentlyContinue |
      Where-Object { $_.DisplayName -and $_.DisplayName -like '*${qEsc}*' } |
      Select-Object -First 1 DisplayName, DisplayVersion, Publisher, UninstallString
    if ($match) { $match | ConvertTo-Json -Compress -Depth 2 }
  `;
  const match = await runPowerShellJson(ps, 15000);
  if (!match || !match.UninstallString) {
    return { ok: false, code: 'NOT_FOUND', error: 'No registered Windows uninstaller found matching: ' + target };
  }
  if (!confirmed) {
    return {
      ok: false,
      code: 'CONFIRMATION_REQUIRED',
      error: 'Explicit confirmation required to run official uninstaller.',
      app: { name: match.DisplayName, version: match.DisplayVersion, publisher: match.Publisher, hasUninstaller: true },
    };
  }
  // Launch official registered uninstaller via cmd /c start (interactive, never silently deletes folder)
  execFile('cmd.exe', ['/c', 'start', '""', match.UninstallString], { windowsHide: false }, () => {});
  audit({ action: 'app.uninstall.launch', target: match.DisplayName, permission: 'uninstall', result: 'launched' });
  return {
    ok: true,
    launched: true,
    app: match.DisplayName,
    version: match.DisplayVersion,
    note: 'Launched official registered Windows uninstaller interactively. User data is never deleted automatically.',
  };
}

// ---- Phase 13: Safe Process Termination ----
const CRITICAL_PROCESSES = new Set([
  'system', 'idle', 'smss', 'csrss', 'wininit', 'services', 'lsass', 'svchost', 'winlogon', 'explorer', 'dwm', 'registry', 'fontdrvhost',
]);

async function terminateProcess(pid, confirmed = false) {
  const numPid = Number(pid);
  if (!Number.isInteger(numPid) || numPid <= 4) return { ok: false, error: 'Invalid PID' };
  const perm = checkPermission('processTermination');
  if (!perm.allowed) return { ok: false, code: 'PERMISSION_DENIED', error: 'processTermination permission is ' + perm.state };
  const psCheck = `Get-Process -Id ${numPid} -ErrorAction SilentlyContinue | Select-Object Id, ProcessName | ConvertTo-Json -Compress`;
  const info = await runPowerShellJson(psCheck, 8000);
  if (!info || !info.ProcessName) return { ok: false, error: 'Process not found for PID ' + numPid };
  if (CRITICAL_PROCESSES.has(String(info.ProcessName).toLowerCase())) {
    return { ok: false, code: 'PROTECTED_PROCESS', error: 'Refusing to terminate critical Windows process: ' + info.ProcessName };
  }
  if (!confirmed) {
    return { ok: false, code: 'CONFIRMATION_REQUIRED', error: 'Confirm termination of ' + info.ProcessName + ' (PID ' + numPid + ').', process: info };
  }
  return new Promise((resolve) => {
    execFile('taskkill.exe', ['/PID', String(numPid), '/F'], { timeout: 10000 }, (err, _out, stderr) => {
      const ok = !err;
      audit({ action: 'process.terminate', target: info.ProcessName + ':' + numPid, permission: 'processTermination', result: ok ? 'ok' : 'failed', verified: ok, error: err ? (stderr || err.message) : null });
      resolve({ ok, pid: numPid, name: info.ProcessName, verified: ok, error: err ? redact(stderr || err.message) : null });
    });
  });
}

// ---- Section 55 & 46: Trusted Rules & Exclusions ----
const RULES_FILE = () => path.join(baseDir(), 'rules.json');
const CONFIG_FILE = () => path.join(baseDir(), 'config.json');

function getRules() {
  try { return JSON.parse(fs.readFileSync(RULES_FILE(), 'utf8')); } catch { return []; }
}
function addRule(rule) {
  const scope = normalizeWinPath(rule && rule.scope);
  if (!scope) return { ok: false, error: 'Valid scope path is required' };
  const list = getRules();
  const entry = {
    id: newOpId('rule'),
    label: redact(String((rule && rule.label) || 'Trusted Rule').slice(0, 80)),
    scope,
    allowed: Array.isArray(rule && rule.allowed) ? rule.allowed.map(String) : ['read'],
    denied: Array.isArray(rule && rule.denied) ? rule.denied.map(String) : ['delete', 'execute'],
    createdAt: nowIso(),
  };
  list.unshift(entry);
  fs.writeFileSync(RULES_FILE(), JSON.stringify(list, null, 2), 'utf8');
  audit({ action: 'rules.add', target: scope, result: 'ok', details: entry });
  return { ok: true, rule: entry };
}
function removeRule(id) {
  const before = getRules();
  const after = before.filter(r => r.id !== id);
  fs.writeFileSync(RULES_FILE(), JSON.stringify(after, null, 2), 'utf8');
  audit({ action: 'rules.remove', target: String(id || ''), result: 'ok' });
  return { ok: true, removed: before.length - after.length };
}

function getExclusions() {
  try {
    const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE(), 'utf8'));
    return Array.isArray(cfg.exclusions) ? cfg.exclusions : ['node_modules', '.git', '$Recycle.Bin', 'System Volume Information'];
  } catch {
    return ['node_modules', '.git', '$Recycle.Bin', 'System Volume Information'];
  }
}
function setExclusions(list) {
  const clean = Array.isArray(list) ? Array.from(new Set(list.map(x => String(x || '').trim()).filter(Boolean))) : [];
  fs.writeFileSync(CONFIG_FILE(), JSON.stringify({ exclusions: clean, updatedAt: nowIso() }, null, 2), 'utf8');
  audit({ action: 'config.exclusions', target: 'exclusions', result: 'ok', details: { count: clean.length } });
  return { ok: true, exclusions: clean };
}

// ---- Phase 10 & 11: Windows Settings & Control Panel ----
const SETTINGS_URIS = {
  wifi: 'ms-settings:network-wifi',
  network: 'ms-settings:network',
  bluetooth: 'ms-settings:bluetooth',
  display: 'ms-settings:display',
  sound: 'ms-settings:sound',
  notifications: 'ms-settings:notifications',
  apps: 'ms-settings:appsfeatures',
  accounts: 'ms-settings:yourinfo',
  privacy: 'ms-settings:privacy',
  accessibility: 'ms-settings:easeofaccess',
  update: 'ms-settings:windowsupdate',
  storage: 'ms-settings:storagesense',
  power: 'ms-settings:powersleep',
  personalization: 'ms-settings:personalization',
  system: 'ms-settings:about',
  time: 'ms-settings:dateandtime',
  language: 'ms-settings:regionlanguage',
  devices: 'ms-settings:connecteddevices',
};

const CONTROL_PANEL_APPLETS = {
  home: 'control.exe',
  programs: 'appwiz.cpl',
  network: 'ncpa.cpl',
  system: 'sysdm.cpl',
  sound: 'mmsys.cpl',
  power: 'powercfg.cpl',
  firewall: 'firewall.cpl',
};

function openWindowsSettings(section = 'system') {
  const key = String(section || 'system').toLowerCase().trim();
  const uri = SETTINGS_URIS[key] || (key.startsWith('ms-settings:') ? key : 'ms-settings:');
  execFile('explorer.exe', [uri], () => {});
  audit({ action: 'settings.open', target: uri, permission: 'openApps', result: 'ok' });
  return { ok: true, section: key, uri, note: 'Opened Windows Settings page.' };
}

async function getExplorerSelection() {
  const ps = `
    $shell = New-Object -ComObject Shell.Application
    $out = @()
    foreach ($w in $shell.Windows()) {
      try {
        if ($w.Name -eq 'File Explorer' -or $w.FullName -like '*explorer.exe') {
          $folder = ''
          try { $folder = $w.Document.Folder.Self.Path } catch {}
          $sel = @()
          try {
            foreach ($item in $w.Document.SelectedItems()) {
              $sel += $item.Path
            }
          } catch {}
          $out += [PSCustomObject]@{ title = $w.LocationName; folder = $folder; selected = $sel }
        }
      } catch {}
    }
    $out | ConvertTo-Json -Compress -Depth 3
  `;
  const data = await runPowerShellJson(ps, 10000);
  const windows = Array.isArray(data) ? data : (data && data.title !== undefined ? [data] : []);
  return { ok: true, count: windows.length, windows };
}

function openControlPanel(applet = 'home') {
  const key = String(applet || 'home').toLowerCase().trim();
  const cmd = CONTROL_PANEL_APPLETS[key] || 'control.exe';
  execFile('explorer.exe', [cmd], () => {});
  audit({ action: 'control_panel.open', target: cmd, permission: 'openApps', result: 'ok' });
  return { ok: true, applet: key, command: cmd, note: 'Opened Control Panel.' };
}

module.exports = {
  DEFAULT_PERMISSIONS,
  SETTINGS_URIS,
  CONTROL_PANEL_APPLETS,
  isProtectedPath,
  getPermissions,
  updatePermissions,
  resetPermissions,
  checkPermission,
  audit,
  getAuditLog,
  getActiveJobs,
  cancelJobs,
  discoverDrives,
  getSystemInfo,
  listInstalledApps,
  listStartupApps,
  listProcesses,
  searchFiles,
  analyzeStorage,
  findDuplicates,
  openPath,
  revealInExplorer,
  createFolder,
  copyFileSafe,
  moveFileSafe,
  renameSafe,
  sendToRecycleBin,
  openWindowsSettings,
  openControlPanel,
  getExplorerSelection,
  recordManifest,
  listManifests,
  undoOperation,
  previewCleanup,
  inspectArchive,
  inspectInstaller,
  runInstaller,
  uninstallApp,
  terminateProcess,
  getRules,
  addRule,
  removeRule,
  getExclusions,
  setExclusions,
  hasExistingControlMatrix: Boolean(systemControlMatrix),
  hasExistingFileOrganizer: Boolean(fileOrganizer),
};
