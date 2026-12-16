// Lógica musical pura: sin acceso a la página, para poder probarla aparte.
export const mod = n => ((n % 12) + 12) % 12;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const ES = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const EN = { do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B' };
export const pc = r => mod({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[r[0]] + (r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0));
export const CH = /^([A-G][#b]?)((?:maj|min|dim|aug|sus|add|m|M|\+|°|º|-|\d|\(|\)|[#b]\d)*)(?:\/([A-G][#b]?))?$/;
const LATINO = /^(Do|Re|Mi|Fa|Sol|La|Si|DO|RE|MI|FA|SOL|LA|SI)(?=$|[#bmM\d°º+(-]|maj|sus|add|dim|aug)/;
export const esMenor = q => /^m(?!aj)/.test(q);

// Devuelve el acorde en cifrado inglés, o null si el texto no es un acorde.
export function norm(t) {
  let x = t.replace(/♯/g, '#').replace(/♭/g, 'b');
  if (!CH.test(x)) x = x.split('/').map(p => p.replace(LATINO, m => EN[m.toLowerCase()])).join('/');
  const m = CH.exec(x);
  if (!m) return null;
  const q = m[2].replace(/^-/, 'm').replace(/^min/, 'm').replace(/^M(?=7|9|$)/, m[2] === 'M' ? '' : 'maj').replace('º', '°');
  return m[1] + q + (m[3] ? '/' + m[3] : '');
}

export const minor = k => /m$/.test(k), root = k => k.replace(/m$/, '');
const bemol = (p, mi) => (mi ? [0, 2, 3, 5, 7, 10] : [1, 3, 5, 8, 10]).includes(p);
export const flat = k => bemol(pc(root(k)), minor(k));
export function shiftKey(k, n) { const p = mod(pc(root(k)) + n); return (bemol(p, minor(k)) ? FL : SH)[p] + (minor(k) ? 'm' : ''); }
export const es = r => ES[r[0]] + (r[1] || '');
export const keyName = (k, modo) => modo === 'es' ? es(root(k)) + (minor(k) ? 'm' : '') : k;
export const KEYS = [0, 1].flatMap(m => SH.map((_, p) => (bemol(p, m) ? FL : SH)[p] + (m ? 'm' : '')));
const RM = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
const Rm = ['I', '♭II', 'II', 'III', '♯III', 'IV', '♯IV', 'V', 'VI', '♯VI', 'VII', '♯VII'];

export function chord(c, n, k, modo) {
  const m = CH.exec(c);
  if (!m) return c;
  const nk = shiftKey(k, n), T = flat(nk) ? FL : SH, r = mod(pc(m[1]) + n), b = m[3] && mod(pc(m[3]) + n), q = m[2] || '';
  if (modo === 'deg') {
    const z = minor(k) ? Rm : RM, o = pc(root(nk)), mi = esMenor(q), d = z[mod(r - o)];
    return (mi ? d.toLowerCase() + q.slice(1) : d + q) + (m[3] ? '/' + z[mod(b - o)] : '');
  }
  const f = x => modo === 'es' ? es(T[x]) : T[x];
  return f(r) + q + (m[3] ? '/' + f(b) : '');
}

export function secs(x) {
  const o = [];
  for (const l of x.split('\n')) {
    if (l[0] === '#') o.push({ n: l.slice(1).trim() || 'Sección', l: [] });
    else if (l.trim()) { if (!o.length) o.push({ n: 'Canción', l: [] }); o.at(-1).l.push(l); }
  }
  return o;
}
export const chordsOf = x => [...x.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]).filter(c => CH.test(c));
const TAB = /^\s*[A-Ga-g]?[#b]?\s*[|:]?(?=(?:.*-){5})[-\d|hpbsrtxX/\\~^().<>=* ]+\|?\s*(?:x\d)?$/;

function line(l, f) {
  if (TAB.test(l)) return `<pre class="tab">${esc(l)}</pre>`;
  const has = /\[/.test(l), w = [];
  let cur = [], seg = null;
  const end = () => { if (cur.length) w.push(cur); cur = []; seg = null; };
  for (let i = 0; i < l.length; i++) {
    if (l[i] === '[') {
      const e = l.indexOf(']', i);
      if (e > 0) { seg = { c: l.slice(i + 1, e), t: '' }; cur.push(seg); i = e; continue; }
    }
    if (/\s/.test(l[i])) { end(); continue; }
    if (!seg) { seg = { t: '' }; cur.push(seg); }
    seg.t += l[i];
  }
  end();
  let pos = 0;
  const fl = [];
  w.forEach(a => { a.forEach(g => { g.p = pos; pos += g.t.length; if (g.c) fl.push(g); }); pos++; });
  fl.forEach((g, i) => { g.k = f(g.c); g.f = (fl[i + 1] ? fl[i + 1].p : pos) - g.p > g.k.length + 1; });
  const solo = has && w.every(a => a.every(g => !g.t));
  return `<div class="ln${solo ? ' solo' : ''}">` + w.map(a => {
    const h = a.some(g => g.c);
    return '<span class="w">' + a.map(g => `<span class="s">${h ? g.c ? `<b${g.f && !solo ? ' class="f"' : ''} data-c="${esc(g.c)}"><u>${esc(g.k)}</u></b>` : '<b>&nbsp;</b>' : ''}<i>${esc(g.t) || '&nbsp;'}</i></span>`).join('') + '</span>';
  }).join(' ') + '</div>';
}
export function sheet(s, { n = (s.n || 0) - (s.capo || 0), modo = 'en' } = {}) {
  return secs(s.x).map((z, i) => `<div class="sec" data-i="${i}"><h3>${esc(z.n)}</h3>${z.l.map(l => line(l, c => chord(c, n, s.key, modo))).join('')}</div>`).join('');
}

const OPEN = { C: 'x32010', D: 'xx0232', Dm: 'xx0231', G: '320003', E: '022100', Em: '022000', A: 'x02220', Am: 'x02210', G7: '320001', C7: 'x32310', D7: 'xx0212', B7: 'x21202', E7: '020100', A7: 'x02020', Cmaj7: 'x32000', Dm7: 'xx0211', Am7: 'x02010', Em7: '022030', Dsus4: 'xx0233', Asus4: 'x02230', Esus4: '022200', Dsus2: 'xx0230', Asus2: 'x02200', Cadd9: 'x32030', Fmaj7: 'xx3210', Gmaj7: '320002', Amaj7: 'x02120', Dmaj7: 'xx0222' };
const EF = { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], 7: [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, 2, 1, 1, 0, 0], sus4: [0, 2, 2, 2, 0, 0] };
const AF = { '': [null, 0, 2, 2, 2, 0], m: [null, 0, 2, 2, 1, 0], 7: [null, 0, 2, 0, 2, 0], m7: [null, 0, 2, 0, 1, 0], maj7: [null, 0, 2, 1, 2, 0], sus4: [null, 0, 2, 2, 3, 0], sus2: [null, 0, 2, 2, 0, 0], dim: [null, 0, 1, 2, 1, null], '°': [null, 0, 1, 2, 1, null], m7b5: [null, 0, 1, 0, 1, null] };
// Formas posibles de un acorde: abierta, con raíz en sexta y con raíz en quinta.
export function shapes(c) {
  const m = CH.exec(c);
  if (!m) return [];
  const o = [], k = m[1] + m[2], r = pc(m[1]), q = m[2], e = mod(r - 4), a = mod(r - 9);
  if (OPEN[k]) o.push([...OPEN[k]].map(v => v === 'x' ? null : +v));
  const b = [];
  if (EF[q]) b.push([e, EF[q].map(v => v + e)]);
  if (AF[q]) b.push([a, AF[q].map(v => v == null ? null : v + a)]);
  b.sort((x, y) => x[0] - y[0]).forEach(x => { if (!o.some(y => y.join() === x[1].join())) o.push(x[1]); });
  return o;
}
export function dia(c, name, i = 0) {
  const all = shapes(c), p = all[i % (all.length || 1)];
  let g = '';
  if (p) {
    const mx = Math.max(...p.filter(v => v != null)), b = mx > 4 ? Math.min(...p.filter(v => v > 0)) : 1;
    for (let i = 0; i < 6; i++) g += `<path d="M${18 + i * 12} 16V76"/>`;
    for (let i = 0; i < 5; i++) g += `<path d="M18 ${16 + i * 15}H78" stroke-width="${i || b > 1 ? 1 : 4}"/>`;
    p.forEach((v, i) => { const x = 18 + i * 12; g += v == null ? `<text x="${x}" y="11">×</text>` : v === 0 ? `<circle cx="${x}" cy="8" r="3" fill="none"/>` : `<circle cx="${x}" cy="${16 + (v - b + .5) * 15}" r="5" class="dedo"/>`; });
    if (b > 1) g += `<text x="7" y="28">${b}</text>`;
    g = `<svg viewBox="0 0 90 82" stroke="currentColor" aria-hidden="true">${g}</svg>`;
  } else g = '<span class="note">Sin diagrama</span>';
  return `<button class="dia" data-dia="${esc(c)}" aria-label="${esc(name)}, otra posición">${g}<strong>${esc(name)}</strong></button>`;
}
const FACIL = { C: 1, D: 1, G: 1, E: 1, Em: 1, A: 1, Am: 1, Dm: .9, E7: 1, A7: 1, D7: 1, G7: .8, C7: .7, B7: .6, Am7: 1, Em7: 1, Dm7: .8, Cmaj7: 1, Cadd9: 1, Fmaj7: .8, Dsus4: 1, Asus4: 1, Dsus2: 1, Asus2: 1 };
export function bestCapo(s) {
  const c = chordsOf(s.x);
  let b = { c: 0, v: -1 };
  for (let i = 0; i < 8; i++) {
    const v = c.reduce((a, x) => a + (FACIL[chord(x, (s.n || 0) - i, s.key, 'en').split('/')[0]] || 0), 0) / (c.length || 1) - i * .015;
    if (v > b.v + 1e-9) b = { c: i, v };
  }
  return b.c;
}
export const midiName = m => es(SH[m % 12]) + ' ' + (Math.floor(m / 12) - 1);
export function voice(s, lo, hi) {
  let b = null;
  for (let n = -11; n <= 11; n++) if (s.lo + n >= lo && s.hi + n <= hi && (b == null || Math.abs(n) < Math.abs(b))) b = n;
  return b;
}
export function notes(c, n = 0) {
  const m = CH.exec(c);
  if (!m) return null;
  const q = m[2], r = mod(pc(m[1]) + n), dis = /dim|°|b5/.test(q), th = /sus4/.test(q) ? 5 : /sus2/.test(q) ? 2 : esMenor(q) || /dim|°/.test(q) ? 3 : 4;
  const a = [0, th, dis ? 6 : /aug|\+/.test(q) ? 8 : 7, /maj7/.test(q) ? 11 : /7/.test(q) ? 10 : 12, 12 + th];
  return { bass: 36 + (m[3] ? mod(pc(m[3]) + n) : r), notes: a.map(x => 48 + r + x) };
}

// ---------- Importador ----------
function tokens(l) {
  const o = [];
  for (const m of l.matchAll(/\S+/g)) {
    const lead = /^[|:.,(*]+/.exec(m[0])?.[0].length || 0, raw = m[0].slice(lead).replace(/[|:.,*]+$/, '');
    if (!raw || /^[-–—|/%]+$/.test(raw) || /^\(?x\d+\)?$/i.test(raw) || /^\d+x\)?$/i.test(raw) || /^N\.?C\.?$/i.test(raw)) continue;
    let p = m.index + lead, t = raw;
    if (!norm(t) && /\)$/.test(t)) t = t.slice(0, -1);
    if (!norm(t) && /[-–|]/.test(t)) { for (const y of t.split(/([-–|])/)) { if (y && !/^[-–|]$/.test(y)) o.push([p, norm(y), y]); p += y.length; } continue; }
    o.push([p, norm(t), t]);
  }
  return o;
}
function soloAcordes(l) {
  const t = tokens(l);
  if (!t.length || t.some(x => !x[1])) return null;
  if (t.length > 2 && t.every(x => /^(la|si|do|re|mi|fa|sol)$/i.test(x[2]) && x[2].toLowerCase() === t[0][2].toLowerCase())) return null;
  return t;
}
const PARTE = /^\s*(intro(?:ducci[oó]n)?|versos?|estrofa|coro|estribillo|puente|final|solo|interludio|outro|pre-?coro|verse|chorus|pre-?chorus|bridge|refr[aã]o|pr[eé]-?refr[aã]o|(?:primeira|segunda|terceira|quarta) parte|ponte)\b\s*(?:\d+|[IVX]+|[A-D])?\s*(?:\(.{1,12}\)|x\s?\d)?\s*:?\s*$/i;
const PARTE_AC = /^\s*(intro|coro|estribillo|verso|puente|solo|final|outro|interludio|chorus|verse|bridge)\s*\d?\s*:?\s+(.+)$/i;
export function parse(x) {
  const L = String(x).replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/\r/g, '').replace(/ /g, ' ').replace(/\t/g, '    ').split('\n'), o = [], meta = {};
  for (let i = 0; i < L.length; i++) {
    let l = L[i], m;
    if ((m = /^\s*\{\s*([\w-]+)\s*:?\s*(.*?)\s*\}\s*$/.exec(l))) {
      const k = m[1].toLowerCase(), v = m[2];
      if (/^(title|t)$/.test(k)) meta.t = v; else if (/^(artist|subtitle|st)$/.test(k)) meta.a ||= v;
      else if (k === 'key' && norm(v)) meta.key = norm(v); else if (k === 'tempo' && +v) meta.bpm = +v; else if (k === 'capo' && +v) meta.capo = +v;
      else if ((m = /^(?:start_of_|so)(chorus|verse|bridge|c|v|b)$/.exec(k))) o.push('#' + (v || { c: 'Coro', v: 'Verso', b: 'Puente' }[m[1][0]]));
      else if (/^(comment|c)$/.test(k) && v) o.push('#' + v);
      continue;
    }
    if ((m = /^\s*(?:capo(?:traste)?|cejilla|cejuela)\D{0,24}(\d{1,2})\D{0,12}$/i.exec(l))) { meta.capo = Math.min(11, +m[1]); continue; }
    if ((m = /^\s*(?:tom|tono|tonalidad|key)\s*:\s*(\S+).{0,20}$/i.exec(l))) { if (norm(m[1])) meta.tom = norm(m[1]); continue; }
    if (/^\s*#/.test(l)) { o.push('#' + l.trim().slice(1).trim()); continue; }
    if (TAB.test(l)) { o.push(l.replace(/\s+$/, '')); continue; }
    if ((m = /^\s*\[([^\]]{2,40})\]\s*(.*)$/.exec(l)) && !norm(m[1])) { o.push('#' + m[1]); if (!m[2].trim()) continue; l = m[2]; }
    else if ((m = PARTE.exec(l))) { o.push('#' + l.replace(/:\s*$/, '').trim()); continue; }
    else if ((m = PARTE_AC.exec(l)) && soloAcordes(m[2])) { o.push('#' + m[1]); l = m[2]; }
    if (/\[[^\]]+\]/.test(l)) { o.push(l.replace(/\[([^\]]+)\]/g, (q, c) => norm(c) ? `[${norm(c)}]` : q.slice(1, -1))); continue; }
    const c = soloAcordes(l);
    if (c) {
      const nx = L[i + 1];
      if (nx?.trim() && !soloAcordes(nx) && !/^\s*[[{#]/.test(nx) && !PARTE.test(nx) && !TAB.test(nx)) {
        let t = nx.padEnd(c.at(-1)[0]);
        for (const [p, n] of [...c].reverse()) t = t.slice(0, p) + `[${n}]` + t.slice(p);
        o.push(t.replace(/\s+$/, '')); i++;
      } else o.push(c.map(a => `[${a[1]}]`).join(' '));
      continue;
    }
    o.push(l.replace(/\s+$/, ''));
  }
  return { x: o.join('\n').replace(/\n{3,}/g, '\n\n').trim(), meta };
}
export function guess(x) {
  const c = chordsOf(x);
  if (!c.length) return 'C';
  const sg = y => { const m = CH.exec(y); return pc(m[1]) + (esMenor(m[2]) ? 'm' : ''); };
  let b = ['C', -1];
  for (let r = 0; r < 12; r++) for (const mi of [0, 1]) {
    const maj = mod(r + (mi ? 3 : 0)), T = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm']].map(([i, q]) => mod(maj + i) + q), me = r + (mi ? 'm' : '');
    let v = c.reduce((a, y) => a + (T.includes(sg(y)) ? 1 : 0), 0) / c.length;
    if (sg(c[0]) === me) v += .15;
    if (sg(c.at(-1)) === me) v += .2;
    if (mi && c.some(y => sg(y) === String(mod(r + 7)))) v += .12;
    if (v > b[1]) b = [(bemol(r, mi) ? FL : SH)[r] + (mi ? 'm' : ''), v];
  }
  return b[0];
}

// ---------- Datos que llegan de afuera ----------
const int = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.round(+v))) : d;
const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const ID = /^[\w-]{1,40}$/;
export function limpia(s) {
  if (!s || typeof s.x !== 'string' || !ID.test(s.id)) return null;
  const r = { id: s.id, t: txt(s.t, 200) || 'Sin título', a: txt(s.a, 200), x: s.x.slice(0, 60000), key: KEYS.includes(s.key) ? s.key : guess(s.x), bpm: int(s.bpm, 40, 220, 90), lo: int(s.lo, 36, 80, 50), hi: int(s.hi, 36, 80, 64), n: int(s.n, -11, 11, 0), capo: int(s.capo, 0, 11, 0), u: int(s.u, 0, 9e15, 0) };
  if (s.mem) r.mem = txt(s.mem, 5000);
  if (/^[\w-]{11}$/.test(s.yt)) r.yt = s.yt;
  if (s.vel) r.vel = int(s.vel, 1, 20, 5);
  if (s.rg || r.lo !== 50 || r.hi !== 64) r.rg = 1;
  if (/^https?:\/\//.test(s.src)) r.src = txt(s.src, 500);
  return r;
}
export function limpiaBib(b) {
  if (!b || !Array.isArray(b.songs) || !Array.isArray(b.sets)) return null;
  const del = {};
  for (const [k, v] of Object.entries(b.del || {})) if (ID.test(k) && k !== '__proto__') del[k] = int(v, 0, 9e15, 0);
  return { songs: b.songs.map(limpia).filter(Boolean), del, sets: b.sets.filter(s => s && ID.test(s.id) && Array.isArray(s.ids)).map(s => ({ id: s.id, name: txt(s.name, 80) || 'Repertorio', ids: s.ids.filter(i => ID.test(i)), u: int(s.u, 0, 9e15, 0) })) };
}
// Une dos bibliotecas: gana el cambio más reciente y se respetan los borrados.
export function une(a, b) {
  const del = { ...a.del };
  for (const k in b.del) del[k] = Math.max(del[k] || 0, b.del[k]);
  const j = k => {
    const m = new Map();
    for (const s of [...a[k], ...b[k]]) if (!m.has(s.id) || (s.u || 0) > (m.get(s.id).u || 0)) m.set(s.id, s);
    return [...m.values()].filter(s => !(del[s.id] >= (s.u || 0)));
  };
  const songs = j('songs'), v = new Set(songs.map(s => s.id));
  return { songs, del, sets: j('sets').map(s => ({ ...s, ids: s.ids.filter(i => v.has(i)) })) };
}
export const ytId = u => { const m = /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(String(u).trim()); return m ? m[1] : null; };

// ---------- Resultados de búsqueda ----------
export const SITIOS = [['LaCuerda', 'lacuerda.net'], ['Cifra Club', 'cifraclub.com'], ['Cifra Club Brasil', 'cifraclub.com.br'], ['AcordesWeb', 'acordesweb.com'], ['E-Chords', 'e-chords.com'], ['Ultimate Guitar', 'ultimate-guitar.com'], ['Songsterr', 'songsterr.com'], ['Chordify', 'chordify.net']];
export function porSitio(l) {
  const m = new Map(SITIOS.map(([n]) => [n, []])), v = new Set();
  for (const x of l) if (!v.has(x.url)) { v.add(x.url); if (!m.has(x.sitio)) m.set(x.sitio, []); m.get(x.sitio).push(x); }
  return [...m].filter(x => x[1].length);
}
// Los sitios titulan distinto; se quitan su nombre y palabras como "acordes". Siempre devuelve [título, autor].
export function tituloWeb(t) {
  const p = t.split(/\s+[-–—|·]\s+|\s*[:,(){}\[\]]\s*|\s+by\s+/i).map(x => x.replace(/\b(la ?cuerda(\.net)?|cifra club|acordes ?web(\.com)?|e-chords(\.com)?|ultimate[- ]guitar(\.com)?|songsterr|chordify)\b/gi, ' ').replace(/(?<![\p{L}])(acordes|cifras?|letra|tablaturas?|chords?|tabs?|ver \d+|para (?:guitarra|ukelele|ukulele|piano|bajo))(?![\p{L}])/giu, ' ').replace(/^\W*(de|y|e|para|with lyrics)(?=\s|$)|\s(de|y|e|para)\s*$/gi, ' ').replace(/[@\s]+/g, ' ').replace(/^[\s\-–—|·]+|[\s\-–—|·]+$/g, '')).filter(x => /[\p{L}\d]/u.test(x) && !/^(y|e|o|de|para|and|with|lyrics|guitarra|piano|ukulele|ukelele|bajo|teclado)(\s(y|e|o|de|para|and|with|lyrics|guitarra|piano|ukulele|ukelele|bajo|teclado))*$/i.test(x));
  return p.length > 1 ? [p[0], p[1]] : [p[0] || t];
}
