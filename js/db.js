// Notes and chats can be long, so they live in IndexedDB. Falls back to memory if it is blocked.
const mem = { chats: new Map(), notes: new Map() };
let open = null;
const db = () => (open ||= new Promise((ok) => {
  try {
    const r = indexedDB.open('study-buddy', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('chats', { keyPath: 'id' }); r.result.createObjectStore('notes', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
  } catch { ok(null); }
}));
async function run(store, mode, fn, fallback) {
  const d = await db(); if (!d) return fallback(mem[store]);
  return new Promise((ok, no) => { const q = fn(d.transaction(store, mode).objectStore(store)); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
}
export const all = async (s) => (await run(s, 'readonly', (o) => o.getAll(), (m) => [...m.values()])).sort((a, b) => b.at - a.at);
export const get = (s, id) => run(s, 'readonly', (o) => o.get(id), (m) => m.get(id));
export const put = (s, x) => run(s, 'readwrite', (o) => o.put(x), (m) => { m.set(x.id, x); });
export const del = (s, id) => run(s, 'readwrite', (o) => o.delete(id), (m) => { m.delete(id); });
export const clear = (s) => run(s, 'readwrite', (o) => o.clear(), (m) => { m.clear(); });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
