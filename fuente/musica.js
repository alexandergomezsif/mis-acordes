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
  x = x.replace(/\/([b#]?\d+[+-]?)/g, '($1)');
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
  x.split('\n').forEach((l, r) => {
    if (l[0] === '#') o.push({ n: l.slice(1).trim() || 'Sección', r, l: [], k: [] });
    else if (l.trim()) { if (!o.length) o.push({ n: 'Canción', l: [], k: [] }); o.at(-1).l.push(l); o.at(-1).k.push(r); }
  });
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
  fl.forEach((g, i) => { g.k = f(g.c); g.f = (fl[i + 1] ? fl[i + 1].p : pos + 2) - g.p > g.k.length + 1; });
  const solo = has && w.every(a => a.every(g => !g.t));
  return `<div class="ln${solo ? ' solo' : ''}">` + w.map(a => {
    const h = a.some(g => g.c);
    return '<span class="w">' + a.map(g => `<span class="s">${h ? g.c ? `<b${g.f && !solo ? ' class="f"' : ''} data-c="${esc(g.c)}"><u>${esc(g.k)}</u></b>` : '<b class="f">&nbsp;</b>' : ''}<i>${esc(g.t) || '&nbsp;'}</i></span>`).join('') + '</span>';
  }).join(' ') + '</div>';
}
// Semitonos entre lo guardado y las posiciones que se tocan: la cejilla sube el sonido y la afinación grave lo baja.
export const vis = s => (s.n || 0) - (s.capo || 0) + (s.af || 0);
export function sheet(s, { n = vis(s), modo = 'en' } = {}) {
  return secs(s.x).map((z, i) => `<div class="sec" data-i="${i}"><h3${z.r != null ? ` data-r="${z.r}"` : ''}>${esc(z.n)}</h3>${z.l.map((l, j) => line(l, c => chord(c, n, s.key, modo)).replace(/^<(div|pre) /, `<$1 data-r="${z.k[j]}" `)).join('')}</div>`).join('');
}

const OPEN = { C: 'x32010', D: 'xx0232', Dm: 'xx0231', G: '320003', E: '022100', Em: '022000', A: 'x02220', Am: 'x02210', G7: '320001', C7: 'x32310', D7: 'xx0212', B7: 'x21202', E7: '020100', A7: 'x02020', Cmaj7: 'x32000', Dm7: 'xx0211', Am7: 'x02010', Em7: '022030', Dsus4: 'xx0233', Asus4: 'x02230', Esus4: '022200', Dsus2: 'xx0230', Asus2: 'x02200', Cadd9: 'x32030', Fmaj7: 'xx3210', Gmaj7: '320002', Amaj7: 'x02120', Dmaj7: 'xx0222' };

// Notas de cualquier acorde, en semitonos desde la raíz. `req` son las que no pueden faltar.
export function intervalos(q) {
  const x = q.replace(/[()]/g, ' ');
  if (q === '5') return { t: [0, 7], req: [0, 7] };
  const mi = esMenor(q), semi = /m7\s*(?:b5|5-)/.test(x), dim = /dim|°/.test(q), aug = /aug|\+(?!\d)|#5|5\+/.test(q);
  const sus2 = /sus2|^2$/.test(q), sus4 = /sus(?!2)|^4$|^7\s*4|7 4/.test(x), b5 = dim || semi || /b5|5-/.test(q), maj7 = /maj|7M|M7/.test(q);
  const add = /add/.test(q), n = k => new RegExp(`(?<![b#\\d])${k}(?![\\d+-])`).test(x), b = k => new RegExp(`b${k}|(?<!\\d)${k}-`).test(x), s = k => new RegExp(`#${k}|(?<!\\d)${k}\\+`).test(x);
  const ter = sus2 ? 2 : sus4 ? 5 : mi || dim ? 3 : 4, qui = b5 ? 6 : aug ? 8 : 7, t = [0, ter, qui], req = [0, ter];
  if (qui !== 7) req.push(qui);
  const pon = v => { v = mod(v); if (!t.includes(v)) t.push(v); if (!req.includes(v)) req.push(v); };
  if (maj7) pon(11); else if (dim && n(7)) pon(9); else if (n(7) || (!add && (n(9) || n(11) || n(13) || b(9) || s(9) || s(11) || b(13)) && !n(6))) pon(10);
  if (n(6)) pon(9); if (n(9) || (n(2) && add)) pon(2); if (n(4) && add || n(11)) pon(5); if (n(13)) pon(9);
  if (b(9)) pon(1); if (s(9)) pon(3); if (s(11)) pon(6); if (b(13)) pon(8);
  return { t, req };
}
const SEXTA = { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], 7: [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, 2, 1, 1, 0, 0], sus4: [0, 2, 2, 2, 0, 0] };
const QUINTA = { '': [null, 0, 2, 2, 2, 0], m: [null, 0, 2, 2, 1, 0], 7: [null, 0, 2, 0, 2, 0], m7: [null, 0, 2, 0, 1, 0], maj7: [null, 0, 2, 1, 2, 0], sus4: [null, 0, 2, 2, 3, 0], sus2: [null, 0, 2, 2, 0, 0] };
const CUERDA = [40, 45, 50, 55, 59, 64];
// Dedos y cejilla de una posición. Devuelve null si no alcanza con cuatro dedos.
export function dedos(p) {
  const f = p.map((v, i) => [v, i]).filter(x => x[0] > 0);
  if (!f.length) return { d: p.map(() => 0), ceja: null };
  const mn = Math.min(...f.map(x => x[0])), en = f.filter(x => x[0] === mn), d = p.map(() => 0);
  const a = en[0][1], b = en.at(-1)[1], libre = p.slice(a, b + 1).every(v => v == null || v >= mn);
  const ceja = en.length > 1 && libre && (f.length > 4 || (b - a > 1 && en.length + 1 >= b - a && b === 5 && f.length > 3)) ? [a, b, mn] : null;
  const resto = f.filter(x => !(ceja && x[0] === mn)).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  if (resto.length + (ceja ? 1 : 0) > 4) return null;
  if (ceja) en.forEach(x => d[x[1]] = 1);
  let ult = ceja ? 1 : 0;
  resto.forEach(([v, i], k) => { ult = Math.min(4 - (resto.length - 1 - k), Math.max(ult + 1, v - mn + 1)); d[i] = ult; });
  return { d, ceja };
}
const memo = new Map();
// Todas las posiciones tocables de un acorde, de la más cómoda a la más difícil.
export function shapes(c) {
  if (memo.has(c)) return memo.get(c);
  const m = CH.exec(c);
  if (!m) return [];
  const r = pc(m[1]), bajo = m[3] ? pc(m[3]) : r, { t, req } = intervalos(m[2]), son = new Set([...t.map(x => mod(r + x)), bajo]), pide = req.map(x => mod(r + x)), o = [], v = new Set();
  const min = t.length === 2 ? 3 : 4;
  for (let p = 1; p <= 10; p++) {
    const op = CUERDA.map((n, i) => { const x = [null]; if (son.has(mod(n))) x.push(0); for (let f = p; f < p + 4; f++) if (son.has(mod(n + f))) x.push(f); return x; });
    const va = (i, a) => {
      if (i === 6) {
        const k = a.join(); if (v.has(k)) return; v.add(k);
        const so = a.map((f, j) => f == null ? null : mod(CUERDA[j] + f)).filter(x => x != null);
        if (so.length < min || so[0] !== bajo || pide.some(x => !so.includes(x))) return;
        const fr = a.filter(f => f > 0), mn = fr.length ? Math.min(...fr) : 0, mx = fr.length ? Math.max(...fr) : 0, pri = a.findIndex(f => f != null), ul = 5 - [...a].reverse().findIndex(f => f != null), hueco = a.slice(pri, ul + 1).filter(f => f == null).length, ab = a.filter(f => f === 0).length;
        if (hueco > 1 || (ab && mn > 5)) return;
        const g = dedos(a);
        if (!g) return;
        o.push({ a, p: mn * 1.1 + (mx - mn) * 1.2 + hueco * 5 + (6 - so.length) * .9 + (5 - ul) * 1.6 + (g.ceja ? 1.5 : 0) + (ab && mn > 3 ? 4 : 0) + (so.includes(mod(r + 7)) || !t.includes(7) ? 0 : 1.5) + new Set(g.d.filter(Boolean)).size * .35 });
        return;
      }
      for (const f of op[i]) va(i + 1, [...a, f]);
    };
    va(0, []);
  }
  o.sort((x, y) => x.p - y.p);
  const l = [], mete = a => { if (!l.some(y => y.join() === a.join())) l.push(a); };
  const ab = OPEN[m[1] + m[2]];
  if (ab && !m[3]) mete([...ab].map(x => x === 'x' ? null : +x));
  // Las formas de cejilla que todo guitarrista usa, con raíz en sexta y en quinta cuerda.
  if (!m[3]) [[mod(r - 4), SEXTA[m[2]]], [mod(r - 9), QUINTA[m[2]]]].filter(x => x[1]).sort((x, y) => (x[0] || 12) - (y[0] || 12)).forEach(([f, s]) => mete(s.map(v => v == null ? null : v + f)));
  // Primero la mejor de cada zona del mástil, para que las variantes no sean casi iguales.
  for (const [x, y] of [[0, 3], [3, 6], [6, 9], [9, 13]]) { const z = o.find(({ a }) => { const f = a.filter(k => k > 0), n = f.length ? Math.min(...f) : 0; return n >= x && n < y; }); if (z) mete(z.a); }
  o.slice(0, 14).forEach(x => mete(x.a));
  memo.set(c, l.slice(0, 12));
  return memo.get(c);
}
export function diagrama(p) {
  if (!p) return '<span class="note">Sin diagrama</span>';
  const { d, ceja } = dedos(p) || { d: [], ceja: null }, mx = Math.max(...p.filter(v => v != null)), b = mx > 4 ? Math.min(...p.filter(v => v > 0)) : 1, y = v => 16 + (v - b + .5) * 15;
  let g = '';
  for (let i = 0; i < 6; i++) g += `<path d="M${18 + i * 12} 16V76"/>`;
  for (let i = 0; i < 5; i++) g += `<path d="M18 ${16 + i * 15}H78" stroke-width="${i || b > 1 ? 1 : 4}"/>`;
  if (ceja) g += `<rect class="dedo" x="${13 + ceja[0] * 12}" y="${y(ceja[2]) - 5}" width="${(ceja[1] - ceja[0]) * 12 + 10}" height="10" rx="5"/>`;
  p.forEach((v, i) => { const x = 18 + i * 12; g += v == null ? `<text x="${x}" y="11">×</text>` : v === 0 ? `<circle cx="${x}" cy="8" r="3" fill="none"/>` : `<circle cx="${x}" cy="${y(v)}" r="5.6" class="dedo"/>${d[i] ? `<text class="num" x="${x}" y="${y(v) + 3}">${d[i]}</text>` : ''}`; });
  if (b > 1) g += `<text x="7" y="${y(b) + 4}">${b}</text>`;
  return `<svg viewBox="0 0 90 82" stroke="currentColor" aria-hidden="true">${g}</svg>`;
}
export const clave = p => p.map(v => v ?? 'x').join(',');
export const lee = p => p.map(v => v == null ? 'x' : v).join(' ');
// Db y C# comparten digitación elegida.
export const canon = c => c.replace(/(^|\/)([A-G][#b]?)/g, (q, a, r) => a + SH[pc(r)]);
export function elegida(c, dig = {}) { const l = shapes(c), k = dig[canon(c)]; return l.find(p => clave(p) === k) || l[0]; }
export const suena = p => p.map((v, i) => v == null ? null : CUERDA[i] + v).filter(x => x != null);
export function dia(c, name, dig) {
  const p = elegida(c, dig);
  return `<button class="dia" data-dia="${esc(c)}" aria-label="${esc(name)}${p ? ', trastes ' + lee(p) : ''}. Ver variantes">${diagrama(p)}<strong>${esc(name)}</strong></button>`;
}
export const TIPOS = [['', 'Mayor'], ['m', 'Menor'], ['7', 'Séptima (7)'], ['m7', 'Menor séptima (m7)'], ['maj7', 'Séptima mayor (maj7)'], ['5', 'Quinta (5)'], ['sus2', 'sus2'], ['sus4', 'sus4'], ['7sus4', '7sus4'], ['6', 'Sexta (6)'], ['m6', 'Menor sexta (m6)'], ['add9', 'add9'], ['9', 'Novena (9)'], ['m9', 'Menor novena (m9)'], ['maj9', 'Novena mayor (maj9)'], ['11', 'Oncena (11)'], ['13', 'Trecena (13)'], ['7b9', '7b9'], ['7#9', '7#9'], ['dim', 'Disminuido (dim)'], ['dim7', 'Disminuido séptima (dim7)'], ['m7b5', 'Semidisminuido (m7b5)'], ['aug', 'Aumentado (aug)']];

const FACIL = { C: 1, D: 1, G: 1, E: 1, Em: 1, A: 1, Am: 1, Dm: .9, E7: 1, A7: 1, D7: 1, G7: .8, C7: .7, B7: .6, Am7: 1, Em7: 1, Dm7: .8, Cmaj7: 1, Cadd9: 1, Fmaj7: .8, Dsus4: 1, Asus4: 1, Dsus2: 1, Asus2: 1 };
export function bestCapo(s) {
  const c = chordsOf(s.x);
  let b = { c: 0, v: -1 };
  for (let i = 0; i < 8; i++) {
    const v = c.reduce((a, x) => a + (FACIL[chord(x, (s.n || 0) + (s.af || 0) - i, s.key, 'en').split('/')[0]] || 0), 0) / (c.length || 1) - i * .015;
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
  const r = mod(pc(m[1]) + n), { t } = intervalos(m[2]), a = [...t].sort((x, y) => x - y);
  return { bass: 36 + (m[3] ? mod(pc(m[3]) + n) : r), notes: [...a, 12, ...(a.length < 4 ? [12 + a[1]] : [])].map(x => 48 + r + x) };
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
  if (s.af) r.af = int(s.af, 0, 4, 0);
  if ([2, 3, 6].includes(s.cp)) r.cp = s.cp;
  if (s.pa) r.pa = int(s.pa, 1, 12, 4);
  if (s.vel) r.vel = int(s.vel, 1, 20, 5);
  if (s.rg || r.lo !== 50 || r.hi !== 64) r.rg = 1;
  if (/^https?:\/\//.test(s.src)) r.src = txt(s.src, 500);
  return r;
}
const AJ = ['fondo', 'tinte', 'nota', 'vlo', 'vhi', 'dig'];
const limpiaPerfil = p => ({ nombre: txt(p.nombre, 60), toca: txt(p.toca, 60), sobre: txt(p.sobre, 200), foto: /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]{20,60000}$/.test(p.foto) ? p.foto : '', u: int(p.u, 0, 9e15, 0) });
// Ajustes que siguen a la persona en todos sus equipos. Los que dependen de la pantalla (tamaños, columnas) no viajan.
export function ajustes(s, u) {
  const dig = {}; for (const [k, v] of Object.entries(s.dig || {}).sort((x, y) => x[0] < y[0] ? -1 : 1).slice(0, 500)) if (k.length < 60 && k !== '__proto__' && typeof v === 'string' && v.length < 60) dig[k] = v;
  return { fondo: ['negro', 'grafito', 'claro'].includes(s.fondo) ? s.fondo : 'negro', tinte: ['bronce', 'acero', 'azul', 'verde'].includes(s.tinte) ? s.tinte : 'bronce', nota: s.nota === 'es' ? 'es' : 'en', vlo: int(s.vlo, 36, 80, 45), vhi: int(s.vhi, 36, 80, 64), dig, u: int(u ?? s.u, 0, 9e15, 0) };
}
export const mismos = (a, b) => JSON.stringify(AJ.map(k => a[k])) === JSON.stringify(AJ.map(k => b[k]));
export function limpiaBib(b) {
  if (!b || !Array.isArray(b.songs) || !Array.isArray(b.sets)) return null;
  const del = {};
  for (const [k, v] of Object.entries(b.del || {})) if (ID.test(k) && k !== '__proto__') del[k] = int(v, 0, 9e15, 0);
  return { songs: b.songs.map(limpia).filter(Boolean), del, sets: b.sets.filter(s => s && ID.test(s.id) && Array.isArray(s.ids)).map(s => ({ id: s.id, name: txt(s.name, 80) || 'Repertorio', ids: s.ids.filter(i => ID.test(i)), u: int(s.u, 0, 9e15, 0) })), ...(b.perfil && typeof b.perfil === 'object' ? { perfil: limpiaPerfil(b.perfil) } : {}), ...(b.aj && typeof b.aj === 'object' ? { aj: ajustes(b.aj) } : {}) };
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
  const r = { songs, del, sets: j('sets').map(s => ({ ...s, ids: s.ids.filter(i => v.has(i)) })) };
  for (const k of ['perfil', 'aj']) if (a[k] || b[k]) r[k] = !a[k] || (b[k] && b[k].u > a[k].u) ? b[k] : a[k];
  return r;
}
// Encuentra el video en un trozo de HTML: primero el reproductor, luego los datos o la miniatura.
export const ytEn = h => { for (const r of [/youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})(?![\w-])/, /"(?:youtube_?id|videoId|yt_?id)\\?"\s*:\s*\\?"([\w-]{11})\\?"/i, /(?:ytimg\.com|img\.youtube\.com)\/vi(?:_webp)?\/([\w-]{11})\//, /(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]{11})(?![\w-])/]) { const m = r.exec(String(h)); if (m) return m[1]; } return null; };
export const ytId = u => { const m = /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/.exec(String(u).trim()); return m ? m[1] : null; };

// ---------- Búsqueda en la biblioteca ----------
export const llano = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9#]+/g, ' ').trim();
// Verdadero si las palabras difieren en una sola letra (cambiada, sobrante, faltante o dos invertidas).
export function casi(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const letras = new WeakMap();
function letraDe(s) {
  let e = letras.get(s);
  if (e?.x !== s.x) { e = { x: s.x, l: s.x.split('\n').filter(l => l[0] !== '#' && !TAB.test(l)).map(l => l.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean).map(l => [l, llano(l)]) }; letras.set(s, e); }
  return e.l;
}
// Busca por título, autor o letra, en cualquier orden, sin tildes y con un error de tecleo. Primero lo más parecido.
export function busca(l, q) {
  const k = llano(q), w = k.split(' ').filter(Boolean);
  if (!w.length) return l.map(s => ({ s, p: 0 }));
  const una = (p, T) => T.some(t => t === p) ? 4 : T.some(t => t.startsWith(p)) ? 3 : p.length > 2 && T.some(t => t.includes(p)) ? 2 : p.length > 3 && T.some(t => casi(p, t) || casi(p, t.slice(0, p.length))) ? 1 : 0;
  return l.map(s => {
    const t = llano(s.t), a = llano(s.a), T = t.split(' '), A = a.split(' ');
    const n = w.map(p => Math.max(una(p, T) * 1.2, una(p, A)));
    if (n.every(Boolean)) return { s, p: 100 + n.reduce((x, y) => x + y, 0) / w.length + (t === k ? 20 : t.startsWith(k) ? 10 : a.startsWith(k) ? 6 : 0) };
    const v = k.length > 3 && letraDe(s).find(x => x[1].includes(k)) || w.length > 1 && letraDe(s).find(x => w.every(p => x[1].includes(p)));
    return v ? { s, p: 10, l: v[0] } : null;
  }).filter(Boolean).sort((x, y) => y.p - x.p || x.s.t.localeCompare(y.s.t, 'es'));
}

// ---------- Resultados de búsqueda ----------
export const SITIOS = [['LaCuerda', 'lacuerda.net'], ['Cifra Club', 'cifraclub.com'], ['Cifra Club Brasil', 'cifraclub.com.br'], ['AcordesWeb', 'acordesweb.com'], ['E-Chords', 'e-chords.com'], ['Ultimate Guitar', 'ultimate-guitar.com'], ['Songsterr', 'songsterr.com'], ['Chordify', 'chordify.net']];
export function porSitio(l) {
  const m = new Map(SITIOS.map(([n]) => [n, []])), v = new Set();
  for (const x of l) if (!v.has(x.url)) { v.add(x.url); if (!m.has(x.sitio)) m.set(x.sitio, []); m.get(x.sitio).push(x); }
  return [...m].filter(x => x[1].length);
}
// Los sitios titulan distinto; se quitan su nombre y palabras como "acordes". Siempre devuelve [título, autor].
export function tituloWeb(t) {
  t = t.replace(/\s*[([](?:part|partic|participaci[oó]n|feat|ft)\b[^)\]]*[)\]]/gi, ''); // el invitado no es el autor
  t = t.replace(/\b(acordes|tablatura|tabs?|bajo|ukelele)\s+por\s+/i, '$1 by '); // Ultimate Guitar en español: “Canción ACORDES por Autor”
  const p = t.split(/\s+[-–—|·]\s+|\s*[:,(){}\[\]]\s*|\s+by\s+/i).map(x => x.replace(/\b(la ?cuerda(\.net)?|cifra club|acordes ?web(\.com)?|e-chords(\.com)?|ultimate[- ]guitar(\.com)?|songsterr|chordify)\b/gi, ' ').replace(/(?<![\p{L}])(acordes|cifras?|letra|tablaturas?|chords?|tabs?|ver \d+|para (?:guitarra|ukelele|ukulele|piano|bajo))(?![\p{L}])/giu, ' ').replace(/^\W*(de|y|e|para|with lyrics)(?=\s|$)|\s(de|y|e|para)\s*$/gi, ' ').replace(/[@\s]+/g, ' ').replace(/^[\s\-–—|·]+|[\s\-–—|·]+$/g, '')).filter(x => /[\p{L}\d]/u.test(x) && !/^(y|e|o|de|para|and|with|lyrics|guitarra|piano|ukulele|ukelele|bajo|teclado)(\s(y|e|o|de|para|and|with|lyrics|guitarra|piano|ukulele|ukelele|bajo|teclado))*$/i.test(x));
  return p.length > 1 ? [p[0], p[1]] : [p[0] || t];
}

// ---------- Afinación y corrección ----------
export const AFINA = [['Estándar', 0], ['½ tono abajo', 1], ['1 tono abajo', 2], ['1 tono y medio abajo', 3], ['2 tonos abajo', 4]].map(([t, n]) => [t, n, CUERDA.map(x => FL[mod(x - n)]).join(' ')]);
// Una línea guardada, escrita en las posiciones que se ven en pantalla, y de vuelta.
export const aVista = (l, s) => l.replace(/\[([^\]]+)\]/g, (q, c) => CH.test(c) ? `[${chord(c, vis(s), s.key, 'en')}]` : q);
export const aGuardado = (l, s) => l.replace(/\[([^\]]+)\]/g, (q, c) => { const x = norm(c.trim()); return x ? `[${chord(x, -vis(s), shiftKey(s.key, vis(s)), 'en')}]` : q; });
export const malos = l => [...l.matchAll(/\[([^\]]*)\]/g)].map(m => m[1]).filter(c => !norm(c.trim()));

// Ordena los videos encontrados: primero el que más parece la grabación original de la canción.
const RUIDO = [[/karaoke|pista|instrumental|backing/, 6], [/cover|version de|tributo|homenaje/, 4], [/tutorial|como tocar|acordes|chords|lesson|clase|guitarra facil|reaccion|reaction|analisis/, 7], [/remix|mashup|sped up|slowed|8d|nightcore|1 hora|loop/, 5], [/en vivo|live|concierto|acustic|sesion|session/, 1.5], [/letra|lyric/, .3], [/shorts?\b|#/, 2], [/playlist|mix\b|exitos|grandes|album completo|full album/, 5]];
export function ordenaVideos(l, t, a) {
  const pal = x => llano(x).split(/[^a-z0-9ñ]+/).filter(p => p.length > 1), T = pal(t), A = pal(a), tt = llano(t);
  const parte = (P, x) => { const s = new Set(pal(x)); return P.length ? P.filter(p => s.has(p)).length / P.length : 0; };
  return l.filter(x => x && /^[\w-]{11}$/.test(x.v)).map((x, i) => {
    const n = llano(String(x.t).replace(/&#?\w+;/g, ' ')), c = llano(x.c || ''), dt = parte(T, n), da = A.length ? Math.max(parte(A, n), parte(A, c)) : 0;
    let p = dt * 8 + da * 6 - i * .45;
    for (const [r, k] of RUIDO) if (r.test(n) && !r.test(tt)) p -= k;
    if (/official|oficial/.test(n)) p += 1.5; if (/vevo$| topic$/.test(c)) p += 1.5; if (A.length && parte(A, c) === 1) p += 1;
    if (x.s && (x.s < 75 || x.s > 720)) p -= 5;
    return { v: x.v, t: String(x.t), p, seguro: dt >= .8 && (!A.length ? false : da >= .6) && p > 8 };
  }).sort((x, y) => y.p - x.p);
}

// Sube o baja medio a medio tono todos los acordes escritos en el texto guardado.
export const mueveAcordes = (x, d, key) => x.replace(/\[([^\]]+)\]/g, (q, c) => CH.test(c) ? `[${chord(c, d, key, 'en')}]` : q);
