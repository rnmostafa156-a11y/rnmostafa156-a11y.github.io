/* gate54-admin-card-sections.js — كل كارت في لوحة الأدمن يظهر في قسمه بس.
   ليه: كارت «🔥 نتائج تنافس» (gate34) بيتبني من غير data-grp وبيتحط أول اللوحة، فقاعدة الإخفاء
   في gate47 (اللي بتشتغل على الكروت اللي ليها data-grp) مش بتشوفه، فبيطلع فوق كل قسم:
   المعسكرات، الإحصائيات، الأسئلة، الملازم، الإشعارات، الآراء. ونفس الحكاية لأي كارت بيتضاف
   بعد ما gate47 يعلّم الكروت (لأنه بيمشي على الكروت مرة واحدة).
   إيه: بنعلّم كل كارت قسمه (بالـid، وبعنوانه، وبالكارت اللي قبله لو مالوش عنوان معروف)،
   وبنخفي أي كارت مش بتاع القسم المفتوح — بما فيهم الكروت اللي من غير data-grp.
   وكمان تاب «🔥 تنافس» بقى بيفتح قسمه صح (data-tab="tan") بدل ما يسيب كروت القسم القديم مفتوحة.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate54) return;
  window.__gate54 = 1;

  var TABS = ['camps', 'stats', 'quiz', 'files', 'notes', 'fb', 'acc', 'pay', 'tan'];

  /* كارت -> قسم. دي الكروت المعروفة بالـid */
  var MAP = {
    tanAdmCard: 'tan',
    accCard: 'acc', lockCard: 'acc', devCard: 'acc',
    payCard: 'pay',
    pubCard: 'quiz', quizRankCard: 'quiz',
    pollCard: 'notes', boardCard: 'notes',
    linkAdmin: 'files', filesAdmin: 'files',
    statTiles: 'stats', visStats: 'stats', honorAlwaysCard: 'stats',
    freeCard: 'free'
  };

  /* الكروت اللي من غير id: بنعرفها من عنوانها (العنوان كامل، مش أول سطر بس) */
  var BY_TITLE = [
    [/نتائج تنافس|تنافس/, 'tan'],
    [/العينة المجانية|المجاني/, 'free'],
    [/أسئلة مستنية النشر|صانع الأسئلة|ترتيب الأسئلة/, 'quiz'],
    [/استفتاء الشات/, 'notes'],
    [/إضافة رابط شرح|رفع ملزمة|المواد/, 'files'],
    [/الأجهزة المربوطة|الأجهزة والحسابات|الحسابات/, 'acc'],
    [/المدفوعات/, 'pay'],
    [/إعلان لكل الناس|الإعلانات|إشعار/, 'notes'],
    [/لوحة الشرف|الترتيب|أعلى المذاكرين/, 'notes'],
    [/الأعضاء/, 'stats'],
    [/أرقام سريعة|اللي دخلوا/, 'stats'],
    [/الآراء|آراء الطلاب/, 'fb'],
    [/المعسكرات|معسكر/, 'camps']
  ];

  function $(id) { return document.getElementById(id); }

  function groupOf(c) {
    if (c.id && MAP[c.id]) return MAP[c.id];
    var h = c.querySelector ? c.querySelector('h3') : null;
    var t = ((h ? h.textContent : c.textContent) || '').replace(/\s+/g, ' ').trim();
    for (var i = 0; i < BY_TITLE.length; i++) if (BY_TITLE[i][0].test(t)) return BY_TITLE[i][1];
    return null;
  }

  function css() {
    if ($('g54css')) return;
    var s = document.createElement('style');
    s.id = 'g54css';
    var rules = TABS.map(function (t) {
      return '#adminScreen#adminScreen[data-tab="' + t + '"]>.card:not([data-grp="' + t + '"]){display:none!important}';
    }).join('');
    s.textContent = rules;
    (document.head || document.documentElement).appendChild(s);
  }

  function mark() {
    var scr = $('adminScreen');
    if (!scr) return;
    var kids = scr.children, prev = null;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (!c.classList || !c.classList.contains('card')) continue;
      var g = groupOf(c) || c.getAttribute('data-grp') || prev || 'camps';
      if (c.getAttribute('data-grp') !== g) c.setAttribute('data-grp', g);
      prev = g;
    }
  }

  /* تاب «تنافس» يفتح قسمه: قبل كده كان بيسكرول للكارت ويسيب كروت القسم القديم مفتوحة */
  function tanTab(e) {
    try {
      var t = e.target;
      var el = (t && t.closest) ? t.closest('[data-t="tan"]') : null;
      if (!el) return;
      var scr = $('adminScreen');
      if (scr) scr.setAttribute('data-tab', 'tan');
      var tabs = $('adminTabs');
      if (tabs) {
        [].forEach.call(tabs.children, function (x) {
          x.classList.toggle('on', x.getAttribute && x.getAttribute('data-t') === 'tan');
        });
      }
      setTimeout(mark, 30);
      setTimeout(mark, 400);
    } catch (err) {}
  }

  function tick() {
    try { css(); mark(); } catch (e) {}
  }

  tick();
  setInterval(tick, 800);
  document.addEventListener('click', tanTab, true);

  window.__gate54 = { mark: mark, groupOf: groupOf };
})();
