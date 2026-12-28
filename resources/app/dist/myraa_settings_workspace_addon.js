(function () {
  'use strict';
  /**
   * MYRAA Settings Workspace (Quiet Polish Pass):
   * - Real brand icons for every AI provider & connector.
   * - Semantic status pills (color + readable text).
   * - Real backend state only; no fake toggles.
   */
  var ID = 'myraa-settings-workspace';
  var activeId = 'screen';

  var SECTIONS = [
    { id: 'general', label: 'General', icon: 'settings', api: '/api/health', note: 'Runtime version from version.json' },
    { id: 'voice', label: 'Voice', icon: 'mic', api: '/api/live/status', note: 'Live WebSocket state' },
    { id: 'intelligence', label: 'Intelligence', icon: 'cpu', api: '/api/providers/adapters', note: 'Configured AI model providers' },
    { id: 'screen', label: 'Screen Intelligence', icon: 'monitor', api: '/api/screen-awareness/status', note: 'Consent-gated observation' },
    { id: 'skills', label: 'Skills', icon: 'sparkles', api: '/api/skills-v2/summary', note: 'Verified SKILL.md manifests on disk' },
    { id: 'connectors', label: 'Connectors', icon: 'plug', api: '/api/connectors-v2/list', note: 'Real auth/health status only' },
    { id: 'memory', label: 'Memory', icon: 'database', api: '/api/projects-v2/memory-overview', note: 'Real store counts' },
    { id: 'security', label: 'Security', icon: 'shield', api: '/api/permissions', note: 'Permission broker state' },
    { id: 'diagnostics', label: 'Diagnostics', icon: 'activity', api: '/api/diagnostics-center/last', note: 'Last real health check run' },
  ];

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icoUi(name, size) {
    return window.MyraaIcons ? window.MyraaIcons.ui(name, size || 14) : '';
  }
  function icoBrand(name, size, fallback) {
    return window.MyraaIcons ? window.MyraaIcons.brand(name, size || 18, fallback) : '';
  }
  function badge(status, label) {
    return window.MyraaIcons ? window.MyraaIcons.statusBadge(status, label) : esc(label || status || '');
  }

  async function json(path) {
    try {
      var r = await fetch(path, { cache: 'no-store' });
      if (!r.ok) return { ok: false, code: 'HTTP_' + r.status };
      return await r.json();
    } catch (e) { return { ok: false, code: 'UNAVAILABLE' }; }
  }

  function renderSection(section, data) {
    var h = '<div class="myraa-set-head"><h3>' + esc(section.label) + '</h3><span>' + esc(section.note) + '</span></div>';
    if (!data || data.ok === false) {
      return h + '<p class="myraa-set-muted">UNAVAILABLE' + (data && data.code ? ' (' + esc(data.code) + ')' : '') + '</p>';
    }
    if (section.id === 'screen') {
      h += '<div class="myraa-set-row"><span>Screen awareness</span>' + badge(data.enabled ? 'ACTIVE' : 'PAUSED', data.enabled ? 'ON' : 'OFF') + '</div>';
      h += '<div class="myraa-set-row"><span>Last changed</span><b>' + esc(data.updatedAt || 'never') + '</b></div>';
      h += '<div style="margin-top:14px;"><button id="myraa-consent-toggle" class="' + (data.enabled ? 'is-on' : '') + '" data-enabled="' + (data.enabled ? 'true' : 'false') + '">'
        + (data.enabled ? 'Disable screen awareness' : 'Enable screen awareness') + '</button></div>';
      h += '<p class="myraa-set-muted" style="margin-top:10px;">Consent is stored in screen_awareness_consent.json. No capture occurs while OFF.</p>';
      return h;
    }
    if (section.id === 'general') {
      return h
        + '<div class="myraa-set-row"><span>MYRAA version</span><b>' + esc(data.version) + '</b></div>'
        + '<div class="myraa-set-row"><span>Runtime status</span>' + badge(data.status || 'OK', data.status || 'OK') + '</div>';
    }
    if (section.id === 'voice') {
      return h
        + '<div class="myraa-set-row"><span>Live state</span>' + badge(data.status || 'READY', data.status || 'READY') + '</div>'
        + '<div class="myraa-set-row"><span>Source</span><b>' + esc(data.statusSource || 'live') + '</b></div>'
        + '<div class="myraa-set-row"><span>Active connections</span><b>' + esc(data.activeConnections == null ? 0 : data.activeConnections) + '</b></div>';
    }
    if (section.id === 'skills') {
      return h
        + '<div class="myraa-set-row"><span>Catalogued</span><b>' + esc(data.catalogued) + '</b></div>'
        + '<div class="myraa-set-row"><span>Verified SKILL.md</span>' + badge('READY', String(data.installed) + ' verified') + '</div>'
        + '<p class="myraa-set-muted" style="margin-top:10px;">Manifest verification is distinct from GUI execution. Unsupported replay steps fail closed.</p>';
    }
    if (section.id === 'intelligence') {
      var adapters = data.adapters || [];
      return h + '<div class="myraa-set-grid">' + adapters.map(function (a) {
        return '<div class="myraa-set-card">'
          + '<div class="myraa-set-card-head">'
          + '<span class="myraa-set-card-title">' + icoBrand(a.id || a.label, 18, 'cpu') + '<span>' + esc(a.label) + '</span></span>'
          + badge(a.configured ? 'CONFIGURED' : 'UNAVAILABLE', a.configured ? 'Ready' : 'No key')
          + '</div>'
          + '<div>Env: <code>' + esc(a.keyEnv || 'local') + '</code></div>'
          + '<div>Chat: ' + esc(a.implemented && a.implemented.chat ? 'Ready' : 'Not implemented') + '</div>'
          + '</div>';
      }).join('') + '</div><p class="myraa-set-muted">API keys are never displayed in the UI.</p>';
    }
    if (section.id === 'connectors') {
      var list = data.connectors || [];
      return h + '<div class="myraa-set-grid">' + list.map(function (c) {
        return '<div class="myraa-set-card">'
          + '<div class="myraa-set-card-head">'
          + '<span class="myraa-set-card-title">' + icoBrand(c.name || c.id, 18, 'plug') + '<span>' + esc(c.name) + '</span></span>'
          + badge(c.status, c.status)
          + '</div>'
          + '<div>Auth: ' + esc(c.authType || 'none') + '</div>'
          + '</div>';
      }).join('') + '</div><p class="myraa-set-muted">Status reflects real auth/health checks only.</p>';
    }
    if (section.id === 'memory') {
      return h + (data.sources || []).map(function (s) {
        return '<div class="myraa-set-row"><span>' + esc(s.name) + '</span><b>' + (s.count == null ? 'UNAVAILABLE' : esc(s.count)) + '</b></div>';
      }).join('');
    }
    if (section.id === 'security') {
      return h
        + '<div class="myraa-set-row"><span>Permission broker</span>' + badge(data.ok ? 'READY' : 'UNAVAILABLE', data.ok ? 'Active' : 'Unavailable') + '</div>'
        + '<p class="myraa-set-muted" style="margin-top:10px;">Risk policies are enforced server-side by the approval broker.</p>';
    }
    if (section.id === 'diagnostics') {
      return h
        + '<div class="myraa-set-row"><span>Last check run</span><b>' + esc(data.generatedAt || 'never') + '</b></div>'
        + '<div class="myraa-set-row"><span>Checks recorded</span><b>' + esc(data.checks == null ? 'UNAVAILABLE' : data.checks) + '</b></div>';
    }
    return h + '<pre class="myraa-set-muted">' + esc(JSON.stringify(data).slice(0, 1200)) + '</pre>';
  }

  function ensure() {
    if (document.getElementById(ID)) return;
    var root = document.createElement('section');
    root.id = ID;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'MYRAA Settings Workspace');
    root.innerHTML = '<div class="myraa-set-box"><header><h2>' + icoUi('settings', 16) + '<span>MYRAA Settings</span></h2>'
      + '<input id="myraa-set-search" placeholder="Search sections..." aria-label="Search settings">'
      + '<button id="myraa-set-close" type="button" aria-label="Close settings">Close</button></header>'
      + '<div class="myraa-set-main"><nav id="myraa-set-nav"></nav><div id="myraa-set-content"></div></div></div>';
    document.body.appendChild(root);
    document.getElementById('myraa-set-close').addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    var search = document.getElementById('myraa-set-search');
    search.addEventListener('input', function () { buildNav(search.value); });
    buildNav('');
  }

  function buildNav(query) {
    var nav = document.getElementById('myraa-set-nav');
    if (!nav) return;
    var q = (query || '').trim().toLowerCase();
    nav.innerHTML = SECTIONS.filter(function (s) { return !q || s.label.toLowerCase().indexOf(q) !== -1 || s.id.indexOf(q) !== -1; })
      .map(function (s) {
        return '<button type="button" class="' + (s.id === activeId ? 'is-active' : '') + '" data-section="' + s.id + '">'
          + icoUi(s.icon, 14) + '<span>' + esc(s.label) + '</span></button>';
      }).join('');
    Array.prototype.forEach.call(nav.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-section')); });
    });
  }

  async function show(id) {
    var section = SECTIONS.find(function (s) { return s.id === id; });
    if (!section) return;
    activeId = id;
    var nav = document.getElementById('myraa-set-nav');
    if (nav) {
      Array.prototype.forEach.call(nav.querySelectorAll('button'), function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-section') === id);
      });
    }
    var content = document.getElementById('myraa-set-content');
    content.innerHTML = '<div class="myraa-skeleton" style="height:20px;width:180px;margin-bottom:14px;"></div>'
      + '<div class="myraa-skeleton" style="height:38px;width:100%;margin-bottom:8px;"></div>'
      + '<div class="myraa-skeleton" style="height:38px;width:100%;"></div>';
    var data = await json(section.api);
    content.innerHTML = renderSection(section, data);
    var toggle = document.getElementById('myraa-consent-toggle');
    if (toggle) {
      toggle.addEventListener('click', async function () {
        var enabled = toggle.getAttribute('data-enabled') !== 'true';
        toggle.disabled = true;
        var r = await fetch('/api/screen-awareness/consent', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: enabled }),
        });
        if (r.ok) {
          show('screen');
          if (window.__myraaScreenHud) window.__myraaScreenHud.refresh();
        } else {
          toggle.disabled = false;
          toggle.textContent = 'Failed — retry';
        }
      });
    }
  }

  function open() {
    ensure();
    document.getElementById(ID).classList.add('open');
    document.getElementById('myraa-set-search').focus();
    show(activeId || 'screen');
  }
  function close() {
    var root = document.getElementById(ID);
    if (root) root.classList.remove('open');
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.__myraaSettings = { open: open, close: close, sections: SECTIONS };
})();
