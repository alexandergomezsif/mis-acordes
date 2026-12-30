import * as M from './musica.js';
import { ctx, ref, rasgueo, Motor, Afinador, Pista } from './audio.js';
import * as D from './datos.js';
import { codigo, normaliza, Anfitrion, Invitado } from './conexion.js';
import qrcode from './vendor/qrcode.js';
import { GUIA, BOTONES, DUDAS } from './ayuda.js';
import { Nube } from './nube.js';
import { creaAprender } from './aprender.js';

const $ = i => document.getElementById(i), { esc } = M;
const nid = () => codigo(10).toLowerCase(), ahora = () => Date.now();
const MUESTRA = { id: 'muestra', t: 'Carretera de abril', a: 'Canción de muestra', key: 'G', bpm: 92, lo: 50, hi: 66, u: 1, x: '#Intro\n[G] [D] [Em] [C]\n#Verso\n[G]Salgo temprano con [D]niebla en el cristal\n[Em]llevo tu nombre en la [C]maleta de metal\n[G]Cruza la tarde un [D]río sin volver\n[Em]y yo lo sigo hasta [C]verlo ama[D]necer\n#Coro\n[C]Carretera de a[D]bril, llévame [G]lejos\n[C]que la lluvia me en[D]señe a can[G]tar [G7]\n[C]Si me pierdo en la [D]curva del [Em]tiempo\n[Am]tu voz me sabrá encon[D]trar' };
let S = { songs: [MUESTRA], sets: [{ id: 'principal', name: 'Mi repertorio', ids: ['muestra'], u: 1 }], del: {}, cur: 'muestra', set: 'principal', ls: 20, cs: 18, nota: 'en', ver: '', vlo: 45, vhi: 64, spd: 22, live: 28, sz: 22, sver: '', dis: 2, ord: 'rec', ult: {}, rec: [], riel: false, cuenta: true, fondo: 'negro', tinte: 'bronce', vid: { w: 0, op: 15 }, col: { m: 'auto', h: 100, w: 100 }, dig: {}, afm: 'pos', imp: { z: 12, c: 1, d: true }, name: '', bus: '', clave: '', cx: '', bk: 0, perfil: { nombre: '', toca: '', sobre: '', foto: '', u: 0 } };
S.aj = M.ajustes(S, 0);

let avT;
// Con una acción, el aviso se queda hasta que la persona decida.
function aviso(t, accion, f) {
  const a = $('aviso'); a.textContent = t; a.hidden = false; clearTimeout(avT);
  if (accion) { const b = document.createElement('button'); b.textContent = accion; b.className = 'main'; b.onclick = () => { a.hidden = true; f(); }; a.append(b); }
  avT = setTimeout(() => a.hidden = true, accion ? 20000 : 4500);
}
let N = null;
let fila = Promise.resolve(), mal = false, leido = false, sello;
// Lo guardado se lee antes de escribir: si la primera lectura falló, aquí se une y no se pierde nada.
async function carga() {
  const o = await D.leer('kv', 'estado'); leido = true;
  if (!o) return;
  sello = o.sello;
  const b = M.limpiaBib(o), yo = document.documentElement.dataset.listo ? M.limpiaBib(S) : null;
  S = { ...S, ...o, ...(b && yo ? M.une(b, yo) : b || {}) }; if (S.col.m === 'full') S.col.m = 'normal';
  if (!o.dis) { if (S.col.m === 'no') S.col = { ...S.col, m: 'auto' }; S.dis = 2; } // el diseño nuevo usa dos columnas por defecto
}
// Otra pestaña de la app también guarda: el sello dice si lo último lo escribió ella, y entonces se unen las dos.
const canal = window.BroadcastChannel ? new BroadcastChannel('mis-acordes') : null;
function adopta(b) {
  const t = M.une(bib(), b); if (t.aj && t.aj !== S.aj) for (const k in t.aj) if (k !== 'u') S[k] = structuredClone(t.aj[k]);
  Object.assign(S, t); sano();
}
function escribe() {
  return D.mezcla('kv', 'estado', v => {
    if (v && v.sello !== sello) { const b = M.limpiaBib(v); if (b) adopta(b); }
    sello = S.sello = nid(); return structuredClone(S);
  }).then(() => canal?.postMessage(sello));
}
canal && (canal.onmessage = async e => {
  if (e.data === 'vacio') return location.reload();
  if (!leido || e.data === sello || corr || document.querySelector('dialog[open]')) return; // lo pendiente se une al guardar
  try { const o = await D.leer('kv', 'estado'), b = o && o.sello !== sello && M.limpiaBib(o); if (b) redibuja(() => { adopta(b); }); } catch { }
});
function keep() {
  if (!M.mismos(M.ajustes(S, 0), S.aj)) S.aj = M.ajustes(S, ahora());
  N?.toca();
  fila = fila.then(async () => { if (!leido) { await carga(); sano(); } await escribe(); }).then(() => { mal = false; }, () => { if (!mal) aviso('No se pudo guardar en este equipo. Haz un respaldo antes de cerrar.'); mal = true; });
}
const song = (id = S.cur) => S.songs.find(s => s.id === id) || S.songs[0];
const set = () => S.sets.find(s => s.id === S.set) || S.sets[0];
// Siempre queda al menos un repertorio y la canción actual existe.
function sano() {
  // Ultimate Guitar en español llegaba como “Canción por Autor” en el título y sin autor.
  for (const s of S.songs) { const m = !s.a && /ultimate-guitar/.test(s.src || '') && /^(.+?)\s+por\s+(.+)$/i.exec(s.t); if (m) { s.t = m[1]; s.a = m[2]; s.u = ahora(); } }
  if (!S.sets.length) S.sets.push({ id: nid(), name: 'Mi repertorio', ids: [], u: ahora() });
  if (!S.sets.some(s => s.id === S.set)) S.set = S.sets[0].id;
  if (!S.songs.some(s => s.id === S.cur)) S.cur = S.songs[0]?.id || '';
}
const opts = (el, a, v) => { el.innerHTML = a.map(([x, t]) => `<option value="${esc(x)}">${esc(t)}</option>`).join(''); el.value = v; };
const CAPOS = Array.from({ length: 12 }, (_, i) => [i, i ? 'Traste ' + i : 'Sin cejilla']), NOTAS = Array.from({ length: 45 }, (_, i) => [36 + i, M.midiName(36 + i)]);
const modoK = () => S.nota === 'es' ? 'es' : 'en';

// ---------- Pantalla siempre encendida ----------
let luz, quiereLuz = false;
async function pantalla(v) { quiereLuz = v; try { if (v && !luz) { luz = await navigator.wakeLock?.request('screen'); luz?.addEventListener('release', () => luz = null); if (!quiereLuz) luz?.release(); } else if (!v) { await luz?.release(); } } catch { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && quiereLuz) pantalla(true); });

