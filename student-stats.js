/* student-stats.js — يرجّع إحصائيات الطالب من حسابه ويكتبها في تاب الأسئلة.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="student-stats.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__stStats) return; window.__stStats = 1;
  var LS = window.localStorage, SS = window.sessionStorage;

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {}
    return null;
  }

  function box() {
    var host = document.getElementById('quizSubjects');
    if (!host) return null;
    var el = document.getElementById('pvStatsCard');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pvStatsCard';
      el.className = 'card';
      el.style.cssText = 'margin-bottom:12px';
      host.insertBefore(el, host.firstChild);
    }
    return el;
  }

  function draw(nick, answers, qmap) {
    var el = box(); if (!el) return;
    var tot = answers.length, ok = 0, byLesson = {}, i;
    for (i = 0; i < tot; i++) if (answers[i].correct) ok++;
    for (i = 0; i < tot; i++) {
      var q = qmap[answers[i].qid] || {};
      var k = (q.subject || 'عام') + (q.lesson ? ' · ' + q.lesson : '');
      byLesson[k] = (byLesson[k] || 0) + 1;
    }
    var pct = tot ? Math.round(ok * 100 / tot) : 0;
    var keys = Object.keys(byLesson).sort(function (a, b) { return byLesson[b] - byLesson[a]; });
    var shown = keys.slice(0, 8);
    var list = shown.map(function (k) {
      return '<div class="sub" style="margin-top:4px">• ' + k + ' <b>(' + byLesson[k] + ')</b></div>';
    }).join('');
    if (keys.length > shown.length) list += '<div class="sub" style="margin-top:6px">و' + (keys.length - shown.length) + ' درس كمان</div>';
    el.style.cssText = 'margin:0 0 10px;padding:11px 14px;flex:0 0 auto;height:auto;min-height:0;max-height:none';
    el.innerHTML =
      '<div id="pvStatsLine" style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.95rem;font-weight:700;cursor:pointer">' +
        '<span>حليت ' + tot + ' · صح ' + ok + ' (' + pct + '٪)</span>' +
        '<span id="pvStatsCv" style="opacity:.55;font-size:.8rem">تفاصيل ▾</span>' +
      '</div>' +
      '<div id="pvStatsMore" style="display:none;margin-top:6px">' + (list || '<div class="sub">لسه محلتش حاجة.</div>') + '</div>';
    var line = document.getElementById('pvStatsLine');
    if (line) line.onclick = function () {
      var m = document.getElementById('pvStatsMore'), cv = document.getElementById('pvStatsCv');
      if (!m) return;
      var open = m.style.display !== 'none';
      m.style.display = open ? 'none' : 'block';
      if (cv) cv.textContent = open ? 'تفاصيل ▾' : 'إخفاء ▴';
    };
  }

  function render(nick) {
    var c = client(); if (!c || !nick) return Promise.resolve(false);
    return c.from('quiz_answers').select('qid,correct').eq('nickname', nick).limit(5000).then(function (a) {
      var answers = (a && a.data) || [];
      if (!answers.length) { draw(nick, [], {}); return true; }
      return c.from('quiz_questions').select('id,subject,lesson').limit(2000).then(function (q) {
        var qmap = {}, rows = (q && q.data) || [];
        for (var i = 0; i < rows.length; i++) qmap[rows[i].id] = rows[i];
        draw(nick, answers, qmap);
        return true;
      });
    });
  }
  window.__stRender = render;

  function run() {
    var nick = LS.getItem('ttt_nick');
    if (!nick) return;
    render(nick);
  }

  function start() { try { run(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  setTimeout(start, 2500);
})();
