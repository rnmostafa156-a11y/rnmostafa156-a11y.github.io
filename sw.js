/* sw.js — الخدمة دي اتلغت (٢٥ ديسمبر ٢٦): التطبيق بقى أونلاين بس، مفيش Service Worker.
   الملف موجود بس عشان أي جهاز لسه مسجّل النسخة القديمة: أول ما يحدّثها، النسخة دي بتلغي نفسها
   وتمسح كاش التطبيق القديم، وبعدها مفيش أي Service Worker. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  try {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.indexOf('ttt-') === 0).map(k => caches.delete(k)));
  } catch (_) {}
  try { await self.registration.unregister(); } catch (_) {}
  try { await self.clients.claim(); } catch (_) {}
})()));
self.addEventListener('fetch', () => {});
