/* gate96-admin-layout.js — ترتيب وتنسيق لوحة الأدمن (شكل بس)
   إيه اللي بيعمله:
   1) يقدّم الكروت اللي بتتعمل كل يوم لفوق ويأخر الباقي — بـCSS order على كروت #adminScreen،
      من غير أي نقل عنصر في الـDOM (كل اللي بيعمله إنه يحط style.order على الكارت).
   2) يحط العدد جوه عنوان الأقسام الطويلة (الأعضاء / المعسكرات / الموجودين) كـbadge صغير.
   3) يضغط المسافات والمساحات ويصفّ أزرار الكارت في سطر.
   مفيش طي لقوايم، مفيش مسح/إخفاء صفوف، مفيش أي قراءة أو كتابة داتابيز،
   مفيش أي لمس لدالة موجودة ولا لأي onclick، ومفيش أي تغيير في نص أي زرار.
   بيشتغل بس لما #adminScreen يكون ظاهر (الطالب: مفيش أي شغل).
   الرجوع: امسح سطر <script src="gate96-admin-layout.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate96) return;
    window.__gate96 = 1;

    var ORDER = {
      camps: { 'الموجودين في المعسكر الحالي': 1, 'باسورد الاستعادة': 2, 'المعسكرات': 3,
               'معسكر جديد': 4, 'جدولة عدة معسكرات': 5, 'إعلان لكل الناس': 6, 'صندوق الإشعارات': 7 },
      acc:   { 'طلبات استرجاع كلمة السر': 1, 'حساب جديد لطالب': 2, 'الحسابات': 3, 'حسابات بدون يوزر': 4 },
      stats: { 'أرقام سريعة': 1, 'الأعضاء': 2 }
    };
    var CSS = [
      '#adminScreen.g96 .card{padding:13px 13px 11px}',
      '#adminScreen.g96 .card>h3.sec{margin:0 0 9px;font-size:.98rem;display:flex;align-items:center;gap:6px;flex-wrap:wrap;line-height:1.35}',
      '#adminScreen.g96 .card>h3.sec .g96n{font-size:.72rem;font-weight:800;color:#0f172a;background:#fde68a;border-radius:999px;padding:1px 8px;line-height:1.7}',
      '#adminScreen.g96 .card>input,#adminScreen.g96 .card>textarea,#adminScreen.g96 .card>select{margin-top:6px}',
      '#adminScreen.g96 .card>button{margin-top:8px}',
      '#adminScreen.g96 .card .g96row{display:flex;gap:8px;flex-wrap:nowrap;margin-top:8px}',
      '#adminScreen.g96 .card .g96row>button{flex:1 1 0;min-width:0;margin:0!important}',
      '#adminScreen.g96>button{order:90;margin:6px 0 0!important;padding:9px 12px!important;font-size:.84rem!important;opacity:.92}',
      '#adminScreen.g96>div:not(.card):not(#adminTabs):not(.admBar){order:90}',
      '#adminScreen.g96>#admBar,#adminScreen.g96>div.admBar{order:-1}',
      /* مسافات موحّدة بين الكروت — كارت باسورد الاستعادة كان عليه margin-bottom ٩٦px من طبقة قديمة،
         ولما بقى فوق كانت بتبان كفراغ كبير */
      '#adminScreen.g96>.card{margin-top:0!important;margin-bottom:12px!important}'
    ].join('');

    function $(id) { return document.getElementById(id); }

    function style() {
      if ($('g96css')) return;
      var s = document.createElement('style');
      s.id = 'g96css'; s.textContent = CSS;
      (document.head || document.documentElement).appendChild(s);
    }

    /* عنوان الكارت الأصلي (من غير الـbadge اللي بنحطه) */
    function origTitle(card) {
      var h = card.querySelector('h3');
      if (!h) return '';
      var t = h.getAttribute('data-g96t');
      if (t === null) {
        var b = h.querySelector('.g96n');
        var raw = (h.textContent || '');
        if (b && b.textContent) raw = raw.replace(b.textContent, '');
        t = raw.replace(/[▸▾◂◃]/g, ' ').replace(/\s+/g, ' ').trim();
        h.setAttribute('data-g96t', t);
      }
      return t;
    }
    function pick(map, t) {
      if (map[t] != null) return map[t];
      for (var k in map) { if (t.indexOf(k) !== -1) return map[k]; }
      return 0;
    }

    function order() {
      var scr = $('adminScreen'); if (!scr) return;
      var map = ORDER[scr.getAttribute('data-tab') || 'camps'] || {};
      var kids = scr.children;
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (!c.classList) continue;
        var v;
        if (c.id === 'adminTabs' || c.id === 'admBar' || (c.className && String(c.className).indexOf('admBar') !== -1)) v = '-1'; /* شريط التابات/شريط القسم يفضلوا فوق */
        else if (c.classList.contains('card')) v = String(pick(map, origTitle(c)) || 50);
        else v = '90';                                          /* أي زرار/عنصر بره الكروت (خروج/رجوع) يروح الآخر */
        if (c.style.order !== v) c.style.order = v;
      }
    }

    function badge(el, sel) {
      if (!el) return;
      var card = el.closest ? el.closest('.card') : null;
      var h = card && card.querySelector('h3');
      if (!h) return;
      origTitle(card);                       /* نسجّل العنوان الأصلي قبل أي إضافة */
      var n = String(el.querySelectorAll(sel).length);
      var b = h.querySelector('.g96n');
      if (!b) { b = document.createElement('span'); b.className = 'g96n'; h.appendChild(b); }
      if (b.textContent !== n) b.textContent = n;
    }

    /* الأزرار اللي جمب بعض في سطر واحد (شكل بس: بنلفّهم في div من غير ما ننقلهم من مكانهم المنطقي) */
    function rows() {
      var scr = $('adminScreen'); if (!scr) return;
      var btns = scr.querySelectorAll('.card>.ops');
      for (var i = 0; i < btns.length; i++) {
        var o = btns[i];
        if (o.classList.contains('g96row')) continue;
        o.classList.add('g96row');
      }
    }

    function apply() {
      var scr = $('adminScreen');
      if (!scr || scr.classList.contains('hidden')) return;
      style();
      if (!scr.classList.contains('g96')) scr.classList.add('g96');
      order();
      badge($('adminMembers'), '.row');
      badge($('adminCamps'), '.campItem');
      badge($('adminParts'), 'li');
      rows();
      bindScrollReset();
    }

    /* تصفير السكرول عند تغيير التاب (بس) — مصطفى وافق عليه ٢٨ ديسمبر */
    function bindScrollReset() {
      var scr = $('adminScreen');
      if (!scr || scr.__g96sr) return;
      scr.__g96sr = 1;
      scr.addEventListener('click', function (e) {
        var t = e.target;
        var hit = t && t.closest ? t.closest('#adminTabs button,#adminTabs [data-t],#admBar .it,#admBar button,#admBar [data-t]') : null;
        if (!hit) return;
        var go = function () {
          try { if (window.__tttScrollMemReset) window.__tttScrollMemReset(); } catch (x) {}
          try { scr.scrollTop = 0; } catch (x) {}
          try { if (window.scrollY) window.scrollTo(0, 0); } catch (x) {}
          /* لازم نعيد تسجيل نقطة التثبيت بعد التصفير، وإلا gate95 يرجّع المكان القديم */
          try { if (window.__tttStillApi && window.__tttStillApi.snap) window.__tttStillApi.snap(); } catch (x) {}
        };
        try { (window.requestAnimationFrame || setTimeout)(go, 0); } catch (x) {}
        setTimeout(go, 60);
        setTimeout(go, 260);
        setTimeout(go, 650);
      }, true);
    }

    var t = null;
    function soon() { if (t) return; t = setTimeout(function () { t = null; try { apply(); } catch (e) {} }, 400); }
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    setInterval(function () { try { apply(); } catch (e) {} }, 3000);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon);
    else soon();
  } catch (e) {}
})();
