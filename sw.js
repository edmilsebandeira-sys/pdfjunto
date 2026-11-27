const CACHE = 'pdfjunto-v8';
const BASE = ['/', '/css/app.css', '/css/ajustes.css', '/js/core.js', '/js/organizar.js', '/js/editar.js', '/js/converter.js', '/js/ler.js', '/js/inicio.js', '/js/titulos.js', '/manifest.webmanifest', '/icon.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (/tessdata|traineddata/.test(url.href)) return;
  if (url.origin === location.origin) {
    // Primeiro a rede (para receber sempre a versão nova), depois a cópia guardada
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r.mode === 'navigate' ? '/' : r, c)); }
      return res;
    }).catch(() => caches.match(r.mode === 'navigate' ? '/' : r).then(m => m || caches.match('/'))));
    return;
  }
  // Bibliotecas e letras: primeiro a cópia guardada (as versões estão fixas)
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); }
    return res;
  })));
});
