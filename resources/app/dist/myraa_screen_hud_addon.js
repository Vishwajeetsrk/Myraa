(function () {
  'use strict';
  /**
   * MYRAA Screen Awareness HUD (Quiet, collapsible, real backend state).
   * Starts collapsed to a calm status chip so the 3D avatar canvas stays open.
   * Click to expand live telemetry, consent toggle, and deduplicated events.
   */
  var HUD_ID = 'myraa-screen-hud';
  var PREF_KEY = 'myraa_hud_expanded';
  var hud, body, lastConsent = false;
  var expanded = false;
  try { expanded = localStorage.getItem(PREF_KEY) === '1'; } catch (e) {}

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function ico(name, size) {
    return window.MyraaIcons ? window.MyraaIcons.ui(name, size || 13) : '';
  }

  function applyCollapseUI() {
    if (!hud || !body) return;
    hud.classList.toggle('is-collapsed', !expanded);
    body.style.display = expanded ? '' : 'none';
    var btn = document.getElementById('myraa-hud-toggle');
    if (btn) {
      btn.setAttribute('aria-expanded', String(expanded));
      btn.title = expanded ? 'Collapse Screen HUD' : 'Expand Screen Awareness HUD';
    }
    var consentBtn = document.getElementById('myraa-hud-consent-btn');
    if (consentBtn) consentBtn.style.display = expanded ? '' : 'none';
    var chev = document.getElementById('myraa-hud-chev');
    if (chev) chev.innerHTML = ico(expanded ? 'chevronUp' : 'chevronDown', 12);
  }

  function ensure() {
    if (document.getElementById(HUD_ID)) return;
    hud = document.createElement('section');
    hud.id = HUD_ID;
    hud.setAttribute('aria-label', 'MYRAA screen awareness and activity');
    hud.innerHTML =
      '<div class="myraa-hud-head">'
      + '<button id="myraa-hud-toggle" type="button" aria-expanded="false">'
      + '<span id="myraa-hud-dot" class="myraa-hud-chip-dot"></span>'
      + '<span id="myraa-hud-title">Screen</span>'
      + '<span id="myraa-hud-summary-pill" class="myraa-hud-meta-pill"></span>'
      + '<span id="myraa-hud-chev"></span>'
      + '</button>'
      + '<button id="myraa-hud-consent-btn" type="button" title="Toggle Screen Awareness consent">PAUSE</button>'
      + '</div>'
      + '<div id="myraa-hud-body"></div>';
    document.body.appendChild(hud);
    body = document.getElementById('myraa-hud-body');

    document.getElementById('myraa-hud-toggle').addEventListener('click', function () {
      expanded = !expanded;
      try { localStorage.setItem(PREF_KEY, expanded ? '1' : '0'); } catch (e) {}
      applyCollapseUI();
    });

    document.getElementById('myraa-hud-consent-btn').addEventListener('click', async function (e) {
      e.stopPropagation();
      var btnEl = this;
      btnEl.disabled = true;
      try {
        var resp = await fetch('/api/screen-awareness/consent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: !lastConsent })
        });
        if (!resp.ok) btnEl.title = 'Toggle failed (HTTP ' + resp.status + ')';
        else {
          btnEl.title = 'Toggle Screen Awareness consent';
          if (window.myraaAgentToast) {
            window.myraaAgentToast({
              kind: !lastConsent ? 'deploy' : 'context',
              title: !lastConsent ? 'Screen awareness active' : 'Screen awareness paused',
              detail: !lastConsent ? 'Observing active window on demand' : 'Capture disabled until re-enabled'
            });
          }
        }
      } catch (err) {
        btnEl.title = 'Toggle failed: ' + (err && err.message ? err.message : 'network error');
      } finally {
        btnEl.disabled = false;
      }
      refresh();
    });

    applyCollapseUI();
  }

  function row(iconName, label, valueHtml) {
    return '<div class="myraa-hud-row"><span class="myraa-hud-row-label">' + ico(iconName, 12) + '<span>' + esc(label) + '</span></span><b>' + valueHtml + '</b></div>';
  }

  function dedupEvents(raw) {
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var e = raw[i];
      var type = String(e.type || e.event || 'event');
      var detail = String((e.payload && (e.payload.taskId || e.payload.error || e.payload.status)) || '');
      if (out.length && out[out.length - 1].type === type && out[out.length - 1].detail === detail) {
        out[out.length - 1].count++;
      } else {
        out.push({ type: type, detail: detail, count: 1 });
      }
      if (out.length >= 4) break;
    }
    return out;
  }

  function render(d) {
    if (!body) return;
    var s = d.screen || {};
    lastConsent = s.consent === true;

    var dot = document.getElementById('myraa-hud-dot');
    if (dot) dot.className = 'myraa-hud-chip-dot ' + (lastConsent ? 'is-ok' : 'is-warn');

    var title = document.getElementById('myraa-hud-title');
    if (title) title.textContent = lastConsent ? 'Screen active' : 'Screen paused';

    var waiting = d.approvals && d.approvals.waiting != null ? d.approvals.waiting : 0;
    var sumPill = document.getElementById('myraa-hud-summary-pill');
    if (sumPill) sumPill.textContent = !expanded && waiting > 0 ? ('· ' + waiting + ' waiting') : '';

    var btn = document.getElementById('myraa-hud-consent-btn');
    if (btn) {
      btn.textContent = lastConsent ? 'PAUSE' : 'ENABLE';
      btn.classList.toggle('is-active', lastConsent);
    }

    var a = d.activity || {};
    var tasks = a.tasks || {};
    var caps = d.capabilities || {};
    var fg = s.foreground || null;
    var fgLabel = fg ? (String(fg.processName || '') + (fg.title ? ' - ' + String(fg.title).slice(0, 20) : '')) : 'None';
    var skillsVal = caps.installed != null ? caps.installed : (caps.total != null ? caps.total : (caps.registered != null ? caps.registered : null));
    var healthVal = null;
    if (d.health) {
      if (d.health.byStatus && Object.keys(d.health.byStatus).length) {
        healthVal = Object.entries(d.health.byStatus).map(function (kv) { return kv[0] + ': ' + kv[1]; }).join(', ');
      } else if (d.health.status) {
        healthVal = d.health.status;
      }
    }

    var screenVal = window.MyraaIcons
      ? window.MyraaIcons.statusBadge(lastConsent ? 'ACTIVE' : 'PAUSED', lastConsent ? 'Active' : 'Paused')
      : (lastConsent ? 'ACTIVE' : 'PAUSED');

    var html = '';
    if (window.MyraaWidgets && typeof window.MyraaWidgets.renderComplicationsGrid === 'function') {
      html += window.MyraaWidgets.renderComplicationsGrid(d);
    }
    html += row('layers', 'Active window', esc(fgLabel));
    html += row('cpu', 'Health', esc(healthVal || 'OK (live)'));

    var events = dedupEvents(Array.isArray(a.events) ? a.events : []);
    if (events.length) {
      html += '<div class="myraa-hud-events">';
      events.forEach(function (e) {
        var label = e.type.slice(0, 28) + (e.count > 1 ? ' x' + e.count : '');
        html += '<div class="myraa-hud-event"><span>' + esc(label) + '</span><span>' + esc(e.detail.slice(0, 18)) + '</span></div>';
      });
      html += '</div>';
    }
    body.innerHTML = html;
  }

  async function refresh() {
    try {
      var r = await fetch('/api/activity-center/summary', { cache: 'no-store' });
      if (r.ok) render(await r.json());
    } catch (e) {}
  }

  function init() {
    if (!document.body) return;
    ensure();
    refresh();
    setInterval(refresh, 4000);
  }
  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init, { once: true });
  window.__myraaScreenHud = { refresh: refresh, toggle: function () { expanded = !expanded; applyCollapseUI(); } };
})();
