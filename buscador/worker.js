// Buscador unificado para Cloudflare Workers. Consulta el índice de Brave y devuelve enlaces; no lee ni copia las páginas.
// Secretos: BRAVE_KEY (clave de Brave Search API) y CLAVE (una contraseña tuya, larga).
// Variable: ORIGEN (dirección de tu app sin la carpeta, por ejemplo https://usuario.github.io)
const SITIOS = { 'lacuerda.net': 'LaCuerda', 'cifraclub.com': 'Cifra Club', 'cifraclub.com.br': 'Cifra Club', 'acordesweb.com': 'AcordesWeb', 'e-chords.com': 'E-Chords', 'ultimate-guitar.com': 'Ultimate Guitar', 'songsterr.com': 'Songsterr', 'chordify.net': 'Chordify' };
const PRINCIPALES = ['LaCuerda', 'Cifra Club'];
const dominio = h => Object.keys(SITIOS).find(d => h === d || h.endsWith('.' + d));
async function brave(q, env) {
  const r = await fetch('https://api.search.brave.com/res/v1/web/search?count=20&q=' + encodeURIComponent(q), { headers: { Accept: 'application/json', 'X-Subscription-Token': env.BRAVE_KEY } });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'La clave de Brave no es válida.' : r.status === 402 || r.status === 429 ? 'Se agotó el crédito o el límite de Brave.' : 'Brave respondió ' + r.status + '.');
  const d = await r.json();
  return (d.web?.results || []).flatMap(x => {
    try { const u = new URL(x.url), s = dominio(u.hostname); return s && u.protocol === 'https:' && u.pathname.length > 1 ? [{ titulo: String(x.title).replace(/<[^>]+>/g, ''), url: u.href, sitio: SITIOS[s] }] : []; } catch { return []; }
  });
}
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ORIGEN || 'null', 'Access-Control-Allow-Headers': 'X-Clave', Vary: 'Origin', 'Cache-Control': 'no-store' };
    const json = (d, status = 200) => Response.json(d, { status, headers: cors });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!env.CLAVE || req.headers.get('X-Clave') !== env.CLAVE) return json({ error: 'Contraseña incorrecta.' }, 401);
    const q = (new URL(req.url).searchParams.get('q') || '').replace(/\b(OR|AND|NOT)\b|\w+:/g, ' ').trim().slice(0, 120);
    if (!q) return json({ resultados: [] });
    try {
      // Una consulta para todos los sitios y otra solo si falta alguno de los principales: entre 1 y 3 por búsqueda.
      const todos = await brave(`${q} acordes ` + Object.keys(SITIOS).map(d => 'site:' + d).join(' OR '), env);
      const faltan = PRINCIPALES.filter(n => !todos.some(x => x.sitio === n));
      const extra = await Promise.all(faltan.map(n => brave(`${q} site:${Object.keys(SITIOS).find(d => SITIOS[d] === n)}`, env).catch(() => [])));
      const vistos = new Set();
      return json({ resultados: [...todos, ...extra.flat()].filter(x => !vistos.has(x.url) && vistos.add(x.url)) });
    } catch (e) { return json({ error: e.message }, 502); }
  }
};
