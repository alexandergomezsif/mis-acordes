import test from 'node:test'; import a from 'node:assert/strict';
import * as T from '../teoria.js'; import * as L from '../lecciones.js'; import { KEYS, CH, pc, mod, shapes, canon, parse, chordsOf, limpia } from '../musica.js';
const n = (g, k) => T.acordes(g, k).map(x => x.c).join(' ');
test('los grados se escriben bien en cada tonalidad', () => {
  a.equal(n('I V vi IV', 'C'), 'C G Am F'); a.equal(n('i VI III V', 'Am'), 'Am F C E'); a.equal(n('I ♭VI ♭VII iv', 'C'), 'C Ab Bb Fm');
  a.equal(n('I ii iii IV V vi vii°', 'E'), 'E F#m G#m A B C#m D#°'); a.equal(n('IV', 'Gb') , 'Cb'); a.equal(n('V', 'Dm'), 'A');
});
test('en las 24 tonalidades cada ejemplo da acordes válidos, con la altura correcta y con digitación', () => {
  const ej = [...L.INICIO, ...L.CADENCIAS, ...L.MODOS.map(x => ['', x[0]]), ...L.RECURSOS, ...L.GENEROS].map(x => x[1]).concat(L.EMOCIONES.flatMap(e => e[1])).filter(Boolean);
  for (const k of KEYS) for (const [mi, p] of ej) { const kk = T.enModo(k, mi), tb = mi ? T.MENOR : T.MAYOR; for (const { g, c } of T.acordes(p, kk)) { const m = CH.exec(c); a.ok(m, c); a.equal(pc(m[1]), mod(pc(kk) + tb[g][0]), `${g} en ${kk}`); a.ok(shapes(canon(c)).length, 'sin posición ' + c); } }
});
test('la relativa comparte notas y vuelve', () => { a.equal(T.relativa('C'), 'Am'); a.equal(T.relativa('Em'), 'G'); for (const k of KEYS) { a.ok(KEYS.includes(T.relativa(k))); a.equal(T.relativa(T.relativa(k)), k); } });
test('escalas', () => { a.deepEqual(T.escala('mayor', 'D'), ['D', 'E', 'F#', 'G', 'A', 'B', 'C#']); a.deepEqual(T.escala('armonica', 'A'), ['A', 'B', 'C', 'D', 'E', 'F', 'G#']); a.deepEqual(T.escala('pentam', 'E'), ['E', 'G', 'A', 'B', 'D']); });
test('explica los acordes de fuera de la tonalidad', () => {
  a.ok(T.explica('Am7', 'C').propio); a.ok(T.explica('Csus4', 'C').propio); a.ok(T.explica('G/B', 'C').propio);
  a.match(T.explica('E7', 'C', 'Am').por, /Dominante secundaria/); a.match(T.explica('G7', 'G', 'C').por, /Dominante/); a.ok(T.explica('G7', 'C', 'C').propio); a.ok(T.explica('G', 'G', 'C').propio); a.match(T.explica('Fm', 'C', 'C').por, /Prestado/); a.match(T.explica('E', 'Am', 'Am').por, /armónica/); a.match(T.explica('D', 'Am', 'F').por, /dórico/); a.equal(T.explica('F#', 'C', 'G').f, null);
});
test('analiza una canción y respeta el tono elegido', () => {
  const s = { key: 'C', n: 2, x: '#Verso\n[C]a [G]b [Am]c [F]d\n[C]a [C]b [E7]c [Am]d' }, r = T.analiza(s);
  a.equal(r.k, 'D'); a.deepEqual(r.partes[0].a.slice(0, 4), ['D', 'A', 'Bm', 'G']); a.ok(r.conocidas.some(x => x.p === 'I V vi IV')); a.equal(r.fuera.length, 1); a.equal(r.fuera[0].c, 'F#7'); a.ok(Math.abs(r.f.reduce((x, y) => x + y) - 100) <= 1);
  a.equal(T.analiza({ key: 'C', x: 'solo letra' }).total, 0);
});
test('la canción nueva queda con acordes legibles y sin texto que rompa el formato', () => {
  const x = T.escribe([{ n: 'Verso', m: 0, a: ['I', 'V', 'vi', 'IV'], t: 'Salgo temprano [con] niebla\n# y sigo' }, { n: 'Coro', m: 1, a: ['i', 'V'], t: '' }, { n: 'Puente', m: 0, a: [], t: '' }], 'C');
  a.equal(x, '#Verso\n[C]Salgo temprano [G]con niebla\n[Am]y [F]sigo\n#Coro\n[Am] [E]'); a.equal(parse(x).x, x); a.equal(chordsOf(x).length, 6);
  a.equal(T.escribe([{ n: 'Verso', m: 0, a: ['I', 'V', 'vi', 'IV'], t: 'Una sola línea' }], 'C'), '#Verso\n[C]Una sola [G]línea\n[Am] [F]');
  a.ok(limpia({ id: 'x', x, key: 'C' }));
});
test('los rasgueos tienen compases completos', () => { for (const r of L.RASGUEOS) { a.match(r[1], /^[BbAaX.]+$/); a.ok([6, 8].includes(r[1].length), r[0]); } });
test('las tríadas se escriben con sus tres letras y suenan bien en la guitarra', () => {
  const t = (p, q) => T.triadaDe(p, q).join(' ');
  a.equal(t(0, 0), 'C E G'); a.equal(t(9, 1), 'A C E'); a.equal(t(11, 2), 'B D F'); a.equal(t(0, 3), 'C E G#'); a.equal(t(8, 1), 'G# B D#'); a.equal(t(3, 0), 'Eb G Bb');
  for (let p = 0; p < 12; p++) T.TRIADAS.forEach(([, iv], q) => {
    const quiere = iv.map(d => mod(p + d)); a.deepEqual(T.triadaDe(p, q).map(T.tono), quiere);
    for (const [, c] of T.GRUPOS) { const l = T.posiciones(p, q, c); a.equal(new Set(l.map(x => x.inv)).size, 3);
      for (const { g, f } of l) { a.ok(Math.min(...f) >= 0 && Math.max(...f) <= 15 && Math.max(...f) - Math.min(...f) <= 4, `${p} ${q} ${f}`); a.deepEqual(f.map((x, i) => mod(c[i] + x)), g.map(x => quiere[x])); } }
  });
});
test('los siete modos: mismas notas o misma casa', () => {
  const m = (i, r, x) => T.modoDe(i, r, x).n.join(' ');
  a.equal(m(1, 'C', true), 'D E F G A B C'); a.equal(m(1, 'C', false), 'C D Eb F G A Bb'); a.equal(m(3, 'C', false), 'C D E F# G A B'); a.equal(m(6, 'C', false), 'C Db Eb F Gb Ab Bb');
  a.equal(L.MODOS.length, 7); const luz = [3, 0, 4, 1, 5, 2, 6];
  for (const k of KEYS.slice(0, 12)) for (const misma of [true, false]) T.MODOS.forEach(([id], i) => {
    const { s, n } = T.modoDe(i, k, misma); a.equal(new Set(n.map(x => x[0])).size, 7, `${k} ${id} ${n}`); a.deepEqual(n.map(x => mod(T.tono(x) - T.tono(n[0]))), s);
    if (L.MODOS[i][0]) { const [mi, g] = L.MODOS[i][0], notas = new Set(n.map(T.tono)); for (const x of T.acordes(g, n[0] + (mi ? 'm' : ''))) { const c = CH.exec(x.c), r = pc(c[1]); for (const d of c[2] === 'm' ? [0, 3, 7] : [0, 4, 7]) a.ok(notas.has(mod(r + d)), `${k} ${id} ${x.c}`); } }
  });
  // Del más claro al más oscuro, cada modo baja exactamente una nota medio tono.
  for (let j = 1; j < 7; j++) { const x = T.modoDe(luz[j - 1], 'C').s, y = T.modoDe(luz[j], 'C').s; a.equal(x.reduce((t, v, i) => t + v - y[i], 0), 1); }
});
test('séptimas y arpegios: notas, posiciones y familia', () => {
  const t = (p, q) => T.septimaDe(p, q).join(' ');
  a.equal(t(0, 0), 'C E G B'); a.equal(t(7, 1), 'G B D F'); a.equal(t(2, 2), 'D F A C'); a.equal(t(11, 3), 'B D F A'); a.equal(t(11, 4), 'B D F Ab');
  for (let p = 0; p < 12; p++) T.SEPTIMAS.forEach(([, iv], q) => {
    const quiere = iv.map(d => mod(p + d)); a.deepEqual(T.septimaDe(p, q).map(T.tono), quiere); const l = T.posiciones7(p, q); a.equal(new Set(l.map(x => x.inv)).size, 4);
    for (const { g, f } of l) { a.ok(Math.min(...f) >= 0 && Math.max(...f) <= 16 && Math.max(...f) - Math.min(...f) <= 4, `${p} ${q} ${f}`); a.deepEqual(f.map((x, i) => mod(T.CUATRO[i] + x)), g.map(x => quiere[x])); }
  });
  for (const k of KEYS.slice(0, 12)) T.familia7(k).forEach(({ n, q }, i) => { const m = T.modoDe(i, k, true); a.equal(n, m.n[0]); a.deepEqual([0, 2, 4, 6].map(j => m.s[j]), T.SEPTIMAS[q][1]); });
});
