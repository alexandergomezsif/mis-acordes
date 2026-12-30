import test from 'node:test'; import a from 'node:assert/strict';
import { silabas, mide, rima } from '../metrica.js'; import { plan, GEN, ESTILOS, PASOS, instrucciones, cancionEscrita, conAcordes, fuertes } from '../compositor.js'; import { KEYS } from '../musica.js';
const s = w => silabas(w).map(x => x.t).join('-');
test('separa en sílabas', () => { for (const x of 'ca-sa gui-ta-rra que-rer can-ción pa-ís a-ho-ra po-e-ta cons-truc-ción trans-por-te a-bra-zo Pa-ra-guay hue-vo ci-güe-ña e-xa-men llu-via le-í-a gue-rra ins-tan-te a-quí ai-re muy cal-le'.replace('cal-le', 'ca-lle').split(' ')) a.equal(s(x.replace(/-/g, '')), x); });
test('mide versos con sinalefa y ley del acento final', () => {
  for (const [v, n, f] of [['Vino a verme una mañana', 8, 'llana'], ['Volverán las oscuras golondrinas', 11, 'llana'], ['en tu balcón sus nidos a colgar', 11, 'aguda'], ['No sé si volverás', 7, 'aguda'], ['Te esperé en la esquina de siempre', 9, 'llana'], ['Caminante, no hay camino', 8, 'llana'], ['Juventud, divino tesoro', 9, 'llana'], ['la noche cayó pálida', 7, 'esdrújula']]) { const m = mide(v); a.equal(m.n, n, v); a.equal(m.fin, f, v); }
  a.equal(mide('').n, 0); a.equal(mide('123 ...').n, 0);
});
test('reconoce la rima', () => {
  a.equal(rima('ventana', 'campana').r, 'consonante'); a.equal(rima('mañana', 'calma').r, 'asonante'); a.equal(rima('casa', 'perro').r, ''); a.equal(rima('casa', 'casa').r, 'misma'); a.equal(rima('lluvia', 'rubia').r, 'consonante'); a.equal(rima('puerta', 'abierta').r, 'consonante');
  a.equal(rima('corazón', 'razón').floja, 'muy usada'); a.match(rima('cantando', 'llorando').floja, /ando/); a.equal(rima('aquí', 'allí').r, 'consonante');
});
test('todo género, forma, rima, duración y emoción da un plan completo', () => {
  const op = id => PASOS.flatMap(p => p[2]).find(x => x[0] === id)[3]; let n = 0;
  for (const [gen, est] of Object.keys(GEN).flatMap(g => [[g, ''], ...Object.keys(ESTILOS[g] || {}).map(e => [g, e])])) for (const forma of op('forma')) for (const rm of op('rima')) for (const dura of op('dura')) {
    const em = op('em1'), r = { gen, est, forma, rima: rm, dura, em1: em[n % 12], em2: em[n++ * 5 % 12] }, p = plan(r, KEYS[n % 12]); a.equal(p.gen, est || gen);
    for (const x of p.orden) { const y = p.partes[x]; a.equal(y.esq?.length, y.ver, `${gen} ${forma} ${rm} ${x}`); a.ok(y.ac.length >= 2 && y.ac.every(Boolean)); }
    a.ok(p.min >= .5 && p.min < 8, `${gen} ${forma} ${dura} ${p.min}`); a.ok(!/undefined|NaN|null/.test(instrucciones(r, p)));
  }
});
test('el molde reproduce acentos clásicos', () => { const p = plan({ gen: 'Pop' }).pie, i = n => fuertes(n, p).flatMap((x, j) => x ? [j + 1] : []); a.deepEqual(i(8), [3, 7]); a.deepEqual(i(11), [2, 6, 10]); });
test('guarda la letra con los acordes en su sílaba', () => {
  const p = plan({ gen: 'Pop', em1: 'Alegría' }); a.equal(conAcordes('Vino a verme una mañana', p.partes.V1, 0, p.pie), '[C]Vino a verme una ma[F]ñana');
  const x = cancionEscrita(p, { V1: ['Vino a verme una mañana'], C: ['No sé si volverás'] }); a.equal((x.match(/#Coro/g) || []).length, 3); a.ok(!/undefined/.test(x));
});
test('un estilo de otro género no se aplica', () => a.equal(plan({ gen: 'Salsa', est: 'Punk' }).gen, 'Salsa'));
