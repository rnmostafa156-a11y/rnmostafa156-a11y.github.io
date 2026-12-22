/* gate48-locked-tap.js — الحساب المقفول: أي دوسة على حاجة مقفولة تودّيه لشيت الاشتراك، وعليها علامة قفل.
   الطريقة (بدون أي capture على window وبدون MutationObserver عشان مفيش احتمال تعليق):
   1) نسيب التطبيق يفتح الصفحة عادي زي ما هو.
   2) مؤقت كل ٨٠٠ مللي: لو الحساب مقفول وصفحة المحتوى (الأسئلة/الملفات) بانت → نقفلها ونفتح شيت الاشتراك.
   3) نفس المؤقت بيحط/يشيل علامة 🔒 على الكروت.
   المجاني (#freeOv) وشيت الاشتراك (#lockSheet) مش بنلمسهم.
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate48) return;
    window.__gate48 = 1;

    function isLocked() {
      try {
        if (typeof window.__lockDbg === 'function') {
          var d = window.__lockDbg();
          if (d && typeof d.locked === 'boolean') return d.locked;
        }
      } catch (e) {}
      return false;
    }
    function shown(id) {
      var e = document.getElementById(id);
      return !!(e && !e.classList.contains('hidden'));
    }
    function openSheet() {
      try {
        if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return true; }
      } catch (e) {}
      return false;
    }

    function css() {
      if (document.getElementById('g48css')) return;
      var s = document.createElement('style');
      s.id = 'g48css';
      s.textContent = 'html.g48locked .card{position:relative}' +
        'html.g48locked .card::after{content:"🔒";position:absolute;top:6px;left:6px;width:24px;height:24px;' +
        'border-radius:50%;background:rgba(244,63,94,.9);color:#fff;font-size:13px;line-height:24px;text-align:center;' +
        'box-shadow:0 3px 10px rgba(0,0,0,.35);pointer-events:none;z-index:5}' +
        'html.g48locked #lockSheet .card::after,html.g48locked #freeOv .card::after,html.g48locked #adminScreen .card::after{content:none!important}';
      document.head.appendChild(s);
    }

    var lastState = null;
    function badges(locked) {
      if (lastState === locked) return;        /* مفيش أي تغيير في الـDOM غير لما الحالة تتغير */
      lastState = locked;
      try {
        css();
        document.documentElement.classList.toggle('g48locked', !!locked);
      } catch (e) {}
    }

    var lastOpen = 0;
    function tick() {
      var locked = isLocked();
      try {
        if (locked) {
          var sheet = document.getElementById('lockSheet');
          if (!sheet && (shown('quizScreen') || shown('filesScreen')) && Date.now() - lastOpen > 1500) {
            var q = document.getElementById('quizScreen'), f = document.getElementById('filesScreen');
            if (q) q.classList.add('hidden');
            if (f) f.classList.add('hidden');
            if (openSheet()) lastOpen = Date.now();
          }
        }
      } catch (e) {}
      badges(locked);
    }

    setTimeout(tick, 1200);
    setInterval(tick, 800);
    window.__g48 = { locked: isLocked, open: openSheet, tick: tick };
  } catch (e) {}
})();
