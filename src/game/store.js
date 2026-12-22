// Local-only persistence (blueprint: no accounts, no server). IndexedDB with a localStorage fallback.
// One learner per device, with no name or personal data. Progress can be exported as a code/file.
import { newState } from '../learn/mastery.js';

export const COLORS = [
  { id: 'green', hex: '#58c46a', ja: 'みどり' }, { id: 'blue', hex: '#4aa3e8', ja: 'あお' }, { id: 'orange', hex: '#f59a3c', ja: 'オレンジ' },
  { id: 'purple', hex: '#a478e8', ja: 'むらさき' }, { id: 'pink', hex: '#f27fb0', ja: 'ピンク' }, { id: 'yellow', hex: '#f2cf3c', ja: 'きいろ' },
  { id: 'red', hex: '#ec5d57', ja: 'あか' }, { id: 'teal', hex: '#35c0b4', ja: 'みずいろ' },
];

const DB = 'lets-read-english', STORE = 'profiles';
function idb() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in globalThis)) return rej(new Error('no idb'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    setTimeout(() => rej(new Error('storage did not answer')), 4000);   // never leave Start waiting
  });
}
const tx = (db, mode, fn) => new Promise((res, rej) => {
  const t = db.transaction(STORE, mode), rq = fn(t.objectStore(STORE));
  t.oncomplete = () => res(rq?.result); t.onerror = t.onabort = () => rej(t.error || new Error('interrupted'));
});

/** Fill in anything an old or damaged record lacks. Returns null if it holds no progress at all. */
export function repair(rec) {
  const st = rec?.state;
  if (!st || st.v !== 1 || !st.items || typeof st.items !== 'object') return null;
  for (const [k, v] of Object.entries(newState(st.profile))) if (st[k] == null || typeof st[k] !== typeof v) st[k] = v;
  for (const [k, it] of Object.entries(st.items)) if (!it || !Array.isArray(it.a)) delete st.items[k];
  return rec;
}

export class Store {
  constructor() { this.db = null; this.mem = {}; this.pending = new Map(); }
  async open() {
    try { this.db = await idb(); } catch { this.db = null; }
    try { this.mem = JSON.parse(localStorage.getItem(DB) || '{}') || {}; } catch { this.mem = {}; }
    // A save that could not reach the database waits here. Take the newer copy.
    if (this.db && Object.keys(this.mem).length) {
      try {
        const kept = Object.fromEntries((await tx(this.db, 'readonly', s => s.getAll())).map(r => [r.id, r]));
        for (const r of Object.values(this.mem)) if (repair(r) && !(kept[r.id]?.updated >= r.updated)) await tx(this.db, 'readwrite', s => s.put(r));
        this.mem = {}; localStorage.removeItem(DB);
      } catch {}
    }
    try { navigator.storage?.persist?.().catch?.(() => {}); } catch {}
  }
  /** One database step. The browser can close the connection while the device sleeps, so reopen once. */
  async step(mode, fn) {
    for (let i = 0; this.db && i < 2; i++) {
      try { return await tx(this.db, mode, fn); } catch { try { this.db = await idb(); } catch { this.db = null; } }
    }
    throw new Error('no database');
  }
  async list() {
    let kept = [];
    try { kept = await this.step('readonly', s => s.getAll()) || []; } catch {}
    const newest = new Map(kept.map(r => [r.id, r]));
    for (const r of Object.values(this.mem)) if (!(newest.get(r.id)?.updated > r.updated)) newest.set(r.id, r);
    return [...newest.values()];
  }
  async get(id) { return (await this.list()).find(r => r.id === id); }
  async put(rec) {
    try { await this.step('readwrite', s => s.put(rec)); delete this.mem[rec.id]; return; } catch {}
    this.mem[rec.id] = rec; try { localStorage.setItem(DB, JSON.stringify(this.mem)); } catch {}
  }
  async remove(id) {
    try { await this.step('readwrite', s => s.delete(id)); } catch {}
    delete this.mem[id]; try { localStorage.setItem(DB, JSON.stringify(this.mem)); } catch {}
  }
  /** The one learner on this device. Devices from when there was a picker may hold
   *  several: use the one played last and leave the others stored. */
  async learner() {
    const stored = await this.list(), all = stored.filter(repair);
    const played = r => Math.max(0, ...Object.values(r.state?.items || {}).map(i => i.last || 0));
    all.sort((a, b) => played(b) - played(a) || (b.updated || 0) - (a.updated || 0));
    // Never overwrite a record that cannot be read.
    return all[0] || this.create(COLORS.find(c => !stored.some(r => r.id === c.id))?.id || 'green');
  }
  async create(colorId) { const rec = { id: colorId, color: colorId, state: newState({ color: colorId }), updated: Date.now() }; await this.put(rec); return rec; }
  /** Debounced save of a profile's state. */
  save(rec) {
    clearTimeout(this.pending.get(rec.id));
    this.pending.set(rec.id, setTimeout(() => this.flush(rec), 400));
  }
  flush(rec) { clearTimeout(this.pending.get(rec.id)); this.pending.delete(rec.id); rec.updated = Date.now(); return this.put(rec); }
}

// ---- progress code (copy/paste) and file export/import
const b64 = {
  enc: u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
};
async function pipe(bytes, stream) { const r = new Response(new Blob([bytes]).stream().pipeThrough(stream)); return new Uint8Array(await r.arrayBuffer()); }
export async function toCode(state) {
  const json = new TextEncoder().encode(JSON.stringify(state));
  try { return 'LRE1.' + b64.enc(await pipe(json, new CompressionStream('deflate-raw'))); } catch { return 'LRE0.' + b64.enc(json); }
}
export async function fromCode(code) {
  const [tag, body] = code.trim().split('.');
  const bytes = b64.dec(body);
  const json = tag === 'LRE1' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  const state = JSON.parse(new TextDecoder().decode(json));
  if (!state || state.v !== 1 || !state.items) throw new Error('bad code');
  return state;
}
