// Tiny API client + session store. The same /api is what a mobile or Telegram app would call.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const TOKEN_KEY = '1true.token';
const USER_KEY = '1true.user';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export const STATIC = import.meta.env.VITE_STATIC === '1';
const BASE = import.meta.env.BASE_URL || '/';
// link to an in-app page that opens in a new tab (hash URLs on GitHub Pages)
export const hrefFor = (p) => (STATIC ? `${BASE}#${p}` : p);
// public files such as /scenes/pool.svg live under the site's base path on GitHub Pages
export const asset = (p) => (p && p.startsWith('/') && !p.startsWith('/_') && !p.startsWith('/uploads') ? `${BASE}${p.slice(1)}` : p);

export async function api(path, { method = 'GET', body } = {}) {
  const token = store.get(TOKEN_KEY);
  if (STATIC) {
    const { localRequest } = await import('./localServer.js');
    const r = await localRequest(`/api${path}`, { method, body, token });
    if (!r.ok) throw new Error(r.data.error || `Request failed (${r.status})`);
    return r.data;
  }
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Can’t reach the 1True server. Start it with “npm start” (or “node server/index.js”), keep that window open, and reload this page.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(store.get(USER_KEY)); } catch { return null; } });

  useEffect(() => {
    if (!store.get(TOKEN_KEY)) return;
    api('/me').catch(() => { store.set(TOKEN_KEY, null); store.set(USER_KEY, null); setUser(null); });
  }, []);

  const login = useCallback(async (userId) => {
    const { token, user } = await api('/auth/demo', { method: 'POST', body: { userId } });
    store.set(TOKEN_KEY, token); store.set(USER_KEY, JSON.stringify(user)); setUser(user);
    return user;
  }, []);
  const signup = useCallback(async (name, city) => {
    const { token, user } = await api('/auth/signup', { method: 'POST', body: { name, city } });
    store.set(TOKEN_KEY, token); store.set(USER_KEY, JSON.stringify(user)); setUser(user);
    return user;
  }, []);
  const logout = useCallback(() => { store.set(TOKEN_KEY, null); store.set(USER_KEY, null); setUser(null); }, []);

  return <AuthCtx.Provider value={{ user, login, signup, logout }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

// small data-loading hook
export function useApi(path, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const load = useCallback(() => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true }));
    api(path).then((data) => setState({ data, error: null, loading: false })).catch((e) => setState({ data: null, error: e.message, loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}
