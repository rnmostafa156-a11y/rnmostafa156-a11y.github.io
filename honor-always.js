/* honor-always.js — لوحة الشرف تظهر دايمًا في تاب المعسكرات حتى لو مفيش معسكر شغال.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   لإلغاء: امسح سطر <script src="honor-always.js"></script> من index.html. */
(function () {
  'use strict';
  if (window.__honorAlways) return;
  window.__honorAlways = 1;

  var D = document;

  /* ---------- تنسيقات ---------- */
  try {
    var css = [
      '#honorAlwaysCard{width:100%;max-width:480px;margin:8px auto 0;padding:12px 14px;display:none}',
      '#honorAlwaysCard.on{display:block}',
      '#honorAlwaysCard h3{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.98rem;margin:0 0 8px}',
      '#honorAlwaysCard h3 small{color:#c4b5fd;font-weight:600;font-size:.78rem}',
      '#honorAlwaysList{max-height:52dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
      '#honorAlwaysList .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 2px;font-size:.92rem}',
      '#honorAlwaysList .row .nm2{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '#honorAlwaysList .row .pt{flex:none;font-variant-numeric:tabular-nums;color:#fde68a;font-weight:700}',
      '#honorAlwaysMsg{opacity:.85;font-size:.9rem;text-align:center;padding:10px 0}'
    ].join('\n');
    var st = D.createElement('style');
    st.id = 'honor-always-css';
    st.textContent = css;
    D.head.appendChild(st);
  } catch (e) {}

  /* ---------- الكارت ---------- */
  function card() {
    var c = D.getElementById('honorAlwaysCard');
    if (c) return c;
    c = D.createElement('div');
    c.id = 'honorAlwaysCard';
    c.className = 'card';
    c.innerHTML = '<h3><span>🏆 لوحة الشرف</span><small id="honorAlwaysCount"></small></h3>' +
      '<div id="honorAlwaysList"><div id="honorAlwaysMsg">بحمّل...</div></div>';
    return c;
  }

  function place() {
    var empty = D.getElementById('emptyScreen');
    if (!empty || !empty.parentNode) return null;
    var c = card();
    if (c.parentNode !== empty.parentNode) {
      var after = D.getElementById('prevCamps') || empty;
      after.parentNode.insertBefore(c, after.nextSibling);
    }
    return c;
  }

  /* ---------- البيانات ---------- */
  var rows = null, fetchedAt = 0, busy = false, TTL = 120000;

  function render() {
    var list = D.getElementById('honorAlwaysList');
    if (!list || !rows) return;
    var cnt = D.getElementById('honorAlwaysCount');
    if (cnt) cnt.textContent = '(' + rows.length + ' عضو)';
    list.innerHTML = '';
    if (!rows.length) {
      list.innerHTML = '<div id="honorAlwaysMsg">لسه مفيش نقاط.. كن أول واحد 💪</div>';
      return;
    }
    var me = '';
    try { me = (typeof nick !== 'undefined' && nick) ? nick : ''; } catch (e) {}
    var i = 0;
    (function chunk() {
      var frag = D.createDocumentFragment();
      for (var k = 0; k < 25 && i < rows.length; k++, i++) {
        var x = rows[i];
        var d = D.createElement('div');
        d.className = 'row';
        var nm = D.createElement('span');
        nm.className = 'nm2';
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        nm.textContent = medal + x.nickname + (x.nickname === me ? ' (أنت)' : '');
        var pt = D.createElement('span');
        pt.className = 'pt';
        pt.textContent = x.points + ' نقطة';
        pt.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
        d.appendChild(nm);
        d.appendChild(pt);
        frag.appendChild(d);
      }
      list.appendChild(frag);
      if (i < rows.length) setTimeout(chunk, 0);
    })();
  }

  function fail() {
    var list = D.getElementById('honorAlwaysList');
    if (list && (!rows || !rows.length)) {
      list.innerHTML = '<div id="honorAlwaysMsg">مش قادر أحمّل الترتيب دلوقتي.. جرّب تحديث الصفحة</div>';
    }
  }

  /* نفس أرقام التطبيق: لو ملف تصحيح الأرقام شغّال ومسجّل كاش، نستخدمه عشان الكارتين يتفقوا */
  function fromCache() {
    if (!window.__quizFixNumbers) return null;   /* الكاش ده بتاع ملف تصحيح الأرقام بس */
    try {
      var raw = localStorage.getItem('ttt_fixnums_v1');
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.by) return null;
      var out = [];
      Object.keys(o.by).forEach(function (k) {
        var m = o.by[k] || {};
        if (typeof m.points !== 'number' || m.points <= 0) return;
        out.push({ nickname: k, ok: m.ok || 0, minutes: m.minutes || 0, points: m.points });
      });
      if (!out.length) return null;
      out.sort(function (a, b) { return b.points - a.points || b.ok - a.ok; });
      return out;
    } catch (e) { return null; }
  }

  function load(force) {
    if (busy) return;
    var cached = fromCache();
    if (cached) { rows = cached; fetchedAt = Date.now(); render(); return; }
    if (!force && rows && Date.now() - fetchedAt < TTL) { render(); return; }
    var sbx = null;
    try { if (typeof sb !== 'undefined' && sb) sbx = sb; } catch (e) {}
    if (!sbx) sbx = window.sb || null;
    if (!sbx || !sbx.from) { fail(); return; }
    busy = true;
    Promise.resolve(
      sbx.from('honor_board')
        .select('nickname, ok, minutes, points')
        .gt('points', 0)
        .order('points', { ascending: false })
        .order('ok', { ascending: false })
        .limit(1000)
    ).then(function (r) {
      busy = false;
      if (!r || r.error || !r.data) { fail(); return; }
      rows = r.data;
      fetchedAt = Date.now();
      render();
    }).catch(function () { busy = false; fail(); });
  }

  function sizeList() {
    var c = D.getElementById('honorAlwaysCard');
    var l = D.getElementById('honorAlwaysList');
    if (!c || !l) return;
    var nav = D.getElementById('bottomNav');
    var navH = nav ? Math.round(nav.getBoundingClientRect().height) : 84;
    var top = Math.round(c.getBoundingClientRect().top + (window.pageYOffset || 0));
    var vh = window.innerHeight || D.documentElement.clientHeight || 640;
    var h = Math.round(vh - top - navH - 14);
    if (!(h > 160)) h = Math.max(160, Math.round(vh * 0.4));
    l.style.maxHeight = h + 'px';
  }

  /* ---------- الظهور ---------- */
  var t = 0;
  function sync() {
    var empty = D.getElementById('emptyScreen');
    var camp = D.getElementById('campScreen');
    if (!empty) return;
    var show = !empty.classList.contains('hidden') && (!camp || camp.classList.contains('hidden'));
    var c = show ? place() : D.getElementById('honorAlwaysCard');
    if (!c) return;
    c.classList.toggle('on', !!show);
    if (show) { load(false); sizeList(); }
  }
  function later() {
    if (t) return;
    t = setTimeout(function () { t = 0; try { sync(); } catch (e) {} }, 120);
  }

  sync();
  try {
    new MutationObserver(later).observe(D.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style']
    });
  } catch (e) {}
  try {
    window.addEventListener('resize', sizeList);
    window.addEventListener('orientationchange', function () { setTimeout(sizeList, 250); });
  } catch (e) {}

  setInterval(function () {
    var c = D.getElementById('honorAlwaysCard');
    if (c && c.classList.contains('on')) load(false);
  }, 60000);
})();
