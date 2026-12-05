// Poupa! - funcionamento offline. Busca a versão nova na rede e usa a cópia guardada sem internet.
const C = 'poupa-v2';
const A = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './privacidade.html', './excluir-conta.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(A)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) {
    // Fontes e biblioteca do Firebase: guarda depois da primeira vez. Login e banco de dados não passam por aqui.
    if (/fonts\.(googleapis|gstatic)\.com|www\.gstatic\.com\/firebasejs\//.test(r.url)) {
      e.respondWith(caches.open(C).then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
    }
    return;
  }
  e.respondWith(
    fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
  );
});
