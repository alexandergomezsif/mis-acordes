// Guardado en el equipo (IndexedDB).
// En iPad y iPhone la apertura a veces se queda colgada o falla una vez: se corta a los 2,5 s y el siguiente intento empieza de cero.
let db;
const abrir = () => db ??= new Promise((ok, no) => {
  const t = setTimeout(() => no(new Error('El guardado no respondió')), 2500), fin = f => x => { clearTimeout(t); f(x); };
  const r = indexedDB.open('mis-acordes', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('audio'); };
  r.onsuccess = fin(() => { const d = r.result; d.onclose = () => db = null; d.onversionchange = () => { d.close(); db = null; }; ok(d); }); r.onerror = fin(() => no(r.error));
}).catch(e => { db = null; throw e; });
const op = async (st, modo, f) => { const d = await abrir(); return new Promise((ok, no) => { const t = d.transaction(st, modo), r = f(t.objectStore(st)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const leer = (st, k) => op(st, 'readonly', s => s.get(k));
export const guardar = (st, k, v) => op(st, 'readwrite', s => s.put(v, k));
// Lee y escribe en un solo paso, para que otra pestaña no se meta en la mitad.
export const mezcla = (st, k, f) => op(st, 'readwrite', s => { const r = s.get(k); r.onsuccess = () => s.put(f(r.result), k); return r; });
export const borrar = (st, k) => op(st, 'readwrite', s => s.delete(k));
export const vaciar = async () => { await op('kv', 'readwrite', s => s.clear()); await op('audio', 'readwrite', s => s.clear()); };
