// The "server" for the test build: runs the real game actions in the browser and saves the whole
// world in localStorage. backend/firebase.js will offer the same two calls, so the page never changes.
import { ACTIONS, GameError, emptyDB, migrate, tick, view, progress } from '../actions.js';
import { TEST_SPEED } from '../catalog.js';

const KEY = 'otaga-meadows-world-1';

export function createLocalBackend({ scale = TEST_SPEED, storage = globalThis.localStorage } = {}) {
  let db;
  try { db = JSON.parse(storage.getItem(KEY)); } catch (e) { db = null; }
  if (db && db.meta) migrate(db);
  if (!db || !db.meta || db.meta.version !== 4) db = emptyDB(scale);
  const now = () => Date.now() + db.meta.offset;
  const save = () => { try { storage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* storage full or blocked */ } };
  return {
    // one game action, all or nothing: on an error nothing is saved
    async call(uid, name, args = {}) {
      const fn = ACTIONS[name]; if (!fn) return { ok: false, msg: 'Unknown action.' };
      const copy = JSON.parse(JSON.stringify(db));
      try { tick(db, now()); const msg = fn(db, uid, args, now()) + progress(db, uid); save(); return { ok: true, msg, view: view(db, uid, now()) }; }
      catch (e) { db = copy; if (e instanceof GameError) return { ok: false, msg: e.message, view: view(db, uid, now()) }; throw e; }
    },
    async view(uid) { tick(db, now()); const note = progress(db, uid); save(); if (note) this.onNote && this.onNote(note.trim()); return view(db, uid, now()); },
    reset() { storage.removeItem(KEY); db = emptyDB(scale); },
  };
}
