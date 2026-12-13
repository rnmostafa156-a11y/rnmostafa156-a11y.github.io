/* numbers-view.js — نفس أرقام التطبيق، بس من غير ما نسحب الجدول كله
   المشكلة: quiz-fix-numbers.js بيقرا كل صفوف quiz_answers (٢٠ ألف صف وزيادة) في كل فتحة للتطبيق،
   ٢١ طلب ورا بعض، وكمان بيرسم لوحة الشرف وكارت الترتيب وشاشة «تقدّمي» من الأرقام دي.
   الحل: نفس الأرقام بتيجي جاهزة من view على السيرفر (honor_board و quiz_board) بطلب واحد صغير.
   اتأكدت إن الأرقام مطابقة ١٠٠٪ للطريقة القديمة على كل الأعضاء الحاليين (١٢١ عضو، صفر فرق).
   ملف جديد مستقل، مفيش تعديل في أي ملف موجود.
   السطر اللي يتضاف في index.html: قبل سطر quiz-fix-numbers.js مباشرة.
   الرجوع: امسح السطر ده. quiz-fix-numbers.js هيرجع يشتغل زي الأول بالظبط.
*/
(function () {
  'use strict';
  try {
    /* 1) نوقف الملف القديم عن سحب الجدول كله (هو نفسه بيقف لو اللافتة دي موجودة) */
    window.__quizFixNumbers = 1;
    if (window.__numbersView) return;
    window.__numbersView = 1;

    var CACHE_KEY = 'ttt_viewnums_v1';
    var CACHE_MS = 3 * 60 * 1000;
    var TTL = 45000;              /* أقصى عمر للبيانات قبل ما نعيد الطلب */
    var MAP = null;               /* {nick: {ok, n, minutes, points}} */
    var fetchedAt = 0, busy = false;

    function client() {
      var c = null;
      try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
      if (!c) c = window.sb || null;
      return c;
    }
    function me() {
      try { return (typeof nick !== 'undefined' && nick) ? nick : (localStorage.getItem('ttt_nick') || ''); } catch (e) { return ''; }
    }
    function iso(n) { return '\u2066' + n + '\u2069'; }

    /* ---------- الكاش ---------- */
    function readCache() {
      try {
        var raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        var o = JSON.parse(raw);
        if (!o || !o.at || (Date.now() - o.at) > CACHE_MS || !o.map) return null;
        return o.map;
      } catch (e) { return null; }
    }
    function writeCache(map) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), map: map })); } catch (e) {}
    }

    /* ---------- الجلب: طلبين صغيرين بس ---------- */
    function load() {
      var c = client();
      if (!c || !c.from) return Promise.resolve();
      if (busy) return Promise.resolve();
      busy = true;
      return Promise.all([
        Promise.resolve(c.from('honor_board').select('nickname,ok,minutes,points').limit(1000)),
        Promise.resolve(c.from('quiz_board').select('nickname,ok,n').limit(1000))
      ]).then(function (r) {
        busy = false;
        var h = (r[0] && !r[0].error && r[0].data) || null;
        var b = (r[1] && !r[1].error && r[1].data) || [];
        if (!h || !h.length) return;                  /* فشل؟ نسيب اللي عندنا زي ما هو */
        var map = {};
        h.forEach(function (x) {
          map[x.nickname] = { ok: x.ok || 0, n: 0, minutes: x.minutes || 0, points: x.points || 0 };
        });
        b.forEach(function (x) {
          var o = map[x.nickname] || (map[x.nickname] = { ok: x.ok || 0, n: 0, minutes: 0, points: 2 * (x.ok || 0) });
          o.ok = x.ok || 0;
          o.n = x.n || 0;
        });
        MAP = map; fetchedAt = Date.now(); writeCache(map); apply();
      }).catch(function () { busy = false; });
    }

    /* ---------- لوحة الشرف ---------- */
    function honorRows() {
      var rows = [];
      Object.keys(MAP || {}).forEach(function (k) {
        var o = MAP[k];
        if (!o.points || o.points <= 0) return;
        rows.push({ nick: k, ok: o.ok, n: o.n, minutes: o.minutes, points: o.points });
      });
      rows.sort(function (a, b) { return b.points - a.points || b.ok - a.ok; });
      return rows;
    }
    function renderHonor() {
      var box = document.getElementById('honorList');
      if (!box || !MAP) return;
      var rows = honorRows(), mine = me();
      if (!rows.length) { box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; box.setAttribute('data-nums', '1'); return; }
      var frag = document.createDocumentFragment();
      rows.forEach(function (x, i) {
        var d = document.createElement('div');
        d.className = 'row';
        var nm = document.createElement('span');
        if (i < 3) nm.className = 'gold';
        nm.setAttribute('data-nm', x.nick);
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        nm.textContent = medal + x.nick + (x.nick === mine ? ' (أنت)' : '');
        var v = document.createElement('span');
        v.className = 'gold';
        v.textContent = x.points + ' نقطة';
        v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
        d.appendChild(nm); d.appendChild(v);
        frag.appendChild(d);
      });
      box.innerHTML = '';
      box.appendChild(frag);
      box.setAttribute('data-nums', '1');
    }

    /* ---------- كارت «ترتيب الأسئلة» ---------- */
    function renderRank() {
      var list = document.getElementById('quizRankList');
      if (!list || !MAP) return;
      var rows = Object.keys(MAP).filter(function (k) { return MAP[k].n > 0; })
        .map(function (k) { return { nick: k, ok: MAP[k].ok, n: MAP[k].n }; })
        .sort(function (a, b) { return b.ok - a.ok || a.n - b.n; });
      if (!rows.length) return;
      var mine = me();
      var head = document.querySelector('#quizRankCard h3');
      if (head) head.innerHTML = '🏆 ترتيب الأسئلة <small>(' + rows.length + ' عضو)</small>';
      var frag = document.createDocumentFragment();
      rows.forEach(function (x, i) {
        var d = document.createElement('div');
        d.className = 'row';
        var nm = document.createElement('span');
        if (i < 3) nm.className = 'gold';
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        nm.textContent = medal + x.nick + (x.nick === mine ? ' (أنت)' : '');
        var v = document.createElement('span');
        v.className = 'gold';
        v.textContent = iso(x.ok + ' / ' + x.n);
        d.appendChild(nm); d.appendChild(v);
        frag.appendChild(d);
      });
      list.innerHTML = '';
      list.appendChild(frag);
      list.setAttribute('data-nums', '1');
    }

    /* ---------- شاشة «تقدّمي» ---------- */
    function renderProgress() {
      var box = document.getElementById('xPBd');
      if (!box || !MAP) return;
      var mine = me(), m = MAP[mine];
      if (!m) return;
      var order = Object.keys(MAP).filter(function (k) { return MAP[k].points > 0; })
        .sort(function (a, b) { return MAP[b].points - MAP[a].points || MAP[b].ok - MAP[a].ok; });
      var pos = order.indexOf(mine);
      var pct = m.n ? Math.round(m.ok * 100 / m.n) : 0;
      var tiles = box.querySelectorAll('div');
      [].forEach.call(tiles, function (tile) {
        var b = tile.querySelector('b'), s = tile.querySelector('span');
        if (!b || !s) return;
        var label = (s.textContent || '').trim();
        function set(el, val) { if ((el.textContent || '') !== val) el.textContent = val; }
        if (label.indexOf('نقاطك') > -1) set(b, String(m.points));
        else if (label.indexOf('إجاباتك') > -1) set(b, String(m.n));
        else if (label.indexOf('الصح') > -1) set(b, m.ok + (m.n ? ' (' + pct + '٪)' : ''));
        else if (label.indexOf('ترتيبك') > -1) {
          set(b, (pos >= 0 ? '#' + (pos + 1) : '—'));
          set(s, 'ترتيبك (من ' + order.length + ')');
        }
      });
    }

    function apply() {
      if (!MAP) return;
      try { renderHonor(); } catch (e) {}
      try { renderRank(); } catch (e) {}
      try { renderQuizBoard(); } catch (e) {}
      try { renderProgress(); } catch (e) {}
    }

    /* ---------- الرد على التطبيق ---------- */
    try {
      window.loadHonor = function () {
        var stale = (Date.now() - fetchedAt) > TTL;
        if (MAP) {
          try { renderHonor(); } catch (e) {}
          if (stale) load();
          return Promise.resolve();
        }
        return load().then(function () { try { renderHonor(); } catch (e) {} });
      };
    } catch (e) {}

    /* نفس كارت «أفضل ١٠» اللي في شاشة الأسئلة، من غير سحب ١٠٠٠ صف بعد كل إجابة */
    function renderQuizBoard() {
      var box = document.getElementById('quizBoard');
      if (!box || !MAP) return;
      var rows = Object.keys(MAP).filter(function (k) { return MAP[k].n > 0; })
        .map(function (k) { return { nick: k, ok: MAP[k].ok, t: MAP[k].n }; })
        .sort(function (a, b) { return b.ok - a.ok || a.t - b.t; })
        .slice(0, 10);
      box.innerHTML = '';
      rows.forEach(function (r, i) {
        var d = document.createElement('div'); d.className = 'row';
        var l = document.createElement('span'); l.textContent = (i + 1) + '. ' + r.nick;
        var v = document.createElement('span'); v.className = 'gold'; v.textContent = r.ok + ' / ' + r.t;
        d.appendChild(l); d.appendChild(v); box.appendChild(d);
      });
    }

    var BOARD_TTL = 10000;   /* بعد كل إجابة بنحدّث أرقام الكارت لو عدّى ١٠ ثواني، عشان الطالب يشوف نتيجته بسرعة */
    try {
      window.loadQuizBoard = function () {
        var stale = (Date.now() - fetchedAt) > BOARD_TTL;
        if (MAP) {
          try { renderQuizBoard(); } catch (e) {}
          try { renderRank(); } catch (e) {}
          if (stale) load();
          return Promise.resolve();
        }
        return load().then(function () {
          try { renderQuizBoard(); } catch (e) {}
          try { renderRank(); } catch (e) {}
        });
      };
    } catch (e) {}

    /* ---------- إعادة الرسم لما الشاشات تظهر ---------- */
    var t = 0;
    function later() {
      if (t) return;
      t = setTimeout(function () {
        t = 0;
        if (!MAP) return;
        var hl = document.getElementById('honorList');
        if (hl && hl.getAttribute('data-nums') !== '1') { try { renderHonor(); } catch (e) {} }
        var rl = document.getElementById('quizRankList');
        if (rl && rl.getAttribute('data-nums') !== '1') { try { renderRank(); } catch (e) {} }
        var pb = document.getElementById('xPBd');
        if (pb) { try { renderProgress(); } catch (e) {} }
      }, 150);
    }
    try {
      new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    setInterval(later, 2000);

    /* لو فيه كاش قديم نرسمه فوراً، وفي نفس الوقت بنجيب الجديد */
    var cached = readCache();
    if (cached) { MAP = cached; fetchedAt = Date.now() - TTL; apply(); }
    load();
  } catch (e) { /* أي خطأ: نسيب التطبيق زي ما هو */ }
})();
