/* gate26-help-tab.js — تاب «المساعدة» (تواصل مع الدعم) في الشريط السفلي.
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود.
   بيضيف زر سادس في #bottomNav بنفس ستايل باقي الأزرار، وشاشة فيها رقم الواتساب
   ويوزر التليجرام (نص عادي) وزرار لكل واحد فيهم بيفتح الرابط.
   الرجوع: امسح سطر <script src="gate26-help-tab.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate26) return;
    window.__gate26 = 1;

    var WA_NUM = '01507444627';
    var WA_URL = 'https://wa.me/201507444627';
    var TG_USER = '@togethertothetop12';
    var TG_URL = 'https://t.me/togethertothetop12';

    var HELP_ID = 'helpScreen';
    var BTN_ID = 'navHelp';

    var ICON = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.6v.4"/>' +
      '<path d="M12 17h.01"/></svg>';

    function $(id) { return document.getElementById(id); }

    function css() {
      if ($('g26Style')) return;
      var s = document.createElement('style');
      s.id = 'g26Style';
      s.textContent = [
        /* ستة أزرار لازم يعَدّوا على شاشة 360 من غير قطع */
        '#bottomNav button{flex:1 1 0!important;min-width:0!important;max-width:none!important;' +
          'font-size:.66rem!important;padding:6px 1px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '#bottomNav button .ic{width:21px!important;height:21px!important}',
        '#bottomNav #' + BTN_ID + '{flex:1.15 1 0!important;font-size:.5rem!important;line-height:1.1!important;'
          + 'letter-spacing:-.1px;white-space:normal!important;text-overflow:clip!important;overflow:visible!important}',
        '#' + HELP_ID + '{width:100%;max-width:480px;padding-bottom:90px}',
        '#' + HELP_ID + ' .g26row{display:flex;align-items:center;justify-content:space-between;gap:10px;' +
          'padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(255,255,255,.07);' +
          'border:1px solid rgba(196,181,253,.22)}',
        '#' + HELP_ID + ' .g26lab{font-size:.78rem;color:#c4b5fd}',
        '#' + HELP_ID + ' .g26val{font-weight:800;font-size:1.02rem;direction:ltr;text-align:left;unicode-bidi:plaintext}',
        '#' + HELP_ID + ' a.g26btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;' +
          'min-width:104px;padding:11px 16px;border-radius:14px;font-weight:800;font-size:.95rem;' +
          'text-decoration:none;color:#fff;background:linear-gradient(135deg,#8b5cf6,#6d28d9);' +
          'box-shadow:0 6px 18px rgba(109,40,217,.45)}',
        '#' + HELP_ID + ' a.g26btn.tg{background:linear-gradient(135deg,#38bdf8,#0284c7);box-shadow:0 6px 18px rgba(2,132,199,.45)}',
        'html.xl #' + HELP_ID + ' .g26row{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl #' + HELP_ID + ' .g26lab{color:#5b21b6!important}',
        'html.xl #' + HELP_ID + ' .g26val{color:#1e1b4b!important}'
      ].join('');
      document.head.appendChild(s);
    }

    function hideOthers() {
      var list = document.querySelectorAll('[id$="Screen"]');
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== HELP_ID) list[i].classList.add('hidden');
      }
      ['pvMe', 'pvFab'].forEach(function (id) { var e = $(id); if (e) e.classList.add('hidden'); });
    }

    function navOff() {
      var nav = $('bottomNav');
      if (!nav) return;
      var b = nav.querySelectorAll('button');
      for (var i = 0; i < b.length; i++) b[i].classList.remove('on');
    }

    function openHelp() {
      try { hideOthers(); } catch (e) {}
      var s = $(HELP_ID);
      if (!s) return;
      s.classList.remove('hidden');
      navOff();
      var btn = $(BTN_ID);
      if (btn) btn.classList.add('on');
      window.scrollTo(0, 0);
      try { history.replaceState(null, '', '#help'); } catch (e) {}
    }
    window.showHelp = openHelp;

    function buildScreen() {
      if ($(HELP_ID)) return;
      var d = document.createElement('div');
      d.id = HELP_ID;
      d.className = 'hidden';
      d.innerHTML =
        '<div class="card">' +
          '<h3 class="sec" style="text-align:center">تواصل مع الدعم</h3>' +
          '<div class="g26row">' +
            '<div><div class="g26lab">واتساب</div><div class="g26val">' + WA_NUM + '</div></div>' +
            '<a class="g26btn" href="' + WA_URL + '" target="_blank" rel="noopener">واتساب</a>' +
          '</div>' +
          '<div class="g26row">' +
            '<div><div class="g26lab">تليجرام</div><div class="g26val">' + TG_USER + '</div></div>' +
            '<a class="g26btn tg" href="' + TG_URL + '" target="_blank" rel="noopener">تليجرام</a>' +
          '</div>' +
        '</div>';
      var nav = $('bottomNav');
      if (nav && nav.parentNode) nav.parentNode.insertBefore(d, nav);
      else document.body.appendChild(d);
    }

    function buildButton() {
      var nav = $('bottomNav');
      if (!nav) return;
      if ($(BTN_ID)) return;
      var b = document.createElement('button');
      b.id = BTN_ID;
      b.type = 'button';
      b.innerHTML = ICON;
      b.appendChild(document.createTextNode('المساعدة والاشتراك'));
      b.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        openHelp();
      };
      nav.appendChild(b);
    }

    function watchOtherTabs() {
      var nav = $('bottomNav');
      if (!nav || nav.__g26) return;
      nav.__g26 = 1;
      nav.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== nav) {
          if (t.id === BTN_ID) return;
          t = t.parentNode;
        }
        var s = $(HELP_ID);
        if (s) s.classList.add('hidden');
      }, true);
    }

    function tick() {
      try { css(); buildScreen(); buildButton(); watchOtherTabs(); } catch (e) {}
    }

    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
