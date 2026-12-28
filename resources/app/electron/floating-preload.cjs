/* ===========================================================================
 * MYRAA — Floating Desktop AI Companion Preload
 * ---------------------------------------------------------------------------
 * Minimal, isolated contextBridge API for the always-available floating bar
 * and expanded companion surface (toggled globally via Ctrl+Shift+A).
 * ========================================================================= */

'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const floatingApi = {
  setMode: (mode) => ipcRenderer.invoke('float:set-mode', mode),
  hide: () => ipcRenderer.invoke('float:hide'),
  show: (mode) => ipcRenderer.invoke('float:show', mode),
  openMain: () => ipcRenderer.invoke('float:open-main'),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('float:set-always-on-top', Boolean(flag)),
  moveToMonitor: (index) => ipcRenderer.invoke('float:move-to-monitor', index),
  getState: () => ipcRenderer.invoke('float:get-state'),
  getDesktopCaptureSources: (options) => ipcRenderer.invoke('screen:get-sources', options),
  getAbout: () => ipcRenderer.invoke('myraa:get-about'),
  onModeChanged: (cb) => {
    const handler = (_ev, payload) => cb(payload);
    ipcRenderer.on('float:mode-changed', handler);
    return () => ipcRenderer.removeListener('float:mode-changed', handler);
  },
  onToggleFocus: (cb) => {
    const handler = (_ev, payload) => cb(payload);
    ipcRenderer.on('float:toggle-focus', handler);
    return () => ipcRenderer.removeListener('float:toggle-focus', handler);
  },
};

contextBridge.exposeInMainWorld('myraaFloat', floatingApi);
