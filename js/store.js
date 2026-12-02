/* Store: in-memory cache synced to the backend (/api/store). Per-visitor keys stay private to each browser. */
const Store = (() => {
  const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);
  const raw = window.__API_BASE__ || '';
  const unresolved = raw.startsWith('__PORT_');
  const API = unresolved ? (LOCAL.has(location.hostname) ? 'http://localhost:8000' : null) : raw;
  const PRIVATE = /^(session|sound|matrix|low)$/;
  let g = {}, v = {}, online = false;
  const req = (method, path, body) => API ? fetch(`${API}/api/store${path}`, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }).catch(() => {}) : Promise.resolve();
  return {
    get persistent() { return online; },
    async load() {
      if (!API) return;
      try { const r = await fetch(`${API}/api/store`, { credentials: 'same-origin' }); const d = await r.json(); g = d.global || {}; v = d.visitor || {}; online = true; } catch (e) { online = false; }
    },
    get(k, d) { const src = PRIVATE.test(k) ? v : g; return k in src ? JSON.parse(JSON.stringify(src[k])) : d; },
    set(k, val) { const p = PRIVATE.test(k); (p ? v : g)[k] = JSON.parse(JSON.stringify(val)); req('PUT', `/${encodeURIComponent(k)}${p ? '?scope=visitor' : ''}`, { value: val }); },
    del(k) { const p = PRIVATE.test(k); delete (p ? v : g)[k]; req('DELETE', `/${encodeURIComponent(k)}${p ? '?scope=visitor' : ''}`); },
    all() { return JSON.parse(JSON.stringify(g)); },
    clear() { g = {}; req('DELETE', ''); },
    async api(path, body) { if (!API) throw Error('Server offline'); const r = await fetch(`${API}/api/${path}`, body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { credentials: 'same-origin' }); const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || 'HTTP ' + r.status); return d; },
  };
})();
