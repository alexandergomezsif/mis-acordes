import test from 'node:test'; import a from 'node:assert/strict'; import w from '../../buscador/worker.js'; import { porSitio, tituloWeb } from '../musica.js';
const env = { ORIGEN: 'https://yo.github.io', CLAVE: 'x', BRAVE_KEY: 'k' }, rq = (u, h) => new Request('https://b.test/' + u, { headers: h }), H = { 'X-Clave': 'x' };
test('contraseña, filtro de sitios y consulta extra si falta un principal', async () => {
  a.equal((await w.fetch(rq('?q=a'), env)).status, 401);
  const qs = []; globalThis.fetch = async (u, o) => { const q = new URL(u).searchParams.get('q'); qs.push(q); a.equal(o.headers['X-Subscription-Token'], 'k'); return Response.json({ web: { results: q.includes(' OR ') ? [{ title: '<strong>Tema</strong>', url: 'https://acordes.lacuerda.net/a/b' }, { title: 'x', url: 'https://nolacuerda.net/a' }] : [{ title: 'Tema - Autor - Cifra Club', url: 'https://www.cifraclub.com/a/b/' }] } }); };
  const r = await w.fetch(rq('?q=tema', H), env), d = await r.json();
  a.equal(qs.length, 2); a.deepEqual(d.resultados.map(x => x.sitio), ['LaCuerda', 'Cifra Club']); a.equal(d.resultados[0].titulo, 'Tema'); a.equal(r.headers.get('Access-Control-Allow-Origin'), env.ORIGEN);
});
test('informa crédito agotado', async () => { globalThis.fetch = async () => new Response('', { status: 429 }); const r = await w.fetch(rq('?q=a', H), env); a.equal(r.status, 502); a.match((await r.json()).error, /crédito/); });
test('agrupa por sitio sin repetir', () => a.deepEqual(porSitio([{ url: '1', sitio: 'Cifra Club' }, { url: '2', sitio: 'LaCuerda' }, { url: '1', sitio: 'Cifra Club' }]).map(x => [x[0], x[1].length]), [['LaCuerda', 1], ['Cifra Club', 1]]));
test('limpia títulos', () => {
  for (const [i, o] of [['LA BAMBA: Acordes y Letra para Guitarra, Piano y Ukulele (los Lobos)', ['LA BAMBA', 'los Lobos']], ['La Bamba (acordes) - Los Lobos - Cifra Club', ['La Bamba', 'Los Lobos']], ['Mi tema - Mi autor - Cifra Club', ['Mi tema', 'Mi autor']], ['MI TEMA (part. Otro Cantante) (acordes) - Mi autor - Cifra Club', ['MI TEMA', 'Mi autor']], ['Mi tema (feat. Otro) - Mi autor - Cifra Club', ['Mi tema', 'Mi autor']], ['MI TEMA: Acordes y Letra (Mi Autor) - LaCuerda', ['MI TEMA', 'Mi Autor']], ['Mi tema chords by Mi Autor @ Ultimate-Guitar.Com', ['Mi tema', 'Mi Autor']], ['La guitarra - Yo | Cifra Club', ['La guitarra', 'Yo']], ['Bajo la luna', ['Bajo la luna']]]) a.deepEqual(tituloWeb(i), o);
  a.ok(tituloWeb('Acordes')[0]);
});
