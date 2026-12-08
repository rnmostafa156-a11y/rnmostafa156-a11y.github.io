/* student-stats.js — يرجّع إحصائيات الطالب من حسابه بدل ما تضيع.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="student-stats.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__stStats) return; window.__stStats = 1;
  var LS = window.localStorage, SS = window.sessionStorage;

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {}
    return null;
  }

  function paint(tot, ok) {
    var el = document.getElementById('quizOverall');
    if (!el || !tot) return;
    el.textContent = 'نتيجتك الكلية: ' + ok + ' / ' + tot;
  }

  function run() {
    var c = client(); if (!c) return;
    var acct = LS.getItem('ttt_acct');
    if (!acct) return;
    var guard = 'st_fix_' + acct;

    c.from('accounts').select('nickname').eq('username_lc', String(acct).toLowerCase()).limit(1).then(function (r) {
      var n = r && r.data && r.data[0] && r.data[0].nickname;
      if (!n) return;
      var cur = LS.getItem('ttt_nick');
      if (cur !== n && !SS.getItem(guard)) {
        LS.setItem('ttt_nick', n);
        if (!LS.getItem('ttt_bound')) LS.setItem('ttt_bound', n);
        SS.setItem(guard, '1');
        location.reload();
        return;
      }
      SS.removeItem(guard);
      c.from('quiz_answers').select('qid,correct').eq('nickname', n).limit(5000).then(function (a) {
        var rows = (a && a.data) || [];
        var ok = 0;
        for (var i = 0; i < rows.length; i++) if (rows[i].correct) ok++;
        paint(rows.length, ok);
      });
    }).catch ? null : null;
  }

  function start() { try { run(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  setTimeout(start, 2500);
})();
