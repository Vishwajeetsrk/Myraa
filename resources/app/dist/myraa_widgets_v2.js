(function () {
  'use strict';
  /**
   * MYRAA Widgets v2 — Zero-dependency, zero-emoji visual craft layer:
   *  1. watchOS-style Circular Complications (live data from MYRAA backend)
   *  2. Agentic Toast Notifications with 5 animated mini data-viz SVG icons
   *     (tests matrix, git merge spline, deploy stepper, speed bars, context grid)
   *  3. Multicolor Pixel Voice Equalizer Bars driven by real avatar/voice state
   */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 1. Circular Complications (6 distinct arc styles, real data) ─────── */
  function arcPath(cx, cy, r, a0Deg, a1Deg) {
    var rad = Math.PI / 180;
    var x0 = cx + r * Math.cos(a0Deg * rad), y0 = cy + r * Math.sin(a0Deg * rad);
    var x1 = cx + r * Math.cos(a1Deg * rad), y1 = cy + r * Math.sin(a1Deg * rad);
    var large = Math.abs(a1Deg - a0Deg) > 180 ? 1 : 0;
    return 'M ' + x0.toFixed(2) + ' ' + y0.toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2);
  }

  function dotRing(cx, cy, r, total, filled, color) {
    var out = '';
    for (var i = 0; i < total; i++) {
      var ang = (-225 + (270 * i) / Math.max(1, total - 1)) * (Math.PI / 180);
      var x = cx + r * Math.cos(ang), y = cy + r * Math.sin(ang);
      var on = i < filled;
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (on ? 1.8 : 1.4) + '" fill="' + (on ? color : 'rgba(255,255,255,0.14)') + '"/>';
    }
    return out;
  }

  function tickRing(cx, cy, rIn, rOut, total, activeIdx, color) {
    var out = '';
    for (var i = 0; i < total; i++) {
      var ang = (-90 + (360 * i) / total) * (Math.PI / 180);
      var x0 = cx + rIn * Math.cos(ang), y0 = cy + rIn * Math.sin(ang);
      var x1 = cx + rOut * Math.cos(ang), y1 = cy + rOut * Math.sin(ang);
      var hi = i === activeIdx;
      out += '<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '" stroke="' + (hi ? color : 'rgba(255,255,255,0.18)') + '" stroke-width="' + (hi ? 2 : 1) + '" stroke-linecap="round"/>';
    }
    return out;
  }

  function renderComplication(cfg) {
    var s = 64, c = 32, r = 25;
    var pct = Math.max(0, Math.min(1, cfg.pct == null ? 0 : cfg.pct));
    var val = esc(cfg.value == null ? '--' : cfg.value);
    var lbl = esc(cfg.label || '');
    var inner = '';

    if (cfg.style === 'rainbow') {
      var gid = 'mg-' + Math.random().toString(36).slice(2, 7);
      var sweep = -225 + 270 * pct;
      var dotA = sweep * (Math.PI / 180);
      var dx = c + r * Math.cos(dotA), dy = c + r * Math.sin(dotA);
      inner = '<defs><linearGradient id="' + gid + '" x1="0%" y1="100%" x2="100%" y2="0%">'
        + '<stop offset="0%" stop-color="#32d74b"/><stop offset="32%" stop-color="#facc15"/>'
        + '<stop offset="60%" stop-color="#ff9500"/><stop offset="82%" stop-color="#ec4899"/>'
        + '<stop offset="100%" stop-color="#8b5cf6"/></linearGradient></defs>'
        + '<path d="' + arcPath(c, c, r, -225, 45) + '" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="4.5" stroke-linecap="round"/>'
        + '<path d="' + arcPath(c, c, r, -225, 45) + '" fill="none" stroke="url(#' + gid + ')" stroke-width="4.5" stroke-linecap="round"/>'
        + '<circle cx="' + dx.toFixed(1) + '" cy="' + dy.toFixed(1) + '" r="3.6" fill="#fff" stroke="#0d0d0d" stroke-width="1.5"/>';
    } else if (cfg.style === 'dots') {
      inner = dotRing(c, c, r, 18, Math.round(pct * 18), cfg.color || '#ff9500');
    } else if (cfg.style === 'ticks') {
      inner = tickRing(c, c, 21.5, 25.5, 24, Math.min(23, Math.round(pct * 23)), cfg.color || '#ff453a');
    } else {
      var circ = 270;
      var end = -225 + circ * Math.max(0.04, pct);
      inner = '<path d="' + arcPath(c, c, r, -225, 45) + '" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="4.5" stroke-linecap="round"/>'
        + '<path class="mc-arc" d="' + arcPath(c, c, r, -225, end) + '" fill="none" stroke="' + (cfg.color || '#32d74b') + '" stroke-width="4.5" stroke-linecap="round"/>';
    }

    return '<div class="myraa-comp" title="' + esc(cfg.title || cfg.label) + '">'
      + '<svg viewBox="0 0 ' + s + ' ' + s + '" width="58" height="58" aria-hidden="true">' + inner
      + '<text x="32" y="34" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="600" style="font-variant-numeric:tabular-nums;">' + val + '</text>'
      + '<text x="32" y="53" text-anchor="middle" fill="' + (cfg.labelColor || '#9ca3af') + '" font-size="7.5" font-weight="600" letter-spacing="0.06em">' + lbl + '</text>'
      + '</svg></div>';
  }

  function renderComplicationsGrid(data) {
    var d = data || {};
    var caps = d.capabilities || {};
    var skills = caps.installed != null ? caps.installed : 0;
    var cat = caps.catalogued != null ? caps.catalogued : Math.max(1, skills);
    var waiting = d.approvals && d.approvals.waiting != null ? d.approvals.waiting : 0;
    var tasks = d.activity && d.activity.tasks && d.activity.tasks.total != null ? d.activity.tasks.total : 0;
    var cn = d.connectors || {};
    var cnList = Array.isArray(cn.connectors) ? cn.connectors : [];
    var cnReady = cnList.filter(function (c) { return c.status === 'READY'; }).length;
    var cnTotal = cnList.length || d.connectorTotal || 8;
    var consent = d.screen && d.screen.consent === true;
    var mcp = d.mcpPresets || 11;

    return '<div class="myraa-comp-grid">'
      + renderComplication({ style: 'rainbow', pct: consent ? 0.88 : 0.16, value: consent ? 'ON' : 'OFF', label: 'SCREEN', labelColor: consent ? '#32d74b' : '#ff9500', title: 'Screen Awareness status' })
      + renderComplication({ style: 'arc', color: '#32d74b', pct: Math.min(1, skills / Math.max(1, cat)), value: skills, label: 'SKILLS', title: 'Verified SKILL.md manifests' })
      + renderComplication({ style: 'arc', color: '#0a84ff', pct: cnTotal ? (cnReady / cnTotal) : 0, value: cnReady + '/' + cnTotal, label: 'LINKS', title: 'Ready Connectors' })
      + renderComplication({ style: 'dots', color: waiting > 0 ? '#ff9500' : '#32d74b', pct: waiting > 0 ? Math.min(1, 0.25 + waiting * 0.18) : 0.1, value: waiting, label: 'QUEUE', title: 'Approvals waiting' })
      + renderComplication({ style: 'dots', color: '#8b5cf6', pct: Math.min(1, mcp / 12), value: mcp, label: 'MCP', title: 'MCP Server Presets' })
      + renderComplication({ style: 'ticks', color: tasks > 0 ? '#0a84ff' : '#ff453a', pct: tasks > 0 ? Math.min(1, tasks / 10) : 0.05, value: tasks, label: 'TASKS', title: 'Active Tasks' })
      + '</div>';
  }

  /* ── 2. Agentic Toast Notifications (5 mini data-viz SVG icons) ────────── */
  function toastViz(kind) {
    if (kind === 'tests' || kind === 'ok') {
      var cells = '';
      for (var r = 0; r < 3; r++) {
        for (var col = 0; col < 10; col++) {
          var delay = (col * 35 + r * 20);
          cells += '<rect class="mt-cell" x="' + (col * 4.4) + '" y="' + (r * 4.4 + 4) + '" width="3.3" height="3.3" rx="0.8" fill="#32d74b" style="animation-delay:' + delay + 'ms"/>';
        }
      }
      return '<svg viewBox="0 0 46 22" width="42" height="20" aria-hidden="true">' + cells + '</svg>';
    }
    if (kind === 'git' || kind === 'merge') {
      return '<svg viewBox="0 0 46 22" width="42" height="20" fill="none" aria-hidden="true">'
        + '<path d="M4 15 H42" stroke="rgba(255,255,255,0.16)" stroke-width="1.4" stroke-linecap="round"/>'
        + '<path class="mt-path" d="M8 15 C 14 15, 14 6, 22 6 C 30 6, 30 15, 36 15" stroke="#8b5cf6" stroke-width="1.8" stroke-linecap="round"/>'
        + '<circle cx="8" cy="15" r="2.2" fill="#9ca3af"/>'
        + '<circle cx="19" cy="6" r="2.4" fill="#8b5cf6"/>'
        + '<circle cx="25" cy="6" r="2.4" fill="#8b5cf6"/>'
        + '<circle cx="36" cy="15" r="3" fill="#8b5cf6"/></svg>';
    }
    if (kind === 'deploy' || kind === 'live') {
      return '<svg viewBox="0 0 46 22" width="42" height="20" fill="none" aria-hidden="true">'
        + '<line x1="6" y1="11" x2="36" y2="11" stroke="#32d74b" stroke-width="1.8"/>'
        + '<circle cx="6" cy="11" r="2.4" fill="#32d74b"/><circle cx="15" cy="11" r="2.4" fill="#32d74b"/>'
        + '<circle cx="24" cy="11" r="2.4" fill="#32d74b"/><circle cx="37" cy="11" r="5" fill="#32d74b"/>'
        + '<path d="m34.6 11 1.7 1.7 3.2-3.3" stroke="#0d0d0d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (kind === 'perf' || kind === 'speed') {
      var heights = [10, 13, 9, 14, 12, 11, 7];
      var bars = '';
      for (var i = 0; i < heights.length; i++) {
        var h = heights[i];
        var fill = i === heights.length - 1 ? '#32d74b' : 'rgba(255,255,255,0.22)';
        bars += '<rect x="' + (i * 6 + 2) + '" y="' + (19 - h) + '" width="4" height="' + h + '" rx="1.4" fill="' + fill + '"/>';
      }
      return '<svg viewBox="0 0 46 22" width="42" height="20" aria-hidden="true">' + bars + '</svg>';
    }
    if (kind === 'error' || kind === 'warn') {
      var clr = kind === 'error' ? '#ff453a' : '#ff9500';
      return '<svg viewBox="0 0 46 22" width="42" height="20" fill="none" aria-hidden="true">'
        + '<circle cx="23" cy="11" r="7.5" stroke="' + clr + '" stroke-width="2" fill="rgba(255,69,58,0.12)"/>'
        + '<line x1="23" y1="7.5" x2="23" y2="11.5" stroke="' + clr + '" stroke-width="2" stroke-linecap="round"/>'
        + '<circle cx="23" cy="14.6" r="1.1" fill="' + clr + '"/></svg>';
    }
    // default: context / compaction grid (blue squares like v2_1.png)
    var blocks = '';
    for (var rr = 0; rr < 3; rr++) {
      for (var cc = 0; cc < 7; cc++) {
        blocks += '<rect x="' + (cc * 5.8 + 2) + '" y="' + (rr * 5.2 + 3.5) + '" width="4.4" height="4" rx="1" fill="' + (cc < 2 ? '#0a84ff' : 'rgba(255,255,255,0.14)') + '"/>';
      }
    }
    return '<svg viewBox="0 0 46 22" width="42" height="20" aria-hidden="true">' + blocks + '</svg>';
  }

  function ensureToastStack() {
    var s = document.getElementById('myraa-agent-toasts');
    if (!s) {
      s = document.createElement('div');
      s.id = 'myraa-agent-toasts';
      s.setAttribute('aria-live', 'polite');
      document.body.appendChild(s);
    }
    return s;
  }

  function showAgentToast(opts) {
    if (!document.body) return;
    var o = typeof opts === 'string' ? { title: opts, kind: 'context' } : (opts || {});
    var stack = ensureToastStack();
    var el = document.createElement('div');
    el.className = 'myraa-agent-toast';
    el.innerHTML = '<div class="mat-viz">' + toastViz(o.kind || 'context') + '</div>'
      + '<div class="mat-body"><div class="mat-title">' + esc(o.title || 'Update') + '</div>'
      + (o.detail ? '<div class="mat-detail">' + esc(o.detail) + '</div>' : '')
      + '</div><button type="button" class="mat-close" aria-label="Dismiss">&times;</button>';
    var remove = function () {
      el.classList.add('is-leaving');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 190);
    };
    el.querySelector('.mat-close').addEventListener('click', remove);
    stack.insertBefore(el, stack.firstChild);
    while (stack.children.length > 4) stack.removeChild(stack.lastChild);
    setTimeout(remove, o.duration || 4200);
  }

  /* ── 3. Multicolor Pixel Voice Equalizer Bars ─────────────────────────── */
  var EQ_PALETTES = {
    IDLE: ['#6b7280', '#6b7280', '#9ca3af', '#9ca3af', '#9ca3af', '#6b7280', '#6b7280'],
    LISTENING: ['#32d74b', '#30d158', '#38bdf8', '#0a84ff', '#38bdf8', '#30d158', '#32d74b'],
    THINKING: ['#ffb110', '#ff9500', '#ec4899', '#8b5cf6', '#ec4899', '#ff9500', '#ffb110'],
    WORKING: ['#ff9500', '#f59e0b', '#0a84ff', '#8b5cf6', '#0a84ff', '#f59e0b', '#ff9500'],
    SPEAKING: ['#32d74b', '#facc15', '#ff9500', '#ec4899', '#8b5cf6', '#0a84ff', '#32d74b'],
    ERROR: ['#ff453a', '#ff453a', '#ff9500', '#ff453a', '#ff9500', '#ff453a', '#ff453a']
  };
  var currentEqState = 'IDLE';

  function mountVoiceEq() {
    if (document.getElementById('myraa-voice-eq')) return;
    var eq = document.createElement('div');
    eq.id = 'myraa-voice-eq';
    eq.setAttribute('aria-hidden', 'true');
    eq.setAttribute('data-state', 'IDLE');
    var html = '';
    for (var c = 0; c < 7; c++) {
      html += '<div class="mv-col" style="--eq-delay:' + (c * 80) + 'ms;">'
        + '<span></span><span></span><span></span><span></span>'
        + '</div>';
    }
    eq.innerHTML = html;
    document.body.appendChild(eq);
    applyEqState('IDLE');
  }

  function applyEqState(state) {
    var eq = document.getElementById('myraa-voice-eq');
    if (!eq) return;
    var key = String(state || 'IDLE').toUpperCase();
    if (!EQ_PALETTES[key]) key = (key.indexOf('LISTEN') !== -1 ? 'LISTENING' : key.indexOf('SPEAK') !== -1 ? 'SPEAKING' : key.indexOf('THINK') !== -1 ? 'THINKING' : key.indexOf('WORK') !== -1 ? 'WORKING' : key.indexOf('ERR') !== -1 ? 'ERROR' : 'IDLE');
    currentEqState = key;
    eq.setAttribute('data-state', key);
    var pal = EQ_PALETTES[key];
    var cols = eq.querySelectorAll('.mv-col');
    for (var i = 0; i < cols.length; i++) {
      var pixels = cols[i].querySelectorAll('span');
      for (var j = 0; j < pixels.length; j++) pixels[j].style.background = pal[i % pal.length];
    }
  }

  function init() {
    if (!document.body) return;
    mountVoiceEq();
    ensureToastStack();
    document.addEventListener('myraa:avatar-state', function (e) {
      applyEqState(e && e.detail ? e.detail.state : 'IDLE');
    });
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init, { once: true });

  window.MyraaWidgets = {
    renderComplication: renderComplication,
    renderComplicationsGrid: renderComplicationsGrid,
    toast: showAgentToast,
    setVoiceState: applyEqState,
    getVoiceState: function () { return currentEqState; }
  };
  window.myraaAgentToast = showAgentToast;
})();
