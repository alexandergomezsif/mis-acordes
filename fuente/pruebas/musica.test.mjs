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
test('toda posición suena solo con notas del acorde, con su bajo y cuatro dedos', () => {
  const T = [40, 45, 50, 55, 59, 64]; let n = 0;
  for (const r of M.FL) for (const [q] of [...M.TIPOS, ['7M'], ['7(9)'], ['m7(11)'], ['7(13)'], ['4'], ['5+']]) {
    const c = r + q, l = M.shapes(c), { t, req } = M.intervalos(q), ok = new Set(t.map(x => M.mod(M.pc(r) + x)));
    a.ok(l.length >= 3, `${c}: ${l.length} variantes`);
    for (const p of l) {
      n++; const so = p.map((f, i) => f == null ? null : M.mod(T[i] + f)).filter(x => x != null);
      a.ok(so.every(x => ok.has(x)), c + ' ' + M.lee(p)); a.equal(so[0], M.pc(r), c + ' bajo ' + M.lee(p)); a.ok(req.every(x => so.includes(M.mod(M.pc(r) + x))), c + ' completo ' + M.lee(p));
      const g = M.dedos(p); a.ok(g && Math.max(0, ...g.d) <= 4, c + ' dedos ' + M.lee(p)); const f = p.filter(x => x > 0); if (f.length) a.ok(Math.max(...f) - Math.min(...f) <= 3, c);
    }
  }
  console.log(n + ' posiciones revisadas');
});
test('las posiciones conocidas salen primero, con sus dedos', () => {
  const L = c => M.lee(M.shapes(c)[0]);
  for (const [c, p] of [['C', 'x 3 2 0 1 0'], ['G', '3 2 0 0 0 3'], ['F', '1 3 3 2 1 1'], ['Bm', 'x 2 4 4 3 2'], ['F#m', '2 4 4 2 2 2'], ['Bb', 'x 1 3 3 3 1']]) a.equal(L(c), p, c);
  a.deepEqual(M.dedos([null, 3, 2, 0, 1, 0]).d, [0, 3, 2, 0, 1, 0]); a.deepEqual(M.dedos([1, 3, 3, 2, 1, 1]), { d: [1, 3, 4, 2, 1, 1], ceja: [0, 5, 1] });
  for (const c of ['G/B', 'D/F#', 'C/E', 'Am/G']) { const p = M.shapes(c)[0]; a.ok(p, c); a.equal(M.mod(M.suena(p)[0]), M.pc(c.split('/')[1]), c + ' ' + M.lee(p)); }
});
test('intervalos', () => { const I = q => [...M.intervalos(q).t].sort((x, y) => x - y).join(); for (const [q, o] of [['', '0,4,7'], ['m', '0,3,7'], ['7M', '0,4,7,11'], ['maj9', '0,2,4,7,11'], ['m7', '0,3,7,10'], ['m7b5', '0,3,6,10'], ['dim7', '0,3,6,9'], ['9', '0,2,4,7,10'], ['add9', '0,2,4,7'], ['6', '0,4,7,9'], ['7(9)', '0,2,4,7,10'], ['7b9', '0,1,4,7,10'], ['sus4', '0,5,7'], ['7sus4', '0,5,7,10'], ['4', '0,5,7'], ['aug', '0,4,8'], ['5+', '0,4,8'], ['5', '0,7'], ['13', '0,4,7,9,10'], ['7#9', '0,3,4,7,10']]) a.equal(I(q), o, q); a.equal(M.norm('C7/9'), 'C7(9)'); a.equal(M.norm('C/G'), 'C/G'); });
test('afinación: cambia posiciones sin cambiar el tono', () => { const s = { x: '[G]a', key: 'G', af: 1 }; a.match(M.sheet(s), />Ab</); a.equal(M.AFINA[1][2], 'Eb Ab Db Gb B Eb'.replace('B ', 'Bb ')); a.equal(M.AFINA[2][2], 'D G C F A D'); });
test('corregir una línea va y vuelve en cualquier tono', () => { for (const k of ['G', 'Am', 'F', 'Bb', 'E']) for (let n = -6; n < 7; n++) { const s = { key: k, n, capo: 2 }, l = M.aGuardado('[Am]una [D/F#]prueba', { key: 'G' }); const v = M.aVista(l, s); a.equal(M.aVista(M.aGuardado(v, s), s), v); } a.deepEqual(M.malos('[G]a [H]b [Sol]c'), ['H']); });
test('limpia datos ajenos y escapa la letra', () => {
  a.equal(M.limpia({ id: '"><img', x: 'a' }), null); const s = M.limpia({ id: 'a', t: 5, x: '<img src=x onerror=1>[G"]', key: 'zz', bpm: '9999', src: 'javascript:1', yt: '"' });
  a.equal(s.bpm, 220); a.equal(s.src, undefined); a.equal(s.yt, undefined); a.ok(!M.sheet(s).includes('<img'));
});
test('une bibliotecas: gana lo reciente y respeta borrados', () => {
  const A = { songs: [{ id: '1', t: 'viejo', u: 1 }, { id: '2', u: 5 }], sets: [{ id: 'r', name: 'R', ids: ['1', '2'], u: 1 }], del: {} }, B = { songs: [{ id: '1', t: 'nuevo', u: 9 }, { id: '3', u: 1 }], sets: [], del: { 2: 6 } };
  const x = M.une(A, B), y = M.une(B, A); a.deepEqual(x.songs.map(s => s.id).sort(), ['1', '3']); a.equal(x.songs.find(s => s.id === '1').t, 'nuevo'); a.deepEqual(x.sets[0].ids, ['1']); a.deepEqual(new Set(x.songs.map(s => s.id)), new Set(y.songs.map(s => s.id)));
});
test('enlaces de YouTube', () => { a.equal(M.ytId('https://www.youtube.com/watch?list=1&v=abcdefghijk'), 'abcdefghijk'); a.equal(M.ytId('https://youtu.be/abcdefghijk?si=1'), 'abcdefghijk'); a.equal(M.ytId('https://mal.com/watch?v=abcdefghijk'), null); });
test('saca el video del código de una página', () => {
  a.equal(M.ytEn('<iframe id="yt-player-mount" src="https://www.youtube.com/embed/TM2PPsAkLWg?playsinline=1&amp;enablejsapi=1"></iframe>'), 'TM2PPsAkLWg');
  a.equal(M.ytEn('<img src="https://i.ytimg.com/vi/aaaaaaaaaaa/hq.jpg"><iframe src="https://www.youtube.com/embed/bbbbbbbbbbb"></iframe>'), 'bbbbbbbbbbb');
  a.equal(M.ytEn('<p>sin video</p>'), null);
});
test('ignora los caracteres invisibles de Cifra Club', () => { const r = M.parse('\u200bAm        E\n\u200buna frase de prueba\n\n\u200bCORO:\n\n\u200b  Dm\n\u200botra frase'); a.deepEqual(M.chordsOf(r.x), ['Am', 'E', 'Dm']); a.equal(M.secs(r.x)[1].n, 'CORO'); });
test('conserva velocidad y marca de rango', () => { const b = { id: 'a', x: '[G]a', key: 'G' }; a.equal(M.limpia(b).rg, undefined); a.equal(M.limpia({ ...b, vel: 99 }).vel, 20); a.equal(M.limpia({ ...b, hi: 70 }).rg, 1); });

