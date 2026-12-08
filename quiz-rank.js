/* quiz-rank.js — كارت «ترتيب الأسئلة» تحت مربعات المواد في شاشة الأسئلة.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   لإلغاء: امسح سطر <script src="quiz-rank.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__quizRank) return;
  window.__quizRank = 1;

  var CARD_ID = 'quizRankCard';
  var LIMIT = 10;

  try {
    var css = [
      '#quizSubjects>.card:first-child{flex:0 1 auto!important;min-height:0!important;overflow:hidden!important}',
      '#quizSubjects>#' + CARD_ID + '{flex:1 1 auto!important;min-height:120px;display:flex;flex-direction:column;margin-bottom:0!important}',
      '#' + CARD_ID + ' h3{margin:2px 0 8px!important}',
      '#quizRankList{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;min-height:0}',
      '#quizRankList .row{padding:8px 4px!important;font-size:.92rem}',
      '#quizRankList .row:last-child{border-bottom:0}',
      '#quizRankMsg{opacity:.75;font-size:.85rem;padding:6px 2px}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'quizRankCss';
    st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}

  function msg(t) {
    var l = document.getElementById('quizRankList');
    if (l) l.innerHTML = '<div id="quizRankMsg">' + t + '</div>';
  }

  function load() {
    var list = document.getElementById('quizRankList');
    if (!list) return;
    var client = null;
    try { client = sb; } catch (e) {}
    if (!client || !client.from) { msg('الترتيب مش متاح دلوقتي.'); return; }
    var q;
    try {
      q = client.from('quiz_board').select('nickname, ok, n')
        .order('ok', { ascending: false }).order('n', { ascending: true }).limit(LIMIT);
    } catch (e) { msg('الترتيب مش متاح دلوقتي.'); return; }
    Promise.resolve(q).then(function (r) {
      if (!r || r.error) { msg('الترتيب مش متاح دلوقتي.'); return; }
      var rows = r.data || [];
      if (!rows.length) { msg('مفيش حد جاوب لسه.'); return; }
      var me = '';
      try { me = localStorage.getItem('ttt_nick') || ''; } catch (e) {}
      list.innerHTML = '';
      rows.forEach(function (x, i) {
        var row = document.createElement('div'); row.className = 'row';
        var l = document.createElement('span');
        l.textContent = (i + 1) + '. ' + x.nickname + (x.nickname === me ? ' (أنت)' : '');
        var v = document.createElement('span'); v.className = 'gold';
        v.textContent = '\u2066' + x.ok + ' / ' + x.n + '\u2069';
        row.appendChild(l); row.appendChild(v);
        list.appendChild(row);
      });
    }).catch(function () { msg('الترتيب مش متاح دلوقتي.'); });
  }

  function ensure() {
    var sub = document.getElementById('quizSubjects');
    if (!sub) return;
    if (document.getElementById(CARD_ID)) return;
    var card = document.createElement('div');
    card.className = 'card';
    card.id = CARD_ID;
    var h = document.createElement('h3'); h.className = 'sec'; h.textContent = '🏆 ترتيب الأسئلة';
    var l = document.createElement('div'); l.id = 'quizRankList';
    l.innerHTML = '<div id="quizRankMsg">بحمّل...</div>';
    card.appendChild(h); card.appendChild(l);
    sub.appendChild(card);
    load();
  }

  ensure();
  try {
    new MutationObserver(function () {
      if (document.getElementById('quizSubjects') && !document.getElementById(CARD_ID)) ensure();
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== document.body) {
        if (t.tagName === 'BUTTON' && (t.textContent || '').indexOf('الأسئلة') > -1) { setTimeout(load, 500); break; }
        t = t.parentNode;
      }
    }, true);
  } catch (e) {}
})();
