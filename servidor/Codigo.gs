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
    if (d.a === 'video') return video(d);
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
  const v = version(P), enScript = P.getProperty('donde') === 'script', r = { ok: 1, v: v, d: enScript ? 'script' : 'drive' };
  if (v && d.v === v) { r.igual = 1; return r; }
  let t = null;
  if (enScript) t = sacaDelScript(P); else { const f = primero(carpeta(P).getFilesByName(ARCHIVO)); if (f) t = f.getBlob().getDataAsString('UTF-8'); }
  r.b = null; if (t) try { r.b = JSON.parse(t); } catch (x) { }
  return r;
}

function guarda(d, P) {
  const v = version(P);
  if (d.v !== v) return { e: 'cambio' }; // otro equipo guardó primero: la app une los dos y reintenta
  if (!d.b || !Array.isArray(d.b.songs) || !Array.isArray(d.b.sets)) return { e: 'error', m: 'los datos llegaron incompletos' };
  const t = JSON.stringify(d.b); let donde = 'drive', por = P.getProperty('driveMotivo') || '';
  // Si Drive falló hace poco (casi siempre por falta de espacio), se espera media hora para volver a intentarlo.
  if (Date.now() - (+P.getProperty('driveFallo') || 0) < 1800000) donde = 'script';
  else try {
    const c = carpeta(P), f = primero(c.getFilesByName(ARCHIVO));
    if (f) { copia(c, f, P); f.setContent(t); } else c.createFile(ARCHIVO, t, 'application/json');
    P.deleteProperty('driveFallo'); P.deleteProperty('driveMotivo');
  } catch (x) { console.error(x); por = String(x.message || x).slice(0, 300); donde = 'script'; P.setProperty('driveFallo', String(Date.now())); P.setProperty('driveMotivo', por); }
  if (donde === 'script' && !meteEnScript(P, t)) return { e: 'lleno', m: 'Drive no aceptó el archivo (' + por + ') y la biblioteca no cabe en el servicio' };
  P.setProperty('donde', donde); P.setProperty('v', String(v + 1)); if (donde === 'drive') limpiaScript(P, '');
  return { ok: 1, v: v + 1, d: donde, m: donde === 'script' ? por : '' };
}

// ---------- Video de cada canción ----------
// Busca en YouTube con su servicio oficial (100 búsquedas al día). Solo devuelve videos que se pueden ver dentro de la app y en Colombia.
function video(d) {
  const t = String(d.t || '').trim().slice(0, 120), a = String(d.ar || '').trim().slice(0, 120); if (!t) return { e: 'error' };
  const C = CacheService.getScriptCache(), q = (a + ' ' + t).trim(), k = 'yt_' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, q.toLowerCase(), Utilities.Charset.UTF_8)), ya = C.get(k);
  if (ya) return { ok: 1, l: JSON.parse(ya) };
  let l;
  try {
    const r = YouTube.Search.list('snippet', { q: q, type: 'video', maxResults: 10, videoEmbeddable: 'true', videoSyndicated: 'true', regionCode: 'CO', relevanceLanguage: 'es' });
    l = (r.items || []).filter(x => x.id && x.id.videoId).map(x => ({ v: x.id.videoId, t: x.snippet.title, c: x.snippet.channelTitle }));
    if (l.length) {
      const m = {}; (YouTube.Videos.list('contentDetails,status', { id: l.map(x => x.v).join(',') }).items || []).forEach(x => { m[x.id] = x; });
      l = l.filter(x => m[x.v] && m[x.v].status.embeddable !== false && sePuedeVer(m[x.v].contentDetails)).map(x => { x.s = segundos(m[x.v].contentDetails.duration); return x; });
    }
  } catch (x) { console.error(x); const m = String(x.message || x); return { e: /quota|cuota/i.test(m) ? 'cupo' : 'youtube', m: m.slice(0, 300) }; }
  C.put(k, JSON.stringify(l), 21600);
  return { ok: 1, l: l };
}
const segundos = t => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(t || ''); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };
function sePuedeVer(c) { const r = c.regionRestriction; return !r || (r.allowed ? r.allowed.indexOf('CO') >= 0 : (r.blocked || []).indexOf('CO') < 0); }
/** Ejecútala una vez para dar el permiso de YouTube (solo lectura). */
function autorizar() { console.log(JSON.stringify(video({ t: 'Me Voy', ar: 'Andrés Cepeda' })).slice(0, 400)); }

// ---------- Reserva: la biblioteca comprimida dentro del propio script, que no usa el espacio de Drive ----------
const TROZO = 8000, TOPE = 230000; // Google permite 9 KB por dato y 500 KB en total; se guardan dos versiones mientras se cambia
function limpiaScript(P, menos) { P.getKeys().forEach(k => { if (/^b\d+_\d+$/.test(k) && (!menos || k.indexOf('b' + menos + '_') !== 0)) P.deleteProperty(k); }); if (!menos) P.deleteProperty('trozos'); }
function meteEnScript(P, t) {
  const z = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(t, 'application/json')).getBytes());
  if (z.length > TOPE) return false;
  const a = P.getProperty('trozos'), g = a ? +a.split(':')[0] + 1 : 1, o = {}; let n = 0;
  for (let i = 0; i < z.length; i += TROZO) o['b' + g + '_' + n++] = z.slice(i, i + TROZO);
  try { P.setProperties(o, false); } catch (x) { console.error(x); limpiaScript(P, a ? a.split(':')[0] : '0'); return false; }
  P.setProperty('trozos', g + ':' + n); limpiaScript(P, String(g)); return true;
}
function sacaDelScript(P) {
  const a = (P.getProperty('trozos') || '').split(':'); if (a.length < 2) return null;
  let z = ''; for (let i = 0; i < +a[1]; i++) z += P.getProperty('b' + a[0] + '_' + i) || '';
  return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(z), 'application/x-gzip')).getDataAsString('UTF-8');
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
