// Fresh when online, last copy when offline. Model files never change under the same name, so the copy wins.
const C='inso-orders-1',BASE=['./','manifest.webmanifest','icon-192.png','logo.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const fixed=/\/[0-9a-f]{16}\.bin$/.test(u.pathname);
 e.respondWith(caches.open(C).then(async c=>{const key=u.origin+u.pathname;
  if(fixed){const h=await c.match(key);if(h)return h}
  try{const r=await fetch(e.request.mode==='navigate'?key:e.request,{cache:fixed?'default':'no-cache'});if(r.ok)c.put(key,r.clone());return r}
  catch(x){const h=await c.match(key);if(h)return h;throw x}}))});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}e.waitUntil(self.registration.showNotification(d.t||'印獸訂單',{body:d.b||'',icon:'icon-192.png',lang:'zh-Hant-TW'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
self.addEventListener('message',e=>{if(e.data&&e.data.keep)caches.open(C).then(async c=>{for(const r of await c.keys())if(/\/[0-9a-f]{16}\.bin$/.test(r.url)&&!e.data.keep.some(k=>r.url.endsWith('/'+k)))c.delete(r)})});