test('busca por título, autor y letra, sin tildes, en desorden y con un error', () => {
  const L = [{ id: '1', t: 'Canción del río', a: 'José Pérez', x: '#Verso\n[G]Una barca [D]sola en la orilla' }, { id: '2', t: 'Orilla', a: 'Ana Ríos', x: '[C]otra cosa' }, { id: '3', t: 'Barcarola', a: '', x: '[C]nada' }], ids = q => M.busca(L, q).map(x => x.s.id);
  a.deepEqual(ids('perez cancion'), ['1']); a.equal(ids('orilla')[0], '2'); a.ok(ids('orilla').includes('1')); a.equal(M.busca(L, 'barca sola')[0].l, 'Una barca sola en la orilla');
  a.deepEqual(ids('cansion'), ['1']); a.deepEqual(ids('peerz'), ['1']); a.deepEqual(ids('zzzz'), []); a.equal(ids('').length, 3);
});
test('conserva compás y pulsos por acorde', () => { const b = { id: 'a', x: '[G]a', key: 'G' }; a.equal(M.limpia({ ...b, cp: 3, pa: 6 }).cp, 3); a.equal(M.limpia({ ...b, pa: 6 }).pa, 6); a.equal(M.limpia({ ...b, cp: 5 }).cp, undefined); });

test('elige la grabación original entre los videos encontrados', () => {
  const l = [['a'.repeat(11), 'Manuel Medrano - Bajo el Agua KARAOKE', 'Sing'], ['b'.repeat(11), 'Cómo tocar Bajo el agua - Manuel Medrano (acordes)', 'Profe'], ['c'.repeat(11), 'Bajo El Agua (cover) Manuel Medrano', 'Ana'], ['d'.repeat(11), 'Manuel Medrano - Bajo El Agua (Video Oficial)', 'Manuel Medrano'], ['e'.repeat(11), 'Bajo el Agua &amp; más, 1 hora', 'X']].map(([v, t, c]) => ({ v, t, c, s: 200 }));
  const r = M.ordenaVideos(l, 'Bajo El Agua', 'Manuel Medrano'); a.equal(r[0].v[0], 'd'); a.ok(r[0].seguro); a.ok(!r.slice(1).some(x => x.seguro && x.p >= r[0].p));
  a.equal(M.ordenaVideos([{ v: 'f'.repeat(11), t: 'Otra cosa', c: 'Z', s: 200 }], 'Bajo El Agua', 'Manuel Medrano')[0].seguro, false);
  a.equal(M.ordenaVideos([{ v: 'mal', t: 'x' }], 'x', 'y').length, 0);
});
