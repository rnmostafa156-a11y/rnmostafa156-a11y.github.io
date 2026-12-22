/* pv-shell.js — هيدر + تنقل كبسولة + زرار شات + تاب «أنا». ملف جديد مستقل. */
(function () {
  'use strict';
  if (window.__pvShell) return; window.__pvShell = 1;
  var D = document;

  /* ---------- الوضع (فاتح/غامق) ---------- */
  function syncMode() {
    var light = D.documentElement.classList.contains('xl');
    var m = light ? 'light' : 'dark';
    if (D.documentElement.getAttribute('data-mode') !== m) D.documentElement.setAttribute('data-mode', m);
    var mt = D.querySelector('meta[name=theme-color]');
    if (mt) mt.content = light ? '#F8F1E7' : '#121118';
  }
  syncMode();
  try { new MutationObserver(syncMode).observe(D.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}


  /* ---------- تلوين الشات (الوضع الغامق) ---------- */
  function paintChat() {
    var dark = D.documentElement.getAttribute('data-mode') !== 'light';
    var CM = D.getElementById('xCM'); if (!CM) return;
    var ms = CM.querySelectorAll('.m');
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i], b = m.querySelector('.b'); if (!b) continue;
      var me = m.classList.contains('me');
      if (dark) {
        b.style.setProperty('background', me ? '#3B54C4' : '#1F1E29', 'important');
        b.style.setProperty('color', me ? '#FFFFFF' : '#EDEBF5', 'important');
        b.style.setProperty('border', '1px solid ' + (me ? '#3B54C4' : '#2A2934'), 'important');
      } else {
        b.style.setProperty('background', me ? '#1B3FCB' : '#FFFFFF', 'important');
        b.style.setProperty('color', me ? '#FFFFFF' : '#191720', 'important');
        b.style.setProperty('border', '1px solid ' + (me ? '#1B3FCB' : '#E8DFD2'), 'important');
      }
    }
  }
  var tPaint = 0;
  function queuePaint() { clearTimeout(tPaint); tPaint = setTimeout(paintChat, 120); }
  try { new MutationObserver(queuePaint).observe(D.body, { childList: true, subtree: true }); } catch (e) {}
  setInterval(paintChat, 1500);


  /* ---------- شاشة الاسم تختفي أول ما المعسكر يبان ---------- */
  function fixScreens() {
    var n = D.getElementById('nameScreen'), c = D.getElementById('campScreen');
    if (!n || !c) return;
    var campOn = !c.classList.contains('hidden') && c.offsetHeight > 0;
    if (campOn && !n.classList.contains('hidden')) { n.classList.add('hidden'); n.style.display = 'none'; }
    var me = D.getElementById('pvMe');
    if (me && !n.classList.contains('hidden') && !me.classList.contains('hidden')) { me.classList.add('hidden'); }
  }
  setInterval(fixScreens, 1200);

  /* ---------- الهيدر ---------- */
  function counts() {
    var list = D.getElementById('subjList'); if (!list) return null;
    var subs = list.querySelectorAll('.subj'); if (!subs.length) return null;
    var total = 0;
    for (var i = 0; i < subs.length; i++) {
      var m = (subs[i].textContent || '').match(/(\d+)/);
      if (m) total += parseInt(m[1], 10);
    }
    return { s: subs.length, q: total };
  }
  function head() {
    var h = D.getElementById('pvHead');
    if (!h) { h = D.createElement('div'); h.id = 'pvHead'; D.body.insertBefore(h, D.body.firstChild); }
    var hr = new Date().getHours();
    var g = hr < 12 ? 'صباح الخير' : hr < 18 ? 'مساء الخير' : 'مساء الخير';
    var c = counts();
    var sub = c ? (c.q > 0 ? (c.q + ' سؤال في ' + c.s + ' مواد') : (c.s + ' مواد')) : 'جاهز نكمل؟';
    h.innerHTML = '<div><div class="hi">' + g + '</div><div class="hs">' + sub + '</div></div>' +
      '';
  }

  /* ---------- حرف المادة ---------- */
  function letters() {
    var list = D.getElementById('subjList'); if (!list) return;
    var subs = list.querySelectorAll('.subj');
    for (var i = 0; i < subs.length; i++) {
      if (subs[i].getAttribute('data-pv')) continue;
      var t = (subs[i].textContent || '').trim();
      var ch = Array.from(t).filter(function (x) { return /[\p{L}\p{N}]/u.test(x); })[0] || '·';
      subs[i].setAttribute('data-pv', ch.toUpperCase());
    }
  }

  /* ---------- تاب أنا ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]; }); }
  function meScreen() {
    var el = D.getElementById('pvMe');
    if (!el) {
      el = D.createElement('div'); el.id = 'pvMe'; el.className = 'hidden';
      el.style.cssText = 'max-width:520px;margin:0 auto;padding-bottom:120px';
      D.body.appendChild(el);
    }
    var nick = ''; try { nick = localStorage.getItem('ttt_nick') || ''; } catch (e) {}
    el.innerHTML = '<div style="text-align:center;padding:18px 0 6px">' +
      '<div style="width:74px;height:74px;border-radius:24px;background:var(--hero);color:var(--on-hero);display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:700;margin:0 auto 10px">' + esc((nick || 'ز').slice(0, 1)) + '</div>' +
      '<div style="font-size:20px;font-weight:700;color:var(--ink)">' + esc(nick || 'زائر') + '</div>' +
      '<div style="font-size:13px;color:var(--ink3);margin-top:2px" id="pvMeSub">جاهز نكمل</div></div>' +
      '<div style="display:flex;gap:10px;margin:12px 0">' +
      '<div class="card" style="flex:1;margin:0!important;text-align:center;padding:14px 8px!important"><div style="font-size:12px;color:var(--ink3)">النقاط</div><div id="pvPts" style="font-size:24px;font-weight:700;color:var(--ink)">—</div></div>' +
      '<div class="card" style="flex:1;margin:0!important;text-align:center;padding:14px 8px!important"><div style="font-size:12px;color:var(--ink3)">المركز</div><div id="pvRank" style="font-size:24px;font-weight:700;color:var(--ink)">—</div></div>' +
      '<div class="card" style="flex:1;margin:0!important;text-align:center;padding:14px 8px!important"><div style="font-size:12px;color:var(--ink3)">الدقايق</div><div id="pvMin" style="font-size:24px;font-weight:700;color:var(--ink)">—</div></div></div>' +
      '<div class="card" style="padding:6px 16px!important"><div class="row" id="pvTheme" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center"><span>المظهر</span><span id="pvThemeV" class="gold">—</span></div>' +
      '<div class="row" id="pvNotif" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center"><span>الإشعارات</span><span id="pvNotifV" class="gold">—</span></div></div>' +
      '<div class="card" style="padding:6px 16px!important"><div class="row" id="pvGoHonor" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center"><span>لوحة الشرف</span><span class="gold">‹</span></div>' +
      '<div class="row" id="pvGoFiles" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center"><span>الملازم</span><span class="gold">‹</span></div></div>';
    wire();
    loadMe();
  }
  function wire() {
    var t = D.getElementById('pvTheme');
    if (t) t.onclick = function () {
      var b = D.getElementById('xBar') || D.getElementById('xBarL');
      var btn = b && b.querySelector('button');
      if (btn) btn.click();
      setTimeout(paintMe, 200);
    };
    var n = D.getElementById('pvNotif');
    if (n) n.onclick = function () {
      try { var O = window.OneSignal; if (O && O.Notifications && O.Notifications.requestPermission) O.Notifications.requestPermission(); } catch (e) {}
      setTimeout(paintMe, 600);
    };
    var gh = D.getElementById('pvGoHonor');
    if (gh) gh.onclick = function () { hideAll(); if (typeof showHonor === 'function') showHonor(); };
    var gf = D.getElementById('pvGoFiles');
    if (gf) gf.onclick = function () {
      hideAll();
      var f = D.getElementById('filesScreen');
      if (f) { f.classList.remove('hidden'); } else { var b = D.querySelector('#bottomNav button[data-pvfiles]'); if (b) b.click(); }
    };
  }
  function paintMe() {
    var v = D.getElementById('pvThemeV'); if (v) v.textContent = D.documentElement.getAttribute('data-mode') === 'light' ? 'فاتح' : 'غامق';
    var p = 'default'; try { p = Notification.permission; } catch (e) {}
    var nv = D.getElementById('pvNotifV'); if (nv) nv.textContent = p === 'granted' ? 'مفعّلة' : p === 'denied' ? 'مقفولة' : 'فعّل';
  }
  function loadMe() {
    paintMe();
    if (typeof sb === 'undefined' || !sb.from) return;
    var nick = ''; try { nick = localStorage.getItem('ttt_nick') || ''; } catch (e) {}
    if (!nick) return;
    try {
      sb.from('honor_board').select('nickname, points, ok, minutes').gt('points', 0).order('points', { ascending: false }).limit(200)
        .then(function (r) {
          if (!r || r.error || !r.data) return;
          var i = r.data.findIndex(function (x) { return x.nickname === nick; });
          var pts = D.getElementById('pvPts'), rk = D.getElementById('pvRank'), mn = D.getElementById('pvMin');
          if (i >= 0) {
            if (pts) pts.textContent = r.data[i].points;
            if (rk) rk.textContent = i + 1;
            if (mn) mn.textContent = r.data[i].minutes;
            var s = D.getElementById('pvMeSub'); if (s) s.textContent = r.data[i].ok + ' إجابة صح · ' + r.data[i].minutes + ' دقيقة';
          } else {
            if (pts) pts.textContent = '0'; if (rk) rk.textContent = '—'; if (mn) mn.textContent = '0';
          }
        }, function () {});
    } catch (e) {}
  }
  function hideAll() {
    ['campScreen', 'emptyScreen', 'quizScreen', 'honorScreen', 'filesScreen', 'pvMe', 'adminScreen', 'loginScreen', 'nameScreen'].forEach(function (id) {
      var e = D.getElementById(id); if (e) e.classList.add('hidden');
    });
  }
  window.pvShowMe = function () {
    hideAll();
    var el = D.getElementById('pvMe') || (meScreen(), D.getElementById('pvMe'));
    el.classList.remove('hidden');
    loadMe();
    var nb = D.getElementById('bottomNav');
    if (nb) [].forEach.call(nb.children, function (b) { b.classList.toggle('on', b.id === 'navMe'); });
    window.scrollTo(0, 0);
  };

  /* ---------- التنقل ---------- */
  function nav() {
    var nb = D.getElementById('bottomNav'); if (!nb) return;
    var h = D.getElementById('navHome'), q = D.getElementById('navQuiz'), hn = D.getElementById('navHonor');
    if (h && h.textContent.trim() !== 'معسكر') h.textContent = 'معسكر';
    if (q && q.textContent.trim() !== 'ذاكر') q.textContent = 'ذاكر';
    if (hn) hn.classList.add('hidden');
    if (!D.getElementById('navMe')) {
      var b = D.createElement('button'); b.id = 'navMe'; b.textContent = 'أنا';
      b.onclick = function () { window.pvShowMe(); };
      nb.appendChild(b);
    }
  }

  /* ---------- زرار الشات ---------- */
  function fab() {
    if (D.getElementById('pvFab')) return;
    var b = D.createElement('button'); b.id = 'pvFab'; b.type = 'button';
    b.setAttribute('aria-label', 'الشات');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5h16v11H9l-5 4z"/></svg>';
    b.onclick = function () {
      var cand = D.querySelector('#navChat,#xChatBtn,#chatBtn,[data-chat-open]');
      if (cand) { cand.click(); return; }
      var ch = D.getElementById('xChat');
      if (ch) ch.classList.toggle('on');
    };
    D.body.appendChild(b);
  }


  function demoShow() {
    try {
      if (location.pathname.indexOf('demo') < 0 && location.pathname.indexOf('mock') < 0) return;
      var q = new URLSearchParams(location.search), s = q.get('screen');
      if (!s) return;
      var map = { quiz: 'quizScreen', camp: 'campScreen', honor: 'honorScreen', files: 'filesScreen', play: 'quizScreen', admin: 'adminScreen' };
      var target = map[s] || 'campScreen';
      var t = document.getElementById(target);
      if (!t) return;
      var ns = document.getElementById('nameScreen'), ls = document.getElementById('loginScreen');
      if (ns) ns.classList.add('hidden');
      if (ls) ls.classList.add('hidden');
      if (t.classList.contains('hidden')) t.classList.remove('hidden');
    } catch (e) {}
  }
  demoShow(); setTimeout(demoShow, 2500); setTimeout(demoShow, 5000); setTimeout(demoShow, 8000);

  function demoPlay() {
    try {
      if (location.pathname.indexOf('demo') < 0 && location.pathname.indexOf('mock') < 0) return;
      var q = new URLSearchParams(location.search);
      if (q.get('screen') !== 'play') return;
      var subj = document.getElementById('quizSubjects'), les = document.getElementById('quizLessons'), pl = document.getElementById('quizPlay');
      if (!pl) return;
      if (subj) subj.classList.add('hidden');
      if (les) les.classList.add('hidden');
      pl.classList.remove('hidden');
      var t = document.getElementById('quizSubjTitle'); if (t) t.textContent = 'باثولوجي — محاضرة ٣';
      var qq = document.getElementById('quizQ');
      if (qq) { qq.style.direction = 'ltr'; qq.style.textAlign = 'left'; qq.textContent = 'Which of the following is the most appropriate next step in management?'; }
      var op = document.getElementById('quizOpts');
      if (op) {
        op.innerHTML = '';
        ['Start IV antibiotics', 'Request CT abdomen', 'Observe for 24 hours', 'Discharge with analgesia'].forEach(function (x, i) {
          var b = document.createElement('button'); b.className = 'opt' + (i === 1 ? ' on' : ''); b.type = 'button';
          b.style.cssText = 'display:block;width:100%;text-align:center;direction:ltr';
          b.textContent = x; op.appendChild(b);
        });
        if (!document.getElementById('pvImprove')) {
          var imp = document.createElement('button'); imp.id = 'pvImprove'; imp.type = 'button';
          imp.textContent = '✨ حسّن السؤال'; op.parentNode.insertBefore(imp, op.nextSibling);
        }
      }
    } catch (e) {}
  }
  demoPlay(); setTimeout(demoPlay, 2500); setTimeout(demoPlay, 6000);



  /* اقفل برومبت OneSignal الإنجليزي (شيل العنصر نفسه) */
  function killOS() {
    try {
      var sel = '.onesignal-slidedown-container,#onesignal-slidedown-container,.onesignal-slidedown-dialog,[class*="onesignal-slidedown"],.slidedown-body,.normal-slidedown';
      var els = document.querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) { var e = els[i]; if (e && e.parentNode) e.parentNode.removeChild(e); }
    } catch (e) {}
  }
  killOS(); setInterval(killOS, 500);


  /* شيل أي iframe صغير فوق على الشمال (زر إشعارات OneSignal) */
  function killIfr() {
    try {
      var fr = document.querySelectorAll('iframe');
      for (var i = 0; i < fr.length; i++) {
        var f = fr[i], r = f.getBoundingClientRect();
        var src = (f.getAttribute('src') || '');
        if (/onesignal/i.test(src) || (r.top < 130 && r.left < 170 && r.width < 180 && r.height < 180)) {
          if (f.parentNode) f.parentNode.removeChild(f);
        }
      }
    } catch (e) {}
  }
  killIfr(); setInterval(killIfr, 700);

  function run() { head(); letters(); nav(); fab(); }
  run();
  setInterval(function () { try { run(); } catch (e) {} }, 1500);
  try { new MutationObserver(function () { try { letters(); } catch (e) {} }).observe(D.body, { childList: true, subtree: true }); } catch (e) {}
})();
