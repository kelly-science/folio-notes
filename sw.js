const CACHE="folio-dev-v1";
const ASSETS=/* BUILD_ASSETS */ ["./","./pencil-v0.1.21.js","./stroke-render-v0.1.21.js","./live-ink-v0.1.21.js","./tile-render-v0.1.21.js","./ink-worker-v0.1.21.js","./progressive-ink-v0.1.21.js","./save-snapshot-v0.1.21.js","./index.html","./style.css","./app.js","./storage-backup-v0.1.31.js","./interactions-v0.1.9.js","./laser-v0.1.6.js","./reliability-v0.1.31.js","./rendering-v0.1.14.js","./ink-v0.1.16.js","./ink-cache-v0.1.14.js","./backup-client-v0.1.31.js","./backup-worker-v0.1.31.js","./eyedropper-v0.1.20.js","./manifest.webmanifest","./icons/tool-pen-v0.1.31.png","./icons/tool-eraser-v0.1.31.png","./icons/tool-pencil-v0.1.31.png","./icons/tool-highlighter-v0.1.31.png","./icons/tool-laser-v0.1.31.png","./icons/icon-192.png","./icons/icon-512.png","./icons/folio-notebook-clear-192.png","./icons/folio-notebook-clear-512.png","./icons/folio-notebook-clear-maskable-512.png","./icons/folio-notebook-clear-header.png"];
const scope=new URL(self.registration.scope);
const owned=new Set(ASSETS.map(p=>new URL(p,scope).href));
// Only activate a replacement after the user requests it (or old windows close).
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(ASSETS.map(p=>new Request(new URL(p,scope),{cache:'reload'})))}catch(error){await caches.delete(CACHE);throw error}
})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
// Keep previous caches: another open editor can still require its versioned PDF worker.
// Remove obsolete Folio caches only when the user explicitly manages browser storage.
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 const relative=url.pathname.slice(scope.pathname.length);
 // The published version is a live network check, never an offline cache result.
 if(relative==='version.json'){e.respondWith(fetch(req,{cache:'no-store'}));return}
 const navigation=req.mode==='navigate';
 const isVersioned=/^(?:app-v[\d.]+\.js|(?:pencil|stroke-render|live-ink|tile-render|ink-worker|progressive-ink|save-snapshot)-v[\d.]+\.js|backup-(?:client|worker)-v[\d.]+\.js|eyedropper-v[\d.]+\.js|storage-backup-v[\d.]+\.js|ink-v[\d.]+\.js|reliability-v[\d.]+\.js|style-v[\d.]+\.css|vendor\/(?:v[\d.]+|pdfjs-[\d.]+-pdflib-[\d.]+)\/)/.test(relative);
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const fallback=async()=>{
   if(navigation)return (await cache.match(new URL('index.html',scope)))||Response.error();
   const hit=await cache.match(req);if(hit)return hit;
   // Exact versioned URL only; never substitute a worker from another release.
   if(isVersioned)for(const key of await caches.keys()){if(key!==CACHE&&key.startsWith('folio-')){const old=await (await caches.open(key)).match(req);if(old)return old}}
   return null;
  };
  // Immutable release files may use their exact precache entry. Explicit retry URLs
  // and diagnostics bypass cache-first behavior and go directly to the host.
  if(isVersioned&&!url.search&&req.cache!=='reload'&&req.cache!=='no-store'){const hit=await fallback();if(hit)return hit}
  try{
   const response=await fetch(req,{cache:'no-store'});
   if(response.ok)return response;
   if(navigation||response.status>=500){const hit=await fallback();if(hit)return hit}
   return response;
  }catch(error){const hit=await fallback();if(hit)return hit;throw error}
 })());
});
