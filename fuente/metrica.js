// Métrica en español: separa en sílabas, une vocales entre palabras (sinalefa), aplica la ley del acento final y compara rimas.
const VOC = 'aeiouáéíóúü', FUERTE = 'aeoáéó', TILDE = 'áéíóú';
const PEGADAS = /^(?:[pbcgfk][lr]|[td]r|ch|ll|rr)$/;
const ATONAS = new Set('el la los las lo le les me te se nos os mi tu su mis tus sus de del al a en con por sin que y e o u ni si como cuando donde pero para porque aunque un'.split(' '));
const pelada = s => s.normalize('NFD').replace(/[\u0300\u0301]/g, '').normalize('NFC');

// Una palabra en sílabas: [{ t, d (posición en la palabra), v (vocal que suena), ton }].
export function silabas(palabra) {
  const w = palabra.toLowerCase(), nu = [];
  const esV = i => VOC.includes(w[i]) ? !(w[i] === 'u' && (w[i - 1] === 'q' || (w[i - 1] === 'g' && /[eiéí]/.test(w[i + 1] || '')))) : w[i] === 'y' && (w.length === 1 || (i === w.length - 1 && VOC.includes(w[i - 1])));
  for (let i = 0; i < w.length; i++) {
    if (!esV(i)) continue;
    const u = nu[nu.length - 1], a = w[i - 1], b = w[i];
    const parte = !u || u[1] !== i - 1 || (FUERTE.includes(a) && FUERTE.includes(b)) || (FUERTE.includes(a) && /[íú]/.test(b)) || (/[íú]/.test(a) && FUERTE.includes(b)) || a === b;
    if (parte) nu.push([i, i]); else u[1] = i;
  }
  if (!nu.length) return [];
  const ini = nu.map((x, j) => {
    if (!j) return 0;
    const de = nu[j - 1][1] + 1, c = w.slice(de, x[0]), qu = /[qg]u$/.test(c) ? 1 : 0, n = c.length - qu; // la u muda va con su consonante
    if (n <= 1) return de;
    return PEGADAS.test(c.slice(n - 2, n)) ? x[0] - qu - 2 : x[0] - qu - 1;
  });
  const s = ini.map((d, j) => { const v = [...w.slice(nu[j][0], nu[j][1] + 1)].map(c => c === 'y' ? 'i' : c); return { t: palabra.slice(d, ini[j + 1]), d, v: pelada(v.find(c => FUERTE.includes(c)) || v[v.length - 1]).replace('ü', 'u'), ton: false }; });
  const con = s.findIndex(x => [...x.t.toLowerCase()].some(c => TILDE.includes(c)));
  s[con >= 0 ? con : s.length > 1 && /[aeiouns]$/.test(w) ? s.length - 2 : s.length - 1].ton = true;
  return s;
}

const abre = w => /^h?[aeiouáéíóú]/.test(w) && !/^h?[iu][eaoéáó]/.test(w) || w === 'y', cierra = w => /[aeiouáéíóú]$/.test(w) || w === 'y' || /[aeiou]y$/.test(w);

// Un verso completo. n: sílabas métricas; ult: índice de la última acentuada; uniones: cuántas sinalefas se aplicaron.
export function mide(verso) {
  const p = [...String(verso).matchAll(/\p{L}+/gu)].map(m => ({ w: m[0], b: m[0].toLowerCase(), i: m.index })), s = []; let uniones = 0;
  p.forEach((x, j) => {
    const l = silabas(x.w), fin = j === p.length - 1, a = p[j - 1], sig = p[j + 1]; if (!l.length) return;
    if (!fin && ATONAS.has(x.b)) l.forEach(y => { y.ton = false; });
    const corte = a && /[.;:?!¿¡()]/.test(verso.slice(a.i + a.w.length, x.i)), puente = /^[yeou]$/.test(x.b) && sig && abre(sig.b); // «casa y ella»: la y se va con ella
    l.forEach((y, k) => {
      const o = { t: y.t, i: x.i + y.d, ton: y.ton, w: x.w };
      if (!k && a && s.length && !corte && !puente && cierra(a.b) && abre(x.b)) { const u = s[s.length - 1]; u.t += '‿' + o.t; if (o.ton) { u.ton = true; u.i = o.i; } u.w = o.ton ? o.w : u.w; uniones++; } else s.push(o);
    });
  });
  let ult = -1; s.forEach((x, i) => { if (x.ton) ult = i; });
  const cola = s.length - 1 - ult;
  return { s, ult, uniones, n: ult < 0 ? 0 : ult + 2, fin: ult < 0 ? '' : ['aguda', 'llana'][cola] || 'esdrújula', ultima: p.length ? p[p.length - 1].w : '' };
}

const suena = t => pelada(t.toLowerCase()).replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'G').replace(/g(?=[ei])/g, 'j').replace(/c(?=[ei])/g, 's').replace(/ch/g, 'X').replace(/[ck]/g, 'k').replace(/z/g, 's').replace(/v/g, 'b').replace(/ll/g, 'y').replace(/h/g, '').replace(/ü/g, 'u');
const GASTADAS = ['corazon razon cancion pasion ilusion', 'amor dolor calor', 'vida herida', 'cielo vuelo', 'alma calma', 'piel miel', 'luna fortuna', 'olvidar llorar', 'amar llorar', 'querer mujer', 'noche derroche'].map(x => x.split(' '));
const POBRES = /(ando|iendo|aba|aban|ado|ada|ido|cion|sion|mente|ito|ita)$/;
function cola(palabra) {
  const s = silabas(palabra); if (!s.length) return null; const k = s.findIndex(x => x.ton), r = s.slice(k);
  const j = r[0].t.toLowerCase().search(/[aeiouáéíóú]/), t = r[0].t, q = /^(?:qu|gu)[eiéí]/i.test(t) ? 2 : j; // desde la vocal acentuada
  let corte = q; const f = [...t.toLowerCase()].findIndex((c, i) => i >= q && pelada(c) === r[0].v); if (f >= 0) corte = f;
  return { a: r[0].v + (r.length > 1 ? r[r.length - 1].v : ''), c: suena(t.slice(corte) + r.slice(1).map(x => x.t).join('')) };
}
// Rima entre dos palabras: 'consonante', 'asonante', 'misma' o ''. floja: por qué conviene cambiarla.
export function rima(x, y) {
  const a = cola(x), b = cola(y), p = pelada(x.toLowerCase()), q = pelada(y.toLowerCase()); if (!a || !b) return { r: '' };
  if (p === q) return { r: 'misma' };
  const r = a.c === b.c ? 'consonante' : a.a === b.a ? 'asonante' : '', s = POBRES.exec(p)?.[1];
  return { r, floja: !r ? '' : GASTADAS.some(g => g.includes(p) && g.includes(q)) ? 'muy usada' : s && POBRES.exec(q)?.[1] === s ? `fácil, las dos terminan en -${s}` : '' };
}
