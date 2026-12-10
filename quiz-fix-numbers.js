/* quiz-fix-numbers.js — يحسب أرقام الأعضاء من الإجابات الخام نفسها ويستخدمها في:
   لوحة الشرف (بيرسمها بنفسه: المراكز والميداليات والترتيب)، وكارت «ترتيب الأسئلة»، وشاشة «تقدّمي».
   ملف جديد مستقل، مش بيعدّل أي ملف موجود. لو أي حاجة فشلت بيسيب أرقام التطبيق زي ما هي.
   لإلغاء: امسح سطر <script src="quiz-fix-numbers.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__quizFixNumbers) return;
  window.__quizFixNumbers = 1;

  var CACHE_KEY = 'ttt_fixnums_v2';
  var CACHE_MS = 2 * 60 * 1000;   /* كاش قصير: بعد أي تصفير الأرقام تتحدث بسرعة */
  var PAGE = 1000;
  var MAP = null;
  var ready = false;

  function client() {
    var c = null;
    try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
    if (!c) c = window.sb || null;
    return c;
  }

  function fetchAll(table, cols, key) {
    var c = client();
    if (!c || !c.from) return Promise.reject(new Error('no client'));
    var out = [], last = null, guard = 0;
    function step() {
      var q = c.from(table).select(cols).order(key, { ascending: true }).limit(1000);
      if (last) q = q.gt(key, last);
      return Promise.resolve(q).then(function (r) {
        if (r && r.error) throw r.error;
        var d = (r && r.data) || [];
        out = out.concat(d);
        if (d.length) last = d[d.length - 1][key];
        guard++;
        /* بنكمل لحد ما الصفحة ترجع فاضية — مش بنقف لما ترجع أقل من 1000 */
        if (!d.length || guard > 60) return out;
        return step();
      });
    }
    return step();
  }

  function build(ans, mem, mm) {
    var by = {};
    /* كل سؤال بيتحسب مرة واحدة، وبيتحسب صح لو اتحل صح ولو مرة واحدة (أفضل درجة) */
    (ans || []).forEach(function (a) {
      var o = by[a.nickname] || (by[a.nickname] = { ok: 0, n: 0, q: {} });
      var qid = a.qid || ('r' + (o.n + 1));
      if (!o.q[qid]) { o.q[qid] = 1; o.n += 1; }
      if ((a.correct || a.first_correct) && o.q[qid] !== 2) { o.q[qid] = 2; o.ok += 1; }
    });
    var mins = {};
    (mem || []).forEach(function (m) { mins[m.nickname] = Math.max(mins[m.nickname] || 0, m.total_minutes || 0); });
    (mm || []).forEach(function (m) { mins[m.nickname] = Math.max(mins[m.nickname] || 0, m.minutes || 0); });
    Object.keys(mins).forEach(function (k) {
      var o = by[k] || (by[k] = { ok: 0, n: 0 });
      o.minutes = mins[k];
    });
    Object.keys(by).forEach(function (k) {
      var o = by[k];
      if (typeof o.minutes !== 'number') o.minutes = 0;
      o.points = 2 * o.ok;   /* النقاط من حل الأسئلة بس، مفيش أي دقايق */
    });
    return by;
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.at || (Date.now() - o.at) > CACHE_MS || !o.by) return null;
      return o.by;
    } catch (e) { return null; }
  }
  function writeCache(by) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), by: by })); } catch (e) {}
  }

  function me() {
    var m = '';
    try { m = (typeof nick !== 'undefined' && nick) ? nick : (localStorage.getItem('ttt_nick') || ''); } catch (e) {}
    return m;
  }
  function iso(n) { return '\u2066' + n + '\u2069'; }

  /* ---------- لوحة الشرف: بنرسمها من أول وجديد ---------- */
  function honorRows() {
    var rows = [];
    Object.keys(MAP).forEach(function (k) {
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
    var rows = honorRows();
    var mine = me();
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
    if (!rows.length) { box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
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
    var mine = me();
    var m = MAP[mine];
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
    try { renderProgress(); } catch (e) {}
  }

  /* لوحة الشرف بتتنادى من التطبيق كل شوية — نرد على نفس الدالة بأرقامنا */
  var origLoadHonor = null;
  try { if (typeof window.loadHonor === 'function') origLoadHonor = window.loadHonor; } catch (e) {}
  try {
    window.loadHonor = function () {
      if (ready && MAP) { try { renderHonor(); } catch (e) {} return Promise.resolve(); }
      if (origLoadHonor) { try { return origLoadHonor.apply(window, arguments); } catch (e) {} }
      return Promise.resolve();
    };
  } catch (e) {}

  function load() {
    var cached = readCache();
    if (cached) { MAP = cached; ready = true; apply(); }
    return Promise.all([
      fetchAll('quiz_answers', 'id,nickname,qid,correct,first_correct', 'id'),
      fetchAll('members', 'nickname,total_minutes', 'nickname'),
      fetchAll('member_minutes', 'nickname,minutes', 'nickname')
    ]).then(function (r) {
      var by = build(r[0], r[1], r[2]);
      if (!by || !Object.keys(by).length) return;   /* فشل؟ نسيب أرقام التطبيق زي ما هي */
      MAP = by; ready = true; writeCache(by); apply();
    }).catch(function () {});
  }

  load();

  /* إعادة الرسم لما أي حاجة من التلاتة تظهر أو تتغيّر */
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
})();
