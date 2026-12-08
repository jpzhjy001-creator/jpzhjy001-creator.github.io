/* 野田美甲 · 门店管理：图标能装到桌面 + 断网也能开门做生意
   v10：收银加核销与分两笔收；外壳缓存换版本，手机上才会拿到新版 */
const CACHE = 'yeda-admin-v10';
const SHELL = ['./admin.html', './staff.html', './manifest.webmanifest', './manifest-staff.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png', './icon-512-mask.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    /* 一个一个存，哪个失败也不影响其它（老手机不支持某个格式很常见） */
    return Promise.all(SHELL.map(function(u){
      return c.add(new Request(u, { cache: 'reload' })).catch(function(){});
    }));
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; })
      .map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function offlinePage(){
  return '<!doctype html><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<title>野田美甲 · 没网</title>' +
  '<div style="font:16px/1.9 -apple-system,sans-serif;padding:28px 22px;color:#3a2b30;background:#fdf7f8;min-height:100vh">' +
  '<div style="font-size:19px;font-weight:700;margin-bottom:10px">这台手机现在没网</div>' +
  '<div>店里的账本还在手机里，一联网就能用。</div>' +
  '<div style="margin-top:6px">请连上店里的 WiFi，或者打开流量，再点下面。</div>' +
  '<div style="margin-top:22px"><a href="./admin.html" style="display:inline-block;padding:13px 22px;border-radius:12px;background:#ce7896;color:#fff;text-decoration:none">再试一次</a></div>' +
  '</div>';
}

async function fromCache(req, pathname){
  const cache = await caches.open(CACHE);
  let hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  if (pathname && pathname !== '/'){
    hit = await cache.match(pathname, { ignoreSearch: true });
    if (hit) return hit;
  }
  /* 分不清是哪个入口时，先给能用的那一个，别给报错页 */
  return (await cache.match('./staff.html')) || (await cache.match('./admin.html')) ||
         (await cache.match('./admin.html', { ignoreSearch: true })) || null;
}

function isNav(req, u){
  if (req.mode === 'navigate') return true;
  if (u.pathname === '/') return true;
  return /\/[^\/]*\.html$/.test(u.pathname);
}

self.addEventListener('fetch', function(e){
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;

  if (isNav(req, u)){
    e.respondWith((async function(){
      try {
        const net = await Promise.race([
          fetch(req),
          new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('slow')); }, 4500); })
        ]);
        if (net && net.ok){
          const c = net.clone();
          caches.open(CACHE).then(function(x){ x.put(req, c); }).catch(function(){});
        }
        return net;
      } catch (err){
        const hit = await fromCache(req, u.pathname);
        if (hit) return hit;
        return new Response(offlinePage(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  if (/\.(png|jpg|jpeg|webp|svg|webmanifest|js|css|ico)$/.test(u.pathname)){
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(function(r){
      if (r) return r;
      return fetch(req).then(function(res){
        if (res && res.ok){
          const c = res.clone();
          caches.open(CACHE).then(function(x){ x.put(req, c); }).catch(function(){});
        }
        return res;
      });
    }));
  }
});
