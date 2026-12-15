import test from 'node:test'; import a from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const lee = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('el uso sin internet incluye todos los archivos publicados', () => {
  const s = lee('sw.js'), b = JSON.parse(/BASE = (\[.*?\])/.exec(s)[1].replace(/'/g, '"'));
  for (const f of b) if (f !== './') a.ok(existsSync(new URL('../../' + f, import.meta.url)), f);
  for (const m of lee('index.html').matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"#]+)"/g)) a.ok(b.includes(m[1]), m[1]);
  a.match(s, /addEventListener\('fetch'/);
});
test('la página es autónoma', () => { const h = lee('index.html'); a.ok(!/<!--(HASH|ESTILO|GUIONES)-->/.test(h)); a.ok(!/type="module"/.test(h)); });
