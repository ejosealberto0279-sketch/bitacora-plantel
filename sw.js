/* Bitácora del plantel – service worker: guarda la app para abrirla sin internet.
 * Nunca guarda respuestas del servidor (datos): esos viven cifrados en IndexedDB. */
const VERSION = 'bp-0.4-cai18';
const ARCHIVOS = ['./', './index.html', './css/app.css', './mas.html', './logo-cai.svg', './js/comun.js', './js/seguridad.js', './js/datos.js', './js/principal.js', './js/agenda.js', './js/mas.js', './manifest.webmanifest', './icono.svg', './icono-192.png', './icono-512.png', './logos/propuesta-1.jpg', './logos/propuesta-2.jpg', './logos/propuesta-3.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // el servidor de datos va directo a la red
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
