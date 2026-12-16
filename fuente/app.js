import * as M from './musica.js';
import { ctx, ref, Motor, Afinador, Pista } from './audio.js';
import * as D from './datos.js';
import { codigo, normaliza, Anfitrion, Invitado } from './conexion.js';
import qrcode from './vendor/qrcode.js';

const $ = i => document.getElementById(i), { esc } = M;
const nid = () => codigo(10).toLowerCase(), ahora = () => Date.now();
const MUESTRA = { id: 'muestra', t: 'Carretera de abril', a: 'Canción de muestra', key: 'G', bpm: 92, lo: 50, hi: 66, u: 1, x: '#Intro\n[G] [D] [Em] [C]\n#Verso\n[G]Salgo temprano con [D]niebla en el cristal\n[Em]llevo tu nombre en la [C]maleta de metal\n[G]Cruza la tarde un [D]río sin volver\n[Em]y yo lo sigo hasta [C]verlo ama[D]necer\n#Coro\n[C]Carretera de a[D]bril, llévame [G]lejos\n[C]que la lluvia me en[D]señe a can[G]tar [G7]\n[C]Si me pierdo en la [D]curva del [Em]tiempo\n[Am]tu voz me sabrá encon[D]trar' };
let S = { songs: [MUESTRA], sets: [{ id: 'principal', name: 'Mi repertorio', ids: ['muestra'], u: 1 }], del: {}, cur: 'muestra', set: 'principal', ls: 20, cs: 18, nota: 'en', ver: '', vlo: 45, vhi: 64, spd: 22, live: 28, sz: 22, sver: '', name: '', bus: '', clave: '', cx: '', bk: 0 };

let avT;
const aviso = t => { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(avT); avT = setTimeout(() => $('aviso').hidden = true, 4500); };
let fila = Promise.resolve(), mal = false;
function keep() {
  const c = structuredClone(S);
  fila = fila.then(() => D.guardar('kv', 'estado', c)).then(() => { mal = false; }, () => { if (!mal) aviso('No se pudo guardar en este equipo. Haz un respaldo antes de cerrar.'); mal = true; });
}
const song = (id = S.cur) => S.songs.find(s => s.id === id) || S.songs[0];
const set = () => S.sets.find(s => s.id === S.set) || S.sets[0];
// Siempre queda al menos un repertorio y la canción actual existe.
function sano() {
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
function list() {
  const q = $('find').value.trim().toLowerCase(), k = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), R = set();
  const r = S.songs.filter(s => k(s.t + ' ' + s.a).includes(k(q))).sort((a, b) => a.t.localeCompare(b.t, 'es'));
  $('list').innerHTML = r.map(s => { const e = R.ids.includes(s.id); return `<div class="song"><b>${esc(M.keyName(M.shiftKey(s.key, s.n || 0), modoK()))}</b><button class="open" data-open="${esc(s.id)}">${esc(s.t)}<small>${esc(s.a)}</small></button><button data-set="${esc(s.id)}" class="${e ? 'on' : ''}" aria-pressed="${e}">${e ? 'En repertorio' : 'Añadir'}</button></div>`; }).join('') || `<p>${q ? 'No está en tu biblioteca.' : 'Tu biblioteca está vacía. Agrega tu primera canción.'}</p>`;
  opts($('setSel'), S.sets.map(s => [s.id, s.name]), R.id);
  $('set').innerHTML = R.ids.map((id, i) => `<li><button class="open" data-open="${esc(id)}">${esc(song(id)?.t)}</button><button data-upp="${i}" aria-label="Subir ${esc(song(id)?.t)}" ${i ? '' : 'disabled'}>↑</button><button data-dwn="${i}" aria-label="Bajar ${esc(song(id)?.t)}" ${i < R.ids.length - 1 ? '' : 'disabled'}>↓</button></li>`).join('') || '<li class="note">Añade canciones desde la lista.</li>';
  $('goLive').disabled = !R.ids.length;
}

