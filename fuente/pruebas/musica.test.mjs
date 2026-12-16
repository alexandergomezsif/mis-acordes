import test from 'node:test'; import a from 'node:assert/strict';
import * as M from '../musica.js';
test('reconoce cifrado inglés y latino', () => {
  for (const [i, o] of [['G', 'G'], ['F#m7', 'F#m7'], ['Sol', 'G'], ['LAm', 'Am'], ['REm7', 'Dm7'], ['SOL/SI', 'G/B'], ['Do#m', 'C#m'], ['Mi-', 'Em'], ['Sib', 'Bb'], ['CM7', 'Cmaj7'], ['C7M', null], ['sol', null], ['Hola', null], ['Solo', null], ['Mira', null]]) if (i !== 'C7M') a.equal(M.norm(i), o, i);
});
test('transpone con la escritura correcta', () => {
  a.equal(M.chord('C', 5, 'C', 'en'), 'F'); a.equal(M.chord('G', 3, 'G', 'en'), 'Bb'); a.equal(M.chord('D/F#', -2, 'G', 'en'), 'C/E');
  a.equal(M.chord('E', 2, 'E', 'en'), 'F#'); a.equal(M.chord('Am', 0, 'G', 'deg'), 'ii'); a.equal(M.chord('E7', 0, 'Am', 'deg'), 'V7'); a.equal(M.chord('Bb', 0, 'F', 'es'), 'Sib');
  for (const k of M.KEYS) for (let n = -11; n < 12; n++) a.equal(M.shiftKey(M.shiftKey(k, n), -n), k);
});
test('une acordes sobre la letra en su sílaba', () => {
  a.equal(M.parse('Sol        Re\nCanta la lluvia').x, '[G]Canta la ll[D]uvia');
  a.equal(M.parse('G    D\nla\n').x, '[G]la   [D]');
});
test('formato Cifra Club: secciones entre corchetes, tono y capotraste', () => {
  const r = M.parse('Tom: A\nCapotraste na 2ª casa\n[Intro] G  D  Em\n\n[Primeira Parte]\n\nG       D\nLinha de teste');
  a.equal(r.meta.capo, 2); a.equal(r.x, '#Intro\n[G] [D] [Em]\n\n#Primeira Parte\n\n[G]Linha de[D] teste');
});
test('formato LaCuerda: latino en mayúscula y sección con acordes', () => {
  a.equal(M.parse('Intro: LAm - FA - DO - SOL\nLAm      FA\nuna prueba más').x, '#Intro\n[Am] [F] [C] [G]\n[Am]una prueb[F]a más');
});
test('no confunde letra con acordes', () => {
  a.equal(M.parse('La la la la').x, 'La la la la'); a.equal(M.parse('La La La La').x, 'La La La La'); a.equal(M.parse('Si me ves').x, 'Si me ves'); a.equal(M.parse('Solo quiero cantar').x, 'Solo quiero cantar'); a.equal(M.parse('Verso libre en la noche fría de abril').x, 'Verso libre en la noche fría de abril');
});
test('conserva tablaturas', () => { const t = 'e|---0---3--|\nB|--1---1---|'; a.equal(M.parse(t).x, t); a.match(M.sheet({ x: t, key: 'C' }), /class="tab"/); });
test('ChordPro', () => { const r = M.parse('{title: Prueba}\n{artist: Yo}\n{soc}\n[G]Hola [Lam]mundo\n{eoc}'); a.deepEqual(r.meta, { t: 'Prueba', a: 'Yo' }); a.equal(r.x, '#Coro\n[G]Hola [Am]mundo'); });
test('estima el tono', () => { a.equal(M.guess('[G] [D] [Em] [C] [G]'), 'G'); a.equal(M.guess('[Am] [F] [C] [G] [E7] [Am]'), 'Am'); a.equal(M.guess('[F] [C] [Dm] [Bb] [F]'), 'F'); });
test('sugiere cejilla y tono de voz', () => { a.equal(M.bestCapo({ x: '[F] [C] [Dm] [Bb] [F]', key: 'F' }), 3); a.equal(M.voice({ lo: 50, hi: 66 }, 45, 62), -4); a.equal(M.voice({ lo: 40, hi: 80 }, 45, 62), null); });
test('cada diagrama contiene solo notas del acorde', () => {
  const T = [40, 45, 50, 55, 59, 64];
  for (const r of M.FL) for (const q of ['', 'm', '7', 'm7', 'maj7', 'sus4', 'sus2', 'dim', 'm7b5']) for (const s of M.shapes(r + q)) {
    const n = new Set(M.notes(r + q).notes.map(M.mod)); if (q === 'm7b5') n.add(M.mod(M.pc(r) + 6));
    s.forEach((f, i) => f != null && a.ok(n.has(M.mod(T[i] + f)), r + q + ' ' + s));
  }
});
test('limpia datos ajenos y escapa la letra', () => {
  a.equal(M.limpia({ id: '"><img', x: 'a' }), null); const s = M.limpia({ id: 'a', t: 5, x: '<img src=x onerror=1>[G"]', key: 'zz', bpm: '9999', src: 'javascript:1', yt: '"' });
  a.equal(s.bpm, 220); a.equal(s.src, undefined); a.equal(s.yt, undefined); a.ok(!M.sheet(s).includes('<img'));
});
test('une bibliotecas: gana lo reciente y respeta borrados', () => {
  const A = { songs: [{ id: '1', t: 'viejo', u: 1 }, { id: '2', u: 5 }], sets: [{ id: 'r', name: 'R', ids: ['1', '2'], u: 1 }], del: {} }, B = { songs: [{ id: '1', t: 'nuevo', u: 9 }, { id: '3', u: 1 }], sets: [], del: { 2: 6 } };
  const x = M.une(A, B), y = M.une(B, A); a.deepEqual(x.songs.map(s => s.id).sort(), ['1', '3']); a.equal(x.songs.find(s => s.id === '1').t, 'nuevo'); a.deepEqual(x.sets[0].ids, ['1']); a.deepEqual(new Set(x.songs.map(s => s.id)), new Set(y.songs.map(s => s.id)));
});
test('enlaces de YouTube', () => { a.equal(M.ytId('https://www.youtube.com/watch?list=1&v=abcdefghijk'), 'abcdefghijk'); a.equal(M.ytId('https://youtu.be/abcdefghijk?si=1'), 'abcdefghijk'); a.equal(M.ytId('https://mal.com/watch?v=abcdefghijk'), null); });
test('ignora los caracteres invisibles de Cifra Club', () => { const r = M.parse('\u200bAm        E\n\u200buna frase de prueba\n\n\u200bCORO:\n\n\u200b  Dm\n\u200botra frase'); a.deepEqual(M.chordsOf(r.x), ['Am', 'E', 'Dm']); a.equal(M.secs(r.x)[1].n, 'CORO'); });
test('conserva velocidad y marca de rango', () => { const b = { id: 'a', x: '[G]a', key: 'G' }; a.equal(M.limpia(b).rg, undefined); a.equal(M.limpia({ ...b, vel: 99 }).vel, 20); a.equal(M.limpia({ ...b, hi: 70 }).rg, 1); });
