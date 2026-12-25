/* ttt-sw.js — كاش التطبيق (Service Worker)
   الإصدار: 2026-12-25-11   ← أي تعديل في الملف ده لازم يغيّر الرقم ده
   إيه اللي بيعمله:
   • index.html: من الشبكة الأول (network-first) — أي تحديث بيوصل فورًا، والكاش بديل بس لو الشبكة فشلت.
   • الملفات الثابتة (الحزم والصور والخطوط): من الكاش فورًا وفي نفس الوقت بيتحدّث في الخلفية (stale-while-revalidate).
     مهم: أي تغيير في ملف من الحزم لازم يتغيّر رقم ?v بتاعه في index.html، وإلا المتصفح هيفضل يخدم النسخة القديمة.
   • بيخزّن شل التطبيق كامل عند التثبيت، فالتطبيق بيفتح أوفلاين (الشكل والملفات)، والبيانات بتحتاج نت.
   إيقافه: افتح  /?sw=off  مرة واحدة (بيمسح الكاش ويلغي التسجيل)، أو امسح الملف ده من الريبو.
   مفيش أي كتابة في الداتابيز ولا أي حاجة من التطبيق بتتبعت من هنا. */

const V = '2026-12-25-11';
const CACHE = 'ttt-' + V;
const SCOPE = self.registration.scope;
const abs = p => new URL(p, SCOPE).href;
const INDEX = abs('index.html');
const SHELL = [
  '',
  'index.html',
  'net-guard.js?v=1',
  'gate64-load.js?v=2',
  'gate66-privacy.js?v=1',
  'ttt-bundle-a.js?v=1',
  'app1.js?v=13',
  'app2.js?v=15',
  'ttt-bundle-b.js?v=2',
  'ttt-bundle-c.js?v=19',
  'gate63-kb-sheet.js?v=2',
  'gate65-quiz-locked.js?v=1',
  'gate67-quiz-fix.js?v=6',
  'gate4-files.js?v=3',
  'gate68-score-guard.js?v=1',
  'gate69-lock-all.js?v=4',
  'gate70-banner.js?v=2',
  'gate71-contact-note.js?v=1',
  'gate72-account-settings.js?v=1',
  'gate74-bank-cache.js?v=7',
  'gate75-quiet.js?v=4',
  'gate80-code-delete.js?v=2',
  'gate81-quiz-fresh.js?v=1',
  'ttt-admin-noscroll.js?v=5',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'IMG-20261128-WA0317.jpg'
].map(abs);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u =>
      c.add(new Request(u, { cache: 'reload' })).catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;   /* سوبابيز والخطوط: شبكة زي ما هي */

  const isNav = req.mode === 'navigate' ||
    ((req.headers.get('accept') || '').indexOf('text/html') > -1);

  if (isNav) {
    e.respondWith((async () => {
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r && r.ok) {
          const c = await caches.open(CACHE);
          c.put(INDEX, r.clone());
          return r;
        }
        const c = await caches.open(CACHE);
        const hit = await c.match(INDEX) || await c.match(abs(''));
        return hit || r;
      } catch (_) {
        const c = await caches.open(CACHE);
        const hit = await c.match(INDEX) || await c.match(abs(''));
        if (hit) return hit;
        return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>Together To The Top</title><body style="background:#0f172a;color:#f1f5f9;font-family:system-ui;text-align:center;padding:40px">مفيش نت ومفيش نسخة متخزنة.<br>جرّب تاني لما الشبكة ترجع.</body></html>',
          { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  /* ثابت: من الكاش فورًا. التحديث بيجي من ?v= اللي في index.html، فمفيش داعي
     نعيد تنزيل نفس الملفات في الخلفية مع كل فتحة (كان بينزّل ~٣٦٠ كيلو كل مرة). */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok) c.put(req, r.clone()).catch(() => {});
      return r;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
