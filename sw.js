/* 野田美甲 · 门店管理：只为了让图标能装到桌面 + 断网也能打开外壳 */
const CACHE = 'yeda-admin-v7';
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(admin|staff)\.html$/.test(u.pathname) || u.pathname === '/'){
    e.respondWith(fetch(e.request).then(function(r){
      var c = r.clone(); caches.open(CACHE).then(function(x){ x.put(e.request, c); });
      return r;
    }).catch(function(){ return caches.match(e.request); }));
    return;
  }
  if (/\.(png|webmanifest|js)$/.test(u.pathname)){
    e.respondWith(caches.match(e.request).then(function(r){ return r || fetch(e.request); }));
  }
});
