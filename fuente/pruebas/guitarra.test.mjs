import test from 'node:test'; import a from 'node:assert/strict'; import { cuerda } from '../guitarra.js'; import { mezcla } from './medir.mjs';
test('la cuerda queda afinada, no se satura y se apaga como una guitarra', () => {
  for (const sr of [44100, 48000]) for (let m = 36; m <= 88; m += 4) {
    const x = cuerda(m, sr), f = 440 * 2 ** ((m - 69) / 12), r = mezcla(x, sr, f);
    a.ok(Math.abs(r.cents) < 4, `${m} a ${sr}: ${r.cents.toFixed(1)} cents`);
    a.ok(r.pico <= 1.0001 && r.pico > .8, `${m} pico ${r.pico}`);
    a.ok(r.e2 < r.e0 * .6 && r.e2 > 0, `${m} no decae: ${r.e0} ${r.e2}`);
    a.ok(r.brillo2 < r.brillo0, `${m} los agudos deben apagarse antes`);
  }
});