// ---------- Menú de búsqueda por sitio ----------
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
    window.google.search.cse.element.render({ div: c, tag: 'searchresults-only', gname: n, attributes: { as_sitesearch: d.dataset.dom, linkTarget: '_blank', enableHistory: false, overlayResults: false, enableOrderBy: false, resultSetSize: 5 } });
    window.google.search.cse.element.getElement(n).execute(q + ' acordes');
  } catch { delete d.dataset.ya; c.textContent = 'Google no respondió. Revisa internet o el identificador, o baja los Shields de Brave solo para esta app.'; }
}
const hallado = new Map();
let pide = 0;
const cierraMenu = () => { $('menu').hidden = true; $('find').setAttribute('aria-expanded', 'false'); };
function menu(msg = '') {
  const q = $('find').value.trim(), k = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!q) return cierraMenu();
  const mias = S.songs.filter(s => k(s.t + ' ' + s.a).includes(k(q))).slice(0, 5), h = hallado.get(k(q)), g = (n, x) => `<section><h3>${esc(n)}</h3>${x}</section>`;
  let o = mias.length ? g('Tu biblioteca', mias.map(s => `<button class="op" data-open="${esc(s.id)}">${esc(s.t)}<small>${esc(s.a)}</small></button>`).join('')) : '';
  if (cx()) {
    $('menu').innerHTML = o + M.SITIOS.map(([n, d]) => `<details data-dom="${esc(d)}"><summary>${esc(n)}</summary><div class="goo"></div></details>`).join('') + '<p class="note">Resultados de <a href="https://www.google.com/" target="_blank" rel="noopener noreferrer">Google</a>. Puede incluir anuncios.</p>';
    $('menu').querySelectorAll('details').forEach(x => x.ontoggle = () => abrePagina(x)); $('menu').hidden = false; $('find').setAttribute('aria-expanded', 'true'); return;
  }
  if (S.bus && !h && !msg) o += `<button class="op fuerte" id="busca">Buscar "${esc(q)}" en las páginas de acordes</button>`;
  if (msg) o += `<p class="note" role="status">${esc(msg)}</p>`;
  if (h) o += M.porSitio(h).map(([n, l]) => g(`${n} (${l.length})`, l.map(x => `<a class="op" data-web="${esc(x.titulo)}" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(M.tituloWeb(x.titulo).join(', '))}<small>${esc(new URL(x.url).hostname.replace(/^www\./, '') + new URL(x.url).pathname)}</small></a>`).join(''))).join('') || '<p class="note">Sin resultados en las páginas de acordes. Prueba con título y autor.</p>';
  else o += g(S.bus ? 'Abrir la búsqueda en otra pestaña' : 'Buscar en cada página', M.SITIOS.map(([n, d]) => `<a class="op" data-web="" href="https://search.brave.com/search?q=${encodeURIComponent(q + ' acordes site:' + d)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join('') + (S.bus ? '' : '<p class="note">Para ver aquí las canciones de cada página, activa el buscador de Google en Equipos.</p>'));
  $('menu').innerHTML = o; $('menu').hidden = false; $('find').setAttribute('aria-expanded', 'true');
}
async function buscar() {
  const q = $('find').value.trim(), id = ++pide, k = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!q) return;
  if (cx()) { if ($('menu').hidden) menu(); [...$('menu').querySelectorAll('details')].slice(0, 2).forEach(x => x.open = true); return; }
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
const forma = {};
function play() {
  const s = song();
  if (!s) { location.hash = 'agregar'; return; }
  const n = s.n || 0, k = M.shiftKey(s.key, n), z = M.secs(s.x), nm = x => M.keyName(x, modoK());
  $('ti').textContent = s.t; $('au').textContent = s.a + (s.capo ? `${s.a ? ', ' : ''}cejilla ${s.capo}, posiciones de ${nm(M.shiftKey(s.key, n - s.capo))}` : '');
  $('ky').textContent = nm(k);
  $('sheet').innerHTML = M.sheet(s, { modo: S.nota }); $('sheet').className = S.ver;
  $('paper').style.cssText = `--ls:${S.ls}px;--cs:${S.cs}px`;
  $('jump').innerHTML = z.map((a, i) => `<button data-j="${i}">${esc(a.n)}</button>`).join(''); $('jump').hidden = z.length < 2;
  const b = M.bestCapo(s);
  opts($('capo'), CAPOS, s.capo || 0);
  $('capoTip').textContent = b === (s.capo || 0) ? 'Ya usas las posiciones más fáciles.' : b ? `Con cejilla en el traste ${b} tocas con posiciones de ${nm(M.shiftKey(s.key, n - b))}.` : 'Sin cejilla quedan las posiciones más fáciles.';
  $('capoGo').disabled = b === (s.capo || 0); $('orig').disabled = !n;
  opts($('vlo'), NOTAS, S.vlo); opts($('vhi'), NOTAS, S.vhi); opts($('slo'), NOTAS, s.lo); opts($('shi'), NOTAS, s.hi);
  const v = M.voice(s, S.vlo, S.vhi);
  $('vTip').textContent = !s.rg ? 'Marca la nota más grave y la más aguda de la canción para calcular tu tono. Si no las sabes, usa Transportar.' : v == null ? 'La canción abarca más notas que tu voz. Revisa las notas marcadas.' : v === n ? 'Este tono queda dentro de tu voz.' : `Te queda mejor en ${nm(M.shiftKey(s.key, v))}: la nota más aguda sería ${M.midiName(s.hi + v)}.`;
  $('vGo').disabled = !s.rg || v == null || v === n;
  const vis = n - (s.capo || 0), kv = M.shiftKey(s.key, vis);
  $('dia').innerHTML = [...new Set(M.chordsOf(s.x).map(c => M.chord(c, vis, s.key, 'en')))].map(c => M.dia(c, S.nota === 'es' ? M.chord(c, 0, kv, 'es') : c, forma[c] || 0)).join('');
  $('ls').value = S.ls; $('cs').value = S.cs; $('nota').value = S.nota; $('ver').value = S.ver; pintaVel(); pintaTrans();
  if (document.activeElement !== $('mem')) $('mem').value = s.mem || '';
  $('bpm').value = s.bpm; $('bpmT').textContent = s.bpm + ' pulsos por minuto';
  const lv = $('loop').value; opts($('loop'), [['', 'Toda la canción'], ...z.map((a, i) => [i, a.n])], ''); if (lv !== '' && z[lv]) $('loop').value = lv;
  $('srcP').hidden = !s.src; if (s.src) $('src').href = s.src;
  if (document.activeElement !== $('yt')) $('yt').value = s.yt ? 'https://youtu.be/' + s.yt : ''; $('ytGo').disabled = !s.yt;
  seq = null; audioDe(s.id);
}
function upd(o) { const s = song(); Object.assign(s, o); s.u = ahora(); keep(); play(); if (sala?.host && sala.id === s.id) difunde(); }

let seq = null;
const sacaSeq = () => seq ??= [...$('sheet').querySelectorAll($('loop').value === '' ? 'b[data-c]' : `[data-i="${$('loop').value}"] b[data-c]`)];
const E = new Motor(() => ({ bpm: song().bpm, n: song().n || 0, seq: sacaSeq() }), (b, el) => {
  [...$('beats').children].forEach((x, i) => x.classList.toggle('on', i === b));
  if (!el?.isConnected) return;
  $('sheet').querySelector('.now')?.classList.remove('now'); el.classList.add('now');
  const p = $('paper'), r = el.getBoundingClientRect(), q = p.getBoundingClientRect();
  if (!rolls.paper && (r.top < q.top + 20 || r.bottom > q.bottom - 90)) p.scrollTop += r.top - q.top - q.height * .3;
}, () => {
  $('bas').classList.toggle('on', E.base); $('bas').textContent = E.base ? 'Detener base' : 'Oír base'; $('met').classList.toggle('on', E.click);
  if (!E.on) document.querySelectorAll('.now,.beats .on').forEach(x => x.classList.remove('now', 'on'));
  pantalla(E.on || !!rolls.paper || !$('live').hidden || !!sala);
});

// Desplazamiento automático para la vista normal y para En vivo.
const rolls = {};
// Velocidad de 1 a 20, guardada en cada canción. Se puede cambiar mientras la letra avanza.
const enUso = () => $('live').hidden ? song() : song(lids[li]);
const vel = () => enUso()?.vel || Math.max(1, Math.min(20, Math.round(S.spd / 4)));
function pintaVel() { for (const i of ['vt', 'lvt']) $(i).textContent = vel(); $('spd').value = vel(); $('spdT').textContent = vel(); }
function ponVel(v) { const s = enUso(); s.vel = Math.max(1, Math.min(20, v)); s.u = ahora(); S.spd = s.vel * 4; keep(); pintaVel(); }

// Transportar: cada opción muestra el tono al que llega.
const PASOS = [[-2, '1 tono abajo'], [-1, '½ tono abajo'], [0, 'Original'], [1, '½ tono arriba'], [2, '1 tono arriba']];
function pintaTrans() {
  if ($('trans').hidden) return;
  const s = song(), n = s.n || 0, nm = k => M.keyName(M.shiftKey(s.key, k), modoK()), v = s.rg ? M.voice(s, S.vlo, S.vhi) : null, b = M.bestCapo(s);
  $('tpasos').innerHTML = PASOS.map(([d, t]) => `<button data-tono="${d}" ${d || n ? '' : 'disabled'}>${t}<strong>${esc(nm(d ? n + d : 0))}</strong></button>`).join('');
  $('tvoz').hidden = v == null || v === n; if (v != null) $('tvoz').textContent = 'Llevar a mi voz: ' + nm(v);
  $('tinfo').textContent = n ? `Estás ${Math.abs(n) / 2 === .5 ? 'medio tono' : String(Math.abs(n) / 2).replace('.', ',') + (Math.abs(n) === 2 ? ' tono' : ' tonos')} ${n < 0 ? 'abajo' : 'arriba'} del original.` : 'Estás en el tono original.';
  $('tcapo').hidden = b === (s.capo || 0); $('tcapo').textContent = b ? `Acordes fáciles: cejilla ${b}, posiciones de ${nm(n - b)}` : 'Acordes fáciles: quitar la cejilla';
}
const tono = d => { const s = enUso(); s.n = d ? ((s.n || 0) + d) % 12 : 0; s.u = ahora(); keep(); if ($('live').hidden) play(); else vivo(); if (sala?.host && sala.id === s.id) difunde(); };

function rueda(id, btn, v) {
  cancelAnimationFrame(rolls[id]); rolls[id] = 0;
  $(btn).classList.toggle('on', v); $(btn).textContent = v ? 'Detener' : 'Desplazar';
  if (v) {
    const p = $(id); let y = p.scrollTop, l = performance.now();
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
$('tune').innerHTML = CUERDAS.map(a => `<button data-tn="${a[0]}">${a[1]}</button>`).join('');
const AF = new Afinador(r => {
  if (!r) { $('acen').textContent = 'Escuchando'; return; }
  const ok = Math.abs(r.cents) <= 5, c = CUERDAS.find(x => x[0] === r.midi);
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
function video(v) {
  const s = song();
  $('video').hidden = !v; $('video').innerHTML = v && s?.yt ? `<iframe title="Video de YouTube" src="https://www.youtube-nocookie.com/embed/${esc(s.yt)}?playsinline=1" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><button id="vidX">Cerrar</button>` : '';
}
function halt() { if (E.base) E.set('base', false); if (E.click) E.set('click', false); if (rolls.paper) rueda('paper', 'scr', false); if (P.playing) P.stop(); }

// ---------- Agregar ----------
let ed = null, origen = null, meta = {}, manual = false;
opts($('akey'), M.KEYS.map(k => [k, k + ' (' + M.keyName(k, 'es') + ')']), 'C');
function prev() {
  const r = M.parse($('ax').value), c = [...new Set(M.chordsOf(r.x))]; meta = r.meta;
  const g = ed && song(ed)?.x === r.x ? song(ed).key : meta.key && KOK(meta.key) ? meta.key : M.guess(r.x);
  if (!manual) $('akey').value = g;
  $('det').textContent = c.length ? `Detecté ${c.length} acordes y ${M.secs(r.x).length} secciones.` + (meta.capo ? ` Cejilla en el traste ${meta.capo}.` : '') : 'Pega el texto con los acordes encima de la letra. Reconoce C, D, E y también Do, Re, Mi.';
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
  return { x: (k ? `{key: ${k}}\n` : '') + x.replace(/^\s*\n/, ''), t: ti && ti[0] + ti.slice(1).toLowerCase(), a: u ? bonito(u[1]) : '' };
}
// Devuelve true si el contenido traía una canción en HTML.
function pegaHtml(h) {
  const r = h && /<pre[\s>]/i.test(h) ? deHtml(h) : null;
  if (!r) return false;
  $('ax').value = r.x; $('at').value ||= r.t; $('aa').value ||= r.a; manual = false; prev(); return true;
}
function nueva(t = '', a = '', x = '', src = null) { ed = null; origen = src; manual = false; $('addT').textContent = 'Pega una canción'; $('at').value = t; $('aa').value = a; $('ax').value = x; prev(); }
function crea(r, t, a, key, src) {
  const s = { id: nid(), t: t || r.meta.t || 'Sin título', a: a || r.meta.a || '', x: r.x, key, bpm: r.meta.bpm || 90, lo: 50, hi: 64, n: 0, capo: 0, u: ahora() };
  // Si la página indica cejilla, los acordes escritos son posiciones: se guardan en el tono real y se muestran igual.
  if (r.meta.capo) { const c = r.meta.capo; s.x = s.x.replace(/\[([^\]]+)\]/g, (q, x) => M.CH.test(x) ? `[${M.chord(x, c, key, 'en')}]` : q); s.key = M.shiftKey(key, c); s.capo = c; }
  if (src) s.src = src;
  const l = M.limpia(s); S.songs.push(l); return l;
}
function guarda() {
  const r = prev(), t = $('at').value.trim(), a = $('aa').value.trim();
  if (!r.x) { $('det').textContent = 'Primero pega el texto de la canción.'; return; }
  if (ed && song(ed)?.id === ed) { Object.assign(song(ed), { t: t || 'Sin título', a, x: r.x, key: $('akey').value, u: ahora() }); S.cur = ed; }
  else S.cur = crea(r, t, a, $('akey').value, origen).id;
  keep(); nueva(); go('tocar');
}

// ---------- En vivo ----------
let li = 0, lids = [];
function vivo() {
  const s = song(lids[li]), n = s.n || 0;
  $('lt').textContent = s.t; $('lk').textContent = 'Tono ' + M.keyName(M.shiftKey(s.key, n), modoK()) + (s.capo ? ', cejilla ' + s.capo : ''); $('lmem').textContent = s.mem || ''; $('lmem').hidden = !s.mem;
  $('lp').innerHTML = M.sheet(s, { modo: S.nota }); $('lp').className = S.ver; $('lp').style.cssText = `--ls:${S.live}px;--cs:${S.live * .9}px`;
  $('ln').textContent = `${li + 1} de ${lids.length}` + (lids[li + 1] ? '. Sigue: ' + song(lids[li + 1]).t : ''); $('la').disabled = !li; $('lb').disabled = li >= lids.length - 1;
  $('lky').textContent = M.keyName(M.shiftKey(s.key, n), modoK()); pintaVel();
}
function enVivo(id) {
  halt(); video(false);
  const r = set().ids.filter(i => S.songs.some(s => s.id === i)); lids = id && !r.includes(id) ? [id] : r;
  if (!lids.length) return;
  li = Math.max(0, lids.indexOf(id)); $('live').hidden = false; vivo(); $('lp').scrollTop = 0; $('lp').focus(); pantalla(true);
  if (sala?.host) { sala.id = lids[li]; sala.i = 0; difunde(); }
}
const mueve = d => { const k = li + d; if (k < 0 || k >= lids.length) return; rueda('lp', 'lroll', false); li = k; vivo(); $('lp').scrollTop = 0; if (sala?.host) { sala.id = lids[li]; sala.i = 0; difunde(); } };
// Pedales Bluetooth: se comportan como un teclado que envía flechas o avance de página.
addEventListener('keydown', e => {
  if ($('live').hidden) return;
  const p = $('lp'), h = p.clientHeight * .8;
  if (e.key === 'Escape') $('lx').click();
  else if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); if (p.scrollTop + p.clientHeight >= p.scrollHeight - 5) mueve(1); else p.scrollTop += h; }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); if (p.scrollTop < 5) mueve(-1); else p.scrollTop -= h; }
});
const arriba = p => { const y = p.getBoundingClientRect().top + p.clientHeight * .25; let i = 0; for (const s of p.querySelectorAll('.sec')) if (s.getBoundingClientRect().top <= y) i = +s.dataset.i; return i; };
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
  if (!sala) return;
  const s = sala.song;
  $('mando').hidden = !sala.host; $('sv').value = S.sver; $('sst').textContent = sala.msg || '';
  if (!s) { $('st').textContent = 'Esperando la canción'; $('sh').innerHTML = ''; return; }
  const best = M.bestCapo(s), z = M.secs(s.x); sala.i = Math.max(0, Math.min(sala.i || 0, z.length - 1));
  $('st').textContent = s.t + ', ' + M.keyName(M.shiftKey(s.key, s.n || 0), modoK());
  opts($('sk'), CAPOS.map(([i, t]) => [i, t + (i === best ? ' (sugerida)' : '')]), sala.capo || 0);
  const f = JSON.stringify([s.id, s.x, s.key, s.n, sala.capo, S.sver, S.nota]);
  if (sala.f !== f) { sala.f = f; $('sh').innerHTML = M.sheet(s, { n: (s.n || 0) - (sala.capo || 0), modo: S.nota }); }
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
const bib = () => ({ songs: S.songs, sets: S.sets, del: S.del });
function recibe(d) {
  const b = M.limpiaBib(d);
  if (!b) return false;
  const antes = S.songs.length; Object.assign(S, M.une(bib(), b)); sano(); keep(); if (!$('v-equipos').hidden) equipos();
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
function equipos() {
  const d = S.bk ? Math.floor((ahora() - S.bk) / 864e5) : -1;
  $('bkT').textContent = `Tienes ${cuantas(S.songs.length)} en este equipo. ` + (d < 0 ? 'Aún no has guardado un respaldo.' : d ? `Último respaldo: hace ${d} ${d === 1 ? 'día' : 'días'}.` : 'Último respaldo: hoy.');
  $('doms').textContent = M.SITIOS.map(x => x[1]).join(' '); $('cx').value = cx(); $('bu').value = S.bus; $('bc').value = S.clave;
  const app = location.href.split('#')[0];
  $('bm').href = `javascript:${encodeURIComponent(`(()=>{const c=document.querySelector('pre[data-chord-content]'),k=/Ton[oa]m?:\\s*([A-G][#b]?m?)/.exec((document.querySelector('[data-chord-config]')||{}).textContent||'');const s=c?(k?'{key: '+k[1]+'}\\n':'')+c.innerText:String(getSelection()).trim()?String(getSelection()):[...document.querySelectorAll('pre')].map(p=>p.innerText).sort((a,b)=>b.length-a.length)[0]||'';if(!s.trim()){alert('Selecciona la canción y vuelve a tocar el botón.');return}open(${JSON.stringify(app)}+'#importar='+encodeURIComponent(JSON.stringify({x:s.slice(0,40000),t:document.title,w:location.href})))})()`)}`;
  const lista = !!navigator.serviceWorker?.controller;
  $('off').textContent = LOCAL ? 'Estás usando el archivo guardado en este equipo: ya funciona sin internet. Para el celular, las tabletas y el botón de importación, publica la app.' : !('serviceWorker' in navigator) ? 'Este navegador no puede guardar la app. Ábrela desde una dirección https.' : lista ? 'La app ya está guardada en este equipo y abre sin internet.' : 'Guardando la app para usarla sin internet.';
}
async function respaldo() {
  const f = new Date(), n = `mis-acordes-${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}.json`, b = new Blob([JSON.stringify({ app: 'mis-acordes', v: 1, ...bib() }, null, 1)], { type: 'application/json' });
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  S.bk = ahora(); keep(); equipos();
}

// ---------- Navegación ----------
const V = { canciones: list, tocar: play, agregar: prev, sesion: () => { $('jn').value ||= S.name; pintaSala(false); }, equipos };
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('importar=')) {
    try {
      const d = JSON.parse(decodeURIComponent(h.slice(9))), p = M.tituloWeb(String(d.t || ''));
      nueva(p[0] || '', p[1] || '', String(d.x || ''), /^https?:\/\//.test(d.w) ? d.w : null); aviso('Revisa el título y el autor antes de guardar.');
    } catch { aviso('No pude leer la canción enviada.'); }
    history.replaceState(null, '', '#agregar');
  } else if (/^unirse-[A-Z0-9]{6}$/.test(h)) { if (!sala) $('jc').value = h.slice(7); history.replaceState(null, '', '#sesion'); }
  const x = location.hash.slice(1), v = V[x] ? x : 'canciones';
  for (const k in V) $('v-' + k).hidden = k !== v;
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + v; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (v !== 'tocar') { halt(); video(false); if (AF.on) mic(); $('tools').classList.remove('open'); }
  V[v]();
}
addEventListener('hashchange', route);
const pane = p => { document.querySelectorAll('[data-pane]').forEach(x => x.hidden = x.dataset.pane !== p); document.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x.dataset.p === p)); if (p !== 'prac' && AF.on) mic(); };

let taps = [];
const ON = {
  goLive: () => enVivo(set().ids[0]), setNew: () => { const n = prompt('Nombre del repertorio')?.trim(); if (n) { const s = { id: nid(), name: n.slice(0, 80), ids: [], u: ahora() }; S.sets.push(s); S.set = s.id; keep(); list(); } },
  setRen: () => { const n = prompt('Nuevo nombre', set().name)?.trim(); if (n) tocaSet(r => r.name = n.slice(0, 80)); },
  setDel: () => { const r = set(); if (confirm(`¿Borrar el repertorio "${r.name}"? Las canciones se conservan.`)) { S.del[r.id] = ahora(); S.sets = S.sets.filter(s => s !== r); sano(); keep(); list(); } },
  dn: () => tono(-1), up: () => tono(1), ld: () => tono(-1), lu: () => tono(1), vm: () => ponVel(vel() - 1), vp: () => ponVel(vel() + 1), lvm: () => ponVel(vel() - 1), lvp: () => ponVel(vel() + 1),
  tr: () => { const v = $('trans').hidden; $('trans').hidden = !v; $('tr').classList.toggle('on', v); $('tr').setAttribute('aria-expanded', v); pintaTrans(); }, talta: () => tono(-2), tbaja: () => tono(2), tvoz: () => upd({ n: M.voice(song(), S.vlo, S.vhi) }), tcapo: () => upd({ capo: M.bestCapo(song()) }), scr: () => rueda('paper', 'scr', !rolls.paper), bas: () => { if (P.playing) P.stop(); E.set('base', !E.base); }, met: () => E.set('click', !E.click), liv: () => enVivo(song().id), toolBtn: () => $('tools').classList.add('open'), toolX: () => $('tools').classList.remove('open'),
  capoGo: () => upd({ capo: M.bestCapo(song()) }), orig: () => upd({ n: 0 }), vGo: () => upd({ n: M.voice(song(), S.vlo, S.vhi) }), mic,
  tap: () => { const t = performance.now(); if (taps.length && t - taps.at(-1) > 2000) taps = []; taps = [...taps.slice(-7), t]; if (taps.length > 2) upd({ bpm: Math.max(40, Math.min(220, Math.round(60000 * (taps.length - 1) / (t - taps[0])))) }); },
  edit: () => { const s = song(); nueva(s.t, s.a, s.x); ed = s.id; $('addT').textContent = 'Editar canción'; go('agregar'); },
  bye: () => { const s = song(); if (!confirm(`¿Borrar "${s.t}"? También se quita de los repertorios.`)) return; S.del[s.id] = ahora(); S.songs = S.songs.filter(x => x !== s); S.sets.forEach(r => { if (r.ids.includes(s.id)) { r.ids = r.ids.filter(i => i !== s.id); r.u = ahora(); } }); D.borrar('audio', s.id).catch(() => { }); if (sala?.host && sala.id === s.id) cierra(); sano(); keep(); go('canciones'); },
  save: guarda, clr: () => nueva(), paste: async () => { try {
    let h = '', t = '';
    if (navigator.clipboard.read) for (const i of await navigator.clipboard.read()) { if (i.types.includes('text/html')) h = await (await i.getType('text/html')).text(); if (i.types.includes('text/plain')) t = await (await i.getType('text/plain')).text(); }
    else t = await navigator.clipboard.readText();
    if (!pegaHtml(t) && !pegaHtml(h)) { $('ax').value = t; manual = false; prev(); }
  } catch { $('ax').focus(); aviso('Mantén pulsado el cuadro de texto y elige Pegar.'); } },
  pplay: suena, pdel: async () => { await D.borrar('audio', song().id); audioDe(song().id, true); }, semGo: () => { $('sem').value = song().n || 0; audU(); },
  pa: () => { P.a = P.time; P.b = null; abT(); }, pb: () => { if (P.a != null && P.time > P.a + .3) P.b = P.time; abT(); }, pc: () => { P.a = P.b = null; abT(); }, ytGo: () => { video(true); $('tools').classList.remove('open'); },
  lroll: () => rueda('lp', 'lroll', !rolls.lp), la: () => mueve(-1), lb: () => mueve(1), lm: () => { S.live = Math.max(16, S.live - 2); keep(); vivo(); }, lg: () => { S.live = Math.min(64, S.live + 2); keep(); vivo(); }, lx: () => { rueda('lp', 'lroll', false); $('live').hidden = true; S.cur = lids[li]; keep(); pantalla(!!sala); route(); },
  host: dirige, join: sigue, sx: cierra, sp: () => paso(-1), sn: () => paso(1), szm: () => { S.sz = Math.max(14, S.sz - 2); keep(); pintaSala(); }, szp: () => { S.sz = Math.min(56, S.sz + 2); keep(); pintaSala(); }, qrX: () => { $('qr').hidden = !$('qr').hidden; $('qrX').textContent = $('qr').hidden ? 'Mostrar código' : 'Ocultar código'; },
  cxGo: () => { const v = $('cx').value.trim(), m = /[?&]cx=([\w:-]+)/.exec(v), id = m ? m[1] : v; if (id && !/^[\w:-]{8,80}$/.test(id)) return aviso('Pega el identificador o el código que entrega Google.'); const cambia = window.google && id !== cx(); S.cx = id ? (id === CX ? '' : id) : 'no'; $('cx').value = id; keep(); aviso(id ? 'Buscador de Google activado. Pruébalo en Canciones.' : 'Buscador de Google desactivado.'); if (cambia) setTimeout(() => location.reload(), 900); },
  syNew: syHost, syGo: syJoin, bkOut: respaldo, buGo: () => { const u = $('bu').value.trim(); if (u && !/^https:\/\/[^\s]+$/.test(u)) return aviso('La dirección debe empezar por https://'); S.bus = u; S.clave = $('bc').value; hallado.clear(); keep(); aviso(u ? 'Buscador guardado.' : 'Buscador desactivado.'); }
};
for (const i in ON) $(i).onclick = ON[i];
$('bm').onclick = e => { e.preventDefault(); aviso(LOCAL ? 'Este botón funciona cuando la app está publicada.' : 'Arrástralo a la barra de marcadores.'); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b?.dataset;
  if (!d) return;
  if (b.id === 'busca') { $('find').focus(); buscar(); } if (b.id === 'vidX') video(false);
  if (d.open) { cierraMenu(); S.cur = d.open; keep(); go('tocar'); $('paper').scrollTop = 0; }
  if (d.set) tocaSet(r => r.ids = r.ids.includes(d.set) ? r.ids.filter(x => x !== d.set) : [...r.ids, d.set]);
  for (const [k, q] of [['upp', -1], ['dwn', 1]]) if (d[k]) tocaSet(r => { const i = +d[k]; [r.ids[i], r.ids[i + q]] = [r.ids[i + q], r.ids[i]]; });
  if (d.tono) tono(+d.tono); if (d.p) pane(d.p); if (d.tn) ref(+d.tn); if (d.dia) { forma[d.dia] = (forma[d.dia] || 0) + 1; play(); }
  if (d.j) { const x = $('sheet').querySelector(`[data-i="${d.j}"]`), p = $('paper'); p.scrollTop += x.getBoundingClientRect().top - p.getBoundingClientRect().top - 12; }
});
$('sh').addEventListener('click', e => { const x = e.target.closest('.sec'); if (x && sala?.host) { sala.i = +x.dataset.i; difunde(true); } });
$('find').oninput = () => { pide++; list(); menu(); }; $('find').onfocus = () => { if ($('menu').hidden) menu(); };
$('find').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); buscar(); } };
$('busq').addEventListener('keydown', e => {
  if (e.key === 'Escape') { cierraMenu(); return; }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || $('menu').hidden) return;
  e.preventDefault(); const l = [$('find'), ...$('menu').querySelectorAll('.op,summary,.goo a.gs-title')].filter(x => x.offsetParent); l[(l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus();
});
document.addEventListener('pointerdown', e => { if (!$('busq').contains(e.target)) cierraMenu(); });
// Al abrir un resultado, la app queda lista en Agregar con el título, el autor y el enlace.
$('menu').addEventListener('click', e => { const g = e.target.closest('.goo a.gs-title'), a = g || e.target.closest('a[data-web]'); if (!a) return; const w = g ? a.textContent : a.dataset.web, enlace = g ? a.dataset.ctorig || a.href : a.href, [t, u] = w ? M.tituloWeb(w) : [$('find').value.trim(), '']; setTimeout(() => { cierraMenu(); nueva(t, u, '', w ? enlace : null); go('agregar'); aviso('Copia la canción en esa página, vuelve aquí y toca Pegar.'); }, 150); }); $('setSel').onchange = e => { S.set = e.target.value; keep(); list(); };
$('ax').addEventListener('paste', e => { const c = e.clipboardData; if (c && (pegaHtml(c.getData('text/plain')) || (!$('ax').value.trim() && pegaHtml(c.getData('text/html'))))) e.preventDefault(); });
$('ax').oninput = () => { manual = false; prev(); }; $('akey').onchange = () => { manual = true; prev(); };
$('files').onchange = async e => { const f = [...e.target.files]; if (!f.length) return; let n = 0; for (const x of f) { const r = M.parse(await x.text()); if (r.x) { S.cur = crea(r, r.meta.t || x.name.replace(/\.\w+$/, ''), '', KOK(r.meta.key) ? r.meta.key : M.guess(r.x)).id; n++; } } e.target.value = ''; keep(); aviso(`${n} ${n === 1 ? 'canción agregada' : 'canciones agregadas'}.`); go('canciones'); };
const num = (i, k) => $(i).onchange = e => upd({ [k]: +e.target.value }); num('capo', 'capo'); for (const [i, k] of [['slo', 'lo'], ['shi', 'hi']]) $(i).onchange = e => upd({ [k]: +e.target.value, rg: 1 });
$('bpm').oninput = e => { song().bpm = +e.target.value; $('bpmT').textContent = e.target.value + ' pulsos por minuto'; }; $('bpm').onchange = e => upd({ bpm: +e.target.value });
$('mem').oninput = e => { const s = song(); s.mem = e.target.value; s.u = ahora(); keep(); };
for (const i of ['vlo', 'vhi']) $(i).onchange = e => { S[i] = +e.target.value; keep(); play(); };
for (const i of ['ls', 'cs']) $(i).oninput = e => { S[i] = +e.target.value; $('paper').style.setProperty('--' + i, S[i] + 'px'); keep(); };
for (const i of ['nota', 'ver']) $(i).onchange = e => { S[i] = e.target.value; keep(); play(); };
$('spd').oninput = e => ponVel(+e.target.value); $('loop').onchange = () => { seq = null; E.beat = 0; };
$('file').onchange = async e => { const f = e.target.files[0], id = song().id; if (!f) return; try { await D.guardar('audio', id, { name: f.name, blob: f }); audioDe(id, true); } catch { $('fname').textContent = 'No hay espacio para guardar ese archivo.'; } };
$('ppos').oninput = () => arr = true; $('ppos').onchange = e => { arr = false; if (P.dur) P.seek(e.target.value / 1000 * P.dur); }; $('rate').oninput = $('sem').oninput = audU;
$('yt').onchange = e => { const v = e.target.value.trim(), id = M.ytId(v); $('ytM').textContent = v && !id ? 'Ese enlace no es de un video de YouTube.' : ''; if (!v || id) { const s = song(); if (id) s.yt = id; else delete s.yt; $('yt').blur(); upd({}); video(false); } };
$('sv').onchange = e => { S.sver = e.target.value; keep(); pintaSala(); }; $('sk').onchange = e => { sala.capo = +e.target.value; pintaSala(); }; $('ss').onchange = e => { sala.id = e.target.value; sala.i = 0; difunde(); };
$('bkIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; let r = false; try { r = recibe(JSON.parse(await f.text())); } catch { } e.target.value = ''; aviso(r || 'Ese archivo no es un respaldo de Mis Acordes. No se cambió nada.'); equipos(); };
addEventListener('beforeunload', e => { if (sala?.host) e.preventDefault(); });

// ---------- Arranque ----------
const LOCAL = location.protocol === 'file:';
(async () => {
try {
  const o = await D.leer('kv', 'estado');
  if (o) { const b = M.limpiaBib(o); S = { ...S, ...o, ...(b || {}) }; }
} catch { aviso('Este navegador no permite guardar. Revisa que no estés en una ventana privada.'); }
sano(); pane('tono'); nueva(); route();
navigator.storage?.persist?.().catch(() => { });
if (!LOCAL && 'serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(() => { }); const antes = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (antes) aviso('Hay una versión nueva. Cierra la app y vuelve a abrirla.'); if (!$('v-equipos').hidden) equipos(); }); }
document.documentElement.dataset.listo = '1';
})();
