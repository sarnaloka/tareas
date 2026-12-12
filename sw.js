// Cambia este número cada vez que subas una versión nueva de index.html
const VERSION = 'tareas-2.8.0';
const FILES = ['./', './index.html', './manifest.json', './logo.svg', './pick23.js', './logo-oscuro.svg', './css/app.css', './css/sistema.css', './css/temas.css', './js/nucleo.js', './js/interfaz.js', './js/sobre.js', './js/hoy.js', './js/tareas.js', './js/rutinas.js', './js/recepcion.js', './js/comunicacion.js', './js/listados.js', './js/ajustes.js', './js/buscador.js', './js/arranque.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './herramientas/tools.css', './herramientas/caja23.js', './herramientas/horas23.js', './herramientas/caja.html', './herramientas/horas.html', './herramientas/festival.html', './vendor/jspdf.umd.min.js', './vendor/jspdf.plugin.autotable.min.js', './vendor/xlsx.full.min.js', './vendor/fuentes/fuentes.css', './vendor/fuentes/atkinson-hyperlegible-latin-400-normal.woff2', './vendor/fuentes/atkinson-hyperlegible-latin-700-normal.woff2', './vendor/fuentes/atkinson-hyperlegible-latin-ext-400-normal.woff2', './vendor/fuentes/atkinson-hyperlegible-latin-ext-700-normal.woff2', './vendor/fuentes/figtree-latin-400-normal.woff2', './vendor/fuentes/figtree-latin-ext-400-normal.woff2', './vendor/fuentes/figtree-latin-500-normal.woff2', './vendor/fuentes/figtree-latin-ext-500-normal.woff2', './vendor/fuentes/figtree-latin-600-normal.woff2', './vendor/fuentes/figtree-latin-ext-600-normal.woff2', './vendor/fuentes/geist-mono-latin-400-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // La app: primero la red (para coger versiones nuevas), si no hay conexión, la copia guardada
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
    return;
  }
  // La letra de Google Fonts: se guarda la primera vez
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); return res; })));
  }
});
