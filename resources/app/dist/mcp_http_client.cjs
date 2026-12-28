'use strict';
/**
 * MYRAA — Real MCP Streamable HTTP / SSE Client (Zero Dependencies)
 * Implements JSON-RPC 2.0 over HTTP(S) POST following the MCP Streamable HTTP
 * transport spec:
 *   - Persists Mcp-Session-Id header returned by server
 *   - Parses both application/json and text/event-stream (SSE data:) replies
 *   - Reads optional Bearer auth token from an environment variable NAME only
 *     (secrets are never persisted to disk or logged)
 */

const http = require('http');
const https = require('https');

function parseSseJson(text) {
  const lines = String(text || '').split(/\r?\n/);
  let lastData = null;
  let buf = [];
  for (const line of lines) {
    if (line.startsWith('data:')) {
      buf.push(line.slice(5).trim());
    } else if (line.trim() === '' && buf.length) {
      const joined = buf.join('\n');
      buf = [];
      if (joined && joined !== '[DONE]') {
        try { lastData = JSON.parse(joined); } catch {}
      }
    }
  }
  if (buf.length) {
    const joined = buf.join('\n');
    if (joined && joined !== '[DONE]') {
      try { lastData = JSON.parse(joined); } catch {}
    }
  }
  return lastData;
}

function createHttpSession(opts) {
  const o = opts || {};
  const targetUrl = String(o.url || '').trim();
  const authEnv = String(o.authEnv || '').trim();
  const timeoutMs = Math.max(1000, Math.min(120000, Number(o.timeoutMs) || 30000));
  let parsedUrl = null;
  let sessionId = null;
  let nextId = 1;
  let lastStderr = '';

  function start() {
    try {
      parsedUrl = new URL(targetUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        return { ok: false, code: 'VALIDATION', error: 'HTTP MCP url must be http:// or https://' };
      }
      if (authEnv && !process.env[authEnv]) {
        return { ok: false, code: 'AUTH_REQUIRED', error: 'Environment variable "' + authEnv + '" is not set' };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, code: 'VALIDATION', error: 'Invalid MCP HTTP URL: ' + e.message };
    }
  }

  function postJsonRpc(payload, reqTimeoutMs) {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify(payload);
      const lib = parsedUrl.protocol === 'https:' ? https : http;
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Content-Length': Buffer.byteLength(body),
      };
      if (sessionId) headers['Mcp-Session-Id'] = sessionId;
      if (authEnv && process.env[authEnv]) {
        headers['Authorization'] = 'Bearer ' + process.env[authEnv];
      }

      const req = lib.request({
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
        path: parsedUrl.pathname + (parsedUrl.search || ''),
        method: 'POST',
        headers,
        timeout: reqTimeoutMs || timeoutMs,
      }, (res) => {
        const sid = res.headers['mcp-session-id'];
        if (sid && typeof sid === 'string') sessionId = sid;

        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const status = res.statusCode || 0;
          if (status === 401 || status === 403) {
            const err = new Error('HTTP ' + status + ' authentication/authorization failed');
            err.code = 'AUTH_REQUIRED';
            return reject(err);
          }
          if (status >= 400) {
            lastStderr = text.slice(0, 300);
            const err = new Error('HTTP ' + status + ' from MCP server: ' + text.slice(0, 180));
            err.code = 'HTTP_ERROR';
            return reject(err);
          }
          if (!text.trim() || status === 202 || status === 204) {
            return resolve(null);
          }
          const ct = String(res.headers['content-type'] || '').toLowerCase();
          let msg = null;
          if (ct.includes('text/event-stream') || text.trimStart().startsWith('event:') || text.trimStart().startsWith('data:')) {
            msg = parseSseJson(text);
          } else {
            try { msg = JSON.parse(text); } catch (e) {
              const err = new Error('Invalid JSON from MCP HTTP server: ' + e.message);
              err.code = 'PROTOCOL_ERROR';
              return reject(err);
            }
          }
          resolve(msg);
        });
      });

      req.on('timeout', () => {
        const err = new Error('MCP HTTP request timed out after ' + (reqTimeoutMs || timeoutMs) + 'ms');
        err.code = 'TIMEOUT';
        req.destroy(err);
      });
      req.on('error', (err) => {
        if (!err.code) err.code = 'NETWORK_ERROR';
        lastStderr = err.message;
        reject(err);
      });
      req.write(body);
      req.end();
    });
  }

  async function request(method, params, reqTimeoutMs) {
    const id = nextId++;
    const msg = await postJsonRpc({ jsonrpc: '2.0', id, method, params: params || {} }, reqTimeoutMs);
    if (!msg) return {};
    if (msg.error) {
      const err = new Error(String(msg.error.message || 'MCP error'));
      err.code = 'RPC_ERROR';
      throw err;
    }
    return msg.result !== undefined ? msg.result : msg;
  }

  function notify(method, params) {
    postJsonRpc({ jsonrpc: '2.0', method, params: params || {} }, 5000).catch(() => {});
  }

  function close() {
    // Stateless HTTP session; clear session id on close
    sessionId = null;
  }

  function getStderr() { return lastStderr; }

  return { start, request, notify, close, getStderr };
}

module.exports = { createHttpSession, parseSseJson };
