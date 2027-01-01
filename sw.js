/* Service worker del Panel de Gestión: guarda la app para abrirla sin internet.
   Abre al instante con la copia guardada y, si hay internet, la actualiza en segundo plano.
   Los datos (Supabase) NO pasan por aquí. Para forzar actualización en todos: cambia VERSION. */
const VERSION = 'panel-v2';
const ARCHIVOS = ['./', './index.html', './config.js', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './version.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  if (u.searchParams.has('red')) return;   /* consulta de la última versión publicada (version.json?red=...): siempre directo a GitHub */
  e.respondWith(caches.open(VERSION).then(async c => {
    const guardado = await c.match(r, { ignoreSearch: true });
    const red = fetch(r).then(resp => { if (resp && resp.ok) c.put(r, resp.clone()); return resp; }).catch(() => null);
    if (guardado) { e.waitUntil(red); return guardado; }
    const resp = await red;
    return resp || (r.mode === 'navigate' ? c.match('./index.html') : Response.error());
  }));
});
