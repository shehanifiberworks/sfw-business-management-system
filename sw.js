/* SFW Step 46 offline shell. No POST, cloud, authentication or document records are cached. */
const CACHE='sfw-shell-step62-14-payment-tab-zoom-r1';
const SHELL=["./payment-details.html","./assets/css/sfw-order-sheet.css","./assets/js/sfw-order-sheet.js","./worker-payments.html","./assets/images/sfw-worker-payments-icon.webp","./assets/css/sfw-worker-panel.css","./assets/js/sfw-worker-panel.js","./assets/css/sfw-step59.css","./assets/js/sfw-step59-zoom.js","./assets/css/sfw-mobile-a4-fix.css","./assets/css/sfw-step54.css","./assets/css/sfw-mould.css", "./assets/css/sfw-mobile-fit.css", "./assets/images/sfw-whatsapp-preview-v51.jpg", "./assets/js/sfw-job-tracker.js", "./assets/js/sfw-quotation-registry.js", "./assets/css/sfw-job-tracker.css", "./assets/images/apple-touch-icon.png", "./assets/js/cloud/cloud-client.js","./assets/js/cloud/live-sync.js", "./documents.html", "./assets/images/favicon-16x16.png", "./assets/images/favicon-32x32.png", "./assets/images/favicon.ico", "./assets/images/icon-192.png", "./assets/images/icon-512.png", "./assets/images/icon-maskable-192.png", "./assets/images/icon-maskable-512.png", "./assets/images/0123 copy.png", "./assets/images/Delivery Sheet.jpg", "./assets/images/Logo01.png", "./assets/images/Logo02.png", "./assets/images/legacy-favicon.ico", "./assets/js/html2pdf.bundle.min.js", "./assets/js/qrcode-offline.js", "./assets/images/sign.png", "./assets/js/tailwind.min.js", "./index.html", "./assets/images/sfw-logo-2.0.png", "./assets/images/sfw-icon-solid.png", "./assets/js/sfw-pwa.js", "./assets/css/sfw-security-design.css", "./assets/js/sfw-security.js", "./assets/images/sfw-social-preview.jpg", "./assets/js/sfw-stamp-library.js", "./assets/js/sfw-step41-ui.js", "./assets/css/sfw-step41.css", "./assets/css/sfw-templates.css", "./assets/js/sfw-theme-design.js", "./assets/css/sfw-workspace.css", "./assets/js/sfw-workspace.js", "./site.webmanifest"];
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
