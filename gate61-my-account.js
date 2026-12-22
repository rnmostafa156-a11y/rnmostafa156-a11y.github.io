/* gate61-my-account.js — كارت «اعمل يوزر» جوه «تقدّمي» للطالب اللي معندوش حساب (نسخة تجربة)
   الفكرة: لو الجهاز مربوط بالاسم ده ومفيش حساب ليه، يظهر كارت صغير في «تقدّمي»:
   يوزر + باسورد مقترح → زرار «اعمل اليوزر» → بيتعمل بنفس دالة التسجيل الموجودة
   acct_signup (نفس القواعد، نفس الهاش، وربط الجهاز) وبيدخل على طول.
   الأمان: الاسم مش حقل إدخال — بياخده من جلسة الجهاز نفسه، والسيرفر بيرفض لو الاسم
   عنده حساب بالفعل (nick_has_account)، فالطالب مش قادر ياخد اسم حد تاني عنده حساب.
   ملف جديد مستقل، مفيش تعديل على أي ملف أساسي. وضع تجربة: window.__MYACC_DEMO = 1.
   للرجوع: امسح سطر <script src="gate61-my-account.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__myacc) return;
  window.__myacc = 1;

  var DEMO = !!window.__MYACC_DEMO;
  var LSKEY = 'ttt_myacc_demo';
  var USER_RE = /^[a-z0-9_.]{3,20}$/;
  var state = { nick: '', has: null, bound: false, busy: false };

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lss(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function devTok() {
    var k = ls('ttt_dev');
    if (!k || k.length < 16) {
      var a = new Uint8Array(16);
      try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
      k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      lss('ttt_dev', k);
    }
    return k;
  }

  function genPass() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', b = new Uint8Array(10), s = '';
    try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 10; i++) b[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 10; j++) s += a.charAt(b[j] % a.length);
    return s;
  }

  var MSG = {
    ok: 'تم ✅ يوزرك اتعمل، بندخّلك...',
    bad_user: 'اليوزر: حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠ (بدون مسافات)',
    bad_pass: 'الباسورد لازم من ٦ لـ٦٤ حرف',
    user_taken: 'اليوزر ده مستخدم، جرّب واحد تاني',
    nick_has_account: 'الاسم ده عنده حساب بالفعل — جرّب تسجيل الدخول',
    blocked: 'حسابك موقوف، كلّم الإدارة',
    bad: 'مش قادر أعمل الحساب دلوقتي، جرّب تاني'
  };

  /* ===== الديمو ===== */
  function demoStatus(nick) {
    var db = [];
    try { db = JSON.parse(localStorage.getItem(LSKEY) || '[]'); } catch (e) {}
    var row = db.filter(function (r) { return r.nick === nick; })[0];
    return { bound: true, has: !!row, user: row ? row.user : null };
  }
  function demoSignup(nick, user, pass) {
    var db = [];
    try { db = JSON.parse(localStorage.getItem(LSKEY) || '[]'); } catch (e) {}
    var k = String(user || '').trim().toLowerCase();
    if (!USER_RE.test(k)) return 'bad_user';
    if (!pass || pass.length < 6) return 'bad_pass';
    if (db.some(function (r) { return r.user === k; })) return 'user_taken';
    if (db.some(function (r) { return r.nick === nick; })) return 'nick_has_account';
    db.push({ nick: nick, user: k, pass: pass });
    localStorage.setItem(LSKEY, JSON.stringify(db));
    return 'ok';
  }

  /* ===== الشبكة ===== */
  function status() {
    var nick = (window.nick || ls('ttt_nick') || '').trim();
    state.nick = nick;
    if (!nick) { state.bound = false; state.has = null; return Promise.resolve(state); }
    if (DEMO) { var d = demoStatus(nick); state.bound = d.bound; state.has = d.has; return Promise.resolve(state); }
    if (typeof sb === 'undefined' || !sb) return Promise.resolve(state);
    return Promise.resolve(sb.rpc('acct_status', { nick: nick, tok: devTok() })).then(function (r) {
      var d = (r && r.data) || {};
      state.bound = !!d.bound;
      state.has = !!d.has;
      return state;
    }, function () { return state; });
  }

  function signup(user, pass) {
    if (DEMO) return Promise.resolve(demoSignup(state.nick, user, pass));
    if (typeof sb === 'undefined' || !sb) return Promise.resolve('bad');
    return Promise.resolve(sb.rpc('acct_signup', { nick: state.nick, uname: user, pass: pass, tok: devTok() }))
      .then(function (r) { return (r && r.data) || 'bad'; }, function () { return 'bad'; });
  }

  /* ===== الشكل ===== */
  function css() {
    if ($('myAccCss')) return;
    var s = mk('style'); s.id = 'myAccCss';
    s.textContent = [
      '#myAcc{margin:0 0 12px;padding:12px;border-radius:16px;background:rgba(139,92,246,.14);',
      'border:1px solid rgba(196,181,253,.35);direction:rtl;font-family:inherit}',
      '#myAcc h4{margin:0 0 4px;font-size:.98rem;color:#fde68a;font-weight:800}',
      '#myAcc .sb{font-size:.76rem;color:#c4b5fd;margin:0 0 10px;line-height:1.7}',
      '#myAcc label{display:block;font-size:.74rem;color:#fde68a;font-weight:800;margin:8px 2px 4px}',
      '#myAcc input{width:100%;padding:10px 11px;border-radius:11px;border:1px solid rgba(196,181,253,.4);',
      'background:#1e1b4b;color:#fff;font-size:.9rem;text-align:right;font-family:inherit;margin:0}',
      '#myAcc input#macUser,#myAcc input#macPass{direction:ltr;text-align:left}',
      '#myAcc .rw{display:flex;gap:6px}',
      '#myAcc .rw input{flex:1}',
      '#myAcc .rw button{flex:0 0 auto;margin:0;padding:0 11px;border:0;border-radius:11px;background:rgba(148,163,184,.28);',
      'color:#f1f5f9;font-family:inherit;font-size:.76rem;font-weight:800;cursor:pointer}',
      '#myAcc .go{width:100%;margin:12px 0 0;padding:11px;border:0;border-radius:12px;font-family:inherit;',
      'font-size:.94rem;font-weight:800;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;cursor:pointer}',
      '#myAcc .go[disabled]{opacity:.55}',
      '#myAcc .msg{min-height:16px;margin-top:7px;font-size:.8rem;color:#a7f3d0;text-align:center}',
      '#myAcc .msg.err{color:#fca5a5}'
    ].join('');
    document.head.appendChild(s);
  }

  function paint() {
    var body = $('xPBd');
    if (!body) return;
    if (state.has !== false || !state.bound) {                 /* عنده حساب أو الجهاز مش مربوط */
      var old = $('myAcc'); if (old && old.parentNode) old.parentNode.removeChild(old);
      return;
    }
    if ($('myAcc')) return;
    css();
    var box = mk('div'); box.id = 'myAcc';
    box.appendChild(mk('h4', null, '🔑 اعمل يوزر'));
    box.appendChild(mk('div', 'sb', 'عشان تقدر تدخل من أي موبايل وتفتح حسابك تاني. اسمك: ' + state.nick));
    var l1 = mk('label', null, 'اليوزر (إنجليزي)'); l1.setAttribute('for', 'macUser'); box.appendChild(l1);
    var u = mk('input'); u.id = 'macUser'; u.maxLength = 20; u.dir = 'ltr'; u.placeholder = 'mohamed_1'; box.appendChild(u);
    box.appendChild(mk('div', 'sb', 'حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠، بدون مسافات.'));
    var l2 = mk('label', null, 'الباسورد'); l2.setAttribute('for', 'macPass'); box.appendChild(l2);
    var rw = mk('div', 'rw');
    var p = mk('input'); p.id = 'macPass'; p.maxLength = 64; p.dir = 'ltr'; p.value = genPass();
    var gb = mk('button', null, '🎲 جديد'); gb.type = 'button';
    gb.onclick = function () { p.value = genPass(); };
    rw.appendChild(p); rw.appendChild(gb); box.appendChild(rw);
    var go = mk('button', 'go', 'اعمل اليوزر'); go.id = 'macGo'; go.type = 'button';
    box.appendChild(go);
    var msg = mk('div', 'msg'); msg.id = 'macMsg'; box.appendChild(msg);
    go.onclick = function () {
      var user = (u.value || '').trim().toLowerCase(), pass = p.value || '';
      msg.className = 'msg';
      if (!USER_RE.test(user)) { msg.className = 'msg err'; msg.textContent = MSG.bad_user; return; }
      if (pass.length < 6 || pass.length > 64) { msg.className = 'msg err'; msg.textContent = MSG.bad_pass; return; }
      if (state.busy) return;
      state.busy = true; go.disabled = true; go.textContent = 'بيعمل...';
      signup(user, pass).then(function (r) {
        if (r === 'ok') {
          msg.textContent = MSG.ok;
          lss('ttt_acct', user); lss('ttt_epoch', '0'); lss('ttt_acct_done', '1'); lss('ttt_bound', state.nick);
          state.has = true;
          setTimeout(function () { try { location.reload(); } catch (e) {} }, 900);
        } else {
          msg.className = 'msg err';
          msg.textContent = MSG[r] || ('ما اتعملش: ' + r);
        }
      }).then(function () { state.busy = false; go.disabled = false; go.textContent = 'اعمل اليوزر'; });
    };
    body.insertBefore(box, body.firstChild);
  }

  function tick() {
    try {
      var panel = $('xPP'), body = $('xPBd');
      if (!panel || !body) return;
      var open = panel.classList.contains('on');
      if (!open) return;
      if (state.has === null) { status().then(paint, paint); return; }
      paint();
    } catch (e) {}
  }
  setInterval(tick, 900);
  tick();
  window.__myaccApi = { status: status, signup: signup, paint: paint, state: function () { return state; } };
})();
