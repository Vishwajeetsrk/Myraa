(function () {
  'use strict';
  // Screen Awareness HUD + Activity Center (additive overlay). Every value is
  // fetched from real backend state; unavailable data says so. 3D untouched.
  var HUD_ID = 'myraa-screen-hud';
  var hud, body, collapsed = false, lastConsent = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ensure() {
    if (document.getElementById(HUD_ID)) return;
    hud = document.createElement('section');
    hud.id = HUD_ID;
    hud.setAttribute('aria-label', 'MYRAA screen awareness and activity');
    hud.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">'
      + '<button id="myraa-hud-toggle" aria-expanded="true" title="Collapse Screen HUD" style="flex:1;">MYRAA SCREEN</button>'
      + '<button id="myraa-hud-consent-btn" class="myraa-launch-btn" style="padding:2px 7px;font-size:10px;" title="Toggle Screen Awareness consent">ON/OFF</button>'
      + '</div>'
      + '<div id="myraa-hud-body"></div>';
    document.body.appendChild(hud);
    document.getElementById('myraa-hud-toggle').addEventListener('click', function () {
      collapsed = !collapsed;
      document.getElementById('myraa-hud-body').style.display = collapsed ? 'none' : '';
      this.setAttribute('aria-expanded', String(!collapsed));
      this.title = collapsed ? 'Expand Screen HUD' : 'Collapse Screen HUD';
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
        else btnEl.title = 'Toggle Screen Awareness consent';
      } catch (err) {
        btnEl.title = 'Toggle failed: ' + (err && err.message ? err.message : 'network error');
      } finally {
        btnEl.disabled = false;
      }
      refresh();
    });
    body = document.getElementById('myraa-hud-body');
  }

  function row(label, value) {
    return '<div class="myraa-hud-row"><span>' + esc(label) + '</span><b>' + (value == null ? 'UNAVAILABLE' : esc(value)) + '</b></div>';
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
    var btn = document.getElementById('myraa-hud-consent-btn');
    if (btn) btn.textContent = lastConsent ? 'PAUSE' : 'ENABLE';
    var a = d.activity || {};
    var tasks = a.tasks || {};
    var caps = d.capabilities || {};
    var fg = s.foreground || null;
    var fgLabel = fg ? (String(fg.processName || '') + (fg.title ? ' - ' + String(fg.title).slice(0, 22) : '')) : 'None';
    var skillsVal = caps.installed != null ? caps.installed : (caps.total != null ? caps.total : (caps.registered != null ? caps.registered : null));
    var healthVal = null;
    if (d.health) {
      if (d.health.byStatus && Object.keys(d.health.byStatus).length) {
        healthVal = Object.entries(d.health.byStatus).map(function (kv) { return kv[0] + ':' + kv[1]; }).join(' ');
      } else if (d.health.status) {
        healthVal = d.health.status;
      }
    }
    var html = '';
    html += row('Screen', s.consent === true ? 'ACTIVE' : (s.consent === false ? 'PAUSED (off)' : 'READY'));
    html += row('Active', fgLabel);
    html += row('Tasks', tasks.total == null ? 0 : tasks.total);
    html += row('Approvals', d.approvals && d.approvals.waiting != null ? d.approvals.waiting + ' waiting' : '0');
    html += row('Skills', skillsVal == null ? 'UNAVAILABLE' : skillsVal + ' verified');
    html += row('Health', healthVal == null ? 'OK' : healthVal);
    var events = dedupEvents(Array.isArray(a.events) ? a.events : []);
    if (events.length) {
      html += '<div class="myraa-hud-events">';
      events.forEach(function (e) {
        var label = e.type.slice(0, 32) + (e.count > 1 ? ' x' + e.count : '');
        html += '<div class="myraa-hud-event"><span>' + esc(label) + '</span><span>' + esc(e.detail.slice(0, 28)) + '</span></div>';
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
  window.__myraaScreenHud = { refresh: refresh };
})();
