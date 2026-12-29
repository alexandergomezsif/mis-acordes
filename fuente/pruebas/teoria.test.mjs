import test from 'node:test'; import a from 'node:assert/strict';
import * as T from '../teoria.js'; import * as L from '../lecciones.js'; import { KEYS, CH, pc, mod, shapes, canon, parse, chordsOf, limpia } from '../musica.js';
const n = (g, k) => T.acordes(g, k).map(x => x.c).join(' ');
test('los grados se escriben bien en cada tonalidad', () => {
  a.equal(n('I V vi IV', 'C'), 'C G Am F'); a.equal(n('i VI III V', 'Am'), 'Am F C E'); a.equal(n('I ♭VI ♭VII iv', 'C'), 'C Ab Bb Fm');
  a.equal(n('I ii iii IV V vi vii°', 'E'), 'E F#m G#m A B C#m D#°'); a.equal(n('IV', 'Gb') , 'Cb'); a.equal(n('V', 'Dm'), 'A');
});
test('en las 24 tonalidades cada ejemplo da acordes válidos, con la altura correcta y con digitación', () => {
  const ej = [...L.INICIO, ...L.CADENCIAS, ...L.MODOS, ...L.RECURSOS, ...L.GENEROS].map(x => x[1]).concat(L.EMOCIONES.flatMap(e => e[1])).filter(Boolean);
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
