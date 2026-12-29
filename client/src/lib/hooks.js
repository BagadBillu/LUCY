import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SITE } from '@shared/site.js';
import { api, post } from '../api.js';

// Loads data from the server. An answer that arrives after the page has moved on is ignored.
export function useApi(path, { keep = false } = {}) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    const stop = new AbortController();
    api(path, { signal: stop.signal }).then(
      (data) => { if (!stop.signal.aborted) setState({ path, data, error: null }); },
      (error) => { if (!stop.signal.aborted) setState({ path, data: null, error }); },
    );
    return () => stop.abort();
  }, [path, round]);
  const reload = useCallback(() => setRound((n) => n + 1), []);
  const fresh = state.path === path;
  return { data: fresh || keep ? state.data : null, error: fresh ? state.error : null, loading: !!path && !fresh, reload };
}

// ── Things every page needs: business details, and who is signed in ──
export const EMPTY = { site: SITE, team: [], testimonials: [], gallery: [], videos: [], posts: [] };
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export function useAppState() {
  const [content, setContent] = useState({ ...EMPTY, ready: false });
  const [meta, setMeta] = useState(null);
  const [user, setUser] = useState(undefined); // undefined = still asking, null = nobody
  const loadContent = useCallback(() => api('/content').then(
    (c) => {
      const site = { ...SITE, ...c.site };
      if (site.address !== SITE.address) site.mapQuery = site.address; // the map follows the address set by the admin
      setContent({ ...EMPTY, ...c, site, ready: true });
    },
    () => setContent((c) => ({ ...c, ready: true })), // server not reachable: show the built-in details
  ), []);
  const loadMeta = useCallback(() => api('/meta').then(setMeta, () => {}), []);
  const loadUser = useCallback(() => api('/auth/me').then((r) => setUser(r.user), () => setUser((u) => u ?? null)), []);
  useEffect(() => { loadContent(); loadMeta(); loadUser(); }, [loadContent, loadMeta, loadUser]);
  const signOut = useCallback(async () => { try { await post('/auth/logout'); } finally { setUser(null); } }, []);
  return { ...content, meta, user, setUser, signOut, reloadContent: loadContent, reloadMeta: loadMeta };
}

export function useTitle(title) {
  useEffect(() => { if (title) document.title = title.includes('Alpha Moneyplant') ? title : `${title} | Alpha Moneyplant`; }, [title]);
}

// True once the element has come near the screen (used to load heavy parts late).
export function useSeen(margin = '300px') {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    if (!('IntersectionObserver' in window)) { setSeen(true); return undefined; }
    const watcher = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setSeen(true); }, { rootMargin: margin });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}

export function useWidth(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const change = () => setMatch(m.matches);
    change();
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, [query]);
  return match;
}
