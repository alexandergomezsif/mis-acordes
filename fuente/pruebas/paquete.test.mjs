import test from 'node:test'; import a from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const lee = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('el uso sin internet incluye todos los archivos publicados', () => {
  const s = lee('sw.js'), b = JSON.parse(/BASE = (\[.*?\])/.exec(s)[1].replace(/'/g, '"'));
  for (const f of b) if (f !== './') a.ok(existsSync(new URL('../../' + f, import.meta.url)), f);
  for (const m of lee('index.html').matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"#]+)"/g)) a.ok(b.includes(m[1]), m[1]);
  a.match(s, /addEventListener\('fetch'/);
});
test('la página es autónoma', () => { const h = lee('index.html'); a.ok(!/<!--(HASH|ESTILO|GUIONES)-->/.test(h)); a.ok(!/type="module"/.test(h)); });
test('cada identificador es único y todos los botones del código existen', () => {
  const h = lee('fuente/plantilla.html'), ids = [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); a.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
  const j = lee('fuente/app.js'), din = ['busca', 'lsheet', 'sheet'], on = /const ON = \{([\s\S]*?)\n\};/.exec(j)[1];
  for (const m of j.matchAll(/\$\('([\w]+)'\)/g)) a.ok(ids.includes(m[1]) || din.includes(m[1]), 'falta ' + m[1]);
  for (const m of on.matchAll(/(?:^|[,{]\s*)([a-zA-Z]+\d?): (?:\(|async)/g)) a.ok(ids.includes(m[1]), 'botón sin sitio: ' + m[1]);
});
