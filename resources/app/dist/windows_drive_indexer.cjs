'use strict';
/**
 * MYRAA — Background Storage Metadata Indexer (with fs.watch)
 * Stores safe metadata ONLY (path, name, ext, size, mtime). Never reads or
 * stores private file contents. Supports pause/resume, exclusions, rebuild,
 * clear, and instant offline search. Zero emojis.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

function indexDir() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const d = path.join(appData, 'MYRAA', 'drive_agent');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

const INDEX_FILE = () => path.join(indexDir(), 'storage_index.json');

class DriveIndexer {
  constructor() {
    this.entries = new Map(); // lowerPath -> metadata
    this.watchers = new Map(); // rootPath -> FSWatcher
    this.roots = [];
    this.paused = false;
    this.building = false;
    this.lastBuiltAt = null;
    this.exclusions = ['node_modules', '.git', '$Recycle.Bin', 'System Volume Information', '__pycache__'];
    this._load();
  }

  _load() {
    try {
      if (!fs.existsSync(INDEX_FILE())) return;
      const raw = JSON.parse(fs.readFileSync(INDEX_FILE(), 'utf8'));
      this.roots = Array.isArray(raw.roots) ? raw.roots : [];
      this.lastBuiltAt = raw.lastBuiltAt || null;
      if (Array.isArray(raw.items)) {
        for (const it of raw.items) {
          if (it && it.path) this.entries.set(it.path.toLowerCase(), it);
        }
      }
    } catch {}
  }

  _save() {
    try {
      const items = Array.from(this.entries.values()).slice(0, 50000);
      fs.writeFileSync(INDEX_FILE(), JSON.stringify({
        roots: this.roots,
        lastBuiltAt: this.lastBuiltAt,
        count: items.length,
        items,
      }), 'utf8');
    } catch {}
  }

  _isExcluded(nameOrPath) {
    const low = String(nameOrPath || '').toLowerCase();
    if (low.startsWith('c:\\windows') || low.startsWith('c:\\program files')) return true;
    return this.exclusions.some(ex => low.includes(ex.toLowerCase()));
  }

  setExclusions(list) {
    if (Array.isArray(list)) {
      this.exclusions = Array.from(new Set(list.map(x => String(x || '').trim()).filter(Boolean)));
    }
    return this.exclusions;
  }

  status() {
    return {
      ok: true,
      building: this.building,
      paused: this.paused,
      entryCount: this.entries.size,
      watchedRoots: Array.from(this.watchers.keys()),
      roots: this.roots,
      lastBuiltAt: this.lastBuiltAt,
      exclusions: this.exclusions,
    };
  }

  pause() {
    this.paused = true;
    return this.status();
  }

  resume() {
    this.paused = false;
    return this.status();
  }

  clear() {
    for (const w of this.watchers.values()) {
      try { w.close(); } catch {}
    }
    this.watchers.clear();
    this.entries.clear();
    this.roots = [];
    this.lastBuiltAt = null;
    try { if (fs.existsSync(INDEX_FILE())) fs.unlinkSync(INDEX_FILE()); } catch {}
    return this.status();
  }

  _attachWatcher(rootPath) {
    if (this.watchers.has(rootPath)) return;
    try {
      const watcher = fs.watch(rootPath, { recursive: true }, (_ev, filename) => {
        if (this.paused || !filename) return;
        const full = path.join(rootPath, filename);
        if (this._isExcluded(full)) return;
        const key = full.toLowerCase();
        try {
          const st = fs.statSync(full);
          if (st.isFile()) {
            this.entries.set(key, {
              name: path.basename(full),
              path: full,
              ext: path.extname(full).toLowerCase(),
              sizeBytes: st.size,
              mtimeMs: st.mtimeMs,
            });
          }
        } catch {
          this.entries.delete(key);
        }
      });
      watcher.on('error', () => {});
      this.watchers.set(rootPath, watcher);
    } catch {}
  }

  async build(roots, opts = {}) {
    if (this.building) return { ok: false, error: 'Index build already in progress' };
    const list = (Array.isArray(roots) && roots.length ? roots : [path.join(os.homedir(), 'Documents'), path.join(os.homedir(), 'Downloads')]).map(r => path.resolve(String(r)));
    const maxDepth = Math.max(1, Math.min(8, Number(opts.maxDepth) || 4));
    const maxFiles = Math.max(100, Math.min(40000, Number(opts.maxFiles) || 15000));

    this.building = true;
    this.paused = false;
    let scanned = 0;

    const walk = (dir, depth) => {
      if (this.paused || depth > maxDepth || scanned >= maxFiles) return;
      if (this._isExcluded(dir)) return;
      let entries;
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        if (this.paused || scanned >= maxFiles) return;
        if (this._isExcluded(e.name)) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          walk(full, depth + 1);
        } else {
          try {
            const st = fs.statSync(full);
            scanned++;
            this.entries.set(full.toLowerCase(), {
              name: e.name,
              path: full,
              ext: path.extname(e.name).toLowerCase(),
              sizeBytes: st.size,
              mtimeMs: st.mtimeMs,
            });
          } catch {}
        }
      }
    };

    try {
      for (const r of list) {
        if (!fs.existsSync(r)) continue;
        walk(r, 0);
        if (!this.roots.includes(r)) this.roots.push(r);
        this._attachWatcher(r);
      }
      this.lastBuiltAt = new Date().toISOString();
      this._save();
      return { ok: true, scanned, ...this.status() };
    } finally {
      this.building = false;
    }
  }

  search(query = '', opts = {}) {
    const q = String(query || '').trim().toLowerCase();
    const ext = opts.extension ? (String(opts.extension).toLowerCase().startsWith('.') ? String(opts.extension).toLowerCase() : '.' + String(opts.extension).toLowerCase()) : '';
    const minBytes = Number(opts.minSizeBytes) || 0;
    const limit = Math.max(1, Math.min(300, Number(opts.limit) || 50));
    const matches = [];
    for (const it of this.entries.values()) {
      if (q && !it.name.toLowerCase().includes(q) && !it.path.toLowerCase().includes(q)) continue;
      if (ext && it.ext !== ext) continue;
      if (it.sizeBytes < minBytes) continue;
      matches.push(it);
      if (matches.length >= limit) break;
    }
    return { ok: true, count: matches.length, indexedTotal: this.entries.size, results: matches };
  }
}

module.exports = new DriveIndexer();
