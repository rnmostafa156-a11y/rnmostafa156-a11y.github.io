/* gate32-lock-texts.js
   نصوص كارت «المحتوى مقفول» — نصوص بس، نفس التصميم والألوان والوظائف.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم.
   الإلغاء = امسح سطر <script src="gate32-lock-texts.js"> من index.html.
   ملاحظة: مفيش CSS جديد خالص؛ بنستخدم نفس كلاسات lock-gate.js الموجودة. */
(function () {
  'use strict';
  try {
    var TITLE  = 'المحتوى ده للمشتركين';
    /* السعر والمدة من إعدادات السيرفر — مش مكتوبين في الكود */
    function lineText() {
      var c = cfgOf(), p = c.price_egp || 50, d = c.days || 21;
      var wa = String(c.wa || '01144462949').replace(/[^0-9]/g, '') || '01144462949';
      return 'الاشتراك ' + p + ' جنيه / ' + d + ' يوم — الدفع كاش على ' + wa + '، والكود بيوصلك على واتساب أو تلجرام بعد ما تبعت سكرين التحويل';
    }
    var LABEL  = 'عندك كود؟ اكتبه هنا';
    var GREEN  = 'تفعيل الرمز';
    var ORANGE = 'اشترك الآن';

    function $(id) { return document.getElementById(id); }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function cfgOf() {
      try { var d = window.__lockDbg && window.__lockDbg(); return (d && d.cfg) || {}; } catch (e) { return {}; }
    }
    /* نفس منطق أرقام lock-gate.js: نشيل أي حروف ونجهّز الرقم الدولي */
    function waNum() {
      var w = String(cfgOf().wa || '').replace(/[^0-9]/g, '');
      if (w.indexOf('00') === 0) w = w.slice(2);
      if (w.charAt(0) === '0') w = '20' + w.slice(1);
      else if (w.length === 10 && w.charAt(0) === '1') w = '20' + w;
      return w;
    }
    /* لينك التلجرام: بنستخدم اللي في إعدادات التطبيق نفسها، ومش بنخترع حاجة */
    function tgName() {
      return String(cfgOf().tg || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');
    }

    /* اختيار صغير: واتساب / تلجرام — نفس شكل أزرار الكارت الموجودة */
    function buildChoice() {
      var row = document.createElement('div');
      row.id = 'g32Choice';
      row.setAttribute('style', 'display:none;gap:8px;margin-top:8px');
      var wa = document.createElement('button');
      wa.type = 'button'; wa.className = 'b lnk'; wa.textContent = 'واتساب';
      wa.setAttribute('style', 'flex:1;margin-top:0;padding:12px;font-size:.98rem');
      var tg = document.createElement('button');
      tg.type = 'button'; tg.className = 'b lnk'; tg.textContent = 'تلجرام';
      tg.setAttribute('style', 'flex:1;margin-top:0;padding:12px;font-size:.98rem');
      wa.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var n = waNum(); if (!n) return;
        try { window.open('https://wa.me/' + n, '_blank'); } catch (e) {}
      };
      tg.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var t = tgName(); if (!t) return;
        try { window.open('https://t.me/' + t, '_blank'); } catch (e) {}
      };
      row.appendChild(wa); row.appendChild(tg);
      return row;
    }

    /* تعديل النصوص على الكارت المفتوح. آمن: لو العنصر مش موجود، بنسكت. */
    function patch() {
      var o = $('lockSheet');
      if (!o) return;
      var hd  = o.querySelector('.hd h3');
      var msg = o.querySelector('.msg');
      /* العنوان بيتغيّر بس في كارت «المحتوى مقفول»
         (شاشة «اكتب اسمك الأول» وشاشة «الجهاز ده مش مفعّل» بنسيبها زي ما هي) */
      if (hd && txt(hd) === 'المحتوى مقفول') {
        hd.textContent = TITLE;
        if (msg) msg.innerHTML = lineText();
      }
      var lab = o.querySelector('label');
      if (lab && txt(lab) !== LABEL) lab.textContent = LABEL;

      var go = $('lockGo');
      if (go && txt(go) === 'فعّل الرمز') go.textContent = GREEN;

      var sub = $('lockSub');
      if (sub) {
        if (txt(sub) !== ORANGE) sub.textContent = ORANGE;
        if (!sub.getAttribute('data-g32')) {
          sub.setAttribute('data-g32', '1');
          sub.onclick = function (ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            var row = $('g32Choice');
            if (!row) return;
            var open = row.style.display === 'none';
            row.style.display = open ? 'flex' : 'none';
          };
        }
        var row = $('g32Choice');
        if (!row) { row = buildChoice(); if (sub.parentNode) sub.parentNode.insertBefore(row, sub.nextSibling); }
      }
    }

    /* فتح الكارت تلقائي أول ما الزائر غير المشترك يدخل (مرة واحدة بس) */
    var opened = false;
    function tryOpen() {
      if (opened) return false;
      var d = null;
      try { d = window.__lockDbg && window.__lockDbg(); } catch (e) { return false; }
      if (!d) return false;                              // لسه lock-gate ما اشتغلتش
      if (d.admin) { opened = true; return false; }      // الأدمن مش بيتقفل عليه
      if (!d.locked) return false;                       // مشترك: مفيش كارت
      if (d.sheet) { opened = true; patch(); return false; }
      var st = d.state || {};
      if (st.reason === 'nonick') return false;          // شاشة الاسم لها نصها
      var el = null, gated = (d.cfg && d.cfg.gated) || [];
      for (var i = 0; i < gated.length; i++) {
        try { el = document.querySelector(gated[i]); } catch (e) { el = null; }
        if (el) break;
      }
      if (!el) el = $('navQuiz');
      if (!el) return false;
      opened = true;
      /* نفس اللي بيعمله دوس الطالب على قسم مقفول */
      try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } catch (e) {}
      setTimeout(patch, 50);
      return true;
    }

    try {
      new MutationObserver(function () { if ($('lockSheet')) patch(); })
        .observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}

    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var done = tryOpen();
      if (done || opened || tries > 30) { clearInterval(t); }
    }, 400);
    setTimeout(function () { try { patch(); } catch (e) {} }, 1200);
  } catch (e) { /* لو حصل أي خطأ: منعملش حاجة، التطبيق بيفضل زي ما هو */ }
})();
