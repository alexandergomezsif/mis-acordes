// Guardado en el equipo (IndexedDB).
let db;
const abrir = () => db ??= new Promise((ok, no) => {
  const r = indexedDB.open('mis-acordes', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('audio'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const op = async (st, modo, f) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(st, modo), r = f(t.objectStore(st)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const leer = (st, k) => op(st, 'readonly', s => s.get(k));
export const guardar = (st, k, v) => op(st, 'readwrite', s => s.put(v, k));
export const borrar = (st, k) => op(st, 'readwrite', s => s.delete(k));
