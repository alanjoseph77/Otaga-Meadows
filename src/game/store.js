// The page's copy of the game: the latest view from the backend, actions, and listeners.
// The 3D world and the panels only read store.v and call store.act(); they never change coins themselves.
export function createStore(backend, user) {
  const subs = new Set();
  const store = {
    user, v: null,
    on(fn) { subs.add(fn); if (store.v) fn(store.v); return () => subs.delete(fn); },
    set(v) { store.v = v; subs.forEach(fn => fn(v)); },
    async refresh() { store.set(await backend.view(user.uid)); return store.v; },
    // returns { ok, msg }; the view updates either way
    async act(name, args) { const r = await backend.call(user.uid, name, args); if (r.view) store.set(r.view); return r; },
    poll(ms = 2000) { const t = setInterval(() => store.refresh(), ms); return () => clearInterval(t); },
  };
  return store;
}
