// Deja la app completa en el equipo. Sube VERSION cuando publiques cambios.
const VERSION = 'mis-acordes-36';
const BASE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'iconos/192.png', 'iconos/512.png', 'iconos/180.png', 'ayuda/buscar.webp', 'ayuda/paginas.webp', 'ayuda/boton.webp', 'ayuda/clic.webp', 'ayuda/copiar.webp', 'ayuda/pegar.webp', 'ayuda/guardar.webp', 'ayuda/acordes.webp', 'ayuda/tono.webp', 'ayuda/video.webp', 'ayuda/repertorio.webp', 'ayuda/perfil.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mis-acordes-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
