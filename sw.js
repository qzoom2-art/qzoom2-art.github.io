// Poupa! - abre rápido e funciona sem internet.
// Arquivos com versão no nome (poupa-v30.html) nunca mudam: vêm direto da memória do celular.
// O index e o resto buscam na rede primeiro, com limite de 3 s; sem resposta, usam a cópia guardada.
const C = 'poupa-v3';
const A = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './privacidade.html', './excluir-conta.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(A)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))));
  self.clients.claim();
});

function guarda(r, res) { if (res && res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; }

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
  if (/\/poupa-v\d+\.html$/.test(u.pathname) || /\/img\//.test(u.pathname)) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r).then(res => guarda(r, res))));
    return;
  }
  e.respondWith(new Promise(ok => {
    let feito = false;
    const usaCache = () => caches.match(r).then(m => { if (m && !feito) { feito = true; ok(m); } });
    const t = setTimeout(usaCache, 3000);
    fetch(r).then(res => { clearTimeout(t); guarda(r, res); if (!feito) { feito = true; ok(res); } })
      .catch(() => { clearTimeout(t); caches.match(r).then(m => { if (!feito) { feito = true; ok(m || caches.match('./index.html')); } }); });
  }));
});
