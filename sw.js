/* SFW Step 46 offline shell. No POST, cloud, authentication or document records are cached. */
const CACHE='sfw-shell-step62-12-compact-desktop-layout';
const SHELL=["./sfw-order-sheet.css","./sfw-order-sheet.js","./worker-payments.html","./sfw-worker-payments-icon.webp","./sfw-worker-panel.css","./sfw-worker-panel.js","./sfw-step59.css","./sfw-step59-zoom.js","./sfw-mobile-a4-fix.css","./sfw-step54.css","./sfw-mould.css", "./sfw-mobile-fit.css", "./sfw-whatsapp-preview-v51.jpg", "./sfw-job-tracker.js", "./sfw-quotation-registry.js", "./sfw-job-tracker.css", "./apple-touch-icon.png", "./cloud/cloud-client.js","./cloud/live-sync.js", "./documents.html", "./favicon-16x16.png", "./favicon-32x32.png", "./favicon.ico", "./icon-192.png", "./icon-512.png", "./icon-maskable-192.png", "./icon-maskable-512.png", "./image/0123 copy.png", "./image/Delivery Sheet.jpg", "./image/Logo01.png", "./image/Logo02.png", "./image/favicon.ico", "./image/html2pdf.bundle.min.js", "./image/qrcode-offline.js", "./image/sign.png", "./image/tailwind.min.js", "./index.html", "./sfw-logo-2.0.png", "./sfw-icon-solid.png", "./sfw-pwa.js", "./sfw-security-design.css", "./sfw-security.js", "./sfw-social-preview.jpg", "./sfw-stamp-library.js", "./sfw-step41-ui.js", "./sfw-step41.css", "./sfw-templates.css", "./sfw-theme-design.js", "./sfw-workspace.css", "./sfw-workspace.js", "./site.webmanifest"];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sfw-shell-')&&k!==CACHE).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);if(url.origin!==self.location.origin)return;
  // Cache allowlist only. Bypass all API / query-dependent endpoints.
  const pathname=url.pathname;
  const base=new URL('./',self.registration.scope).pathname;
  if(!pathname.startsWith(base))return;
  const rel='./'+pathname.slice(base.length);
  if(!SHELL.includes(rel))return;
  event.respondWith(caches.match(request,{ignoreSearch:true}).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(request,copy)).catch(()=>{});}
    return response;
  })));
});
