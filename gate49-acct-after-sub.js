/* gate49-acct-after-sub.js — كارت «أمّن حسابك» يظهر بس بعد ما الطالب يدوس «اشترك الآن».
   قبل كده كان بيطلع لوحده فوق شيت الاشتراك وبيغطي زرار الاشتراك.
   الطريقة (بدون أي observer وبدون لمس الأساسي):
   1) بنأجّل ظهوره التلقائي: بنكتب مفتاح التأجيل اللي التطبيق نفسه بيستخدمه (ttt_acct_snz) لتاريخ بعيد.
   2) لما الطالب يدوس «اشترك الآن» جوه شيت الاشتراك (#lockSub)، بعد لحظة بنفتح كارت الحساب
      بنفس دالة التطبيق (window.tttAcct.open).
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate49) return;
    window.__gate49 = 1;

    var SNOOZE = 'ttt_acct_snz';
    var FAR = String(Date.now() + 100 * 365 * 24 * 3600 * 1000);

    function quiet() {
      try {
        var cur = parseInt(localStorage.getItem(SNOOZE) || '0', 10);
        if (!(cur > Date.now())) localStorage.setItem(SNOOZE, FAR);
      } catch (e) {}
    }
    quiet();
    /* التطبيق ممكن يكتب المفتاح تاني بعد ما يقفل الكارت، فبنعيد التأجيل كل شوية */
    setInterval(quiet, 5000);

    function openAcct() {
      try {
        if (document.getElementById('acctOv')) return;
        try { if (localStorage.getItem('ttt_acct')) return; } catch (e) {}  /* عنده حساب خلاص: مفيش داعي للكارت */
        if (window.tttAcct && typeof window.tttAcct.open === 'function') window.tttAcct.open();
      } catch (e) {}
    }

    document.addEventListener('click', function (e) {
      try {
        var t = e.target;
        if (!t || !t.closest) return;
        if (!t.closest('#lockSub')) return;
        /* بعد ما الشيت يعرض تفاصيل الاشتراك */
        setTimeout(openAcct, 400);
      } catch (err) {}
    }, true);

    window.__g49 = { openAcct: openAcct, quiet: quiet };
  } catch (e) {}
})();
