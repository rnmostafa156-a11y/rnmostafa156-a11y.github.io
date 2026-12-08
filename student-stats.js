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
    el.innerHTML =
      '<h3 class="sec" style="margin-bottom:8px">📊 إحصائياتك</h3>' +
      '<div style="font-size:1.05rem;font-weight:700">حليت ' + tot + ' سؤال · صح ' + ok + ' (' + pct + '٪)</div>' +
      (keys.length ? '<div class="sub" style="margin-top:8px">اللي حلتهم:</div>' + list : '<div class="sub">لسه محلتش حاجة.</div>');
    var ov = document.getElementById('quizOverall');
    if (ov && tot) ov.textContent = 'نتيجتك الكلية: ' + ok + ' / ' + tot;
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
    var c = client(); if (!c) return;
    var acct = LS.getItem('ttt_acct');
    if (!acct) { if (LS.getItem('ttt_nick')) render(LS.getItem('ttt_nick')); return; }
    var guard = 'st_fix_' + acct;
    c.from('accounts').select('nickname').eq('username_lc', String(acct).toLowerCase()).limit(1).then(function (r) {
      var n = r && r.data && r.data[0] && r.data[0].nickname;
      if (!n) { if (LS.getItem('ttt_nick')) render(LS.getItem('ttt_nick')); return; }
      if (LS.getItem('ttt_nick') !== n && !SS.getItem(guard)) {
        LS.setItem('ttt_nick', n);
        if (!LS.getItem('ttt_bound')) LS.setItem('ttt_bound', n);
        SS.setItem(guard, '1');
        location.reload();
        return;
      }
      SS.removeItem(guard);
      render(n);
    });
  }

  function start() { try { run(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  setTimeout(start, 2500);
})();
