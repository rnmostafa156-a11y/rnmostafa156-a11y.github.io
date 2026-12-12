/* gate36-outage.js — شريط مؤقت فوق الموقع: «التطبيق متوقف مؤقتًا بسبب عطل في السيرفر».
   ملف مستقل: مفيش أي تعديل على أي ملف قديم، ومفيش أي قراءة أو كتابة في الداتابيز — شريط نصي ثابت بس.
   بيظهر حتى لو التطبيق مش قادر يجيب أي بيانات (مش بيعتمد على الشبكة خالص).
   الرجوع: امسح سطر <script src="gate36-outage.js..."> من index.html — الشريط يختفي فورًا. */
(function () {
  'use strict';
  try {
    if (window.__gate36) return;
    window.__gate36 = 1;

    var TXT = '⚠️ التطبيق متوقف مؤقتًا بسبب عطل في السيرفر — جرّب تاني بعد شوية';
    var BAR = 'g36outage';

    function css() {
      if (document.getElementById('g36css')) return;
      var s = document.createElement('style');
      s.id = 'g36css';
      s.textContent = [
        '#' + BAR + '{position:fixed;top:0;left:0;right:0;z-index:99985;',
        'background:linear-gradient(135deg,#b91c1c,#dc2626);color:#fff;',
        'font:800 .86rem/1.5 system-ui,sans-serif;direction:rtl;text-align:center;',
        'padding:9px 12px calc(9px + env(safe-area-inset-top));',
        'box-shadow:0 3px 14px rgba(0,0,0,.45);letter-spacing:.1px}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    }

    /* شريط «تم عمل تحديث جديد» بيتنزّل تحت الشريط بتاعنا عشان مفيش حاجة تغطي التانية */
    function shiftUpdateBar() {
      var b = document.getElementById(BAR);
      if (!b) return;
      var h = Math.round(b.getBoundingClientRect().height) + 8;
      var kids = document.body ? document.body.children : [];
      for (var i = 0; i < kids.length; i++) {
        var e = kids[i];
        if (!e || e.nodeType !== 1) continue;
        if (e.id === BAR) continue;
        if (!e.style || e.style.position !== 'fixed') continue;
        var t = e.textContent || '';
        if (t.length > 160 || t.indexOf('تم عمل تحديث جديد') === -1) continue;
        if (e.getAttribute('data-g36') !== '1') {
          e.setAttribute('data-g36', '1');
          e.style.top = h + 'px';
        }
      }
    }

    function draw() {
      if (!document.body) return;
      css();
      var b = document.getElementById(BAR);
      if (!b) {
        b = document.createElement('div');
        b.id = BAR;
        b.setAttribute('role', 'status');
        b.textContent = TXT;
        document.body.appendChild(b);
      }
      shiftUpdateBar();
    }

    function boot() {
      draw();
      try {
        new MutationObserver(function () { draw(); })
          .observe(document.body, { childList: true });
      } catch (e) {}
      setInterval(draw, 1200);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__gate36Err = String(e && e.message || e); }
})();
