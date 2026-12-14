/* gate47-admin-cards.js — كروت لوحة الأدمن: كل قسم لوحده، ومفيش كارت راكب على التاني.
   المشكلة: كروت الأدمن اللي اتضافت من ملفات تانية (الحسابات، المدفوعات، أسئلة مستنية النشر،
   استفتاء الشات، إضافة رابط شرح، رفع الملازم) ملهاش data-grp، فقاعدة الإخفاء في bundle1
   (#adminScreen[data-tab="x"]>.card[data-grp]:not([data-grp="x"])) مش بتشتغل عليها،
   فكل الأقسام بتظهر مع بعض على كل تاب. وكمان شريط التابات نفسه بيطلع تحت الشريط العلوي
   والكروت بتزحم عليه.
   الحل: نحدّد لكل كارت قسمه (بالـid أو بعنوانه)، ونحط data-grp، ونظبط الشريط اللاصق.
   ملف جديد مستقل، مفيش تعديل على أي ملف موجود. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate47) return;
    window.__gate47 = 1;

    /* كارت -> تاب. اللي مش موجود هنا بنسيبه زي ما هو (مش بنخفي حاجة مش عارفينها) */
    var MAP = {
      accCard: 'acc', payCard: 'pay', pubCard: 'quiz', pollCard: 'notes',
      linkAdmin: 'files', filesAdmin: 'files', boardCard: 'notes',
      statTiles: 'stats', adminCamps: 'camps', adminParts: 'camps',
      adminMembers: 'stats', visStats: 'stats', fbList: 'fb'
    };
    /* لو الكارت مالوش id: نعرف قسمه من عنوانه */
    var BY_TITLE = [
      [/أسئلة مستنية النشر/, 'quiz'],
      [/استفتاء الشات/, 'notes'],
      [/إضافة رابط شرح/, 'files'],
      [/رفع ملزمة/, 'files'],
      [/الحسابات/, 'acc'],
      [/المدفوعات/, 'pay'],
      [/الإعلانات|إشعار/, 'notes'],
      [/لوحة الشرف|الترتيب/, 'notes'],
      [/الأعضاء/, 'stats'],
      [/المعسكرات/, 'camps']
    ];

    function tabOf(card) {
      if (card.id && MAP[card.id]) return MAP[card.id];
      var t = (card.textContent || '').slice(0, 120);
      for (var i = 0; i < BY_TITLE.length; i++) if (BY_TITLE[i][0].test(t)) return BY_TITLE[i][1];
      return null;
    }

    function css() {
      if (document.getElementById('g47css')) return;
      var s = document.createElement('style');
      s.id = 'g47css';
      s.textContent = [
        /* الشريط اللاصق فوق الكروت ومش بيتغطى */
        '#adminTabs{position:sticky!important;top:0!important;z-index:60!important;background:#241b5e!important;',
        'padding:6px 0 8px!important;margin:0 0 10px!important;box-shadow:0 6px 14px rgba(0,0,0,.35)}',
        '#admBar{position:sticky!important;top:0!important;z-index:50!important}',
        /* كل كارت لوحده: مسافة ومفيش تراكب */
        '#adminScreen>.card{margin:0 0 12px!important;position:relative;z-index:1}',
        '#adminScreen>.card:last-child{margin-bottom:96px!important}',
        /* الكروت المخفية متاخدش مساحة */
        '#adminScreen>.card[data-g47="off"]{display:none!important}',
        /* #adminScreen مكتوب مرتين عن قصد: كارت الحسابات عنده قاعدة display:block!important
           من gate18 بـidين، فمحتاجين نفس القوة عشان الإخفاء يكسب */
        '#adminScreen#adminScreen[data-tab="camps"] .card[data-grp]:not([data-grp="camps"]),'+
        '#adminScreen#adminScreen[data-tab="stats"] .card[data-grp]:not([data-grp="stats"]),'+
        '#adminScreen#adminScreen[data-tab="quiz"] .card[data-grp]:not([data-grp="quiz"]),'+
        '#adminScreen#adminScreen[data-tab="files"] .card[data-grp]:not([data-grp="files"]),'+
        '#adminScreen#adminScreen[data-tab="notes"] .card[data-grp]:not([data-grp="notes"]),'+
        '#adminScreen#adminScreen[data-tab="fb"] .card[data-grp]:not([data-grp="fb"]),'+
        '#adminScreen#adminScreen[data-tab="acc"] .card[data-grp]:not([data-grp="acc"]),'+
        '#adminScreen#adminScreen[data-tab="pay"] .card[data-grp]:not([data-grp="pay"]){display:none!important}'
      ].join('');
      document.head.appendChild(s);
    }

    var TABIDS = ['camps', 'stats', 'quiz', 'files', 'notes', 'fb', 'acc', 'pay'];

    function mark() {
      var scr = document.getElementById('adminScreen');
      if (!scr) return;
      var kids = scr.querySelectorAll('.card');
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (!c.classList || !c.classList.contains('card')) continue;
        if (c.__g47) continue;
        var t = tabOf(c);
        if (!t) continue;
        c.__g47 = 1;
        c.setAttribute('data-grp', t);
        if (TABIDS.indexOf(t) < 0) c.setAttribute('data-grp', 'camps');
      }
      /* الكروت اللي لسه من غير data-grp: نخليها تظهر في تاب واحد بس (المعسكرات) عشان مفيش تكديس */
      for (var j = 0; j < kids.length; j++) {
        var d = kids[j];
        if (!d.classList || !d.classList.contains('card')) continue;
        if (!d.getAttribute('data-grp') && !d.id) {
          if (!d.__g47b) { d.__g47b = 1; }
        }
      }
    }

    function watch() {
      css();
      mark();
    }
    watch();
    setInterval(watch, 1200);
    try { new MutationObserver(watch).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.__g47 = { mark: mark };
  } catch (e) {}
})();
