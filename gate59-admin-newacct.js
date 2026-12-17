/* gate59-admin-newacct.js — «+ حساب جديد» في لوحة الأدمن (نسخة تجربة، مش منشورة)
   الأدمن بيعمل حساب لطالب مش مسجل: اسم + يوزر + باسورد (توليد أو كتابة).
   الحساب بيتعمل بنفس قواعد التسجيل ونفس الهاش (crypt/gen_salt) و must_change = true
   عن طريق دالة السيرفر admin_acct_create (شوف admin_acct_create.sql) — مش insert خام.
   ملف جديد مستقل، مفيش تعديل على أي ملف أساسي، والشغل ما يبدأش غير لما لوحة الأدمن تتفتح.
   • وضع التجربة: window.__NAC_DEMO = 1 → الدالة بتتنفذ في المتصفح (localStorage) بدل الداتابيز.
   للرجوع: امسح سطر <script src="gate59-admin-newacct.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__nac) return;
  window.__nac = 1;

  var DEMO = !!window.__NAC_DEMO;
  var LSKEY = 'ttt_nac_demo';
  var USER_RE = /^[a-z0-9_.]{3,20}$/;
  var made = [];              /* الحسابات اللي اتعملت في الجلسة دي */

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  var MSG = {
    ok: 'تم إنشاء الحساب ✅',
    bad_nick: 'الاسم لازم من ٢ لـ٣٠ حرف',
    bad_user: 'اليوزر: حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠',
    bad_pass: 'الباسورد لازم من ٦ لـ٦٤ حرف',
    user_taken: 'اليوزر ده مستخدم، اختار غيره',
    nick_has_account: 'الاسم ده عنده حساب بالفعل',
    limit: 'وصلت لحد ٣٠ حساب في اليوم، جرّب بكرة',
    denied: 'مرفوض: لازم تكون داخل بحساب الأدمن'
  };

  /* ===== كلمة سر مقترحة ===== */
  function genPass() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789';
    var b = new Uint8Array(10), s = '';
    try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 10; i++) b[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 10; j++) s += a.charAt(b[j] % a.length);
    return s;
  }

  /* ===== الديمو: نفس منطق الدالة على السيرفر ===== */
  function demoCreate(nick, user, pass) {
    var nn = String(nick || '').trim(), k = String(user || '').trim().toLowerCase();
    var db = [];
    try { db = JSON.parse(localStorage.getItem(LSKEY) || '[]'); } catch (e) {}
    if (nn.length < 2 || nn.length > 30) return 'bad_nick';
    if (!USER_RE.test(k)) return 'bad_user';
    if (!pass || pass.length < 6 || pass.length > 64) return 'bad_pass';
    if (db.some(function (r) { return r.user === k; })) return 'user_taken';
    if (db.some(function (r) { return r.nick === nn; })) return 'nick_has_account';
    if (db.length >= 30) return 'limit';
    db.push({ nick: nn, user: k, pass: pass, must_change: true });
    try { localStorage.setItem(LSKEY, JSON.stringify(db)); } catch (e) {}
    return 'ok';
  }

  function create(nick, user, pass) {
    if (DEMO) return Promise.resolve(demoCreate(nick, user, pass));
    if (typeof sb === 'undefined' || !sb) return Promise.resolve('denied');
    return Promise.resolve(sb.rpc('admin_acct_create', { p_nick: nick, p_user: user, p_pass: pass }))
      .then(function (r) { return (r && r.data) || 'err'; }, function () { return 'err'; });
  }

  /* ===== اقتراح يوزر من الاسم ===== */
  var AR = {ا:'a',أ:'a',إ:'a',آ:'a',ب:'b',ت:'t',ث:'th',ج:'j',ح:'h',خ:'kh',د:'d',ذ:'th',ر:'r',ز:'z',
            س:'s',ش:'sh',ص:'s',ض:'d',ط:'t',ظ:'z',ع:'a',غ:'gh',ف:'f',ق:'q',ك:'k',ل:'l',م:'m',ن:'n',
            ه:'h',و:'w',ي:'y',ى:'a',ة:'a',ء:'',ئ:'y',ؤ:'w',ﻻ:'la'};

  function slug(name) {
    var t = String(name || '').trim().toLowerCase(), out = '', i, ch;
    for (i = 0; i < t.length; i++) {
      ch = t.charAt(i);
      if (AR[ch] != null) out += AR[ch];
      else if (/[a-z0-9_.]/.test(ch)) out += ch;
      else if (/\s|-/.test(ch)) out += '_';
    }
    out = out.replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 16);
    if (out.length < 3) out = (out + 'user').slice(0, 16);
    return out;
  }

  function suggest(name, taken) {
    var base = slug(name), cand = base, i = 1;
    while (taken[cand] && i < 200) { cand = (base.slice(0, 16) + i); i++; }
    return cand;
  }

  /* ===== الشكل ===== */
  function css() {
    if ($('nacCss')) return;
    var s = mk('style'); s.id = 'nacCss';
    s.textContent = [
      '#nacCard,#nunCard{position:relative!important;z-index:1!important;margin-top:10px!important}',
      '#nacCard h3.sec,#nunCard h3.sec{position:static!important;display:block!important;margin:0 0 10px!important;',
      'font-size:1rem!important;line-height:1.5!important;color:#fde68a!important}',
      '#nacCard label{display:block!important;font-size:.8rem!important;color:#fde68a!important;font-weight:800!important;',
      'margin:10px 2px 4px!important;text-align:right!important}',
      '#nacCard input{display:block!important;width:100%!important;box-sizing:border-box!important;padding:10px 11px!important;',
      'border-radius:11px!important;border:1px solid rgba(196,181,253,.4)!important;background:#1e1b4b!important;',
      'color:#fff!important;font-size:.92rem!important;text-align:right!important;font-family:inherit!important;',
      'margin:0!important;height:auto!important}',
      '#nacCard .row{display:block!important;width:100%!important}',
      '#nacCard .row input{display:block!important;width:100%!important}',
      '#nacCard .row button{display:block!important;width:auto!important;min-width:120px!important;margin:7px 0 0 auto!important;',
      'padding:8px 14px!important;border:0!important;border-radius:11px!important;background:rgba(148,163,184,.28)!important;',
      'color:#f1f5f9!important;font-family:inherit!important;font-size:.8rem!important;font-weight:800!important;cursor:pointer!important}',
      '#nacCard .hint{font-size:.72rem!important;color:#c4b5fd!important;margin:4px 2px 0!important;line-height:1.6!important;text-align:right!important}',
      '#nacCard .go{display:block!important;width:100%!important;margin:14px 0 0!important;padding:12px!important;border:0!important;',
      'border-radius:13px!important;font-family:inherit!important;font-size:.98rem!important;font-weight:800!important;',
      'background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;cursor:pointer!important;flex:none!important}',
      '#nacCard .go[disabled]{opacity:.55!important}',
      '#nacMsg{min-height:18px!important;margin-top:8px!important;font-size:.85rem!important;text-align:center!important;color:#a7f3d0!important}',
      '#nacMsg.err{color:#fca5a5!important}',
      '#nacMade .m{background:rgba(16,185,129,.12)!important;border:1px solid rgba(16,185,129,.35)!important;',
      'border-radius:12px!important;padding:9px 11px!important;margin-top:8px!important;font-size:.84rem!important;color:#d1fae5!important}',
      '#nacMade .m b{color:#fff!important}',
      '#nacMade .m .p{display:inline-block!important;direction:ltr!important;font-family:ui-monospace,monospace!important;',
      'color:#fde68a!important;margin:0 4px!important}',
      '#nacMade .m button{display:inline-block!important;width:auto!important;margin:6px 0 0!important;padding:6px 10px!important;',
      'border:0!important;border-radius:9px!important;background:rgba(255,255,255,.15)!important;color:#fff!important;',
      'font-family:inherit!important;font-size:.76rem!important;font-weight:800!important;cursor:pointer!important;flex:none!important}',
      '#nunCard .cnt{font-size:.82rem!important;color:#c4b5fd!important;margin-bottom:8px!important}',
      '#nunCard .empty{color:#c4b5fd!important;font-size:.86rem!important;padding:6px 2px!important}',
      '#nunCard>button{display:block!important;width:auto!important;min-width:110px!important;margin:8px 0 0 auto!important;padding:8px 16px!important;',
      'border:0!important;border-radius:11px!important;background:rgba(148,163,184,.28)!important;color:#f1f5f9!important;',
      'font-family:inherit!important;font-size:.82rem!important;font-weight:800!important;cursor:pointer!important;flex:none!important}',
      '#nunCard .nu{background:rgba(255,255,255,.06)!important;border:1px solid rgba(196,181,253,.22)!important;',
      'border-radius:14px!important;padding:10px 11px!important;margin-bottom:8px!important}',
      '#nunCard .nu .nm{font-weight:800!important;color:#fff!important;font-size:.94rem!important;margin-bottom:7px!important;text-align:right!important}',
      '#nunCard .nu .rw{display:block!important}',
      '#nunCard .nu input{display:block!important;width:100%!important;',
      'padding:9px 10px!important;border-radius:11px!important;border:1px solid rgba(196,181,253,.4)!important;',
      'background:#1e1b4b!important;color:#fff!important;font-size:.88rem!important;direction:ltr!important;',
      'text-align:left!important;font-family:inherit!important;margin:0!important;height:auto!important}',
      '#nunCard .nu button{display:block!important;width:auto!important;min-width:110px!important;margin:7px 0 0 auto!important;',
      'padding:8px 16px!important;border:0!important;border-radius:11px!important;font-family:inherit!important;',
      'font-size:.82rem!important;font-weight:800!important;cursor:pointer!important;',
      'background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important}',
      '#nunCard .nu button[disabled]{opacity:.55!important}',
      '#nunCard .nu .r{font-size:.78rem!important;margin-top:6px!important;color:#a7f3d0!important;text-align:right!important}',
      '#nunCard .nu .r.err{color:#fca5a5!important}',
      '#nunCard .nu .r b{color:#fde68a;direction:ltr;display:inline-block;font-family:ui-monospace,monospace}',
      '#nunCard .cnt{font-size:.82rem;color:#c4b5fd;margin-bottom:8px}',
      '#nunCard .empty{color:#c4b5fd;font-size:.86rem;padding:6px 2px}'
    ].join('');
    document.head.appendChild(s);
  }

  function copyTxt(t, b) {
    var done = function () { if (b) { var o = b.textContent; b.textContent = 'اتنسخ ✅'; setTimeout(function () { b.textContent = o; }, 1200); } };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, function () { fb(); }); return; }
    } catch (e) {}
    fb();
    function fb() {
      try {
        var x = document.createElement('textarea'); x.value = t;
        x.style.cssText = 'position:fixed;top:-1000px;opacity:0';
        document.body.appendChild(x); x.select(); document.execCommand('copy'); x.remove(); done();
      } catch (e) {}
    }
  }

  function showMade(r) {
    var box = $('nacMade'); if (!box) return;
    var m = mk('div', 'm');
    m.appendChild(mk('div', null, 'اتعمل حساب لـ ' + r.nick));
    var line = mk('div');
    line.appendChild(mk('span', null, 'اليوزر: '));
    line.appendChild(mk('b', null, r.user));
    line.appendChild(mk('span', null, ' · الباسورد: '));
    line.appendChild(mk('span', 'p', r.pass));
    m.appendChild(line);
    m.appendChild(mk('div', null, 'اديه للطالب، وأول دخول هيتطلب يغيّره.'));
    var cb = mk('button', null, 'انسخ الكل'); cb.type = 'button';
    cb.onclick = function () { copyTxt('اليوزر: ' + r.user + '\nالباسورد: ' + r.pass, cb); };
    m.appendChild(cb);
    box.insertBefore(m, box.firstChild);
  }

  function submit() {
    var n = $('nacNick'), u = $('nacUser'), p = $('nacPass'), go = $('nacGo'), msg = $('nacMsg');
    if (!n || !u || !p || !go || !msg) return;
    var nick = (n.value || '').trim();
    var user = (u.value || '').trim().toLowerCase();
    var pass = (p.value || '');
    msg.className = '';
    if (nick.length < 2 || nick.length > 30) { msg.className = 'err'; msg.textContent = MSG.bad_nick; return; }
    if (!USER_RE.test(user)) { msg.className = 'err'; msg.textContent = MSG.bad_user; return; }
    if (pass.length < 6 || pass.length > 64) { msg.className = 'err'; msg.textContent = MSG.bad_pass; return; }
    go.disabled = true; go.textContent = 'بيعمل الحساب...';
    create(nick, user, pass).then(function (r) {
      if (r === 'ok') {
        msg.className = '';
        msg.textContent = MSG.ok;
        showMade({ nick: nick, user: user, pass: pass });
        made.push({ nick: nick, user: user });
        n.value = ''; u.value = ''; p.value = genPass();
        if (typeof sb !== 'undefined' && sb && !DEMO) { try { sb.rpc('admin_acct_list', {}); } catch (e) {} }
      } else {
        msg.className = 'err';
        msg.textContent = MSG[r] || ('ما اتعملش: ' + r);
      }
    }).then(function () { go.disabled = false; go.textContent = 'إنشاء الحساب'; });
  }

  function build() {
    if ($('nacCard')) return;
    var acc = $('accCard');
    if (!acc || !acc.parentNode) return;
    var c = mk('div', 'card'); c.id = 'nacCard'; c.setAttribute('data-grp', 'acc');
    c.appendChild(mk('h3', 'sec', '➕ حساب جديد لطالب'));
    var l1 = mk('label', null, 'اسم الطالب'); l1.setAttribute('for', 'nacNick'); c.appendChild(l1);
    var i1 = mk('input'); i1.id = 'nacNick'; i1.maxLength = 30; i1.placeholder = 'مثال: محمد منصور'; c.appendChild(i1);
    var l2 = mk('label', null, 'اليوزر (إنجليزي)'); l2.setAttribute('for', 'nacUser'); c.appendChild(l2);
    var i2 = mk('input'); i2.id = 'nacUser'; i2.maxLength = 20; i2.placeholder = 'mohamed_1'; i2.dir = 'ltr'; c.appendChild(i2);
    var hint = mk('div', 'hint', 'حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠ حرف، وبدون مسافات.');
    c.appendChild(hint);
    var l3 = mk('label', null, 'الباسورد'); l3.setAttribute('for', 'nacPass'); c.appendChild(l3);
    var row = mk('div', 'row');
    var i3 = mk('input'); i3.id = 'nacPass'; i3.maxLength = 64; i3.dir = 'ltr';
    i3.value = genPass();
    i3.style.cssText = 'display:block!important;width:100%!important;box-sizing:border-box!important;padding:10px 11px!important;' +
      'border-radius:11px!important;border:1px solid rgba(196,181,253,.4)!important;background:#1e1b4b!important;' +
      'color:#fff!important;font-size:.92rem!important;text-align:left!important;margin:0!important;height:auto!important';
    var gb = mk('button', null, '🎲 جديد'); gb.type = 'button';
    gb.style.cssText = 'display:block!important;width:auto!important;min-width:120px!important;margin:7px 0 0 auto!important;' +
      'padding:8px 14px!important;border:0!important;border-radius:11px!important;background:rgba(148,163,184,.28)!important;' +
      'color:#f1f5f9!important;font-family:inherit!important;font-size:.8rem!important;font-weight:800!important;cursor:pointer!important;flex:none!important';
    gb.onclick = function () { i3.value = genPass(); };
    row.appendChild(i3); row.appendChild(gb); c.appendChild(row);
    c.appendChild(mk('div', 'hint', 'أول دخول هيطلب من الطالب يغيّر الباسورد ده.'));
    var go = mk('button', 'go', 'إنشاء الحساب'); go.id = 'nacGo'; go.type = 'button';
    go.onclick = submit;
    c.appendChild(go);
    var msg = mk('div'); msg.id = 'nacMsg'; c.appendChild(msg);
    var list = mk('div'); list.id = 'nacMade'; c.appendChild(list);
    acc.parentNode.insertBefore(c, acc);
  }

  /* ===== كارت «حسابات بدون يوزر» ===== */
  var nunRows = null, nunAt = 0;

  function loadNoUser() {
    if (DEMO) {
      var db = [];
      try { db = JSON.parse(localStorage.getItem(LSKEY + '_members') || '[]'); } catch (e) {}
      return Promise.resolve(db.map(function (n) { return { nick: n, user: null }; }));
    }
    if (typeof sb === 'undefined' || !sb) return Promise.resolve([]);
    /* الأعضاء الحقيقيين من جدول members، والحسابات من admin_acct_list.
       اللي بيتعرض = عضو موجود في members ومفيش له حساب (بالاسم أو باليوزر). */
    return Promise.all([
      Promise.resolve(sb.rpc('admin_acct_list', {})).then(function (r) {
        var d = r && r.data;
        return (Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : [])) || [];
      }, function () { return []; }),
      Promise.resolve(sb.from('members').select('nickname').limit(5000)).then(function (r) {
        return ((r && r.data) || []).map(function (x) { return String(x.nickname || '').trim(); });
      }, function () { return []; })
    ]).then(function (res) {
      var all = res[0] || [], mem = {};
      (res[1] || []).forEach(function (n) { if (n) mem[n] = 1; });
      var hasUser = {};
      all.forEach(function (x) { if (x.user) hasUser[String(x.nick).trim()] = 1; });
      return all.filter(function (x) {
        var n = String(x.nick || '').trim();
        return n && mem[n] && !hasUser[n];
      });
    });
  }

  function paintNoUser() {
    var card = $('nunCard'); if (!card) return;
    var box = $('nunList'); if (!box) return;
    box.textContent = '';
    var rows = nunRows || [];
    var cnt = $('nunCnt');
    if (cnt) cnt.textContent = rows.length ? (rows.length + ' عضو من غير يوزر (من إجمالي الأعضاء)') : 'كل الأعضاء عندهم يوزر ✅';
    if (!rows.length) { box.appendChild(mk('div', 'empty', 'مفيش حسابات بدون يوزر دلوقتي.')); return; }
    var taken = {};
    rows.forEach(function (r) { if (r.user) taken[String(r.user).toLowerCase()] = 1; });
    rows.forEach(function (r) {
      var it = mk('div', 'nu');
      it.appendChild(mk('div', 'nm', String(r.nick || '')));
      var rw = mk('div', 'rw');
      var inp = mk('input'); inp.maxLength = 20; inp.dir = 'ltr';
      inp.value = suggest(r.nick, taken);
      inp.style.cssText = 'display:block!important;width:100%!important;box-sizing:border-box!important;padding:9px 10px!important;' +
        'border-radius:11px!important;border:1px solid rgba(196,181,253,.4)!important;background:#1e1b4b!important;' +
        'color:#fff!important;font-size:.88rem!important;text-align:left!important;margin:0!important;height:auto!important';
      taken[inp.value] = 1;
      var b = mk('button', null, 'حفظ'); b.type = 'button';
      b.style.cssText = 'display:block!important;width:auto!important;min-width:110px!important;margin:7px 0 0 auto!important;' +
        'padding:8px 16px!important;border:0!important;border-radius:11px!important;background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;' +
        'color:#fff!important;font-family:inherit!important;font-size:.82rem!important;font-weight:800!important;cursor:pointer!important';
      rw.appendChild(inp); rw.appendChild(b);
      it.appendChild(rw);
      var res = mk('div', 'r'); it.appendChild(res);
      b.onclick = function () {
        var u = (inp.value || '').trim().toLowerCase();
        res.className = 'r';
        if (!USER_RE.test(u)) { res.className = 'r err'; res.textContent = MSG.bad_user; return; }
        b.disabled = true; b.textContent = '...';
        var pass = genPass();
        create(String(r.nick), u, pass).then(function (out) {
          if (out === 'ok') {
            res.textContent = 'اتعمل ✅ الباسورد المؤقت: ';
            var pb = mk('b', null, pass); res.appendChild(pb);
            var cb = mk('button', null, 'نسخ'); cb.type = 'button';
            cb.style.cssText = 'margin:0 6px;padding:3px 8px;border:0;border-radius:8px;background:rgba(255,255,255,.15);color:#fff;font-size:.74rem;font-weight:800;cursor:pointer';
            cb.onclick = function () { copyTxt(pass, cb); };
            res.appendChild(cb);
            it.style.opacity = '.75';
            b.textContent = 'اتعمل';
          } else {
            res.className = 'r err';
            res.textContent = MSG[out] || ('ما اتعملش: ' + out);
            b.disabled = false; b.textContent = 'حفظ';
          }
        });
      };
      box.appendChild(it);
    });
  }

  function buildNoUser() {
    if ($('nunCard')) return;
    var acc = $('accCard');
    if (!acc || !acc.parentNode) return;
    var c = mk('div', 'card'); c.id = 'nunCard'; c.setAttribute('data-grp', 'acc');
    c.appendChild(mk('h3', 'sec', '👤 حسابات بدون يوزر'));
    var cnt = mk('div', 'cnt'); cnt.id = 'nunCnt'; cnt.textContent = 'بحمّل...'; c.appendChild(cnt);
    var box = mk('div'); box.id = 'nunList'; c.appendChild(box);
    var rf = mk('button', null, 'تحديث'); rf.type = 'button';
    rf.onclick = function () { nunAt = 0; refreshNoUser(); };
    c.appendChild(rf);
    acc.parentNode.insertBefore(c, acc);
    refreshNoUser();
  }

  function refreshNoUser() {
    if (nunRows && Date.now() - nunAt < 15000) return;
    nunAt = Date.now();
    loadNoUser().then(function (rows) { nunRows = rows || []; paintNoUser(); }, function () { nunRows = []; paintNoUser(); });
  }

  function tick() {
    try {
      var s = $('adminScreen');
      if (!s || s.classList.contains('hidden')) return;
      css();
      build();
      buildNoUser();
      if (nunRows && Date.now() - nunAt > 15000) refreshNoUser();
      /* الكارت يختفي وقت فتح ملف حساب */
      var prof = $('accProf');
      var inProfile = !!(prof && prof.style.display !== 'none' && (prof.textContent || '').trim() !== '');
      [$('nacCard'), $('nunCard')].forEach(function (card) { if (card) card.style.display = inProfile ? 'none' : ''; });
    } catch (e) {}
  }
  setInterval(tick, 1000);
  tick();
  window.__nacApi = { create: create, genPass: genPass, made: function () { return made; }, demo: DEMO };
})();
