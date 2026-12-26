/* gate35-sub-entry.js — مدخل واضح للاشتراك للطالب:
   ١) خانة «تفعيل الاشتراك» في أول قائمة المزيد (للطالب غير المشترك بس).
   ٢) علامة «مش مشترك · اضغط للتفعيل» بقت زرار بيفتح نفس شيت الاشتراك.
   نفس الشيت الموجود بتاع lock-gate.js (السعر + رقم المحفظة + خانة الكود + تفعيل الرمز + اشترك الآن) — مفيش أي شيت جديد.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم، ولا أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate35-sub-entry.js..."> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate35) return;
    window.__gate35 = 1;

    var ITEM = 'g35subItem', PROBE = 'g35probe';
    var PILL_TXT = 'مش مشترك (اضغط للاشتراك)';

    function $(id) { return document.getElementById(id); }
    function dbg() { try { return window.__lockDbg ? window.__lockDbg() : null; } catch (e) { return null; } }
    /* مقفول = طالب مش مشترك. لو القفل مطفي أو الحالة مش معروفة، منعرضش حاجة. */
    function locked() { var d = dbg(); return !!(d && d.locked); }
    function price() { var d = dbg(), c = (d && d.cfg) || {}; return { p: c.price_egp || 30, d: c.days || 15 }; }
    function arNum(n) { var m = '٠١٢٣٤٥٦٧٨٩'; return String(n).replace(/[0-9]/g, function (d) { return m.charAt(+d); }); }

    function css() {
      if ($('g35css')) return;
      var s = document.createElement('style');
      s.id = 'g35css';
      s.textContent = [
        /* العلامة بقت قابلة للدوس — نفس المكان ونفس المقاس، لون مختلف */
        '#notSubPill{pointer-events:auto!important;cursor:pointer;top:113px!important;left:10px!important;',
        'background:rgba(56,189,248,.18)!important;border-color:rgba(56,189,248,.75)!important;color:#bae6fd!important}',
        '#notSubPill.g35chat{top:12px!important;left:56px!important}',
        '#notSubPill:active{transform:scale(.96)}',
        /* خانة القائمة */
        '#xMP .ls button#' + ITEM + '{background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.45)}',
        '#xMP .ls button#' + ITEM + ' svg{stroke:#38bdf8!important}',
        'html.xl #xMP .ls button#' + ITEM + '{background:#e0f2fe;border-color:#7dd3fc}',
        'html.xl #xMP .ls button#' + ITEM + ' svg{stroke:#0284c7!important}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    }

    /* ===== فتح شيت الاشتراك الموجود =====
       openSheet جوه lock-gate.js مش مكشوفة، فبنفتح الشيت بنفس طريقة الطالب:
       دوسة على عنصر من العناصر المقفولة → lock-gate بيعترضها ويفتح الشيت.
       العنصر اللي بندوسه مخفي (span جوه زر «الملازم»)، فلو الاعتراض مشتغلش مفيش أي حاجة بتحصل. */
    function probe() {
      var p = $(PROBE);
      if (p && p.parentNode) return p;
      p = document.createElement('span');
      p.id = PROBE;
      p.style.cssText = 'display:none!important';
      var host = $('navFiles') || $('subjList');
      if (!host) return null;
      host.appendChild(p);
      return p;
    }

    /* محاولة واحدة: دوسة على عنصر مخفي جوه زر «الملازم» → lock-gate بيعترضها ويفتح الشيت.
       لو القفل لسه مش مسلّح (بيقفل بعد ثانية أو اتنين من فتح التطبيق) بنعيد المحاولة شوية. */
    function tryOnce() {
      var p = probe();
      if (p) {
        try { p.click(); } catch (e) {}
        if ($('lockSheet')) return true;
      }
      if (locked()) {
        var nf = $('navFiles');
        if (nf) {
          try { nf.click(); } catch (e) {}
          if ($('lockSheet')) return true;
        }
      }
      return false;
    }

    function openSub() {
      var m = $('xMP');
      if (m && m.classList.contains('on')) { var x = $('xMC'); if (x) x.click(); }
      if (tryOnce()) return true;
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        if (tryOnce() || tries >= 8) clearInterval(t);
      }, 250);
      return false;
    }

    /* ===== ١) خانة «تفعيل الاشتراك» في قائمة المزيد ===== */
    function addItem() {
      var list = $('xML');
      if (!list) return;
      var it = $(ITEM);
      if (!locked()) { if (it && it.style.display !== 'none') it.style.display = 'none'; return; }
      if (it) {
        if (it.style.display !== '') it.style.display = '';
        if (it.parentNode !== list || list.firstChild !== it) list.insertBefore(it, list.firstChild);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.id = ITEM;
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="3" y="10" width="9" height="8" rx="2"/><path d="M7 10V7a2 2 0 0 1 4 0v3"/>'
        + '<path d="M15 8h4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4"/></svg>';
      var sp = document.createElement('span');
      sp.textContent = 'تفعيل الاشتراك';
      b.appendChild(sp);
      var sm = document.createElement('small');
      var c = price();
      sm.textContent = arNum(c.p) + ' ج · ' + arNum(c.d) + ' يوم';
      b.appendChild(sm);
      b.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        openSub();
      };
      list.insertBefore(b, list.firstChild);
    }

    /* ===== ٢) علامة «مش مشترك» تبقى زرار ===== */
    function patchPill() {
      var b = $('notSubPill');
      if (!b) return;
      if (b.textContent.replace(/\s+/g, ' ').trim() !== PILL_TXT) b.textContent = PILL_TXT;
      if (!b.getAttribute('data-g35')) {
        b.setAttribute('data-g35', '1');
        b.setAttribute('role', 'button');
        b.setAttribute('tabindex', '0');
        b.setAttribute('aria-label', 'مش مشترك — اضغط لتفعيل الاشتراك');
        b.setAttribute('title', 'اضغط لتفعيل الاشتراك');
      }
    }

    /* لما قائمة «المزيد» تتفتح، القائمة بتتبني من جديد — بنعيد الخانة على طول */
    function menuOpened() {
      tick();
      [60, 200, 500, 900].forEach(function (d) { setTimeout(tick, d); });
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#xMP') || (t.getAttribute && t.getAttribute('aria-label') === 'المزيد')) menuOpened();
      if (!t.closest('#notSubPill')) return;
      e.preventDefault(); e.stopPropagation();
      openSub();
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || !t.id || t.id !== 'notSubPill') return;
      e.preventDefault();
      openSub();
    }, true);

    function chatHeader() {
      try {
        var e = document.elementFromPoint(150, 25);
        var h = e && e.closest ? e.closest('.hd') : null;
        return !!(h && /شات/.test(h.textContent || ''));
      } catch (e) { return false; }
    }

    /* مكان العلامة ثابت في الـCSS تحت اللوجو (فوق شريط التحديث مش بيغطيها).
       هنا بس بنبدّل الكلاس لو شاشة الشات مفتوحة، زي ما gate34/gate13 بيعملوا. */
    function placePill() {
      var b = $('notSubPill');
      if (!b) return;
      if (chatHeader()) b.classList.add('g35chat');
      else b.classList.remove('g35chat');
    }

    /* بعد ما الطالب يفعّل الرمز: نشيل علامة «مش مشترك» على طول
       (وبعد الريلود بتظهر شارة «مشترك ✅ فاضل N يوم» من gate13). */
    function afterActivate() {
      var o = $('lockSheet');
      if (!o) return;
      var t = o.textContent || '';
      if (t.indexOf('تم التفعيل') === -1) return;
      var b = $('notSubPill');
      if (b) b.remove();
      var it = $(ITEM);
      if (it) it.style.display = 'none';
    }

    function tick() {
      try {
        css();
        patchPill();
        placePill();
        afterActivate();
        addItem();
      } catch (e) {}
    }

    function boot() {
      tick();
      var tmr = null;
      try {
        new MutationObserver(function () {
          if (tmr) return;
          tmr = setTimeout(function () { tmr = null; tick(); }, 150);
        }).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      setInterval(tick, 500);
    }

    window.__g35open = openSub;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__gate35Err = String(e && e.message || e); }
})();
