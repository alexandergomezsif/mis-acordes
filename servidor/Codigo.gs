/**
 * Mis Acordes: guarda la biblioteca en tu Google Drive.
 * Vive en tu cuenta de Google (script.google.com). Solo usa la carpeta "Mis Acordes" de tu Drive.
 * La clave no está escrita aquí: la defines la primera vez que entras en la app y se guarda cifrada.
 */
const CARPETA = 'Mis Acordes', ARCHIVO = 'canciones.json', DIAS_COPIAS = 30;

function doGet() { return ContentService.createTextOutput('Mis Acordes: servicio activo.'); }

function doPost(e) {
  let r;
  try { r = atiende(JSON.parse(e.postData.contents)); } catch (x) { console.error(x); r = { e: 'error' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function atiende(d) {
  const P = PropertiesService.getScriptProperties(), L = LockService.getScriptLock();
  if (!L.tryLock(20000)) return { e: 'ocupado' };
  try {
    if (d.a === 'estado') return { ok: 1, creada: !!P.getProperty('clave') };
    if (d.a === 'crea' || d.a === 'entra') return entra(d, P);
    if (!llaves(P)[String(d.k || '')]) return { e: 'llave' };
    if (d.a === 'lee') return lee(d, P);
    if (d.a === 'guarda') return guarda(d, P);
    if (d.a === 'sale') { const m = d.todos ? {} : llaves(P); delete m[d.k]; P.setProperty('llaves', JSON.stringify(m)); return { ok: 1 }; }
    return { e: 'error' };
  } finally { L.releaseLock(); }
}

// ---------- Entrada ----------
const llaves = P => JSON.parse(P.getProperty('llaves') || '{}');
const resume = (sal, t) => { let h = sal + t; for (let i = 0; i < 200; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sal + h, Utilities.Charset.UTF_8)); return h; };

function entra(d, P) {
  const u = String(d.u || '').trim().toLowerCase(), p = String(d.p || ''), hay = P.getProperty('clave');
  if (!u || p.length < 4 || u.length > 60 || p.length > 200) return { e: 'corta' };
  if (d.a === 'crea') {
    if (hay) return { e: 'creada' };
    const sal = Utilities.getUuid(); P.setProperty('clave', JSON.stringify({ sal: sal, h: resume(sal, u + '\n' + p) }));
  } else {
    if (!hay) return { e: 'nueva' };
    // Cinco errores seguidos cierran la entrada 15 minutos. Los equipos que ya entraron siguen funcionando.
    const f = JSON.parse(P.getProperty('fallos') || '{"n":0,"t":0}');
    if (f.n >= 5 && Date.now() - f.t < 900000) return { e: 'espera', min: Math.ceil((900000 - (Date.now() - f.t)) / 60000) };
    const c = JSON.parse(hay);
    if (resume(c.sal, u + '\n' + p) !== c.h) { P.setProperty('fallos', JSON.stringify({ n: f.n >= 5 ? 1 : f.n + 1, t: Date.now() })); return { e: 'clave' }; }
    P.deleteProperty('fallos');
  }
  const k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), m = llaves(P), l = Object.keys(m);
  l.sort((a, b) => m[a] - m[b]).slice(0, Math.max(0, l.length - 29)).forEach(x => delete m[x]);
  m[k] = Date.now(); P.setProperty('llaves', JSON.stringify(m));
  return { ok: 1, k: k };
}

// ---------- Drive ----------
const primero = it => it.hasNext() ? it.next() : null;
function carpeta(P) {
  const id = P.getProperty('carpeta');
  if (id) try { const c = DriveApp.getFolderById(id); if (!c.isTrashed()) return c; } catch (x) { }
  const c = DriveApp.createFolder(CARPETA); P.setProperty('carpeta', c.getId()); return c;
}
const version = P => +(P.getProperty('v') || 0);

function lee(d, P) {
  const f = primero(carpeta(P).getFilesByName(ARCHIVO)), v = version(P);
  if (f && v && d.v === v) return { ok: 1, igual: 1, v: v };
  let b = null; if (f) try { b = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (x) { }
  return { ok: 1, v: v, b: b };
}

function guarda(d, P) {
  const v = version(P);
  if (d.v !== v) return { e: 'cambio' }; // otro equipo guardó primero: la app une los dos y reintenta
  if (!d.b || !Array.isArray(d.b.songs) || !Array.isArray(d.b.sets)) return { e: 'error' };
  const c = carpeta(P), f = primero(c.getFilesByName(ARCHIVO)), t = JSON.stringify(d.b);
  if (f) { copia(c, f, P); f.setContent(t); } else c.createFile(ARCHIVO, t, 'application/json');
  P.setProperty('v', String(v + 1));
  return { ok: 1, v: v + 1 };
}

// Antes del primer cambio de cada día guarda una copia de cómo estaba.
function copia(c, f, P) {
  const hoy = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd');
  if (P.getProperty('copia') === hoy) return;
  const k = primero(c.getFoldersByName('Copias')) || c.createFolder('Copias');
  f.makeCopy('canciones ' + hoy + '.json', k); P.setProperty('copia', hoy);
  const l = []; for (const it = k.getFiles(); it.hasNext();) l.push(it.next());
  l.sort((a, b) => a.getName() < b.getName() ? 1 : -1).slice(DIAS_COPIAS).forEach(x => x.setTrashed(true));
}

/** Si olvidas la clave: ejecuta esta función aquí en el editor y crea otra desde la app. No toca tus canciones. */
function olvideMiClave() { const P = PropertiesService.getScriptProperties(); ['clave', 'llaves', 'fallos'].forEach(x => P.deleteProperty(x)); }
/** Ejecútala una vez para dar el permiso de Drive y crear la carpeta. */
function preparar() { console.log('Carpeta lista: ' + carpeta(PropertiesService.getScriptProperties()).getUrl()); }
