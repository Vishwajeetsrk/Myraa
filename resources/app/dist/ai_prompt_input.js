(function () {
  'use strict';
  /**
   * MYRAA Reusable AI Prompt Input Component (Text Chat Only)
   * Usage:
   *   const prompt = window.createAiPromptInput(containerEl, {
   *     title: 'MYRAA Text Chat',
   *     placeholder: 'Ask anything...',
   *     loading: false,
   *     onSubmit: async ({ text, formattedText, mode, file, durationSec }) => {},
   *     onCancel: () => {}
   *   });
   * Zero dependencies, zero external URLs, zero emojis.
   */

  var MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
  var MAX_TEXTAREA_H = 220;

  var ICONS = {
    paperclip: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    globe: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
    brain: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 5v13"/></svg>',
    folderCode: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="m10 10.5-2 2 2 2"/><path d="m14 10.5 2 2-2 2"/></svg>',
    mic: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    arrowUp: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>',
    square: '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>',
    close: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
  };

  var MODE_META = {
    search: { label: 'Search', placeholder: 'Search the web...', prefix: 'Search' },
    think: { label: 'Think', placeholder: 'Think deeply...', prefix: 'Think' },
    canvas: { label: 'Canvas', placeholder: 'Create on canvas...', prefix: 'Canvas' }
  };

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function formatTime(sec) { return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }

  function buildBars(count) {
    var html = '';
    var pattern = [9, 14, 19, 12, 24, 16, 22, 11, 26, 15, 20, 10, 23, 18, 25, 13, 21, 17, 27, 14, 20, 12, 24, 16, 19, 11, 22, 15, 18, 12, 15, 9];
    for (var i = 0; i < count; i++) {
      var h = pattern[i % pattern.length];
      var dur = 680 + ((i * 73) % 540);
      var delay = -((i * 110) % 900);
      html += '<span class="myraa-prompt-eq-bar" style="height:' + h + 'px;--dur:' + dur + 'ms;--delay:' + delay + 'ms;"></span>';
    }
    return html;
  }

  function openLightbox(src, alt) {
    var existing = document.getElementById('myraa-prompt-lightbox');
    if (!existing) {
      existing = document.createElement('div');
      existing.id = 'myraa-prompt-lightbox';
      existing.className = 'myraa-prompt-lightbox';
      existing.setAttribute('role', 'dialog');
      existing.setAttribute('aria-modal', 'true');
      existing.setAttribute('aria-label', 'Image preview');
      existing.innerHTML =
        '<div class="myraa-prompt-lightbox-card">'
        + '<button type="button" class="myraa-prompt-lightbox-close" aria-label="Close preview">' + ICONS.close + '</button>'
        + '<img class="myraa-prompt-lightbox-img" alt="">'
        + '</div>';
      document.body.appendChild(existing);
      existing.addEventListener('click', function (e) { if (e.target === existing) closeLightbox(); });
      existing.querySelector('.myraa-prompt-lightbox-card').addEventListener('click', function (e) { e.stopPropagation(); });
      existing.querySelector('.myraa-prompt-lightbox-close').addEventListener('click', closeLightbox);
    }
    var img = existing.querySelector('.myraa-prompt-lightbox-img');
    img.src = src;
    img.alt = alt || 'Attached image preview';
    requestAnimationFrame(function () { existing.classList.add('is-open'); });
  }

  function closeLightbox() {
    var lb = document.getElementById('myraa-prompt-lightbox');
    if (lb) lb.classList.remove('is-open');
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  function createAiPromptInput(container, options) {
    var opts = options || {};
    var defaultPlaceholder = opts.placeholder || 'Ask anything...';
    var activeMode = opts.initialMode || null;
    var attachedFile = opts.initialFile || null;
    var attachedUrl = null;
    var loading = Boolean(opts.loading);
    var recording = false;
    var recSeconds = 0;
    var recTimer = null;

    var root = document.createElement('div');
    root.className = 'myraa-prompt-root' + (opts.className ? ' ' + opts.className : '');

    var headerHtml = opts.title === false ? '' : '<div class="myraa-prompt-header">' + String(opts.title || 'AI Prompt Interface').replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>';

    root.innerHTML =
      headerHtml
      + '<div class="myraa-prompt-box" role="group" aria-label="AI prompt composer">'
      + '  <div class="myraa-prompt-error" role="alert"></div>'
      + '  <div class="myraa-prompt-attach-row">'
      + '    <div class="myraa-prompt-thumb-wrap">'
      + '      <img class="myraa-prompt-thumb" tabindex="0" alt="Attached image preview">'
      + '      <button type="button" class="myraa-prompt-thumb-remove" aria-label="Remove attached image" title="Remove image">' + ICONS.close + '</button>'
      + '    </div>'
      + '  </div>'
      + '  <div class="myraa-prompt-stage">'
      + '    <textarea class="myraa-prompt-textarea" rows="1" aria-label="Prompt input"></textarea>'
      + '    <div class="myraa-prompt-rec-view" aria-live="polite">'
      + '      <div class="myraa-prompt-rec-meta"><span class="myraa-prompt-rec-dot"></span><span class="myraa-prompt-rec-time">00:00</span></div>'
      + '      <div class="myraa-prompt-eq">' + buildBars(32) + '</div>'
      + '    </div>'
      + '  </div>'
      + '  <div class="myraa-prompt-bar">'
      + '    <div class="myraa-prompt-left">'
      + '      <input type="file" accept="image/*" hidden>'
      + '      <button type="button" class="myraa-prompt-icon-btn myraa-prompt-attach-btn" aria-label="Attach image" title="Attach image (max 10 MB)">' + ICONS.paperclip + '</button>'
      + '      <div class="myraa-prompt-modes" role="group" aria-label="Prompt modes">'
      + '        <button type="button" class="myraa-prompt-mode" data-mode="search" aria-pressed="false" title="Search"><span class="myraa-prompt-mode-ico">' + ICONS.globe + '</span><span class="myraa-prompt-mode-label">Search</span></button>'
      + '        <span class="myraa-prompt-divider" aria-hidden="true"></span>'
      + '        <button type="button" class="myraa-prompt-mode" data-mode="think" aria-pressed="false" title="Think"><span class="myraa-prompt-mode-ico">' + ICONS.brain + '</span><span class="myraa-prompt-mode-label">Think</span></button>'
      + '        <span class="myraa-prompt-divider" aria-hidden="true"></span>'
      + '        <button type="button" class="myraa-prompt-mode" data-mode="canvas" aria-pressed="false" title="Canvas"><span class="myraa-prompt-mode-ico">' + ICONS.folderCode + '</span><span class="myraa-prompt-mode-label">Canvas</span></button>'
      + '      </div>'
      + '    </div>'
      + '    <button type="button" class="myraa-prompt-action" data-state="empty" aria-label="Start voice message" title="Voice message">' + ICONS.mic + '</button>'
      + '  </div>'
      + '</div>';

    container.appendChild(root);

    var box = root.querySelector('.myraa-prompt-box');
    var errEl = root.querySelector('.myraa-prompt-error');
    var attachRow = root.querySelector('.myraa-prompt-attach-row');
    var thumbImg = root.querySelector('.myraa-prompt-thumb');
    var thumbRemove = root.querySelector('.myraa-prompt-thumb-remove');
    var textarea = root.querySelector('.myraa-prompt-textarea');
    var recTime = root.querySelector('.myraa-prompt-rec-time');
    var fileInput = root.querySelector('input[type="file"]');
    var attachBtn = root.querySelector('.myraa-prompt-attach-btn');
    var modeBtns = root.querySelectorAll('.myraa-prompt-mode');
    var actionBtn = root.querySelector('.myraa-prompt-action');

    textarea.placeholder = defaultPlaceholder;

    function showError(msg) {
      if (!msg) { errEl.textContent = ''; errEl.classList.remove('is-visible'); return; }
      errEl.textContent = msg;
      errEl.classList.add('is-visible');
      setTimeout(function () { if (errEl.textContent === msg) showError(''); }, 4000);
    }

    function autoGrow() {
      textarea.style.height = 'auto';
      var h = Math.min(MAX_TEXTAREA_H, textarea.scrollHeight);
      textarea.style.height = Math.max(28, h) + 'px';
      textarea.style.overflowY = textarea.scrollHeight > MAX_TEXTAREA_H ? 'auto' : 'hidden';
    }

    function updateActionButton() {
      var hasContent = textarea.value.trim().length > 0 || Boolean(attachedFile);
      if (recording) {
        actionBtn.setAttribute('data-state', 'recording');
        actionBtn.innerHTML = ICONS.square;
        actionBtn.setAttribute('aria-label', 'Stop recording');
        actionBtn.title = 'Stop recording';
      } else if (loading) {
        actionBtn.setAttribute('data-state', 'loading');
        actionBtn.innerHTML = ICONS.square;
        actionBtn.setAttribute('aria-label', 'Stop generating');
        actionBtn.title = 'Stop generating';
      } else if (hasContent) {
        actionBtn.setAttribute('data-state', 'content');
        actionBtn.innerHTML = ICONS.arrowUp;
        actionBtn.setAttribute('aria-label', 'Send message');
        actionBtn.title = 'Send message';
      } else {
        actionBtn.setAttribute('data-state', 'empty');
        actionBtn.innerHTML = ICONS.mic;
        actionBtn.setAttribute('aria-label', 'Start voice message');
        actionBtn.title = 'Voice message';
      }
    }

    function setMode(mode) {
      activeMode = (activeMode === mode || !mode) ? null : mode;
      for (var i = 0; i < modeBtns.length; i++) {
        var b = modeBtns[i];
        var isAct = b.getAttribute('data-mode') === activeMode;
        b.classList.toggle('is-active', isAct);
        b.setAttribute('aria-pressed', String(isAct));
      }
      textarea.placeholder = activeMode && MODE_META[activeMode] ? MODE_META[activeMode].placeholder : defaultPlaceholder;
      if (typeof opts.onModeChange === 'function') opts.onModeChange(activeMode);
    }

    function revokeThumb() {
      if (attachedUrl && /^blob:/.test(attachedUrl)) {
        try { URL.revokeObjectURL(attachedUrl); } catch (e) {}
      }
      attachedUrl = null;
    }

    function attachImage(file) {
      if (!file) return;
      if (!/^image\//i.test(file.type || '')) {
        showError('Only image files are supported.');
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showError('Image must be 10 MB or smaller.');
        return;
      }
      revokeThumb();
      attachedFile = file;
      attachedUrl = URL.createObjectURL(file);
      thumbImg.src = attachedUrl;
      thumbImg.alt = file.name || 'Attached image';
      attachRow.classList.add('is-visible');
      showError('');
      updateActionButton();
      if (typeof opts.onFileChange === 'function') opts.onFileChange(attachedFile);
    }

    function clearAttachment() {
      revokeThumb();
      attachedFile = null;
      fileInput.value = '';
      thumbImg.removeAttribute('src');
      attachRow.classList.remove('is-visible');
      updateActionButton();
      if (typeof opts.onFileChange === 'function') opts.onFileChange(null);
    }

    function startRecording() {
      if (recording || loading) return;
      recording = true;
      recSeconds = 0;
      recTime.textContent = '00:00';
      box.classList.add('is-recording');
      attachBtn.disabled = true;
      for (var i = 0; i < modeBtns.length; i++) modeBtns[i].disabled = true;
      updateActionButton();
      recTimer = setInterval(function () {
        recSeconds += 1;
        recTime.textContent = formatTime(recSeconds);
      }, 1000);
    }

    function stopRecording(submitVoice) {
      if (!recording) return;
      var secs = recSeconds;
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      recording = false;
      box.classList.remove('is-recording');
      attachBtn.disabled = false;
      for (var i = 0; i < modeBtns.length; i++) modeBtns[i].disabled = false;
      updateActionButton();
      if (submitVoice && typeof opts.onSubmit === 'function') {
        var label = '[Voice message - ' + Math.max(1, secs) + ' seconds]';
        opts.onSubmit({ text: label, formattedText: label, mode: activeMode, file: null, fileUrl: null, durationSec: secs });
      }
      textarea.focus();
    }

    async function submit() {
      if (loading || recording) return;
      var raw = textarea.value.trim();
      var file = attachedFile;
      var previewCopy = null;
      if (!raw && !file) return;
      if (file) {
        try { previewCopy = URL.createObjectURL(file); } catch (e) {}
      }
      var formatted = activeMode && MODE_META[activeMode]
        ? '[' + MODE_META[activeMode].prefix + ': ' + (raw || 'Image attachment') + ']'
        : raw;

      textarea.value = '';
      autoGrow();
      clearAttachment();
      updateActionButton();
      textarea.focus();

      if (typeof opts.onSubmit === 'function') {
        try {
          await opts.onSubmit({ text: raw, formattedText: formatted, mode: activeMode, file: file, fileUrl: previewCopy });
        } catch (err) {
          showError(err && err.message ? err.message : 'Failed to send message.');
        }
      }
    }

    function setLoading(val) {
      loading = Boolean(val);
      updateActionButton();
    }

    // Wire events
    textarea.addEventListener('focus', function () { box.classList.add('is-focused'); });
    textarea.addEventListener('blur', function () { box.classList.remove('is-focused'); });
    textarea.addEventListener('input', function () { autoGrow(); updateActionButton(); });
    textarea.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    });
    textarea.addEventListener('paste', function (e) {
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          var f = items[i].getAsFile();
          if (f) { e.preventDefault(); attachImage(f); break; }
        }
      }
    });

    attachBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) attachImage(fileInput.files[0]);
    });
    thumbRemove.addEventListener('click', function (e) {
      e.stopPropagation();
      clearAttachment();
      textarea.focus();
    });
    thumbImg.addEventListener('click', function () {
      if (attachedUrl) openLightbox(attachedUrl, thumbImg.alt);
    });
    thumbImg.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && attachedUrl) { e.preventDefault(); openLightbox(attachedUrl, thumbImg.alt); }
    });

    for (var m = 0; m < modeBtns.length; m++) {
      modeBtns[m].addEventListener('click', function () {
        setMode(this.getAttribute('data-mode'));
        textarea.focus();
      });
    }

    actionBtn.addEventListener('click', function () {
      if (recording) stopRecording(true);
      else if (loading) { if (typeof opts.onCancel === 'function') opts.onCancel(); }
      else if (textarea.value.trim().length > 0 || attachedFile) submit();
      else startRecording();
    });

    box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('is-dragover'); });
    box.addEventListener('dragleave', function (e) { if (e.target === box) box.classList.remove('is-dragover'); });
    box.addEventListener('drop', function (e) {
      e.preventDefault();
      box.classList.remove('is-dragover');
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) attachImage(f);
    });

    if (activeMode) {
      var initMode = activeMode;
      activeMode = null;
      setMode(initMode);
    }
    if (attachedFile) attachImage(attachedFile);
    autoGrow();
    updateActionButton();

    return {
      element: root,
      setLoading: setLoading,
      setMode: setMode,
      clearAttachment: clearAttachment,
      openPreview: openLightbox,
      focus: function () { textarea.focus(); },
      destroy: function () {
        if (recTimer) clearInterval(recTimer);
        revokeThumb();
        if (root.parentNode) root.parentNode.removeChild(root);
      }
    };
  }

  window.createAiPromptInput = createAiPromptInput;
  window.myraaOpenImagePreview = openLightbox;
})();
