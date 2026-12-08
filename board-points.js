/* board-points.js — ترتيب «أعلى المذاكرين» في تاب المعسكر بالنقاط زي لوحة الشرف.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="board-points.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__boardPts) return; window.__boardPts = 1;
  var D = document, last = 0, box = null;

  function paint(list) {
    if (!box) return;
    box.textContent = '';
    if (!list || !list.length) { box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
    list.forEach(function (x, i) {
      var d = D.createElement('div'); d.className = 'row';
      var l = D.createElement('span'); l.className = i < 3 ? 'gold' : '';
      l.textContent = (i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ') + x.nickname;
      var v = D.createElement('span'); v.className = 'gold';
      v.textContent = x.points + ' نقطة';
      v.title = (x.ok || 0) + ' إجابة صح · ' + (x.minutes || 0) + ' دقيقة';
      d.appendChild(l); d.appendChild(v); box.appendChild(d);
    });
  }

  function load() {
    if (!box || typeof sb === 'undefined' || !sb.from) return;
    if (Date.now() - last < 15000) return; last = Date.now();
    try {
      sb.from('honor_board').select('nickname, ok, minutes, points').gt('points', 0)
        .order('points', { ascending: false }).order('ok', { ascending: false }).limit(50)
        .then(function (r) { if (r && !r.error && r.data) paint(r.data); }, function () {});
    } catch (e) {}
  }

  function mount() {
    var pane = D.getElementById('paneTop'); if (!pane) return false;
    var old = D.getElementById('board');
    if (old) old.style.display = 'none';
    if (!D.getElementById('boardPts')) {
      box = D.createElement('div'); box.id = 'boardPts'; pane.appendChild(box);
    } else box = D.getElementById('boardPts');
    load();
    return true;
  }

  function tick() { try { mount(); } catch (e) {} }
  tick();
  var iv = setInterval(tick, 2000);
  D.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== D.body) { if (t.id === 'tabTop' || t.id === 'tabCamp') { setTimeout(tick, 60); break; } t = t.parentNode; }
  }, true);
  setInterval(function () { if (!D.hidden) load(); }, 30000);
  setTimeout(function () { clearInterval(iv); }, 300000);
})();
