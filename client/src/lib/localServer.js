// The 1True server running inside the browser, for the GitHub Pages version.
// Same routes and rules as server/routes.js; the database is SQLite compiled to WebAssembly (sql.js),
// saved in this browser's IndexedDB. Every visitor gets their own demo copy.
import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { applySchema } from '../../../server/schema.js';
import { prepareDb, createApi } from '../../../server/routes.js';

const IDB_NAME = '1true-demo', IDB_STORE = 'db', IDB_KEY = 'main';

function idb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function loadBytes() {
  try { const d = await idb(); return await new Promise((res) => { const g = d.transaction(IDB_STORE).objectStore(IDB_STORE).get(IDB_KEY); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); }); }
  catch { return null; }
}
async function saveBytes(bytes) {
  try { const d = await idb(); d.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).put(bytes, IDB_KEY); } catch { /* storage unavailable: demo still works for this visit */ }
}

// Make sql.js look like node:sqlite's DatabaseSync, which the shared code uses.
class BrowserDb {
  constructor(raw) { this.raw = raw; this.cache = new Map(); }
  exec(sql) { this.raw.exec(sql); }
  prepare(sql) {
    const raw = this.raw;
    let st = this.cache.get(sql);
    if (!st) { st = raw.prepare(sql); this.cache.set(sql, st); }
    const bind = (args) => { st.reset(); st.bind(args.map((a) => (a === undefined ? null : typeof a === 'boolean' ? Number(a) : a))); };
    return {
      get: (...args) => { bind(args); const row = st.step() ? st.getAsObject() : undefined; st.reset(); return row; },
      all: (...args) => { bind(args); const rows = []; while (st.step()) rows.push(st.getAsObject()); st.reset(); return rows; },
      run: (...args) => {
        bind(args); st.step(); st.reset();
        const changes = raw.getRowsModified();
        const id = raw.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
        return { changes, lastInsertRowid: id };
      },
    };
  }
  export() { return this.raw.export(); }
}

function compile(path) {
  const keys = [];
  const re = new RegExp('^' + path.replace(/[.]/g, '\\.').replace(/:([A-Za-z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  return { re, keys };
}

let ready = null;
function boot() {
  if (ready) return ready;
  ready = (async () => {
    const SQL = await initSqlJs({ locateFile: () => wasmUrl });
    const saved = await loadBytes();
    const raw = saved ? new SQL.Database(saved) : new SQL.Database();
    const db = new BrowserDb(raw);
    db.exec('PRAGMA foreign_keys = ON;');
    applySchema(db);
    prepareDb(db);
    const base = import.meta.env.BASE_URL;
    const api = createApi(db, {
      savePhoto: (dataUrl) => dataUrl, // kept inside the database as a data URL
      checkInUrl: (_req, slug, code) => `${location.origin}${base}#/check-in?place=${slug}&code=${code}`,
    });
    const routes = api.routes.map(([method, path, handler]) => ({ method, handler, ...compile(path) }));
    let timer = null;
    const persist = () => { clearTimeout(timer); timer = setTimeout(() => saveBytes(db.export()), 400); };
    persist();
    return { api, routes, persist };
  })();
  return ready;
}

export async function localRequest(path, { method = 'GET', body, token } = {}) {
  const { api, routes, persist } = await boot();
  const url = new URL(path, 'http://local');
  const m = method.toLowerCase();
  for (const r of routes) {
    if (r.method !== m) continue;
    const hit = r.re.exec(url.pathname);
    if (!hit) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(hit[i + 1])]));
    const req = { params, query: Object.fromEntries(url.searchParams), body: body || {}, headers: token ? { authorization: `Bearer ${token}` } : {} };
    api.authenticate(req);
    let sent;
    const res = { set() {}, json(v) { sent = v; } };
    try {
      const out = await r.handler(req, res);
      if (m !== 'get') persist();
      return { ok: true, status: 200, data: out !== undefined ? out : sent };
    } catch (e) {
      return { ok: false, status: e.status || 500, data: { error: e.status ? e.message : 'Something went wrong.' } };
    }
  }
  return { ok: false, status: 404, data: { error: 'Unknown API route' } };
}

export async function resetLocalDemo() {
  try { const d = await idb(); d.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).delete(IDB_KEY); } catch { /* ignore */ }
}