// ---------- Canciones ----------
const BASURA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10 11v5M14 11v5"/></svg>';
// Borra de la biblioteca (y por tanto de la cuenta y de los demás equipos). Se puede deshacer mientras el aviso está a la vista.
function borraCancion(id) {
  const s = S.songs.find(x => x.id === id); if (!s) return;
  const en = S.sets.filter(x => x.ids.includes(id)).map(x => [x.id, x.ids.indexOf(id)]), era = S.cur; let vuelve = false;
  if (S.cur === id) video(false);
  S.del[id] = ahora(); S.songs = S.songs.filter(x => x !== s);
  for (const x of S.sets) if (x.ids.includes(id)) { x.ids = x.ids.filter(i => i !== id); x.u = ahora(); }
  if (sala?.host && sala.id === id) cierra();
  sano(); keep();
  aviso(`Borraste “${s.t}”.`, 'Deshacer', () => {
    vuelve = true; delete S.del[id]; s.u = Math.max(ahora(), s.u + 1); S.songs = [...S.songs.filter(x => x.id !== id), s];
    for (const [k, i] of en) { const x = S.sets.find(z => z.id === k); if (x && !x.ids.includes(id)) { x.ids.splice(i, 0, id); x.u = ahora(); } }
    if (era === id) S.cur = id; sano(); keep(); list();
  });
  setTimeout(() => { if (!vuelve && !S.songs.some(x => x.id === id)) D.borrar('audio', id).catch(() => { }); }, 21000);
}
// El logo lleva al inicio: la lista completa de canciones, sin búsqueda y desde arriba.
function inicio() { $('find').value = ''; go('canciones'); list(); menu(); $('v-canciones').scrollTop = 0; }
function list() {
  const q = $('find').value.trim(), R = set(), h = M.busca(S.songs, q), az = (x, y) => x.s.t.localeCompare(y.s.t, 'es');
  if (!q) h.sort(S.ord === 't' ? az : S.ord === 'a' ? (x, y) => (x.s.a || '\uffff').localeCompare(y.s.a || '\uffff', 'es') || az(x, y) : (x, y) => (S.ult[y.s.id] || 0) - (S.ult[x.s.id] || 0) || y.s.u - x.s.u);
  $('list').innerHTML = h.map(({ s, l }) => { const e = R.ids.includes(s.id); return `<div class="song"><b>${esc(M.keyName(M.shiftKey(s.key, s.n || 0), modoK()))}</b><button class="open" data-open="${esc(s.id)}">${esc(s.t)}<small>${esc(l ? (s.a ? s.a + ': ' : '') + '“' + l + '”' : s.a)}</small></button><button data-set="${esc(s.id)}" class="${e ? 'on' : ''}" aria-pressed="${e}">${e ? 'En repertorio' : 'Añadir'}</button><button class="tira" data-borra="${esc(s.id)}" aria-label="Borrar ${esc(s.t)}" title="Borrar canción">${BASURA}</button></div>`; }).join('') || `<p class="nada">${q ? 'No está en tu biblioteca. Búscala en internet aquí abajo.' : 'Tu biblioteca está vacía. Busca tu primera canción.'}</p>`;
  $('ord').hidden = !!q || S.songs.length < 2; document.querySelectorAll('[data-ord]').forEach(b => { const v = b.dataset.ord === S.ord; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
  $('recs').hidden = !!q || !S.rec.length; $('recs').innerHTML = S.rec.map(x => `<button data-rec="${esc(x)}">${esc(x)}</button>`).join('') + '<button data-olvida="1">Borrar búsquedas</button>';
  opts($('setSel'), S.sets.map(s => [s.id, s.name]), R.id);
  $('set').innerHTML = R.ids.map((id, i) => `<li><button class="open" data-open="${esc(id)}">${esc(song(id)?.t)}</button><button data-upp="${i}" aria-label="Subir ${esc(song(id)?.t)}" ${i ? '' : 'disabled'}>↑</button><button data-dwn="${i}" aria-label="Bajar ${esc(song(id)?.t)}" ${i < R.ids.length - 1 ? '' : 'disabled'}>↓</button><button data-saca="${esc(id)}" aria-label="Quitar ${esc(song(id)?.t)} del repertorio" title="Quitar del repertorio">×</button></li>`).join('') || '<li class="note">Añade canciones desde la lista.</li>';
  $('goLive').disabled = !R.ids.length; bienvenida();
}

// ---------- Búsqueda en las páginas de acordes ----------
// Google: cada página se consulta al abrirla y se muestra tal como Google la entrega, sin reordenar ni guardar.
let gLib, gN = 0;
const CX = '3107928ee222c496f'; // Buscador de Google del dueño de la app. Es un identificador público, no una clave.
const cx = () => S.cx === 'no' ? '' : S.cx || CX;
const google = () => gLib ??= new Promise((ok, no) => {
  window.__gcse = { parsetags: 'explicit', initializationCallback: ok };
  const e = document.createElement('script'), mal = () => { gLib = null; e.remove(); no(); };
  e.src = 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(cx()); e.onerror = mal; setTimeout(mal, 12000); document.head.append(e);
});
async function abrePagina(d) {
  if (!d.open || d.dataset.ya) return;
  d.dataset.ya = 1; const c = d.lastElementChild, q = $('find').value.trim();
  c.textContent = 'Buscando';
  try {
    await google(); if (!c.isConnected) return;
    c.textContent = ''; const n = 'acordes' + ++gN;
    window.google.search.cse.element.render({ div: c, tag: 'searchresults-only', gname: n, attributes: { ...(d.dataset.dom ? { as_sitesearch: d.dataset.dom } : {}), linkTarget: '_blank', enableHistory: false, overlayResults: false, enableOrderBy: false, resultSetSize: d.dataset.dom ? 5 : 10 } });
    window.google.search.cse.element.getElement(n).execute(q + ' acordes');
  } catch { delete d.dataset.ya; c.textContent = 'Google no respondió. Revisa internet o el identificador, o baja los Shields de Brave solo para esta app.'; }
}
const hallado = new Map();
let pide = 0;
const cierraMenu = () => { $('menu').hidden = true; };
function menu(msg = '') {
  const q = $('find').value.trim();
  if (!q) return cierraMenu();
  const h = hallado.get(M.llano(q)), g = (n, x) => `<section><h3>${esc(n)}</h3>${x}</section>`;
  let o = '<h2>En internet</h2>';
  if (cx()) {
    // "Todas" hace una sola consulta; cada página aparte sirve para ver más versiones.
    $('menu').innerHTML = o + [['Todas las páginas', ''], ...M.SITIOS].map(([n, d]) => `<details data-dom="${esc(d)}"><summary>${esc(n)}</summary><div class="goo"></div></details>`).join('') + '<p class="note">Resultados de <a href="https://www.google.com/" target="_blank" rel="noopener noreferrer">Google</a>. Puede incluir anuncios.</p>';
    $('menu').querySelectorAll('details').forEach(x => x.ontoggle = () => abrePagina(x)); $('menu').hidden = false; return;
  }
  if (S.bus && !h && !msg) o += `<button class="op fuerte" id="busca">Buscar "${esc(q)}" en las páginas de acordes</button>`;
  if (msg) o += `<p class="note" role="status">${esc(msg)}</p>`;
  if (h) o += M.porSitio(h).map(([n, l]) => g(`${n} (${l.length})`, l.map(x => `<a class="op" data-web="${esc(x.titulo)}" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(M.tituloWeb(x.titulo).join(', '))}<small>${esc(new URL(x.url).hostname.replace(/^www\./, '') + new URL(x.url).pathname)}</small></a>`).join(''))).join('') || '<p class="note">Sin resultados en las páginas de acordes. Prueba con título y autor.</p>';
  else o += g(S.bus ? 'Abrir la búsqueda en otra pestaña' : 'Buscar en cada página', M.SITIOS.map(([n, d]) => `<a class="op" data-web="" href="https://search.brave.com/search?q=${encodeURIComponent(q + ' acordes site:' + d)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('') + (S.bus ? '' : '<p class="note">Para ver aquí las canciones de cada página, activa el buscador de Google en Equipos.</p>'));
  $('menu').innerHTML = o; $('menu').hidden = false;
}
async function buscar() {
  const q = $('find').value.trim(), id = ++pide, k = M.llano(q);
  if (!q) return $('find').focus();
  S.rec = [q, ...S.rec.filter(x => M.llano(x) !== k)].slice(0, 6); keep();
  if (cx()) { if ($('menu').hidden) menu(); $('menu').querySelector('details').open = true; $('menu').scrollIntoView({ block: 'nearest' }); return; }
  if (!S.bus || hallado.has(k)) return menu();
  menu('Buscando en las páginas de acordes');
  try {
    const u = new URL(S.bus); u.searchParams.set('q', q);
    const r = await fetch(u, { headers: { 'X-Clave': S.clave } }), d = await r.json();
    if (!r.ok) throw new Error(d.error);
    hallado.set(k, d.resultados.filter(x => /^https:\/\//.test(x.url) && typeof x.titulo === 'string' && typeof x.sitio === 'string'));
    if (id === pide && !$('v-canciones').hidden) menu();
  } catch (e) { if (id === pide) menu('El buscador no respondió. ' + (e.message || '')); }
}
const tocaSet = f => { const r = set(); f(r); r.u = ahora(); keep(); list(); };

// ---------- Tocar ----------
const afinado = s => M.AFINA[s.af || 0];
const detalle = s => [s.capo && 'cejilla ' + s.capo, s.af && 'afinación ' + afinado(s)[0].toLowerCase()].filter(Boolean);
const diagramas = s => { const v = M.vis(s), kv = M.shiftKey(s.key, v); return [...new Set(M.chordsOf(s.x).map(c => M.chord(c, v, s.key, 'en')))].map(c => M.dia(c, S.nota === 'es' ? M.chord(c, 0, kv, 'es') : c, S.dig)).join(''); };
const compas = s => s.cp || 4, porAcorde = s => s.pa || compas(s);
let vista = null;
function play() {
  const s = song();
  if (!s) { location.hash = 'agregar'; return; }
  if (vista !== s.id) { vista = s.id; $('paper').scrollTop = $('paper').scrollLeft = 0; S.ult[s.id] = ahora(); keep(); }
  const n = s.n || 0, k = M.shiftKey(s.key, n), z = M.secs(s.x), nm = x => M.keyName(x, modoK());
  $('ti').textContent = s.t; $('au').textContent = [s.a, ...detalle(s), M.vis(s) !== n && 'posiciones de ' + nm(M.shiftKey(s.key, M.vis(s)))].filter(Boolean).join(', ');
  $('ky').textContent = nm(k);
  $('sheet').innerHTML = M.sheet(s, { modo: S.nota }); $('sheet').className = S.ver + (corr ? ' corr' : '');
  const rep = {}; $('jump').innerHTML = z.map((a, i) => { const k = rep[a.n] = (rep[a.n] || 0) + 1; return `<button data-j="${i}">${esc(a.n)}${k > 1 ? ' ' + k : ''}</button>`; }).join(''); $('jump').hidden = z.length < 2;
  const b = M.bestCapo(s);
  opts($('capo'), CAPOS, s.capo || 0);
  $('capoTip').textContent = b === (s.capo || 0) ? 'Ya usas las posiciones más fáciles.' : b ? `Con cejilla en el traste ${b} tocas con posiciones de ${nm(M.shiftKey(s.key, n - b + (s.af || 0)))}.` : 'Sin cejilla quedan las posiciones más fáciles.';
  $('capoGo').disabled = b === (s.capo || 0);
  opts($('vlo'), NOTAS, S.vlo); opts($('vhi'), NOTAS, S.vhi); opts($('slo'), NOTAS, s.lo); opts($('shi'), NOTAS, s.hi);
  const v = M.voice(s, S.vlo, S.vhi);
  $('vTip').textContent = !s.rg ? 'Marca la nota más grave y la más aguda de la canción para calcular tu tono. Si no las sabes, prueba con los botones de arriba.' : v == null ? 'La canción abarca más notas que tu voz. Revisa las notas marcadas.' : v === n ? 'Este tono queda dentro de tu voz.' : `Te queda mejor en ${nm(M.shiftKey(s.key, v))}: la nota más aguda sería ${M.midiName(s.hi + v)}.`;
  $('vGo').disabled = !s.rg || v == null || v === n;
  $('dia').innerHTML = diagramas(s);
  $('ls').value = S.ls; $('cs').value = S.cs; $('nota').value = S.nota; $('ver').value = S.ver; pintaVel(); pintaPaneles();
  if (document.activeElement !== $('mem')) $('mem').value = s.mem || '';
  
  const lv = $('loop').value; opts($('loop'), [['', 'Toda la canción'], ...z.map((a, i) => [i, a.n])], ''); if (lv !== '' && z[lv]) $('loop').value = lv;
  $('srcP').hidden = !s.src; if (s.src) $('src').href = s.src;
  if (document.activeElement !== $('yt')) $('yt').value = s.yt ? 'https://youtu.be/' + s.yt : ''; $('ytGo').disabled = !s.yt; $('ytQ').hidden = !s.yt; $('ytB').href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(s.t + ' ' + s.a);
  $('tune').innerHTML = cuerdas().map(a => `<button data-tn="${a[0]}">${a[1]}</button>`).join('');
  seq = null; audioDe(s.id); maqueta('paper');
}
function upd(o) { const s = song(); Object.assign(s, o); s.u = ahora(); keep(); play(); if (sala?.host && sala.id === s.id) difunde(); }

let seq = null;
const sacaSeq = () => seq ??= [...$('sheet').querySelectorAll($('loop').value === '' ? 'b[data-c]' : `[data-i="${$('loop').value}"] b[data-c]`)];
const E = new Motor(() => ({ bpm: enUso().bpm, cp: compas(enUso()), pa: porAcorde(enUso()), cuenta: S.cuenta, n: song().n || 0, seq: sacaSeq(), voz: c => { const s = song(), p = M.elegida(M.chord(c, M.vis(s), s.key, 'en'), S.dig); return p && M.suena(p).map(m => m + (s.capo || 0) - (s.af || 0)); } }), (b, el) => {
  [...$('beats').children].forEach((x, i) => x.classList.toggle('on', i === b));
  if (!$('live').hidden) { const m = $('lmet'); m.dataset.b = b ? 1 : 0; m.classList.add('pulso'); setTimeout(() => m.classList.remove('pulso'), 110); }
  if (!el?.isConnected) return;
  $('sheet').querySelector('.now')?.classList.remove('now'); el.classList.add('now');
  const p = $('paper'), r = el.getBoundingClientRect(), q = p.getBoundingClientRect();
  if (enCols(p) ? r.left < q.left || r.right > q.right : !rolls.paper && (r.top < q.top + 20 || r.bottom > q.bottom - 90)) trae(p, el, q.height * .3);
}, () => {
  $('bas').classList.toggle('on', E.base); $('bas').lastElementChild.textContent = E.base ? 'Detener base' : 'Oír base'; for (const i of ['met', 'lmet']) { $(i).classList.toggle('on', E.click); $(i).setAttribute('aria-pressed', E.click); }
  if (!E.on) document.querySelectorAll('.now,.beats .on').forEach(x => x.classList.remove('now', 'on'));
  pantalla(E.on || !!rolls.paper || !$('live').hidden || !!sala);
});

// Desplazamiento automático para la vista normal y para En vivo.
const rolls = {};
// Velocidad de 1 a 20, guardada en cada canción. Se puede cambiar mientras la letra avanza.
const enUso = () => $('live').hidden ? song() : song(lids[li]);
const vel = () => enUso()?.vel || Math.max(1, Math.min(20, Math.round(S.spd / 4)));
function pintaVel() { for (const i of ['vt', 'lvt']) $(i).textContent = vel(); }
function ponVel(v) { const s = enUso(); s.vel = Math.max(1, Math.min(20, v)); s.u = ahora(); S.spd = s.vel * 4; keep(); pintaVel(); }

// Transportar: cada opción muestra el tono al que llega.
const PASOS = [[-2, '1 tono abajo'], [-1, '½ tono abajo'], [0, 'Original'], [1, '½ tono arriba'], [2, '1 tono arriba']];
function pintaTrans() {
  if ($('trans').hidden) return;
  const s = song(), n = s.n || 0, nm = k => M.keyName(M.shiftKey(s.key, k), modoK());
  $('tpasos').innerHTML = PASOS.map(([d, t]) => `<button data-tono="${d}" ${d || n ? '' : 'disabled'}>${t}<strong>${esc(nm(d ? n + d : 0))}</strong></button>`).join('');
  $('tinfo').textContent = n ? `Estás ${Math.abs(n) / 2 === .5 ? 'medio tono' : String(Math.abs(n) / 2).replace('.', ',') + (Math.abs(n) === 2 ? ' tono' : ' tonos')} ${n < 0 ? 'abajo' : 'arriba'} del original.` : 'Estás en el tono original.';
}
const tono = d => { const s = enUso(); s.n = d ? ((s.n || 0) + d) % 12 : 0; s.u = ahora(); keep(); if ($('live').hidden) play(); else vivo(); if (sala?.host && sala.id === s.id) difunde(); };

// ---------- Columnas ----------
// La hoja se parte en columnas y se avanza hacia la derecha. "Ajustar" busca la letra más grande que cabe completa.
const HOJA = { paper: 'sheet', lp: 'lsheet' }, enCols = p => p.classList.contains('encol');
function maqueta(id) {
  const p = $(id), q = $(HOJA[id]), c = S.col, L = id === 'lp' ? S.live : S.ls, A = id === 'lp' ? S.live * .9 : S.cs, auto = c.m === 'auto';
  let on = c.m !== 'no' && !(auto && p.clientWidth < 820);
  if (!q || !p.clientHeight) return;
  const letra = z => { p.style.setProperty('--ls', z + 'px'); p.style.setProperty('--cs', z * A / L + 'px'); };
  p.classList.toggle('encol', on); q.style.cssText = ''; letra(L);
  if (!on) return;
  const largo = q.offsetHeight, arriba0 = p.scrollTop; p.scrollTop = 0;
  const e = getComputedStyle(p), an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), j = id === 'paper' && $('jump').offsetHeight ? $('jump').offsetHeight + 14 : 0;
  // La separación tapa el margen de la hoja: así no asoma un pedazo de la columna siguiente ni su línea.
  const sep = Math.max(26, parseFloat(e.paddingRight) * 2 + 4);
  const al = Math.max(110, (p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom) - j) * c.h / 100);
  const natural = () => {
    q.classList.add('mide'); const l = [...q.querySelectorAll('.ln')].map(x => x.offsetWidth).sort((x, y) => x - y), w = Math.min((l[Math.floor(l.length * .88)] || an) + 4, an); q.classList.remove('mide'); return w; // unas pocas líneas muy largas no deciden el ancho de todas
  };
  const arma = () => {
    const w = auto ? Math.min(natural(), (an - sep) / 2) : natural();
    q.style.cssText = `height:${al}px;width:${an}px;column-width:${Math.max(150, Math.min(an, w * c.w / 100))}px;column-gap:${sep}px;column-fill:auto`;
    return q.scrollWidth <= an + 2;
  };
  // Automático: solo si caben dos columnas sin partir casi todas las líneas y la canción no cabe en una.
  if (auto && (largo <= al || natural() * .85 > (an - sep) / 2)) { p.classList.remove('encol'); q.style.cssText = ''; p.scrollTop = arriba0; return; }
  if (c.m === 'pantalla') { let a = 11, b = 46; for (let i = 0; i < 7; i++) { const k = (a + b) / 2; letra(k); if (arma()) a = k; else b = k; } letra(a); }
  arma();
}
// Ancho real de cada paso: el navegador ensancha las columnas para llenar la hoja.
const pasoCol = id => { const q = $(HOJA[id]), g = parseFloat(q.style.columnGap) || 0, w = parseFloat(q.style.columnWidth) || q.clientWidth, n = Math.max(1, Math.floor((q.clientWidth + g) / (w + g))); return (q.clientWidth + g) / n; };
const finCol = p => p.scrollLeft + p.clientWidth >= p.scrollWidth - 4;
const pasaCol = (id, d) => $(id).scrollBy({ left: d * pasoCol(id), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
function trae(p, el, m = 12) { const a = el.getBoundingClientRect(), b = p.getBoundingClientRect(); if (enCols(p)) p.scrollLeft += a.left - b.left - 16; else p.scrollTop += a.top - b.top - m; }
let roT; const ro = new ResizeObserver(() => { cancelAnimationFrame(roT); roT = requestAnimationFrame(() => { if (S.col.m !== 'no') maqueta($('live').hidden ? 'paper' : 'lp'); }); }); ro.observe($('paper')); ro.observe($('lp'));
function plena(v) {
  document.body.classList.toggle('plena', v); $('pl').hidden = !v;
  if (v) document.documentElement.requestFullscreen?.().catch(() => { }); else if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  if (!v && S.col.m === 'full') { S.col.m = 'normal'; keep(); }
  maqueta('paper'); pintaPaneles(); if (Y.id) vPone();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('plena')) plena(false); });

// ---------- Paneles de la barra ----------
const PANEL = { tr: 'trans', bte: 'pte', byt: 'pyt', baf: 'paf', bco: 'pco', bim: 'pim' };
function panel(b) { for (const k in PANEL) { const v = k === b && $(PANEL[k]).hidden; $(PANEL[k]).hidden = !v; $(k).classList.toggle('on', v); $(k).setAttribute('aria-expanded', v); } $('byt').classList.toggle('on', !$('pyt').hidden || !!Y.id); if (AF.on && $('paf').hidden) mic(); pintaPaneles(); }
function pintaPaneles() {
  const s = song(); if (!s) return;
  pintaTrans(); pintaTempo();
  $('paf').querySelector('div').innerHTML = M.AFINA.map(([t, n, c]) => `<label class="op1"><input type="radio" name="af" value="${n}" ${n === (s.af || 0) ? 'checked' : ''}><span>${t}<small>${c}</small></span></label>`).join('');
  $('afm').value = S.afm;
  document.querySelectorAll('[name=col]').forEach(x => x.checked = x.value === S.col.m);
  $('ch').textContent = S.col.h + ' %'; $('cw').textContent = S.col.w + ' %';
  $('iz').value = S.imp.z; $('ic').value = S.imp.c; $('id').checked = S.imp.d;
}
const DURA = [1, 2, 3, 4, 6, 8, 12];
function pintaTempo() {
  const s = song(), c = compas(s);
  $('bpm').value = s.bpm; $('bpmT').textContent = s.bpm; $('bte').lastElementChild.textContent = 'Tempo ' + s.bpm; $('cp').value = c; $('cta').checked = S.cuenta;
  opts($('pac'), DURA.map(n => [n, n === 1 ? '1 pulso' : n === c ? n + ' pulsos (1 compás)' : n + ' pulsos']), porAcorde(s));
  if ($('beats').children.length !== c) $('beats').innerHTML = '<i></i>'.repeat(c);
}
// Reparte la hoja en lo que dura la canción: acordes escritos por pulsos de cada uno.
function velTempo() {
  const s = song(), n = M.chordsOf(s.x).length, t = n * porAcorde(s) * 60 / s.bpm, p = $('paper'), q = $('sheet');
  if (n < 4) return aviso('Esta canción tiene muy pocos acordes para calcularlo.');
  const alto = enCols(p) ? q.clientHeight * Math.max(1, Math.round(p.scrollWidth / pasoCol('paper'))) : Math.max(100, q.offsetHeight - p.clientHeight * .5);
  ponVel(Math.round(alto / t / 4)); aviso(`Velocidad ${vel()}. La canción pasará en unos ${minu(t)} minutos.`);
}
const ponBpm = v => upd({ bpm: Math.max(40, Math.min(220, v)) });
function afina(k) { const s = song(), d = k - (s.af || 0), o = { af: k }; if (S.afm === 'pos') o.n = ((s.n || 0) - d) % 12; upd(o); }
function pct(k, d) { S.col[k] = Math.max(40, Math.min(100, S.col[k] + d)); if (S.col.m === 'no' || S.col.m === 'auto') S.col.m = 'normal'; keep(); pintaPaneles(); maqueta('paper'); }

// ---------- Imprimir ----------
function imprime() {
  const s = song(), o = S.imp, d = o.d && S.ver !== 'nochords' ? '<div class="dias">' + diagramas(s) + '</div>' : '';
  $('hoja').innerHTML = `<h1>${esc(s.t)}</h1><p>${esc([s.a, 'Tono ' + M.keyName(M.shiftKey(s.key, s.n || 0), modoK()), ...detalle(s)].filter(Boolean).join(', '))}</p>${d}<div class="${S.ver}" style="--ls:${o.z}pt;--cs:${o.z * .92}pt;column-count:${o.c};column-gap:24pt">${M.sheet(s, { modo: S.nota })}</div>`;
  if (!window.print) return aviso('Este navegador no permite imprimir.');
  window.print();
}

// ---------- Digitación ----------
let digC = 'C';
function digitacion(c) {
  digC = c; const m = M.CH.exec(c), T = M.TIPOS.some(t => t[0] === m[2]) ? M.TIPOS : [[m[2], m[2]], ...M.TIPOS], R = M.SH.map((x, i) => [i, x === M.FL[i] ? `${x} (${M.es(x)})` : `${x} / ${M.FL[i]} (${M.es(x)})`]);
  opts($('dr'), R, M.pc(m[1])); opts($('dt'), T, m[2]); opts($('db'), [['', 'El del acorde'], ...R], m[3] ? M.pc(m[3]) : '');
  const l = M.shapes(c), e = M.elegida(c, S.dig);
  $('dn1').textContent = S.nota === 'es' ? M.chord(c, 0, M.flat(m[1]) ? 'F' : 'G', 'es') : c;
  $('dno').textContent = 'Notas: ' + [...new Set([m[3] && M.pc(m[3]), ...M.intervalos(m[2]).t.map(x => M.mod(M.pc(m[1]) + x))].filter(x => x != null))].map(x => (/b/.test(m[1]) || M.flat(m[1] + (M.esMenor(m[2]) ? 'm' : '')) ? M.FL : M.SH)[x]).join(', ');
  $('dl').innerHTML = l.map((p, i) => `<button data-v="${i}" class="${p === e ? 'on' : ''}" aria-pressed="${p === e}">${M.diagrama(p)}<strong>${p === e ? 'En uso' : 'Variante ' + (i + 1)}</strong><small>${M.lee(p)}</small></button>`).join('') || '<p>No encontré una posición cómoda para este acorde. Prueba sin el bajo.</p>';
  if (!$('dig').open) $('dig').showModal();
}
const digCambia = () => { const b = $('db').value; digitacion(M.SH[$('dr').value] + $('dt').value + (b === '' || b === $('dr').value ? '' : '/' + M.SH[b])); };
$('dl').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; const p = M.shapes(digC)[b.dataset.v]; S.dig[M.canon(digC)] = M.clave(p); keep(); rasgueo(M.suena(p)); digitacion(digC); if (!$('v-tocar').hidden && $('live').hidden) play(); };

// ---------- Corregir ----------
let corr = false, linR = 0; const previo = new Map();
// Los acordes escritos son posiciones con cejilla: se ven igual y sube el tono real, que es como suena la canción.
function fijaCejilla(c) {
  const s = song(), d = c - (s.capo || 0); if (!d) return;
  const h = previo.get(s.id) || []; h.push({ x: s.x, key: s.key, capo: s.capo || 0 }); previo.set(s.id, h);
  upd({ x: M.mueveAcordes(s.x, d, s.key), key: M.shiftKey(s.key, d), capo: c }); corrige(true);
  aviso(c ? `Cejilla en el traste ${c}. Los acordes quedan iguales y suena en ${M.keyName(M.shiftKey(song().key, song().n || 0), modoK())}.` : 'Sin cejilla. Los acordes quedan iguales.');
}
function corrige(v) { if (v) opts($('ccap'), CAPOS, song()?.capo || 0); corr = v; $('cbar').hidden = !v; $('bed').classList.toggle('on', v); $('sheet').classList.toggle('corr', v); if (v) halt(); $('undo').disabled = !previo.get(song()?.id)?.length; }
function abreLinea(i) {
  const s = song(), l = s.x.split('\n')[i]; if (l == null) return;
  linR = i; const t = l[0] === '#'; $('lti').textContent = t ? 'Nombre de la sección' : 'Corregir línea'; $('ltx').value = t ? l.slice(1).trim() : M.aVista(l, s); $('lay').hidden = t; vistaLinea(); $('lin').dataset.t = t ? 1 : ''; $('lin').showModal(); $('ltx').focus();
}
function vistaLinea() { const s = song(), b = M.malos($('ltx').value); $('lpv').innerHTML = $('lay').hidden ? '' : M.sheet({ x: M.aGuardado($('ltx').value, s).replace(/^#/gm, ' '), key: s.key, n: s.n, capo: s.capo, af: s.af }, { modo: S.nota }).replace(/<h3[^>]*>.*?<\/h3>/, ''); $('lma').textContent = b.length ? 'No reconozco este acorde: ' + b.map(x => x || 'vacío').join(', ') : ''; $('lok').disabled = !!b.length; }
function cambiaX(f) { const s = song(), l = s.x.split('\n'), h = previo.get(s.id) || []; h.push(s.x); previo.set(s.id, h.slice(-40)); f(l); upd({ x: l.join('\n') }); corrige(true); }
const guardaLinea = () => { const v = $('ltx').value.replace(/\r/g, ''), t = $('lin').dataset.t, s = song(); $('lin').close(); cambiaX(l => l.splice(linR, 1, ...(t ? ['#' + v.replace(/\n/g, ' ').trim()] : M.aGuardado(v, s).split('\n')))); };
$('ltx').oninput = vistaLinea;
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

function rueda(id, btn, v) {
  cancelAnimationFrame(rolls[id]); rolls[id] = 0;
  $(btn).classList.toggle('on', v); $(btn).textContent = v ? 'Detener' : 'Desplazar'; if (id === 'paper') $('plr').textContent = $(btn).textContent;
  const p = $(id);
  if (v && enCols(p) && p.scrollWidth <= p.clientWidth + 4) { aviso('La canción completa cabe en la pantalla.'); return rueda(id, btn, false); }
  if (v && enCols(p)) {
    // Cada columna se queda el tiempo que tardaría en pasar a esa velocidad.
    let y = 0, l = performance.now();
    const go = t => {
      y += vel() * 4 * Math.min(.1, (t - l) / 1000); l = t;
      if (y >= $(HOJA[id]).clientHeight) { y = 0; if (finCol(p)) return rueda(id, btn, false); pasaCol(id, 1); }
      rolls[id] = requestAnimationFrame(go);
    };
    rolls[id] = requestAnimationFrame(go);
  } else if (v) {
    let y = p.scrollTop, l = performance.now();
    const go = t => {
      if (Math.abs(p.scrollTop - y) > 4) y = p.scrollTop;
      y += vel() * 4 * Math.min(.1, (t - l) / 1000); l = t; p.scrollTop = y;
      if (p.scrollTop + p.clientHeight >= p.scrollHeight - 1) return rueda(id, btn, false);
      rolls[id] = requestAnimationFrame(go);
    };
    rolls[id] = requestAnimationFrame(go);
  }
  pantalla(E.on || !!rolls.paper || !$('live').hidden || !!sala);
}

// Afinador
const CUERDAS = [[40, 'Mi grave'], [45, 'La'], [50, 'Re'], [55, 'Sol'], [59, 'Si'], [64, 'Mi aguda']];
// Con la guitarra más grave, el afinador espera las cuerdas de esa afinación.
const cuerdas = () => { const k = song()?.af || 0; return CUERDAS.map(([m, t]) => k ? [m - k, M.midiName(m - k)] : [m, t]); };
const AF = new Afinador(r => {
  if (!r) { $('acen').textContent = 'Escuchando'; return; }
  const ok = Math.abs(r.cents) <= 5, c = cuerdas().find(x => x[0] === r.midi);
  $('anote').textContent = r.name; $('ag').style.left = 50 + r.cents + '%';
  $('acen').textContent = (c ? `Cuerda ${c[1]}. ` : '') + (ok ? 'Afinada' : r.cents < 0 ? `Sube ${-r.cents} cents` : `Baja ${r.cents} cents`);
});
async function mic() {
  if (AF.on) { AF.stop(); $('acen').textContent = 'Toca una cuerda a la vez'; } else try { halt(); await AF.start(); $('acen').textContent = 'Escuchando'; } catch (e) { $('acen').textContent = e.name === 'NotAllowedError' ? 'Permite el micrófono en el candado de la barra de direcciones.' : 'No encontré un micrófono disponible.'; }
  $('mic').textContent = AF.on ? 'Apagar micrófono' : 'Usar micrófono'; $('mic').classList.toggle('on', AF.on);
}

// Audio propio
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
let arr = false;
const P = new Pista(() => {
  $('pplay').textContent = P.playing ? 'Pausar' : 'Reproducir';
  $('ptime').textContent = mmss(P.time) + ' de ' + mmss(P.dur);
  if (!arr) $('ppos').value = P.dur ? P.time / P.dur * 1000 : 0;
});
let audId = null;
const abT = () => $('ab').textContent = P.a == null ? 'Sin repetición' : `Repite desde ${mmss(P.a)}` + (P.b == null ? ' hasta el final' : ` hasta ${mmss(P.b)}`);
const audU = () => { P.semi = +$('sem').value; P.vel = $('rate').value / 100; P.apply(); $('rateT').textContent = $('rate').value + ' %'; $('semT').textContent = P.semi ? (P.semi > 0 ? '+' : '') + P.semi + ' semitonos' : 'original'; };
async function audioDe(id, fuerza) {
  if (audId === id && !fuerza) return;
  audId = id; P.clear(); $('pista').hidden = true; $('fname').textContent = ''; $('file').value = '';
  const a = await D.leer('audio', id).catch(() => null);
  if (!a || audId !== id) return;
  $('fname').textContent = a.name; $('pista').hidden = false; $('sem').value = 0; $('rate').value = 100; audU(); abT(); $('ptime').textContent = 'Listo para reproducir'; P.blob = a.blob;
}
async function suena() {
  if (P.playing) return P.stop();
  ctx();
  if (!P.dur) { const id = audId; $('ptime').textContent = 'Preparando el audio'; try { await P.load(P.blob); } catch { $('ptime').textContent = 'Este navegador no puede leer ese archivo. Prueba con MP3 o WAV.'; return; } if (audId !== id) return P.clear(); }
  P.play();
}
// ---------- YouTube ----------
// Reproductor oficial incrustado. Se maneja con los mismos mensajes que usa la API IFrame de YouTube (enablejsapi=1);
// si no contesta, el video sigue funcionando con sus propios botones.
const YO = 'https://www.youtube.com', Y = { id: null, t: 0, a: null, b: null, ok: false, salto: 0, anda: false, oculto: false, sigue: false, nuevo: null, tit: '' };
const yManda = m => $('vmar').firstElementChild?.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...m }), YO);
const yHaz = (func, ...args) => yManda({ event: 'command', func, args });
const yDice = (t, sale) => { $('vmsg').textContent = t; $('vmsg').hidden = !t; if (sale) { const a = document.createElement('a'); a.href = 'https://www.youtube.com/watch?v=' + Y.id; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Abrir en YouTube'; $('vmsg').append(' ', a); } vPone(); };
const minu = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// ---------- El video se busca solo ----------
// Un toque en YouTube: si la canción no tiene video, el servicio de la cuenta lo busca, se guarda con la canción y suena.
const halla = new Map(); let bus = 0;
async function candidatos(s) {
  const k = s.t + '|' + s.a; if (halla.has(k)) return halla.get(k);
  const r = await N.video(s.t, s.a); if (!r.ok) throw new Error(r.e === 'cupo' ? 'cupo' : 'servicio');
  const l = M.ordenaVideos(r.l || [], s.t, s.a); halla.set(k, l); return l;
}
const pone = (s, x) => { s.yt = x.v; s.u = ahora(); Y.nuevo = x.seguro ? null : s.id + x.v; keep(); if (s.id === S.cur) { $('yt').value = 'https://youtu.be/' + x.v; $('ytGo').disabled = false; $('ytQ').hidden = false; } };
function aMano(t) { $('video').hidden = true; $('byt').classList.remove('on'); if (!$('live').hidden) return aviso(t); if ($('pyt').hidden) panel('byt'); $('ytM').textContent = t; }
async function buscaVideo(menos = []) {
  const s = song(); if (!s) return;
  if (!N.dentro || !N.c.k) return aMano('Entra a tu cuenta y el video se buscará solo.');
  if (!navigator.onLine) return aMano('Necesitas internet para buscar el video.');
  panel(); video(false); const n = ++bus; $('video').hidden = false; $('byt').classList.add('on'); yDice('Buscando el video de “' + s.t + '”');
  try {
    const l = (await candidatos(s)).filter(x => !menos.includes(x.v) && x.v !== s.yt), x = l[0];
    if (n !== bus) return;
    if (!x) return aMano(menos.length ? 'No encontré más videos para esta canción.' : 'No encontré el video. Revisa el título y el autor, o búscalo tú.');
    pone(s, x); if (song()?.id === s.id && !$('v-tocar').hidden) video(true); else $('video').hidden = true;
  } catch (e) { if (n === bus) aMano(e.message === 'cupo' ? 'Ya se usaron las búsquedas automáticas de hoy. Mañana vuelven; mientras tanto, búscalo tú.' : 'No pude buscar el video en este momento. Intenta de nuevo o búscalo tú.'); }
}
// Los videos ya descartados no se repiten en esta visita.
const vistos = new Map();
function otroVideo() { const s = song(); if (!s) return; const v = vistos.get(s.id) || []; if (s.yt) v.push(s.yt); vistos.set(s.id, v); buscaVideo(v); }
// Al guardar una canción sin video se busca de una vez: así el botón responde al instante.
async function adelanta(id) {
  const s = song(id); if (s?.id !== id || s.yt || !N.dentro || !N.c.k || !navigator.onLine) return false;
  try { const x = (await candidatos(s))[0], a = song(id); if (x?.seguro && a?.id === id && !a.yt) pone(a, x); return true; } catch { return false; }
}
// Canciones que ya estaban guardadas sin video: se buscan una por una al abrir la app, sin gastar dos veces la misma búsqueda.
const BUSQ = 'mis-acordes-busque', busque = () => { try { return JSON.parse(localStorage.getItem(BUSQ)) || {}; } catch { return {}; } };
const yaBusque = id => { try { localStorage.setItem(BUSQ, JSON.stringify({ ...busque(), [id]: ahora() })); } catch { } };
let llenando = false;
async function rellena() {
  if (llenando || !leido) return; llenando = true;
  const antes = busque(), falta = S.songs.filter(s => !s.yt && s.a && s.id !== 'muestra' && !(antes[s.id] > ahora() - 2592e6)).map(s => s.id).slice(0, 25);
  for (const id of falta) { if (corr || document.querySelector('dialog[open]')) await new Promise(r => setTimeout(r, 5000)); if (song(id)?.yt) continue; if (!await adelanta(id)) return; yaBusque(id); }
}
function video(v) {
  if (!v) bus++;
  const id = v && song()?.yt || null;
  $('video').hidden = !id; $('byt').classList.toggle('on', !!id);
  if (id && id === Y.id) return vPone();
  clearInterval(Y.saluda); Object.assign(Y, { id, t: 0, a: null, b: null, ok: false, anda: false, oculto: false, sigue: false, tit: '' }); $('vmar').innerHTML = ''; yDice(''); vabT(); $('vvel').value = 1; vPanel();
  if (!id) return;
  if (LOCAL) yDice('YouTube no reproduce videos en un archivo abierto del equipo. Usa la app publicada.', true);
  const f = document.createElement('iframe'), q = new URLSearchParams({ playsinline: 1, enablejsapi: 1, autoplay: 1, rel: 0 });
  if (!LOCAL) q.set('origin', location.origin);
  f.title = 'Video de YouTube: ' + song().t; f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `${YO}/embed/${id}?${q}`;
  f.onload = () => { let n = 0; clearInterval(Y.saluda); Y.saluda = setInterval(() => { if (Y.ok || ++n > 40) return clearInterval(Y.saluda); yManda({ event: 'listening' }); }, 250); };
  $('vmar').append(f); vConfirma();
}
addEventListener('message', e => {
  if (e.origin !== YO || !Y.id || e.source !== $('vmar').firstElementChild?.contentWindow) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  if (!Y.ok) { Y.ok = true; yHaz('addEventListener', 'onError'); }
  // Si ese video no se deja ver, se prueba con el siguiente sin que la persona haga nada.
  if (d?.event === 'onError' && [2, 100, 101, 150].includes(+d.info) && N.dentro && (Y.malos = (Y.malos || 0) + 1) < 4) return otroVideo();
  if (d?.event === 'onError') yDice([101, 150].includes(+d.info) ? 'Este video no se puede ver aquí: está restringido en tu país o fuera de YouTube. Prueba otra versión.' : [2, 100].includes(+d.info) ? 'Ese video ya no está disponible. Busca otro.' : 'YouTube no pudo reproducir este video. Prueba con otro.', true);
  if (Number.isFinite(d?.info?.playerState)) { Y.anda = [1, 3].includes(d.info.playerState); if (d.info.playerState === 1) Y.malos = 0; }
  const ti = d?.info?.videoData?.title;
  if (ti && ti !== Y.tit) { Y.tit = String(ti).slice(0, 200); vConfirma(); }
  const t = d?.info?.currentTime;
  if (!Number.isFinite(t)) return;
  Y.t = t;
  if (Y.b != null && t >= Y.b && performance.now() - Y.salto > 700) { Y.salto = performance.now(); yHaz('seekTo', Y.a, true); }
});
function vabT() { $('vabT').textContent = Y.a == null ? 'Marca dónde empieza y dónde termina.' : Y.b == null ? `Desde ${minu(Y.a)}. Marca el final.` : `Repite de ${minu(Y.a)} a ${minu(Y.b)}`; $('vB').disabled = Y.a == null; $('vC').disabled = Y.a == null; $('vrep').classList.toggle('on', Y.b != null); }
// Un video recién puesto pregunta si corresponde a la canción, con el título que entrega YouTube.
function vConfirma() { const s = song(), v = !!Y.id && Y.nuevo === s?.id + Y.id; $('vcon').hidden = !v; if (v) $('vtit').textContent = (Y.tit ? `Video: “${Y.tit}”. ` : '') + `¿Es el de “${s.t}”?`; vPone(); }
function quitaVideo() { const s = song(); if (!s?.yt) return; yaBusque(s.id); delete s.yt; Y.nuevo = null; video(false); upd({}); aviso('Video quitado de esta canción.'); if (!$('live').hidden) return; if ($('pyt').hidden) panel('byt'); $('yt').value = ''; }
function vPanel(k) { for (const [b, p] of [['vrep', 'vab'], ['vaju', 'vop']]) { const v = k === b && $(p).hidden; $(p).hidden = !v; $(b).setAttribute('aria-expanded', v); } vPone(); }
// Ventana flotante o fija sobre la canción. El iframe nunca cambia de sitio en la página: moverlo reiniciaría el video.
function vPone() {
  const v = $('video'), o = S.vid, p = o.fija && $('live').hidden && !document.body.classList.contains('plena');
  $('vfij').setAttribute('aria-pressed', !!o.fija); $('vmin').setAttribute('aria-pressed', !!o.mini); $('vfij').classList.toggle('on', !!o.fija); $('vmin').classList.toggle('on', !!o.mini);
  const op = Math.max(10, Math.min(80, o.op || 15));
  v.classList.toggle('trans', !!o.tr && !Y.oculto); v.classList.toggle('oculto', Y.oculto); v.classList.toggle('mini', !!o.mini); v.style.setProperty('--vo', op / 100);
  $('vtra').classList.toggle('on', !!o.tr); $('vtra').setAttribute('aria-pressed', !!o.tr); $('vopa').value = op; $('vopT').textContent = op + ' %';
  const ot = Y.oculto ? 'Mostrar video' : 'Ocultar y pausar'; $('vocu').title = ot; $('vocu').setAttribute('aria-label', ot); $('vocu').setAttribute('aria-expanded', !Y.oculto);
  const w = Y.oculto ? 168 : o.mini ? 240 : Math.max(260, Math.min(o.w || (innerWidth < 600 ? 300 : 360), innerWidth - 16, 1000));
  v.classList.toggle('fija', !!p); v.style.width = w + 'px'; v.style.setProperty('--vh', Math.max(200, Math.min(w * 9 / 16, innerHeight - 130)) + 'px');
  if (p || v.hidden) { v.style.left = v.style.top = ''; return; }
  const aw = innerWidth - v.offsetWidth, ah = innerHeight - v.offsetHeight;
  v.style.left = Math.round((o.x ?? 1) * Math.max(0, aw - 16) + Math.min(8, aw / 2)) + 'px'; v.style.top = Math.round(Math.max(0, (o.y ?? .82) * Math.max(0, ah - 16) + 8)) + 'px';
}
addEventListener('resize', () => { if (Y.id) vPone(); });
$('vopa').oninput = e => { S.vid.op = +e.target.value; S.vid.tr = true; keep(); vPone(); };
$('vvel').onchange = e => yHaz('setPlaybackRate', +e.target.value);
function vArrastra(el, mueve) {
  el.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button')) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId); $('video').classList.add('mueve');
    const r = $('video').getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, m = k => mueve(r, k.clientX - x0, k.clientY - y0);
    const fin = () => { el.removeEventListener('pointermove', m); el.removeEventListener('lostpointercapture', fin); $('video').classList.remove('mueve'); keep(); };
    el.addEventListener('pointermove', m); el.addEventListener('lostpointercapture', fin);
  });
}
const frac = (p, libre) => Math.max(0, Math.min(1, (p - 8) / Math.max(1, libre - 16)));
vArrastra($('vbar'), (r, dx, dy) => { S.vid.fija = false; S.vid.x = frac(r.left + dx, innerWidth - r.width); S.vid.y = frac(r.top + dy, innerHeight - r.height); vPone(); });
vArrastra($('vtam'), (r, dx) => { const o = S.vid; o.mini = false; o.w = Math.round(Math.max(260, Math.min(r.width + dx, innerWidth - 16, 1000))); vPone(); if (!$('video').classList.contains('fija')) { const q = $('video').getBoundingClientRect(); o.x = frac(r.left, innerWidth - q.width); o.y = frac(r.top, innerHeight - q.height); vPone(); } });
function halt() { if (E.base) E.set('base', false); if (E.click) E.set('click', false); if (rolls.paper) rueda('paper', 'scr', false); if (P.playing) P.stop(); }

// ---------- Agregar ----------
let ed = null, origen = null, vid = null, meta = {}, manual = false;
opts($('akey'), M.KEYS.map(k => [k, k + ' (' + M.keyName(k, 'es') + ')']), 'C');
const yaEsta = (t, a, w) => { t = M.llano(t || ''); a = M.llano(a || ''); return (w && S.songs.find(s => s.src === w)) || (t && S.songs.find(s => M.llano(s.t) === t && (!a || !s.a || M.llano(s.a) === a))) || null; };
// Deja la canción que ya existe con el texto recién traído. Conserva repertorios, tono, tempo y lo demás.
function renueva(id) {
  const r = prev(), s = song(id); if (s?.id !== id || !r.x || !confirm(`¿Cambiar la letra y los acordes de “${s.t}” por los que acabas de traer? Se pierden las correcciones que le hayas hecho.`)) return;
  const n = crea(r, s.t, s.a, $('akey').value, origen || s.src, vid || s.yt); S.songs.pop();
  Object.assign(s, { x: n.x, key: n.key, src: n.src, u: ahora() }, n.yt ? { yt: n.yt } : {}, n.capo ? { capo: n.capo, n: 0 } : {}); S.cur = id; keep(); nueva(); go('tocar'); aviso('Canción actualizada.');
}
// El botón tocado en un video de YouTube lo pone en la canción desde la que se buscó.
function traeVideo(v) {
  let id = S.cur; try { id = localStorage.getItem('mis-acordes-video') || id; localStorage.removeItem('mis-acordes-video'); } catch { }
  const s = song(id); if (!v || !s) return aviso('Abre primero el video en YouTube y vuelve a tocar el botón.');
  S.cur = s.id; s.yt = v; s.u = ahora(); Y.nuevo = s.id + v; keep(); setTimeout(() => video(true), 60);
}
function prev() {
  const r = M.parse($('ax').value), c = [...new Set(M.chordsOf(r.x))]; meta = r.meta;
  const g = ed && song(ed)?.x === r.x ? song(ed).key : meta.key && KOK(meta.key) ? meta.key : M.guess(r.x);
  if (!manual) $('akey').value = g;
  $('det').textContent = c.length ? `Detecté ${c.length} acordes y ${M.secs(r.x).length} secciones.` + (meta.capo ? ` Cejilla en el traste ${meta.capo}.` : '') + (vid ? ' Incluye el video de YouTube.' : '') : 'Pega el texto con los acordes encima de la letra. Reconoce C, D, E y también Do, Re, Mi.';
  const ya = !ed && yaEsta($('at').value || r.meta.t || '', $('aa').value || r.meta.a || '', origen);
  $('dup').hidden = !ya; if (ya) $('dup').innerHTML = `Ya tienes “${esc(ya.t)}”. Si guardas, quedarán las dos. <button data-open="${esc(ya.id)}">Abrir la que tengo</button>${r.x && r.x !== ya.x ? ` <button data-renueva="${esc(ya.id)}">Cambiar su letra por esta</button>` : ''}`;
  $('noed').hidden = !ed;
  $('prev').innerHTML = r.x ? M.sheet({ x: r.x, key: $('akey').value }, { n: 0, modo: S.nota }) : '<p class="note">Aquí verás la canción ordenada.</p>';
  return r;
}
const KOK = k => M.KEYS.includes(k);
// Saca la canción del HTML de una página: sirve al copiar la página entera o el código desde F12.
// DOMParser no ejecuta nada de lo que recibe.
function deHtml(h) {
  const d = new DOMParser().parseFromString(h, 'text/html');
  d.querySelectorAll('script,style').forEach(x => x.remove());
  const texto = n => { let o = ''; const va = x => { for (const c of x.childNodes) { if (c.nodeType === 3) o += c.data; else if (c.nodeName === 'BR') o += '\n'; else if (c.nodeType === 1) { const b = /^(DIV|P|LI)$/.test(c.nodeName); if (b && o && !o.endsWith('\n')) o += '\n'; va(c); if (b && !o.endsWith('\n')) o += '\n'; } } }; va(n); return o; };
  const n = x => M.chordsOf(M.parse(x).x).length, pres = [...d.querySelectorAll('pre')], el = pres.find(p => p.hasAttribute('data-chord-content')), todos = (el ? [el] : pres).map(texto);
  const x = todos.sort((a, b) => n(b) - n(a))[0];
  if (!x || !n(x)) return null;
  pres.forEach(p => p.remove());
  const k = /\b(?:Tono|Tom|Tonalidad|Key)\s*:\s*([A-G][#b]?m?)(?![\w#])/.exec(d.body.textContent)?.[1];
  // Los enlaces de versiones llevan /autor/cancion/; de ahí salen el título y el autor.
  const u = [...d.querySelectorAll('a[href]')].map(a => /^(?:https:\/\/www\.cifraclub\.com(?:\.br)?)?\/([a-z0-9-]+)\/([a-z0-9-]+)\/tabs[a-z-]*\/$/.exec(a.getAttribute('href'))).find(Boolean), bonito = t => t.replace(/-/g, ' ').replace(/(^|\s)\S/g, c => c.toUpperCase());
  const ti = u ? bonito(u[2]) : '';
  return { v: M.ytEn(h), x: (k ? `{key: ${k}}\n` : '') + x.replace(/^\s*\n/, ''), t: ti && ti[0] + ti.slice(1).toLowerCase(), a: u ? bonito(u[1]) : '' };
}
// Devuelve true si el contenido traía una canción en HTML.
function pegaHtml(h) {
  const r = h && /<pre[\s>]/i.test(h) ? deHtml(h) : null;
  if (!r) return false;
  $('ax').value = r.x; $('at').value ||= r.t; $('aa').value ||= r.a; vid = r.v || vid; manual = false; prev(); return true;
}
function nueva(t = '', a = '', x = '', src = null, v = null) { ed = null; origen = src; vid = v; manual = false; $('addT').textContent = 'Pega una canción'; $('at').value = t; $('aa').value = a; $('ax').value = x; prev(); }
function crea(r, t, a, key, src, yt) {
  const s = { id: nid(), t: t || r.meta.t || 'Sin título', a: a || r.meta.a || '', x: r.x, key, bpm: r.meta.bpm || 90, lo: 50, hi: 64, n: 0, capo: 0, u: ahora() };
  // Si la página indica cejilla, los acordes escritos son posiciones: se guardan en el tono real y se muestran igual.
  if (r.meta.capo) { const c = r.meta.capo; s.x = M.mueveAcordes(s.x, c, key); s.key = M.shiftKey(key, c); s.capo = c; }
  if (src) s.src = src;
  if (yt) s.yt = yt;
  const l = M.limpia(s); S.songs.push(l); return l;
}
function guarda() {
  const r = prev(), t = $('at').value.trim(), a = $('aa').value.trim();
  if (!r.x) { $('det').textContent = 'Primero pega el texto de la canción.'; return; }
  if (ed && song(ed)?.id === ed) { Object.assign(song(ed), { t: t || 'Sin título', a, x: r.x, key: $('akey').value, u: ahora() }, vid ? { yt: vid } : {}); S.cur = ed; }
  else S.cur = crea(r, t, a, $('akey').value, origen, vid).id;
  const solo = !song().yt; keep(); nueva(); go('tocar');
  if (solo) adelanta(S.cur);
}

// ---------- En vivo ----------
let li = 0, lids = [];
function vivo() {
  const s = song(lids[li]), n = s.n || 0;
  $('lt').textContent = s.t; $('lk').textContent = 'Tono ' + M.keyName(M.shiftKey(s.key, n), modoK()) + detalle(s).map(x => ', ' + x).join(''); $('lbpm').textContent = s.bpm; $('lmem').textContent = s.mem || ''; $('lmem').hidden = !s.mem;
  $('lp').innerHTML = `<div id="lsheet" class="${S.ver}">${M.sheet(s, { modo: S.nota })}</div>`; maqueta('lp');
  $('ln').textContent = `${li + 1} de ${lids.length}` + (lids[li + 1] ? '. Sigue: ' + song(lids[li + 1]).t : ''); $('la').disabled = !li; $('lb').disabled = li >= lids.length - 1;
  $('lky').textContent = M.keyName(M.shiftKey(s.key, n), modoK()); pintaVel();
}
function enVivo(id) {
  halt(); corrige(false);
  const r = set().ids.filter(i => S.songs.some(s => s.id === i)); lids = id && !r.includes(id) ? [id] : r;
  if (!lids.length) return;
  li = Math.max(0, lids.indexOf(id)); $('live').hidden = false; if (Y.id) vPone(); vivo(); $('lp').scrollTop = $('lp').scrollLeft = 0; $('lp').focus(); pantalla(true);
  if (sala?.host) { sala.id = lids[li]; sala.i = 0; difunde(); }
}
const mueve = d => { const k = li + d; if (k < 0 || k >= lids.length) return; rueda('lp', 'lroll', false); video(false); li = k; vivo(); $('lp').scrollTop = $('lp').scrollLeft = 0; if (sala?.host) { sala.id = lids[li]; sala.i = 0; difunde(); } };
// Pedales Bluetooth: se comportan como un teclado que envía flechas o avance de página.
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const campo = e.target.closest?.('input,select,textarea,summary'), boton = e.target.closest?.('button,a');
  if (e.key === '/' && !campo && $('live').hidden) { e.preventDefault(); go('canciones'); setTimeout(() => $('find').focus(), 60); return; }
  if (e.key === ' ' && !campo && !boton && (!$('live').hidden || !$('v-tocar').hidden)) { e.preventDefault(); $($('live').hidden ? 'scr' : 'lroll').click(); return; }
  // Los mismos pedales y teclas pasan página en la vista normal.
  if ($('live').hidden) {
    if ($('v-tocar').hidden || campo || !/^(Arrow|Page)/.test(e.key)) return;
    const p = $('paper'), d = /Right|Down/.test(e.key) ? 1 : -1; e.preventDefault();
    if (enCols(p)) p.scrollBy({ left: d * Math.max(1, Math.floor(p.clientWidth / pasoCol('paper'))) * pasoCol('paper') }); else p.scrollTop += d * p.clientHeight * .8;
    return;
  }
  const p = $('lp'), h = p.clientHeight * .8;
  if (enCols(p) && /^(Arrow|Page)/.test(e.key)) { e.preventDefault(); const d = /Right|Down/.test(e.key) ? 1 : -1; if (d > 0 ? finCol(p) : p.scrollLeft < 5) mueve(d); else p.scrollBy({ left: d * Math.max(1, Math.floor(p.clientWidth / pasoCol('lp'))) * pasoCol('lp') }); return; }
  if (e.key === 'Escape') $('lx').click();
  else if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); if (p.scrollTop + p.clientHeight >= p.scrollHeight - 5) mueve(1); else p.scrollTop += h; }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); if (p.scrollTop < 5) mueve(-1); else p.scrollTop -= h; }
});
const arriba = p => { if (enCols(p)) { const x = p.getBoundingClientRect().left + pasoCol('lp') * .5; let i = 0; for (const h of p.querySelectorAll('.sec h3')) if (h.getBoundingClientRect().left <= x) i = +h.parentNode.dataset.i; return i; } const y = p.getBoundingClientRect().top + p.clientHeight * .25; let i = 0; for (const s of p.querySelectorAll('.sec')) if (s.getBoundingClientRect().top <= y) i = +s.dataset.i; return i; };
$('lp').addEventListener('scroll', () => { if (!sala?.host || $('live').hidden) return; const i = arriba($('lp')); if (i !== sala.i) { sala.i = i; difunde(true); } }, { passive: true });

// ---------- Sesión ----------
let sala = null;
function difunde(solo) {
  if (!sala?.host) return;
  const s = song(sala.id);
  if (!s) return;
  if (sala.song?.id !== s.id) sala.capo = s.capo || 0;
  sala.song = s;
  if (solo) sala.con.enviar({ k: 'sec', i: sala.i }); else sala.con.enviar(estado());
  pintaSala();
}
const estado = () => { const { id, t, a, x, key, n, bpm } = song(sala.id); return { k: 'cancion', s: { id, t, a, x, key, n, bpm }, i: sala.i }; };
function pintaSala(mueveA = true) {
  $('puerta').hidden = !!sala; $('sala').hidden = !sala;
  $('bju').classList.toggle('on', !!sala); $('bju').lastElementChild.textContent = sala ? 'En grupo' : 'Tocar juntos';
  if (!sala) return;
  const s = sala.song;
  $('mando').hidden = !sala.host; $('sv').value = S.sver; $('sst').textContent = sala.msg || '';
  if (!s) { $('st').textContent = 'Esperando la canción'; $('sh').innerHTML = ''; return; }
  const best = M.bestCapo(s), z = M.secs(s.x); sala.i = Math.max(0, Math.min(sala.i || 0, z.length - 1));
  $('st').textContent = s.t + ', ' + M.keyName(M.shiftKey(s.key, s.n || 0), modoK());
  opts($('sk'), CAPOS.map(([i, t]) => [i, t + (i === best ? ' (sugerida)' : '')]), sala.capo || 0);
  const f = JSON.stringify([s.id, s.x, s.key, s.n, s.af, sala.capo, S.sver, S.nota]);
  if (sala.f !== f) { sala.f = f; $('sh').innerHTML = M.sheet(s, { n: (s.n || 0) - (sala.capo || 0) + (s.af || 0), modo: S.nota }); }
  $('sh').className = S.sver; $('sh').style.cssText = `--ls:${S.sz}px;--cs:${S.sz * .9}px`;
  $('sh').querySelectorAll('.sec').forEach(x => x.classList.toggle('act', +x.dataset.i === sala.i));
  if (sala.host) { $('sc').textContent = sala.code; opts($('ss'), (set().ids.length ? [...new Set([...set().ids, s.id])] : S.songs.map(x => x.id)).map(i => [i, song(i).t]), s.id); $('sp').disabled = !sala.i && $('ss').selectedIndex === 0; $('sn').disabled = sala.i >= z.length - 1 && $('ss').selectedIndex === $('ss').length - 1; }
  if (mueveA) { const e = $('sh').querySelector(`[data-i="${sala.i}"]`); if (e) $('sh').scrollTo({ top: $('sh').scrollTop + e.getBoundingClientRect().top - $('sh').getBoundingClientRect().top - 12, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
const linea = t => { if (sala) { sala.msg = t; $('sst').textContent = t; } };
function dirige() {
  const code = codigo(6), gente = new Map(); let hay = 0;
  if (!song()) return aviso('Agrega primero una canción.');
  const dice = () => linea(hay ? `${hay} ${hay === 1 ? 'músico conectado' : 'músicos conectados'}${gente.size ? ': ' + [...gente.values()].join(', ') : ''}` : 'Comparte el código para que entren.');
  const con = new Anfitrion('sesion', code, { abierto: dice, error: linea, entra: c => c.send(estado()), gente: n => { hay = n; for (const c of gente.keys()) if (!c.open) gente.delete(c); dice(); }, dato: (d, c) => { if (d?.k === 'hola' && typeof d.n === 'string' && d.n.trim()) { gente.set(c, d.n.trim().slice(0, 24)); dice(); } } });
  sala = { host: true, code, con, id: song().id, song: song(), i: 0, capo: song().capo || 0, msg: 'Abriendo la sesión' };
  const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0] + '#unirse-' + code); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 2 }); $('qr').hidden = false; $('qrX').textContent = 'Ocultar código';
  con.abrir().catch(e => linea(e.message)); pantalla(true); pintaSala();
}
function sigue() {
  const code = normaliza($('jc').value); S.name = $('jn').value.trim(); keep();
  if (code.length !== 6) { $('pmsg').textContent = 'El código tiene 6 letras o números.'; return; }
  const con = new Invitado('sesion', code, {
    estado: linea, error: linea, abierto: c => c.send({ k: 'hola', n: S.name }), fin: () => { cierra(); $('pmsg').textContent = 'Quien dirigía cerró la sesión.'; },
    dato: d => { if (!sala) return; if (d?.k === 'cancion') { const s = M.limpia(d.s); if (!s) return; if (sala.song?.id !== s.id) sala.capo = 0; sala.song = s; sala.i = d.i | 0; pintaSala(); } else if (d?.k === 'sec') { sala.i = d.i | 0; pintaSala(); } }
  });
  sala = { host: false, code, con, i: 0, capo: 0, msg: 'Conectando' }; con.abrir().catch(e => linea(e.message)); pantalla(true); pintaSala();
}
function cierra() { sala?.con.cerrar(); sala = null; pantalla(false); pintaSala(); }
function paso(d) {
  const z = M.secs(song(sala.id).x).length, o = $('ss');
  if (sala.i + d >= 0 && sala.i + d < z) { sala.i += d; return difunde(true); }
  const j = o.selectedIndex + d;
  if (j < 0 || j >= o.length) return;
  sala.id = o.options[j].value; sala.i = d > 0 ? 0 : M.secs(song(sala.id).x).length - 1; difunde();
}

// ---------- Equipos ----------
const cuantas = n => `${n} ${n === 1 ? 'canción' : 'canciones'}`;
const bib = () => ({ songs: S.songs, sets: S.sets, del: S.del, perfil: S.perfil, aj: S.aj });
function recibe(d) {
  const b = M.limpiaBib(d);
  if (!b) return false;
  const antes = S.songs.length; adopta(b); viste(); keep(); if (!$('v-equipos').hidden) equipos();
  return `Listo. Tienes ${cuantas(S.songs.length)}` + (S.songs.length > antes ? `, ${S.songs.length - antes} ${S.songs.length - antes === 1 ? 'nueva' : 'nuevas'}.` : '.');
}
let sy = null;
const syM = t => $('syM').textContent = t;
const syFin = () => { const c = sy; sy = null; $('syC').hidden = true; $('syNew').textContent = 'Crear código'; setTimeout(() => c?.cerrar(), 800); };
function syHost() {
  if (sy) { syFin(); syM('Código cancelado.'); return; }
  const code = codigo(10); let dueno = null;
  const c = sy = new Anfitrion('biblioteca', code, { abierto: () => syM('Esperando al otro equipo. Deja esta pantalla abierta.'), error: syM,
    dato: (d, con) => { if (sy !== c || d?.k !== 'bib' || (dueno && dueno !== con)) return; dueno = con; const mio = structuredClone(bib()), r = recibe(d.b); if (!r) return syM('El otro equipo envió datos que no pude leer.'); con.send({ k: 'bib', b: mio }); syM(r); syFin(); } });
  $('syC').textContent = code.slice(0, 5) + ' ' + code.slice(5); $('syC').hidden = false; $('syNew').textContent = 'Cancelar'; syM('Preparando el código'); c.abrir().catch(e => syM(e.message));
}
function syJoin() {
  const code = normaliza($('syI').value);
  if (code.length !== 10) return syM('El código tiene 10 letras o números.');
  if (sy) syFin();
  const c = sy = new Invitado('biblioteca', code, { error: t => { syM(t); if (sy === c) syFin(); }, estado: syM, abierto: con => con.send({ k: 'bib', b: structuredClone(bib()) }), dato: d => { if (sy !== c || d?.k !== 'bib') return; const r = recibe(d.b); syM(r || 'El otro equipo envió datos que no pude leer.'); if (r) $('syI').value = ''; syFin(); } }, false);
  syM('Conectando'); c.abrir().catch(e => syM(e.message));
}
// ---------- Cuenta ----------
// Dirección del script que guarda en Drive. Es pública; lo que protege los datos es la clave.
const GUARDA = window.MIS_ACORDES?.guarda ?? 'https://script.google.com/macros/s/AKfycby5P4X36H4SBGuyWel0L9JJoD1zyca8lSt_s-ocy6MhrqvFleP17770b1ivxwdIKflmAw/exec';
const hora = t => new Date(t).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
let nuEst = 'va';
function pintaNube(k, e) {
  if (k === 'ok') setTimeout(rellena, 1500);
  if (k) nuEst = k;
  const si = N.dentro, c = N.c, a = !si || nuEst === 'vence', T = { va: 'Guardando.', ok: 'Todo guardado' + (c.cuando ? ` (${hora(c.cuando)})` : '') + (c.d === 'script' ? '. Drive no aceptó el archivo, así que quedaron en la reserva de tu cuenta. Cuando haya espacio pasan solas a la carpeta Mis Acordes.' : ', en la carpeta Mis Acordes de tu Drive.'), sin: 'Sin internet. Se guardará cuando vuelva la conexión.', vence: 'Hay que entrar de nuevo. Tus cambios siguen en este navegador.', mal: `No se pudo guardar: ${e || 'sin respuesta'}. Vuelvo a intentar en dos minutos.` };
  $('nuL').hidden = $('nuE').parentNode.hidden = $('nuB').hidden = !N.hay; $('nuD').hidden = !si;
  $('nuP').className = 'pto ' + (a || nuEst === 'mal' ? 'mal' : nuEst === 'ok' ? 'ok' : 'va');
  $('nuT').textContent = si ? `Entraste como ${c.u}. ${T[nuEst]}` : 'No has entrado. Las canciones que agregues aquí no se verán en tus otros equipos.';
  $('nuE').hidden = !a; $('nuS').hidden = a; $('nuX').hidden = $('nuZ').hidden = $('nuA').hidden = !si; $('nuZ').disabled = $('nuA').disabled = a;
  $('nuB').classList.toggle('pide', a); $('nuB').lastElementChild.textContent = !si ? 'Entrar' : { va: 'Guardando', ok: c.d === 'script' ? 'Guardado en tu cuenta' : 'Guardado en Drive', sin: 'Sin internet', vence: 'Volver a entrar', mal: 'Sin guardar en tu cuenta' }[nuEst];
}
function aplica(b) {
  const n = S.songs.length; redibuja(() => { adopta(b); keep(); });
  if (S.songs.length > n) aviso(`${S.songs.length - n === 1 ? 'Llegó 1 canción' : `Llegaron ${S.songs.length - n} canciones`} de tu cuenta.`);
}
function redibuja(f) {
  const firma = () => JSON.stringify([song(), S.dig, S.nota]), a = firma(); f(); viste(); cara();
  if (!$('v-canciones').hidden) list(); if (!$('v-equipos').hidden) equipos();
  if (!$('v-tocar').hidden && $('live').hidden && a !== firma()) play();
}
N = new Nube({ url: GUARDA, bib, aplica, limpia: M.limpiaBib, une: M.une, ocupado: () => !leido || corr || !!document.querySelector('dialog[open]'), estado: pintaNube });
let crear = false;
// Los campos de usuario y clave solo existen en la página mientras el cuadro Entrar está abierto.
// Si quedaran ocultos, el navegador ofrecería la clave guardada en otros campos, como el buscador.
const EN = Object.fromEntries(['enF', 'enU', 'enP', 'enP2', 'enR', 'enM', 'enG'].map(i => [i, $(i)]));
EN.enF.remove(); $('ent').addEventListener('close', () => { EN.enP.value = EN.enP2.value = ''; EN.enF.remove(); });
$('busq').onsubmit = e => e.preventDefault();
const dice = t => { EN.enM.textContent = t; };
async function abreEntrar() {
  crear = false; dice('Conectando'); $('enT').textContent = 'Entrar'; EN.enP.value = ''; EN.enR.hidden = true; EN.enU.value = N.c.u || ''; EN.enG.disabled = true; $('ent').append(EN.enF); $('ent').showModal(); EN.enU.focus();
  try {
    crear = !await N.creada(); dice(crear ? 'Es la primera vez. El usuario y la clave que escribas ahora quedarán para todos tus equipos.' : '');
    $('enT').textContent = crear ? 'Crear tu usuario' : 'Entrar'; EN.enR.hidden = !crear; EN.enG.textContent = crear ? 'Crear y entrar' : 'Entrar'; EN.enP.autocomplete = crear ? 'new-password' : 'current-password'; EN.enG.disabled = false;
  } catch { dice(navigator.onLine ? 'El servicio no responde. Intenta en un momento.' : 'Necesitas internet para entrar.'); }
}
EN.enF.onsubmit = async e => {
  e.preventDefault(); const u = EN.enU.value, p = EN.enP.value;
  if (!u.trim() || p.length < 4) return dice('Escribe el usuario y una clave de al menos 4 caracteres.');
  if (crear && p !== EN.enP2.value) return dice('Las dos claves no son iguales.');
  EN.enG.disabled = true; dice('Entrando');
  try {
    EN.enG.disabled = true; const r = await N.entra(u, p, crear);
    if (r.ok) { EN.enP.value = EN.enP2.value = ''; $('ent').close(); pintaNube('va'); N.sincroniza(); }
    else dice({ clave: 'Usuario o clave incorrectos.', espera: `Demasiados intentos. Prueba en ${r.min} minutos.`, corta: 'La clave debe tener al menos 4 caracteres.', creada: 'Ya hay un usuario creado. Cierra y entra con ese.', nueva: 'Todavía no hay usuario. Cierra y vuelve a tocar Entrar.' }[r.e] || 'El servicio no pudo responder. Intenta otra vez.');
  } catch { dice('No hubo respuesta. Revisa tu conexión.'); }
  EN.enG.disabled = false;
};
// Solo se borra lo de este equipo si ya quedó copiado en el Drive.
async function saleBorra() {
  if (!confirm('Se quitarán las canciones y audios de este navegador. Las canciones seguirán en tu Google Drive. ¿Continuar?')) return;
  if (!await N.sincroniza()) return aviso('No pude confirmar que todo esté en tu Drive, así que no borré nada.');
  await N.sale(); await fila; await D.vaciar(); canal?.postMessage('vacio'); location.reload();
}
async function saleTodos() {
  if (!confirm('Se cerrará la entrada en todos tus equipos, incluido este. Las canciones no se borran. ¿Continuar?')) return;
  await N.sale(true); pintaNube('vence'); aviso('Entrada cerrada en todos los equipos.');
}
function equipos() {
  pintaNube();
  const d = S.bk ? Math.floor((ahora() - S.bk) / 864e5) : -1;
  $('eqT').textContent = `${cuantas(S.songs.length)} y ${S.sets.length} ${S.sets.length === 1 ? 'repertorio' : 'repertorios'}. Cada navegador tiene su propia lista hasta que entras a tu cuenta.`; $('eqP').className = 'pto ok'; cara();
  $('dir').textContent = APP().replace(/^https?:\/\//, ''); $('dirU').textContent = N.c.u ? ' ' + N.c.u : '';
  if (!$('dirQ').firstChild) { const q = qrcode(0, 'M'); q.addData(APP()); q.make(); $('dirQ').innerHTML = q.createSvgTag({ scalable: true, margin: 2 }); }
  opts($('cmQ'), [['', 'Todas mis canciones'], ...S.sets.filter(s => s.ids.length).map(s => [s.id, 'Repertorio: ' + s.name])], $('cmQ').value || '');
  $('bkT').textContent = (d < 0 ? 'Aún no has guardado una copia.' : d ? `Última copia: hace ${d} ${d === 1 ? 'día' : 'días'}.` : 'Última copia: hoy.');
  $('doms').textContent = M.SITIOS.map(x => x[1]).join(' '); $('cx').value = cx(); $('bu').value = S.bus; $('bc').value = S.clave;
  const lista = !!navigator.serviceWorker?.controller;
  $('off').textContent = LOCAL ? 'Estás usando el archivo guardado en este equipo: ya funciona sin internet. Para el celular, las tabletas y el botón de importación, publica la app.' : !navigator.serviceWorker ? 'Este navegador no puede guardar la app. Ábrela desde una dirección https.' : lista ? 'La app ya está guardada en este equipo y abre sin internet.' : 'Guardando la app para usarla sin internet.';
}
// ---------- Ayuda ----------
let ayN = 0;
const ayLeida = () => { try { return localStorage.getItem('mis-acordes-ayuda'); } catch { return '1'; } };
function ayVista() { try { localStorage.setItem('mis-acordes-ayuda', '1'); } catch { } $('bienv').hidden = true; }
function bienvenida() { $('bienv').hidden = !!ayLeida() || !!N?.dentro || S.songs.some(s => s.id !== 'muestra'); }
function ayTab(t) {
  for (const [k, i] of [['pasos', 'ayPasos'], ['botones', 'ayBotones'], ['dudas', 'ayDudas']]) $(i).hidden = k !== t;
  document.querySelectorAll('[data-ay]').forEach(b => { b.classList.toggle('on', b.dataset.ay === t); b.setAttribute('aria-pressed', b.dataset.ay === t); }); $('ayuda').scrollTop = 0;
}
// Los primeros pasos cambian según el equipo: en el PC se usa el botón de la barra de marcadores; en el celular se copia y se pega.
let ayE = matchMedia('(pointer:coarse)').matches || innerWidth < 761 ? 'movil' : 'pc';
const guia = () => GUIA.filter(x => !x.en || x.en === ayE);
function ayPaso(n) {
  const G = guia(); ayN = Math.max(0, Math.min(G.length - 1, n)); const p = G[ayN];
  $('ayI').src = `ayuda/${p.i}.webp`; $('ayI').alt = 'Imagen del paso: ' + p.t; $('ayC').textContent = `Paso ${ayN + 1} de ${G.length}`; $('ayH').textContent = p.t;
  $('ayL').innerHTML = p.l.map(x => `<li><span>${x}</span></li>`).join(''); $('ayO').innerHTML = p.n; $('ayBm').hidden = !p.bm; $('ayV').hidden = !p.ve;
  $('ayA').disabled = !ayN; $('ayS').textContent = ayN < G.length - 1 ? 'Siguiente' : 'Terminar';
  $('ayD').innerHTML = G.map((x, i) => `<button data-paso="${i}" class="${i === ayN ? 'on' : ''}" aria-label="Paso ${i + 1}: ${x.t}"></button>`).join(''); $('ayuda').scrollTop = 0;
  document.querySelectorAll('[data-eq]').forEach(b => { b.classList.toggle('on', b.dataset.eq === ayE); b.setAttribute('aria-pressed', b.dataset.eq === ayE); });
  if (G[ayN + 1]) new Image().src = `ayuda/${G[ayN + 1].i}.webp`;
}
function ayuda(t) {
  if (!$('ayB').firstChild) {
    $('ayB').innerHTML = BOTONES.map(([i, n, x]) => `<button data-ver="${i}">${$(i).querySelector('svg')?.outerHTML || '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6"/></svg>'}<span><b>${n}</b><small>${x}</small></span></button>`).join('');
    $('ayDudas').innerHTML = DUDAS.map(([q, x]) => `<details><summary>${q}</summary><p>${x}</p></details>`).join('');
  }
  ayVista(); ayPaso(t ? 0 : ayN); ayTab(t || ($('v-tocar').hidden ? 'pasos' : 'botones')); $('ayuda').showModal();
}
// Cierra la ayuda, va a la pantalla y resalta lo que se acaba de explicar.
function muestra(v, id) {
  $('ayuda').close(); go(v);
  setTimeout(() => { const e = $(id), q = e.closest('details'); if (q) q.open = true; e.scrollIntoView({ block: 'center', inline: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); e.classList.add('mira'); setTimeout(() => e.classList.remove('mira'), 4500); }, 150);
}
$('ayuda').addEventListener('keydown', e => { if ($('ayPasos').hidden) return; if (e.key === 'ArrowRight') ayPaso(ayN + 1); if (e.key === 'ArrowLeft') ayPaso(ayN - 1); });
// ---------- Perfil ----------
const SILUETA = document.querySelector('nav .ava').innerHTML;
const pintaFoto = (e, f) => { e.classList.toggle('con', !!f); if (f) { const i = new Image(); i.src = f; i.alt = ''; e.replaceChildren(i); } else e.innerHTML = SILUETA; };
function cara() {
  const p = S.perfil; pintaFoto(document.querySelector('nav .ava'), p.foto); pintaFoto($('pfF'), p.foto);
  $('pfN').textContent = p.nombre || N.c.u || 'Tu perfil'; $('pfS').textContent = [p.toca, cuantas(S.songs.length)].filter(Boolean).join(', '); $('pfB').textContent = p.sobre; $('pfB').hidden = !p.sobre;
}
let foto = '';
function abrePerfil() { const p = S.perfil; foto = p.foto; pintaFoto($('peA'), foto); $('peQ').hidden = !foto; $('peN').value = p.nombre; $('peC').value = p.toca; $('peB').value = p.sobre; $('peM').textContent = 'Se guarda junto con tus canciones.'; $('per').showModal(); }
// La foto se recorta al centro y se reduce: ocupa unos 15 KB y cabe con las canciones.
async function reduce(f) {
  const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), i = new Image(); i.src = u; await i.decode();
  const l = Math.min(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 240;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); x.drawImage(i, (i.naturalWidth - l) / 2, (i.naturalHeight - l) / 2, l, l, 0, 0, 240, 240);
  return c.toDataURL('image/jpeg', .82);
}
$('peI').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { foto = await reduce(f); pintaFoto($('peA'), foto); $('peQ').hidden = false; $('peM').textContent = 'Foto lista. Toca Guardar.'; } catch { $('peM').textContent = 'No pude abrir esa imagen. Prueba con una foto JPG o PNG.'; } };
$('peF').onsubmit = e => { e.preventDefault(); S.perfil = { nombre: $('peN').value.trim(), toca: $('peC').value.trim(), sobre: $('peB').value.trim(), foto, u: ahora() }; if (S.perfil.nombre) S.name = S.perfil.nombre.slice(0, 24); $('per').close(); keep(); cara(); };
async function respaldo() {
  const f = new Date(), n = `mis-acordes-${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}.json`, b = new Blob([JSON.stringify({ app: 'mis-acordes', v: 1, ...bib() }, null, 1)], { type: 'application/json' });
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  S.bk = ahora(); keep(); equipos();
}

// ---------- Compartir con otra persona ----------
// El archivo lleva solo canciones y repertorios: nunca el perfil, la foto, las notas personales ni los ajustes de quien lo envía.
const APP = () => location.href.split('#')[0].split('?')[0];
// Arma el botón “Enviar a Mis Acordes”. Se usa en Perfil y en la ayuda, así que queda listo al abrir la app.
function ponBoton() {
  const app = APP();
  // Se lee textContent por bloques: algunas páginas solo dibujan lo que está en pantalla e innerText daría la canción cortada.
  $('bm').href = `javascript:${encodeURIComponent(`(()=>{const A=${JSON.stringify(app)}+'#importar=',Y=/(^|\\.)youtube\\.com$/.test(location.hostname)&&/[?&]v=([\\w-]{11})|\\/shorts\\/([\\w-]{11})/.exec(location.href);if(Y){open(A+encodeURIComponent(JSON.stringify({b:2,yt:1,v:Y[1]||Y[2]})));return}const c=document.querySelector('pre[data-chord-content]'),k=/Ton[oa]m?:\\s*([A-G][#b]?m?)/.exec((document.querySelector('[data-chord-config]')||{}).textContent||'');const T=p=>[...p.childNodes].map(n=>{const t=n.textContent;return n.nodeName==='DIV'&&!t.endsWith('\\n')?t+'\\n':t}).join('');const s=c?(k?'{key: '+k[1]+'}\\n':'')+T(c):String(getSelection()).trim()?String(getSelection()):[...document.querySelectorAll('pre')].map(T).sort((a,b)=>b.length-a.length)[0]||'';if(!s.trim()){alert('Selecciona la canción y vuelve a tocar el botón.');return}const y=document.querySelector('iframe[src*="youtube"]'),H=(y?y.src:'')+' '+document.documentElement.innerHTML,v=[/youtube(?:-nocookie)?\\.com\\/embed\\/([\\w-]{11})/,/"(?:youtube_?id|videoId|yt_?id)\\\\?"\\s*:\\s*\\\\?"([\\w-]{11})\\\\?"/i,/(?:ytimg\\.com|img\\.youtube\\.com)\\/vi(?:_webp)?\\/([\\w-]{11})\\//].map(r=>r.exec(H)).find(Boolean);open(A+encodeURIComponent(JSON.stringify({b:2,x:s.slice(0,40000),t:document.title,v:v?v[1]:'',w:location.href})))})()`)}`;
  $('ayBm').href = $('bm').href;
}
async function comparteApp() {
  const t = 'Esta es la app con la que toco: busca canciones, cambia el tono y muestra los acordes. No necesitas cuenta. Al abrirla, toca “Ver el paso a paso”.';
  if (navigator.share) try { return await navigator.share({ title: 'Mis Acordes', text: t, url: APP() }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t + ' ' + APP()); aviso('Mensaje copiado. Pégalo en WhatsApp o en un correo.'); } catch { aviso('No pude copiarlo. La dirección es ' + APP()); }
}
async function comparteCanciones() {
  const r = S.sets.find(x => x.id === $('cmQ').value), songs = S.songs.filter(s => s.id !== 'muestra' && (!r || r.ids.includes(s.id))).map(({ mem, ...s }) => s);
  if (!songs.length) return aviso('No hay canciones para enviar.');
  const d = JSON.stringify({ app: 'mis-acordes', v: 1, songs, sets: r ? [r] : S.sets.filter(x => x.ids.length), del: {} }), f = new File([d], 'canciones-mis-acordes.txt', { type: 'text/plain' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f], title: 'Canciones de Mis Acordes' }); } catch (e) { if (e.name === 'AbortError') return; }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  aviso(`Guardé un archivo con ${cuantas(songs.length)}. Envíalo por WhatsApp o correo.`);
}

// ---------- Aprender ----------
const AP = creaAprender({ $, aviso, agrega: t => { go('agregar'); if (t && !$('at').value) $('at').value = t; $('ax').focus(); }, ajustes: () => S, cancion: () => song(), canciones: () => [...S.songs].sort((a, b) => a.t.localeCompare(b.t, 'es')), elige: id => { S.cur = id; keep(); },
  // Una canción propia no tiene video en YouTube: se marca como ya buscada para que la app no le ponga uno ajeno.
  guarda: ({ t, x, key, bpm }) => { const s = crea({ x, meta: { bpm } }, t, S.perfil.nombre, key); yaBusque(s.id); S.cur = s.id; keep(); go('tocar'); aviso('Canción guardada. Con Corregir puedes mover los acordes.'); } });

// ---------- Navegación ----------
const V = { canciones: list, tocar: play, agregar: prev, sesion: () => { $('jn').value ||= S.name; $('jsong').textContent = song() ? `Vas a empezar con “${song().t}”.` : 'Agrega primero una canción.'; pintaSala(false); }, aprender: AP.pinta, equipos };
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('importar=')) {
    try {
      const d = JSON.parse(decodeURIComponent(h.slice(9))), p = M.tituloWeb(String(d.t || '')), v = /^[\w-]{11}$/.test(d.v) ? d.v : null;
      if (d.yt) { history.replaceState(null, '', '#tocar'); traeVideo(v); return route(); }
      nueva(p[0] || '', p[1] || '', String(d.x || ''), /^https?:\/\//.test(d.w) ? d.w : null, v);
      const ya = yaEsta(p[0], p[1], d.w), falta = ya && v && !ya.yt;
      if (falta) { ya.yt = v; ya.u = ahora(); keep(); }
      if (d.b !== 2) aviso((falta ? `Puse el video en “${ya.t}”. ` : '') + 'Tu botón “Enviar a Mis Acordes” es de una versión anterior y puede traer la canción sin video o incompleta.', 'Cambiar el botón', () => { go('equipos'); const q = $('bm').closest('details'); q.open = true; q.scrollIntoView(); });
      else if (falta) aviso(`Ya tenías “${ya.t}” sin video. Se lo puse.`, 'Abrirla', () => { nueva(); S.cur = ya.id; keep(); go('tocar'); });
      else aviso('Revisa el título y el autor antes de guardar.');
    } catch { aviso('No pude leer la canción enviada.'); }
    history.replaceState(null, '', '#agregar');
  } else if (/^unirse-[A-Z0-9]{6}$/.test(h)) { if (!sala) $('jc').value = h.slice(7); history.replaceState(null, '', '#sesion'); }
  const x = location.hash.slice(1), v = V[x] ? x : 'canciones';
  for (const k in V) $('v-' + k).hidden = k !== v;
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + (v === 'sesion' ? 'tocar' : v); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  // Una edición abierta sin cambios no se queda ocupando Agregar.
  if (v !== 'agregar' && ed) { const s = song(ed); if (s?.x === $('ax').value && s.t === $('at').value && s.a === $('aa').value) nueva(); }
  if (v !== 'aprender') AP.para();
  lado(v);
  if (v !== 'tocar') { if (AF.on) mic(); halt(); corrige(false); if (document.body.classList.contains('plena')) plena(false); video(false); panel(); $('tools').classList.remove('open'); }
  V[v]();
}
addEventListener('hashchange', route);
// En pantallas anchas los ajustes viven en la barra izquierda, debajo del menú.
function lado(v = location.hash.slice(1)) { document.body.classList.toggle('lado', v === 'tocar' && !S.riel); document.body.classList.toggle('riel', !!S.riel); const t = S.riel ? 'Abrir la barra lateral' : 'Encoger la barra lateral'; $('riel').title = t; $('riel').setAttribute('aria-label', t); }
function viste() {
  const r = document.documentElement; r.dataset.fondo = S.fondo; r.dataset.color = S.tinte;
  document.querySelector('meta[name=theme-color]').content = { negro: '#000000', grafito: '#1c1c1e', claro: '#f2f2f4' }[S.fondo] || '#000000';
  for (const k of ['fondo', 'tinte']) document.querySelectorAll(`button[data-${k}]`).forEach(b => { const v = b.dataset[k] === S[k]; b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
}
const pane = p => { document.querySelectorAll('[data-pane]').forEach(x => x.hidden = x.dataset.pane !== p); document.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x.dataset.p === p)); };

let taps = [];
const ON = {
  goLive: () => enVivo(set().ids[0]), setNew: () => { const n = prompt('Nombre del repertorio')?.trim(); if (n) { const s = { id: nid(), name: n.slice(0, 80), ids: [], u: ahora() }; S.sets.push(s); S.set = s.id; keep(); list(); } },
  setRen: () => { const n = prompt('Nuevo nombre', set().name)?.trim(); if (n) tocaSet(r => r.name = n.slice(0, 80)); },
  setDel: () => { const r = set(); if (confirm(`¿Borrar el repertorio "${r.name}"? Las canciones se conservan.`)) { S.del[r.id] = ahora(); S.sets = S.sets.filter(s => s !== r); sano(); keep(); list(); } },
  dn: () => tono(-1), up: () => tono(1), ld: () => tono(-1), lu: () => tono(1), vm: () => ponVel(vel() - 1), vp: () => ponVel(vel() + 1), lvm: () => ponVel(vel() - 1), lvp: () => ponVel(vel() + 1),
  tr: () => panel('tr'), byt: () => { if (!$('pyt').hidden) panel('byt'); else if (!song().yt) buscaVideo(); else { panel(); video($('video').hidden); } }, votr: () => otroVideo(), votr2: () => otroVideo(), ytAu: () => buscaVideo(), baf: () => panel('baf'), bco: () => panel('bco'), bim: () => panel('bim'),
  bdg: () => { const s = song(), c = M.chordsOf(s.x)[0]; digitacion(c ? M.chord(c, M.vis(s), s.key, 'en') : 'C'); }, doir: () => rasgueo(M.suena(M.elegida(digC, S.dig) || [])), igo: imprime,
  chm: () => pct('h', -5), chp: () => pct('h', 5), cwm: () => pct('w', -5), cwp: () => pct('w', 5), plx: () => plena(false), pla: () => pasaCol('paper', -1), plb: () => pasaCol('paper', 1), plr: () => rueda('paper', 'scr', !rolls.paper),
  bed: () => corrige(!corr), cfin: () => corrige(false), undo: () => { const h = previo.get(song().id); if (h?.length) { const a = h.pop(); upd(typeof a === 'string' ? { x: a } : a); corrige(true); } }, ctodo: () => { corrige(false); $('edit').click(); },
  lok: guardaLinea, lbo: () => { $('lin').close(); cambiaX(l => l.splice(linR, 1)); }, lmas: () => { $('lin').close(); cambiaX(l => l.splice(linR + 1, 0, 'Nueva línea')); abreLinea(linR + 1); },
  talta: () => tono(-2), tbaja: () => tono(2), scr: () => rueda('paper', 'scr', !rolls.paper), bas: () => { if (P.playing) P.stop(); E.set('base', !E.base); }, met: () => E.set('click', !E.click), liv: () => enVivo(song().id), toolBtn: () => $('tools').classList.add('open'), riel: () => { S.riel = !S.riel; keep(); lado(); }, ir: buscar, bte: () => panel('bte'), tm: () => ponBpm(song().bpm - 1), tp: () => ponBpm(song().bpm + 1), vte: velTempo, toolX: () => $('tools').classList.remove('open'),
  capoGo: () => upd({ capo: M.bestCapo(song()) }), vGo: () => upd({ n: M.voice(song(), S.vlo, S.vhi) }), mic,
  tap: () => { const t = performance.now(); if (taps.length && t - taps.at(-1) > 2000) taps = []; taps = [...taps.slice(-7), t]; if (taps.length > 2) upd({ bpm: Math.max(40, Math.min(220, Math.round(60000 * (taps.length - 1) / (t - taps[0])))) }); },
  edit: () => { const s = song(); if (!ed && $('ax').value.trim() && !confirm('Tienes una canción sin guardar en Agregar. ¿Descartarla?')) return; nueva(s.t, s.a, s.x); ed = s.id; $('addT').textContent = 'Editar canción'; go('agregar'); }, noed: () => { nueva(); go('tocar'); },
  anl: () => { AP.tema('analizar'); go('aprender'); },
  bye: () => { borraCancion(song().id); go('canciones'); },
  save: guarda, clr: () => nueva(), paste: async () => { try {
    let h = '', t = '';
    if (navigator.clipboard.read) for (const i of await navigator.clipboard.read()) { if (i.types.includes('text/html')) h = await (await i.getType('text/html')).text(); if (i.types.includes('text/plain')) t = await (await i.getType('text/plain')).text(); }
    else t = await navigator.clipboard.readText();
    if (!pegaHtml(t) && !pegaHtml(h)) { $('ax').value = t; manual = false; prev(); }
  } catch { $('ax').focus(); aviso('Mantén pulsado el cuadro de texto y elige Pegar.'); } },
  pplay: suena, pdel: async () => { await D.borrar('audio', song().id); audioDe(song().id, true); }, semGo: () => { $('sem').value = song().n || 0; audU(); },
  pa: () => { P.a = P.time; P.b = null; abT(); }, pb: () => { if (P.a != null && P.time > P.a + .3) P.b = P.time; abT(); }, pc: () => { P.a = P.b = null; abT(); }, ytGo: () => { video(true); panel(); },
  vidX: () => video(false), vfij: () => { S.vid.fija = !S.vid.fija; keep(); vPone(); }, vmin: () => { S.vid.mini = !S.vid.mini; keep(); vPone(); }, vrep: () => vPanel('vrep'), vtra: () => { S.vid.tr = !S.vid.tr; keep(); vPone(); },
  vocu: () => { Y.oculto = !Y.oculto; if (Y.oculto) { Y.sigue = Y.anda; yHaz('pauseVideo'); vPanel(); } else { if (Y.sigue) yHaz('playVideo'); vPone(); } }, vaju: () => vPanel('vaju'), vqui: quitaVideo, vno: quitaVideo, ytQ: quitaVideo, vsi: () => { Y.nuevo = null; vConfirma(); },
  vcam: () => { if (!$('live').hidden) $('lx').click(); if (document.body.classList.contains('plena')) plena(false); if ($('pyt').hidden) panel('byt'); $('yt').value = ''; $('yt').focus(); },
  vA: () => { Y.a = Y.t; Y.b = null; vabT(); }, vB: () => { if (Y.t > Y.a + 1) { Y.b = Y.t; Y.salto = performance.now(); yHaz('seekTo', Y.a, true); } else aviso('El final debe ir después del inicio.'); vabT(); }, vC: () => { Y.a = Y.b = null; vabT(); },
  lroll: () => rueda('lp', 'lroll', !rolls.lp), la: () => mueve(-1), lb: () => mueve(1), lm: () => { S.live = Math.max(16, S.live - 2); keep(); vivo(); }, lg: () => { S.live = Math.min(64, S.live + 2); keep(); vivo(); }, lmet: () => E.set('click', !E.click), lx: () => { rueda('lp', 'lroll', false); if (E.click) E.set('click', false); $('live').hidden = true; S.cur = lids[li]; keep(); pantalla(!!sala); route(); },
  irCo: () => { go('aprender'); AP.tema('componer'); }, bju: () => go('sesion'), jvol: () => go('tocar'), pfE: abrePerfil, pfF: abrePerfil, peQ: () => { foto = ''; pintaFoto($('peA'), ''); $('peQ').hidden = true; }, dirC: async () => { try { await navigator.clipboard.writeText(APP()); aviso('Dirección copiada.'); } catch { aviso('No pude copiarla. Escríbela como aparece aquí.'); } },
  ytPe: async () => { try { $('yt').value = await navigator.clipboard.readText(); $('yt').dispatchEvent(new Event('change')); } catch { $('yt').focus(); aviso('Mantén pulsado el cuadro y elige Pegar.'); } },
  casa: inicio, ayu: () => ayuda(), bvS: () => ayuda('pasos'), bvN: ayVista, ayA: () => ayPaso(ayN - 1), ayS: () => ayN < guia().length - 1 ? ayPaso(ayN + 1) : $('ayuda').close(), ayV: () => muestra(...guia()[ayN].ve),
  host: dirige, join: sigue, sx: cierra, sp: () => paso(-1), sn: () => paso(1), szm: () => { S.sz = Math.max(14, S.sz - 2); keep(); pintaSala(); }, szp: () => { S.sz = Math.min(56, S.sz + 2); keep(); pintaSala(); }, qrX: () => { $('qr').hidden = !$('qr').hidden; $('qrX').textContent = $('qr').hidden ? 'Mostrar código' : 'Ocultar código'; },
  cxGo: () => { const v = $('cx').value.trim(), m = /[?&]cx=([\w:-]+)/.exec(v), id = m ? m[1] : v; if (id && !/^[\w:-]{8,80}$/.test(id)) return aviso('Pega el identificador o el código que entrega Google.'); const cambia = window.google && id !== cx(); S.cx = id ? (id === CX ? '' : id) : 'no'; $('cx').value = id; keep(); aviso(id ? 'Buscador de Google activado. Pruébalo en Canciones.' : 'Buscador de Google desactivado.'); if (cambia) setTimeout(() => location.reload(), 900); },
  nuE: abreEntrar, nuB: () => N.dentro && nuEst !== 'vence' ? go('equipos') : abreEntrar(), nuA: saleTodos, nuS: () => { N.fuerza = true; N.sincroniza(); }, nuX: () => { N.sale(); pintaNube('vence'); aviso('Saliste. Tus canciones siguen en este equipo.'); }, nuZ: saleBorra,
  syNew: syHost, syGo: syJoin, bkOut: respaldo, cmA: comparteApp, cmC: comparteCanciones, buGo: () => { const u = $('bu').value.trim(); if (u && !/^https:\/\/[^\s]+$/.test(u)) return aviso('La dirección debe empezar por https://'); S.bus = u; S.clave = $('bc').value; hallado.clear(); keep(); aviso(u ? 'Buscador guardado.' : 'Buscador desactivado.'); }
};
for (const i in ON) $(i).onclick = ON[i];
$('bm').onclick = $('ayBm').onclick = e => { e.preventDefault(); aviso(LOCAL ? 'Este botón funciona cuando la app está publicada.' : 'Arrástralo a la barra de marcadores.'); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset;
  if (!d) return;
  if (b.id === 'busca') { $('find').focus(); buscar(); }
  if (d.open) { S.cur = d.open; keep(); go('tocar'); }
  if (d.renueva) renueva(d.renueva);
  if (d.ord) { S.ord = d.ord; keep(); list(); } if (d.rec) { $('find').value = d.rec; list(); menu(); buscar(); }
  if (d.casa) inicio(); if (d.ay) ayTab(d.ay); if (d.paso) ayPaso(+d.paso); if (d.eq) { ayE = d.eq; ayPaso(Math.min(ayN, 2)); } if (d.ver) muestra('tocar', d.ver);
  if (d.borra) { borraCancion(d.borra); list(); } if (d.olvida) { S.rec = []; keep(); list(); }
  if (d.saca) tocaSet(r => r.ids = r.ids.filter(x => x !== d.saca));
  if (d.set) tocaSet(r => r.ids = r.ids.includes(d.set) ? r.ids.filter(x => x !== d.set) : [...r.ids, d.set]);
  for (const [k, q] of [['upp', -1], ['dwn', 1]]) if (d[k]) tocaSet(r => { const i = +d[k]; [r.ids[i], r.ids[i + q]] = [r.ids[i + q], r.ids[i]]; });
  if (d.tono) tono(+d.tono); if (d.p) pane(d.p); if (d.fondo || d.tinte) { if (d.fondo) S.fondo = d.fondo; else S.tinte = d.tinte; keep(); viste(); } if (d.tn) ref(+d.tn); if (d.dia) digitacion(d.dia); if (d.cierra) $(d.cierra).close();
  if (d.j) { const x = $('sheet').querySelector(`[data-i="${d.j}"]`), p = $('paper'); trae(p, x); }
});
// En vivo, tocar un acorde muestra su digitación. Si la letra iba bajando, espera y sigue al cerrar el cuadro.
$('lp').addEventListener('click', e => {
  const b = e.target.closest('b[data-c]'), s = song(lids[li]); if (!b || !s) return;
  if (rolls.lp) { rueda('lp', 'lroll', false); $('dig').addEventListener('close', () => { if (!$('live').hidden && !rolls.lp) rueda('lp', 'lroll', true); }, { once: true }); }
  digitacion(M.chord(b.dataset.c, M.vis(s), s.key, 'en'));
});
$('sh').addEventListener('click', e => { const b = e.target.closest('b[data-c]'), s = sala?.song; if (b && s) return digitacion(M.chord(b.dataset.c, (s.n || 0) - (sala.capo || 0) + (s.af || 0), s.key, 'en')); const x = e.target.closest('.sec'); if (x && sala?.host) { sala.i = +x.dataset.i; difunde(true); } });
$('find').oninput = () => { pide++; list(); menu(); };
$('find').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); buscar(); } };
$('v-canciones').addEventListener('keydown', e => {
  if (e.key === 'Escape') { cierraMenu(); return; }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || e.target.closest('select')) return;
  const l = [$('find'), ...document.querySelectorAll('#list .open,#menu .op,#menu summary,#menu .goo a.gs-title')].filter(x => x.offsetParent); if (!l.includes(document.activeElement)) return; e.preventDefault(); l[(l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus();
});
// Al abrir un resultado, la app queda lista en Agregar con el título, el autor y el enlace.
$('menu').addEventListener('click', e => { const g = e.target.closest('.goo a.gs-title'), a = g || e.target.closest('a[data-web]'); if (!a) return; const w = g ? a.textContent : a.dataset.web, enlace = g ? a.dataset.ctorig || a.href : a.href, [t, u] = w ? M.tituloWeb(w) : [$('find').value.trim(), '']; setTimeout(() => { nueva(t, u, '', w ? enlace : null); go('agregar'); aviso('Copia la canción en esa página, vuelve aquí y toca Pegar.'); }, 150); }); $('setSel').onchange = e => { S.set = e.target.value; keep(); list(); };
$('ax').addEventListener('paste', e => { const c = e.clipboardData; if (c && (pegaHtml(c.getData('text/plain')) || (!$('ax').value.trim() && pegaHtml(c.getData('text/html'))))) e.preventDefault(); });
$('at').oninput = $('aa').oninput = prev; $('ax').oninput = () => { manual = false; prev(); }; $('akey').onchange = () => { manual = true; prev(); };
$('files').onchange = async e => { const f = [...e.target.files]; if (!f.length) return; let n = 0; for (const x of f) { const r = M.parse(await x.text()); if (r.x) { S.cur = crea(r, r.meta.t || x.name.replace(/\.\w+$/, ''), '', KOK(r.meta.key) ? r.meta.key : M.guess(r.x)).id; n++; } } e.target.value = ''; keep(); aviso(`${n} ${n === 1 ? 'canción agregada' : 'canciones agregadas'}.`); go('canciones'); };
$('ccap').onchange = e => fijaCejilla(+e.target.value);
const num = (i, k) => $(i).onchange = e => upd({ [k]: +e.target.value }); num('capo', 'capo'); for (const [i, k] of [['slo', 'lo'], ['shi', 'hi']]) $(i).onchange = e => upd({ [k]: +e.target.value, rg: 1 });
$('bpm').oninput = e => { song().bpm = +e.target.value; pintaTempo(); }; $('bpm').onchange = e => ponBpm(+e.target.value);
$('cp').onchange = e => { upd({ cp: +e.target.value, pa: undefined }); E.beat = 0; }; $('pac').onchange = e => upd({ pa: +e.target.value }); $('cta').onchange = e => { S.cuenta = e.target.checked; keep(); };
$('mem').oninput = e => { const s = song(); s.mem = e.target.value; s.u = ahora(); keep(); };
for (const i of ['vlo', 'vhi']) $(i).onchange = e => { S[i] = +e.target.value; keep(); play(); };
for (const i of ['ls', 'cs']) $(i).oninput = e => { S[i] = +e.target.value; maqueta('paper'); keep(); };
for (const i of ['nota', 'ver']) $(i).onchange = e => { S[i] = e.target.value; keep(); play(); };
$('loop').onchange = () => { seq = null; E.beat = 0; };
$('file').onchange = async e => { const f = e.target.files[0], id = song().id; if (!f) return; try { await D.guardar('audio', id, { name: f.name, blob: f }); audioDe(id, true); } catch { $('fname').textContent = 'No hay espacio para guardar ese archivo.'; } };
$('ppos').oninput = () => arr = true; $('ppos').onchange = e => { arr = false; if (P.dur) P.seek(e.target.value / 1000 * P.dur); }; $('rate').oninput = $('sem').oninput = audU;
$('ytB').onclick = () => { try { localStorage.setItem('mis-acordes-video', song().id); } catch { } };
$('yt').onchange = e => {
  const v = e.target.value.trim(), id = M.ytId(v) || M.ytEn(v), s = song();
  $('ytM').textContent = v && !id ? 'Ahí no encontré un video de YouTube.' : '';
  if (!id) return;
  if (id !== s.yt) Y.nuevo = s.id + id;
  s.yt = id; $('yt').blur(); upd({}); video(true); panel();
};
$('yt').addEventListener('paste', () => setTimeout(() => $('yt').onchange({ target: $('yt') }), 0));
$('paf').onchange = e => { if (e.target.name === 'af') afina(+e.target.value); else { S.afm = e.target.value; keep(); } };
$('pco').onchange = e => { S.col.m = e.target.value; keep(); if (S.col.m === 'full') { panel(); plena(true); } else { $('paper').scrollLeft = 0; maqueta('paper'); } };
$('pim').onchange = () => { S.imp = { z: +$('iz').value, c: +$('ic').value, d: $('id').checked }; keep(); };
for (const i of ['dr', 'dt', 'db']) $(i).onchange = digCambia;
$('sheet').addEventListener('click', e => { if (corr) { const x = e.target.closest('[data-r]'); if (x) abreLinea(+x.dataset.r); return; } const b = e.target.closest('b[data-c]'), s = song(); if (b) digitacion(M.chord(b.dataset.c, M.vis(s), s.key, 'en')); });
$('sv').onchange = e => { S.sver = e.target.value; keep(); pintaSala(); }; $('sk').onchange = e => { sala.capo = +e.target.value; pintaSala(); }; $('ss').onchange = e => { sala.id = e.target.value; sala.i = 0; difunde(); };
$('bkIn').onchange = $('cmI').onchange = async e => { const f = e.target.files[0]; if (!f) return; let r = false; try { r = recibe(JSON.parse(await f.text())); } catch { } e.target.value = ''; aviso(r || 'Ese archivo no es de Mis Acordes. No se cambió nada.'); equipos(); };
addEventListener('beforeunload', e => { if (sala?.host) e.preventDefault(); });

// ---------- Arranque ----------
const LOCAL = location.protocol === 'file:';
(async () => {
viste();
for (let i = 0; i < 2 && !leido; i++) try { await carga(); } catch { }
if (!leido) aviso('Este navegador no deja leer tus canciones guardadas. Revisa que no estés en una pestaña privada y vuelve a intentar.', 'Reintentar', () => location.reload());
sano(); pane('acordes'); nueva(); ponBoton(); route(); pintaNube(); cara();
navigator.storage?.persist?.().catch(() => { });
if (!LOCAL && navigator.serviceWorker) { navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r?.update().catch(() => { }); })).catch(() => { }); const antes = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (antes) aviso('Hay una versión nueva.', 'Actualizar', () => location.reload()); if (!$('v-equipos').hidden) equipos(); }); }
viste(); document.documentElement.dataset.listo = '1';
N.sincroniza(); addEventListener('online', () => N.sincroniza()); addEventListener('offline', () => N.dentro && pintaNube('sin'));
document.addEventListener('visibilitychange', () => N.sincroniza()); setInterval(() => { if (document.visibilityState === 'visible') N.sincroniza(); }, 120000);
})();
