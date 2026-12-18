// Deja la app completa en el equipo. Sube VERSION cuando publiques cambios.
const VERSION = 'mis-acordes-35';
const BASE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'iconos/192.png', 'iconos/512.png', 'iconos/180.png', 'ayuda/1.webp', 'ayuda/2.webp', 'ayuda/3.webp', 'ayuda/4.webp', 'ayuda/5.webp', 'ayuda/6.webp', 'ayuda/7.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mis-acordes-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
