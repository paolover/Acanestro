// Dati: prima la rete, poi l'ultima copia salvata. Così l'app si apre anche offline.
const C = 'acanestro-26';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icons/192.png', 'data/league.json', 'data/photos.json', 'data/palazzetti.json', 'data/wiki.json', 'data/regolamento.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Se sostituisce una versione precedente, ricarica le pagine aperte: così si vede subito quella nuova.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(x => x !== C);
  await Promise.all(old.map(x => caches.delete(x)));
  await self.clients.claim();
  if (old.length) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.origin + u.pathname;
  // no-cache: GitHub Pages lascia i file validi 10 minuti nel browser, qui si chiede sempre se sono cambiati.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, copy))); }
    return r;
  }).catch(async () => (await caches.match(key)) || Response.error()));
});
