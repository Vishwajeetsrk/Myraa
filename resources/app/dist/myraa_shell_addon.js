(function () {
  'use strict';
  /**
   * MYRAA Shell Addon (Quiet Polish Pass):
   * - Slim 28px bottom status rail with real live backend counts (zero overlap).
   * - Capability Center & Command Palette (Ctrl+K) with real brand icons &
   *   semantic status badges.
   * - Instant open/close on Ctrl+K (per emil-design-eng frequency rule).
   */
  var API = {
    capabilities: '/api/capabilities',
    health: '/api/health-manager/last',
    skills: '/api/skills-v2/summary',
    connectors: '/api/connectors-v2/list',
    agents: '/api/agents-v2/agents',
    tasks: '/api/tasks/summary',
    actions: '/api/actions/list?limit=500',
    presets: '/api/mcp-v2/presets',
    version: '/api/health',
  };

  async function json(path) {
    try {
      var r = await fetch(path, { cache: 'no-store' });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function icoBrand(name, size, fallback) {
    return window.MyraaIcons ? window.MyraaIcons.brand(name, size || 16, fallback) : '';
  }
  function icoUi(name, size) {
    return window.MyraaIcons ? window.MyraaIcons.ui(name, size || 14) : '';
  }
  function badge(status, label) {
    return window.MyraaIcons ? window.MyraaIcons.statusBadge(status, label) : String(label || status || '');
  }

  function railSeg(label, value) {
    var s = el('span', 'rail-item');
    var k = el('span', '', label);
    var v = el('strong', '', value);
    s.appendChild(k);
    s.appendChild(v);
    return s;
  }

  // --- real slim 28px bottom status rail ------------------------------------
  function statusStrip() {
    var bar = document.getElementById('myraa-unified-status');
    if (!bar) {
      bar = el('div');
      bar.id = 'myraa-unified-status';
      bar.setAttribute('role', 'status');
      bar.setAttribute('tabindex', '0');
      bar.title = 'Open Capability Center (all counts are live backend state)';
      document.body.appendChild(bar);
      bar.addEventListener('click', function () { openCapabilityCenter(); });
      bar.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCapabilityCenter(); } });
    }
    Promise.all([
      json(API.version), json(API.skills), json(API.connectors),
      json(API.agents), json(API.tasks), json(API.presets),
    ]).then(function (a) {
      var v = a[0] || {};
      var sk = a[1] || {};
      var cn = a[2] || {};
      var ag = a[3] || {};
      var tk = a[4] || {};
      var mp = a[5] || {};
      var connectors = Array.isArray(cn.connectors) ? cn.connectors : [];
      var connected = connectors.filter(function (c) { return c.status === 'READY'; }).length;

      bar.innerHTML = '';
      var left = el('div', 'rail-left');
      left.appendChild(el('span', 'dot'));
      var ver = railSeg('MYRAA', v.version || '...');
      left.appendChild(ver);
      left.appendChild(el('span', 'sep'));
      left.appendChild(railSeg('Skills', sk.installed != null ? String(sk.installed) : '--'));
      left.appendChild(el('span', 'sep'));
      left.appendChild(railSeg('Connectors', connected + '/' + (connectors.length || '--')));
      left.appendChild(el('span', 'sep'));
      left.appendChild(railSeg('Agents', ag.count != null ? String(ag.count) : '--'));
      left.appendChild(el('span', 'sep'));
      left.appendChild(railSeg('Tasks', tk.total != null ? String(tk.total) : '0'));
      left.appendChild(el('span', 'sep'));
      left.appendChild(railSeg('MCP', mp.count != null ? String(mp.count) : '--'));

      var right = el('div', 'rail-right');
      var kbd = el('span', 'rail-kbd');
      kbd.innerHTML = icoUi('command', 11) + '<span>Ctrl+K</span>';
      kbd.addEventListener('click', function (e) { e.stopPropagation(); openPalette(); });
      right.appendChild(kbd);

      bar.appendChild(left);
      bar.appendChild(right);
    });
  }

  // --- Capability Center -----------------------------------------------------
  function openCapabilityCenter() {
    var root = document.getElementById('myraa-capability-center');
    if (!root) {
      root = el('div');
      root.id = 'myraa-capability-center';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'MYRAA Capability Center');
      root.innerHTML =
        '<div class="box">'
        + '<div class="input-wrap">' + icoUi('search', 16)
        + '<input id="myraa-capability-input" placeholder="Search real skills, actions, and connectors...">'
        + '</div>'
        + '<div id="myraa-capability-results"></div>'
        + '<div class="palette-foot"><span>Live backend registries only</span><span>ESC to close</span></div>'
        + '</div>';
      root.addEventListener('click', function (e) { if (e.target === root) close(); });
      document.body.appendChild(root);
      var input = document.getElementById('myraa-capability-input');
      input.addEventListener('input', function () { searchCapabilities(input.value, document.getElementById('myraa-capability-results')); });
    }
    root.classList.add('open');
    var field = document.getElementById('myraa-capability-input');
    if (field) { field.focus(); searchCapabilities(field.value || '', document.getElementById('myraa-capability-results')); }
  }

  function addResult(container, iconHtml, kind, title, rightHtml) {
    var row = el('div', 'result');
    var main = el('div', 'result-main');
    if (iconHtml) {
      var ic = el('span');
      ic.innerHTML = iconHtml;
      main.appendChild(ic);
    }
    var txt = el('div');
    txt.appendChild(el('div', 'kind', kind));
    txt.appendChild(el('div', '', title));
    main.appendChild(txt);
    row.appendChild(main);
    var right = el('div', 'meta');
    if (rightHtml) right.innerHTML = rightHtml;
    row.appendChild(right);
    container.appendChild(row);
    return row;
  }

  function searchCapabilities(query, container) {
    if (!container) return;
    container.innerHTML = '';
    var q = (query || '').trim().toLowerCase();
    var words = q.split(/\s+/).filter(Boolean);
    Promise.all([json(API.skills), json(API.actions), json(API.connectors), json(API.presets)]).then(function (a) {
      var sk = (a[0] && a[0].installed) || 0;
      var actions = (a[1] && a[1].actions) || [];
      var connectors = (a[2] && a[2].connectors) || [];
      var presets = (a[3] && a[3].presets) || [];
      if (!words.length) {
        addResult(container, icoUi('sparkles', 16), 'skills', sk + ' SKILL.md manifests verified on disk', badge('READY', 'Verified'));
        connectors.slice(0, 6).forEach(function (c) {
          addResult(container, icoBrand(c.name || c.id, 17), 'connector', c.name || c.id, badge(c.status, c.status));
        });
        if (presets.length) {
          addResult(container, icoBrand('mcp', 16), 'mcp presets', presets.length + ' MCP server presets available', badge('READY', presets.length + ' ready'));
        }
        return;
      }
      var matches = actions.filter(function (x) {
        return words.some(function (w) { return ((x.id || '') + ' ' + (x.description || '')).toLowerCase().indexOf(w) !== -1; });
      }).slice(0, 10);
      matches.forEach(function (m) {
        addResult(container, icoUi('bolt', 15), 'action', m.id, badge(m.confirmationRequired ? 'WARNING' : 'READY', m.risk || (m.confirmationRequired ? 'Approval' : 'Auto')));
      });
      connectors.filter(function (c) {
        return words.some(function (w) { return ((c.id || '') + ' ' + (c.name || '') + ' ' + (c.summary || '')).toLowerCase().indexOf(w) !== -1; });
      }).slice(0, 6).forEach(function (c) {
        addResult(container, icoBrand(c.name || c.id, 17), 'connector', c.name || c.id, badge(c.status, c.status));
      });
      presets.filter(function (p) {
        return words.some(function (w) { return ((p.id || '') + ' ' + (p.name || '') + ' ' + (p.description || '')).toLowerCase().indexOf(w) !== -1; });
      }).slice(0, 6).forEach(function (p) {
        addResult(container, icoBrand(p.name || p.id, 17, 'plug'), 'mcp', p.name || p.id, badge('READY', p.transport || 'MCP'));
      });
      if (!container.children.length) addResult(container, icoUi('search', 15), 'none', 'No matching capability', 'Real registries only');
    });
  }

  // --- Command Palette (Ctrl+K, instant open/close) --------------------------
  var selectedPaletteIdx = -1;

  function updatePaletteSelection(container) {
    var rows = container.querySelectorAll('.result[data-cmd]');
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('is-selected', i === selectedPaletteIdx);
      if (i === selectedPaletteIdx) rows[i].scrollIntoView({ block: 'nearest' });
    }
  }

  function openPalette() {
    var root = document.getElementById('myraa-command-palette');
    if (!root) {
      root = el('div');
      root.id = 'myraa-command-palette';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'MYRAA Command Palette');
      root.innerHTML =
        '<div class="box">'
        + '<div class="input-wrap">' + icoUi('search', 16)
        + '<input placeholder="Jump to settings, drives, apps, diagnostics...">'
        + '</div>'
        + '<div id="myraa-command-results"></div>'
        + '<div class="palette-foot"><span>Arrow keys to navigate · Enter to run</span><span>ESC to close</span></div>'
        + '</div>';
      root.addEventListener('click', function (e) { if (e.target === root) close(); });
      document.body.appendChild(root);
      var input = root.querySelector('input');
      var results = root.querySelector('#myraa-command-results');
      input.addEventListener('input', function () { selectedPaletteIdx = 0; searchPalette(input.value, results); });
      input.addEventListener('keydown', function (e) {
        var rows = results.querySelectorAll('.result[data-cmd]');
        if (!rows.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); selectedPaletteIdx = (selectedPaletteIdx + 1) % rows.length; updatePaletteSelection(results); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); selectedPaletteIdx = (selectedPaletteIdx - 1 + rows.length) % rows.length; updatePaletteSelection(results); }
        else if (e.key === 'Enter' && selectedPaletteIdx >= 0 && rows[selectedPaletteIdx]) { e.preventDefault(); rows[selectedPaletteIdx].click(); }
      });
    }
    root.classList.add('open');
    selectedPaletteIdx = 0;
    var field = root.querySelector('input');
    if (field) { field.value = ''; field.focus(); searchPalette('', root.querySelector('#myraa-command-results')); }
  }

  function searchPalette(query, container) {
    if (!container) return;
    container.innerHTML = '';
    var q = (query || '').trim().toLowerCase();
    var targets = [
      [icoUi('sparkles', 16), 'Capability Center', 'Inspect live skills, connectors, and MCP presets', openCapabilityCenter],
      [icoUi('settings', 16), 'Settings Workspace', 'Providers, connectors, screen consent, and security', function () { if (window.__myraaSettings) window.__myraaSettings.open(); }],
      [icoUi('monitor', 16), 'Toggle Screen HUD', 'Expand or collapse real-time screen awareness', function () { if (window.__myraaScreenHud) window.__myraaScreenHud.toggle(); }],
      [icoUi('bolt', 16), 'App Control & Learn', 'Native Win32 windows & semantic UI Automation', function () { if (window.openMyraaUniversalControl) window.openMyraaUniversalControl(); }],
      [icoUi('hardDrive', 16), 'Drives & Storage', 'Read-only C:, D:, E: discovery', function () { window.open('/api/drive-agent/drives', '_blank'); }],
      [icoUi('shield', 16), 'Drive Permissions', 'Inspect least-privilege permission defaults', function () { window.open('/api/drive-agent/permissions', '_blank'); }],
      [icoBrand('windows', 16), 'Installed Apps', 'Registry-backed Windows software inventory', function () { window.open('/api/drive-agent/apps', '_blank'); }],
      [icoUi('cpu', 16), 'Top Processes (CPU/RAM)', 'Inspect resource-heavy Windows processes', function () { window.open('/api/drive-agent/processes?limit=25', '_blank'); }],
      [icoBrand('windows', 16), 'Open Control Panel', 'Launch Windows Control Panel', function () { fetch('/api/drive-agent/control-panel/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ applet: 'home' }) }); }],
      [icoBrand('windows', 16), 'Open Display Settings', 'Launch Windows ms-settings:display', function () { fetch('/api/drive-agent/settings/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section: 'display' }) }); }],
      [icoUi('activity', 16), 'Health report', 'Open live diagnostics report', function () { window.open('/api/diagnostics-center/report', '_blank'); }],
      [icoUi('layers', 16), 'Tasks', 'Open persisted task registry', function () { window.open('/api/tasks/list', '_blank'); }],
    ];
    targets.filter(function (t) { return !q || (t[1] + ' ' + t[2]).toLowerCase().indexOf(q) !== -1; })
      .forEach(function (t, idx) {
        var row = addResult(container, t[0], 'command', t[1], t[2]);
        row.setAttribute('data-cmd', '1');
        if (idx === selectedPaletteIdx) row.classList.add('is-selected');
        row.addEventListener('click', function () { close(); t[3](); });
      });
  }

  function close() {
    ['myraa-command-palette', 'myraa-capability-center'].forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.classList.remove('open');
    });
  }

  function truthfulBadges() {
    var nodes = document.querySelectorAll('[class*="badge"]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.textContent.trim() === 'VERIFIED') n.textContent = 'UNVERIFIED';
      if (n.textContent.trim() === 'ACTIVE' && /skill/i.test(n.parentElement ? n.parentElement.textContent : '')) {
        n.textContent = 'MANIFEST VERIFIED';
      }
    }
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
    if (e.key === 'Escape') close();
  });

  function init() {
    if (!document.body) return;
    statusStrip();
    setInterval(statusStrip, 15000);
    truthfulBadges();
    if (window.MutationObserver) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return;
        pending = true;
        setTimeout(function () { pending = false; truthfulBadges(); }, 400);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init, { once: true });

  window.__myraaShell = {
    refreshStatus: statusStrip,
    openCommandPalette: openPalette,
    openCapabilityCenter: openCapabilityCenter,
    setPresenceState: function (state) {
      var dot = document.querySelector('#myraa-unified-status .dot');
      if (dot) dot.setAttribute('data-state', state || 'IDLE');
      var bar = document.getElementById('myraa-unified-status');
      if (bar) bar.setAttribute('data-presence', state || 'IDLE');
    },
  };
})();
