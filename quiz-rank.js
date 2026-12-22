/* quiz-rank.js — كارت «ترتيب الأسئلة» تحت مربعات المواد في شاشة الأسئلة.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود. بيعرض كل الأعضاء اللي ليهم إجابات.
   الشاشة ثابتة والقائمة بس هي اللي بتتحرك جوّه الكارت (قفل سكرول الصفحة بالجافاسكريبت، مش بـ:has).
   لإلغاء: امسح سطر <script src="quiz-rank.js?v=3"></script> من index.html */
(function () {
  'use strict';
  if (window.__quizRank) return;
  window.__quizRank = 1;

  var CARD_ID = 'quizRankCard';
  var PAGE = 1000;
  var CHUNK = 25;

  try {
    var css = [
      /* قفل الصفحة لما شاشة الأسئلة تكون ظاهرة */
      'html.ttt-q-lock,html.ttt-q-lock body{height:100%!important;min-height:0!important;overflow:hidden!important;overscroll-behavior:none!important}',
      'html.ttt-q-lock body{padding-bottom:0!important}',
      '#quizScreen:not(.hidden){display:flex!important;flex-direction:column!important;min-height:0!important;overflow:hidden!important}',
      '#quizSubjects{display:flex!important;flex-direction:column!important;min-height:0!important;overflow:hidden!important}',
      '#quizSubjects>.card{min-height:0!important}',
      /* كارت المواد: ارتفاع محدود وبس اللي جواه بيتحرك */
      '#quizSubjects>.card:first-child{flex:0 0 auto!important;min-height:0!important;max-height:34dvh;max-height:34vh;overflow:hidden!important}',
      '#quizSubjects>.card:first-child #subjList{overflow-y:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
      /* كارت الترتيب: ياخد الباقي، والقائمة بس اللي بتتحرك */
      '#quizSubjects>#' + CARD_ID + '{flex:1 1 auto!important;min-height:110px;display:flex!important;flex-direction:column;margin-bottom:0!important;overflow:hidden!important}',
      '#' + CARD_ID + ' h3{margin:2px 0 8px!important}',
      '#' + CARD_ID + ' h3 small{font-weight:600;opacity:.75;font-size:.78rem}',
      '#quizRankList{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
      '#quizRankList .row{padding:8px 4px!important;font-size:.92rem}',
      '#quizRankList .row:last-child{border-bottom:0}',
      '#quizRankList .row .gold{white-space:nowrap}',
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
  function iso(n) { return '\u2066' + n + '\u2069'; }

  /* ---------- قفل سكرول الصفحة على شاشة الأسئلة ---------- */
  function lock() {
    try {
      var scr = document.getElementById('quizScreen');
      var de = document.documentElement;
      if (!scr) return;
      if (scr.classList.contains('hidden')) {
        de.classList.remove('ttt-q-lock');
        scr.style.height = '';
        scr.style.maxHeight = '';
        return;
      }
      var nav = document.getElementById('bottomNav');
      var navH = nav ? Math.round(nav.getBoundingClientRect().height) : 84;
      var top = Math.round(scr.getBoundingClientRect().top + (window.pageYOffset || 0));
      var vh = window.innerHeight || de.clientHeight || 640;
      var h = Math.round(vh - top - navH - 6);
      if (!(h > 200)) h = Math.max(220, Math.round(vh * 0.55));
      de.classList.add('ttt-q-lock');
      scr.style.height = h + 'px';
      scr.style.maxHeight = h + 'px';
      scr.style.overflow = 'hidden';
    } catch (e) {}
  }

  function fetchAll(client) {
    var out = [], start = 0;
    function step() {
      return Promise.resolve(client.from('quiz_board').select('nickname, ok, n')
        .order('ok', { ascending: false }).order('n', { ascending: true })
        .range(start, start + PAGE - 1)).then(function (r) {
          if (r && r.error) throw r.error;
          var d = (r && r.data) || [];
          out = out.concat(d);
          if (d.length < PAGE || start > 20000) return out;
          start += PAGE;
          return step();
        });
    }
    return step();
  }

  function paint(rows) {
    var list = document.getElementById('quizRankList');
    if (!list) return;
    var me = '';
    try { me = localStorage.getItem('ttt_nick') || ''; } catch (e) {}
    list.innerHTML = '';
    var i = 0;
    function chunk() {
      var frag = document.createDocumentFragment();
      var end = Math.min(i + CHUNK, rows.length);
      for (; i < end; i++) {
        var x = rows[i];
        var d = document.createElement('div'); d.className = 'row';
        var l = document.createElement('span');
        var medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
        l.textContent = medal + x.nickname + (x.nickname === me ? ' (أنت)' : '');
        if (i < 3) l.className = 'gold';
        var v = document.createElement('span'); v.className = 'gold';
        v.textContent = iso(x.ok + ' / ' + x.n);
        d.appendChild(l); d.appendChild(v);
        frag.appendChild(d);
      }
      list.appendChild(frag);
      if (i < rows.length) setTimeout(chunk, 0);
    }
    chunk();
  }

  function client() {
    var c = null;
    try { if (typeof sb !== 'undefined' && sb) c = sb; } catch (e) {}
    if (!c) c = window.sb || null;
    return c;
  }

  function load() {
    var c = client();
    if (!c || !c.from) { msg('الترتيب مش متاح دلوقتي.'); return; }
    var head = document.querySelector('#' + CARD_ID + ' h3');
    fetchAll(c).then(function (rows) {
      if (!rows.length) { msg('مفيش حد جاوب لسه.'); return; }
      if (head) head.innerHTML = '🏆 ترتيب الأسئلة <small>(' + rows.length + ' عضو)</small>';
      paint(rows);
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
  lock();
  try {
    new MutationObserver(function () {
      if (document.getElementById('quizSubjects') && !document.getElementById(CARD_ID)) ensure();
      lock();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  } catch (e) {}
  try {
    window.addEventListener('resize', lock);
    window.addEventListener('orientationchange', function () { setTimeout(lock, 250); });
  } catch (e) {}
  setInterval(lock, 1500);

  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== document.body) {
        if (t.tagName === 'BUTTON' && (t.textContent || '').indexOf('الأسئلة') > -1) {
          setTimeout(function () { ensure(); lock(); }, 400);
          setTimeout(function () { ensure(); lock(); }, 900);
          break;
        }
        t = t.parentNode;
      }
    }, true);
  } catch (e) {}
})();
