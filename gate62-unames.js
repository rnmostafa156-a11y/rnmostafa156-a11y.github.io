/* gate62-unames.js — قسم «اليوزرات» المستقل في لوحة الأدمن (نسخة تجربة)
   فصلنا كل حاجات اليوزر/الباسورد من قسم «الحسابات» في تاب جديد اسمه «اليوزرات»،
   وفيه تلات حاجات بس، كل واحدة بخطوة واحدة:
     ١) طلبات استرجاع كلمة السر  ٢) طلبة ملهمش يوزر  ٣) غيّر يوزر حد
   ملف جديد مستقل. بيستخدم نفس الدوال الموجودة (admin_acct_list / admin_acct_reset /
   admin_acct_set_username / admin_acct_create) ومفيش أي تغيير على الملفات الأساسية.
   وضع تجربة: window.__UN_DEMO = 1.
   للرجوع: امسح سطر <script src="gate62-unames.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__un) return;
  window.__un = 1;

  var DEMO = !!window.__UN_DEMO;
  var USER_RE = /^[a-z0-9_.]{3,20}$/;
  var accts = null, acctsAt = 0;
  var reqs = null, reqsAt = 0;
  var picked = null;             /* الحساب المختار في «غيّر يوزر حد» */

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); }); }
  function fmt(t) {
    var d = new Date(t); if (isNaN(d.getTime())) return '';
    function p(n) { return ('0' + n).slice(-2); }
    return arNum(p(d.getDate()) + '/' + p(d.getMonth() + 1));
  }

  /* ===== الدوال ===== */
  function rpc(name, args) {
    if (DEMO) return Promise.resolve(demoRpc(name, args));
    if (typeof sb === 'undefined' || !sb) return Promise.resolve(null);
    return Promise.resolve(sb.rpc(name, args)).then(function (r) { return r && r.data; }, function () { return null; });
  }

  function demoRpc(name, a) {
    var db = {};
    try { db = JSON.parse(localStorage.getItem('ttt_un_demo') || '{}'); } catch (e) {}
    db.accounts = db.accounts || [{ nick: 'محمد منصور', user: 'mohamed_m' }, { nick: 'سارة عبدالله', user: 'sara_a' }];
    db.reqs = db.reqs || [{ id: 1, who: 'Sa', device: 'سارة عبدالله' }];
    db.members = db.members || ['محمد منصور', 'سارة عبدالله', 'مريم احمد', 'عبد الرحمن'];
    var out = null;
    if (name === 'admin_acct_list') out = db.accounts.map(function (x) { return { nick: x.nick, user: x.user }; });
    if (name === 'admin_acct_reset') out = 'ok:Tmp1234';
    if (name === 'admin_acct_set_username') { var k = String(a.u || '').toLowerCase();
      if (!USER_RE.test(k)) out = 'bad_user';
      else if (db.accounts.some(function (x) { return x.user === k && x.nick !== a.n; })) out = 'user_taken';
      else { db.accounts.forEach(function (x) { if (x.nick === a.n) x.user = k; }); out = 'ok'; } }
    if (name === 'admin_acct_create') { var u = String(a.p_user || '').toLowerCase();
      if (!USER_RE.test(u)) out = 'bad_user';
      else if (db.accounts.some(function (x) { return x.user === u; })) out = 'user_taken';
      else { db.accounts.push({ nick: a.p_nick, user: u }); out = 'ok'; } }
    localStorage.setItem('ttt_un_demo', JSON.stringify(db));
    return out;
  }

  function loadAccts() {
    if (accts && Date.now() - acctsAt < 60000) return Promise.resolve(accts);
    return rpc('admin_acct_list', {}).then(function (d) {
      accts = (Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : [])) || [];
      acctsAt = Date.now();
      return accts;
    });
  }

  function loadReqs() {
    if (DEMO) return Promise.resolve((JSON.parse(localStorage.getItem('ttt_un_demo') || '{}').reqs) || []);
    if (typeof sb === 'undefined' || !sb) return Promise.resolve([]);
    return Promise.resolve(sb.from('pass_requests').select('id,who,device,created_at').eq('done', false)
      .order('created_at', { ascending: false }).limit(50)).then(function (r) {
      return ((r && r.data) || []);
    }, function () { return []; });
  }

  function markDone(row) {
    if (DEMO) { var db = JSON.parse(localStorage.getItem('ttt_un_demo') || '{}'); db.reqs = (db.reqs || []).filter(function (x) { return x.id !== row.id; }); localStorage.setItem('ttt_un_demo', JSON.stringify(db)); return Promise.resolve(); }
    return Promise.resolve(sb.from('pass_requests').update({ done: true }).eq('id', row.id)).then(function () {});
  }

  function findAcct(name) {
    var t = String(name || '').trim().toLowerCase();
    if (!t || !accts) return null;
    var i;
    for (i = 0; i < accts.length; i++) if (String(accts[i].user || '').toLowerCase() === t) return accts[i];
    for (i = 0; i < accts.length; i++) if (String(accts[i].nick || '').trim().toLowerCase() === t) return accts[i];
    return null;
  }

  function suggest(name, taken) {
    var AR = {ا:'a',أ:'a',إ:'a',آ:'a',ب:'b',ت:'t',ث:'th',ج:'j',ح:'h',خ:'kh',د:'d',ذ:'th',ر:'r',ز:'z',
      س:'s',ش:'sh',ص:'s',ض:'d',ط:'t',ظ:'z',ع:'a',غ:'gh',ف:'f',ق:'q',ك:'k',ل:'l',م:'m',ن:'n',ه:'h',و:'w',ي:'y',ى:'a',ة:'a'};
    var t = String(name || '').toLowerCase(), out = '';
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (AR[ch] != null) out += AR[ch];
      else if (/[a-z0-9_.]/.test(ch)) out += ch;
      else if (/\s|-/.test(ch)) out += '_';
    }
    out = out.replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 16);
    if (out.length < 3) out = (out + 'user').slice(0, 16);
    var c = out, n = 1;
    while (taken[c] && n < 200) { c = out.slice(0, 16) + n; n++; }
    return c;
  }

  function genPass() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', b = new Uint8Array(10), s = '';
    try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 10; i++) b[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 10; j++) s += a.charAt(b[j] % a.length);
    return s;
  }

  /* ===== الشكل ===== */
  var F = 'display:block!important;width:100%!important;box-sizing:border-box!important;padding:12px!important;' +
          'border-radius:14px!important;border:1px solid rgba(196,181,253,.4)!important;background:#1e1b4b!important;' +
          'color:#fff!important;font-size:1rem!important;text-align:right!important;margin:0!important;height:auto!important';
  var BIG = 'display:block!important;width:100%!important;margin:10px 0 0!important;padding:14px!important;border:0!important;' +
            'border-radius:14px!important;font-family:inherit!important;font-size:1rem!important;font-weight:800!important;' +
            'background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;cursor:pointer!important';
  var SOFT = 'display:block!important;width:100%!important;margin:8px 0 0!important;padding:12px!important;border:0!important;' +
             'border-radius:14px!important;font-family:inherit!important;font-size:.95rem!important;font-weight:800!important;' +
             'background:rgba(148,163,184,.28)!important;color:#f1f5f9!important;cursor:pointer!important';

  function css() {
    if ($('unCss2')) return;
    var s = mk('style'); s.id = 'unCss2';
    s.textContent = [
      '#unamesCard{position:relative!important;z-index:1!important;margin-top:10px!important}',
      '#unamesCard h3.sec{position:static!important;display:block!important;margin:0 0 4px!important;font-size:1.1rem!important}',
      '#unamesCard .lead{font-size:.82rem!important;color:#c4b5fd!important;margin:0 0 14px!important;line-height:1.7!important;text-align:right!important}',
      '#unamesCard .blk{border:1px solid rgba(196,181,253,.22)!important;border-radius:16px!important;padding:12px!important;margin:0 0 14px!important;background:rgba(255,255,255,.05)!important}',
      '#unamesCard .blk h4{margin:0 0 10px!important;font-size:.98rem!important;color:#fde68a!important;font-weight:800!important;text-align:right!important}',
      '#unamesCard .it{background:rgba(255,255,255,.06)!important;border:1px solid rgba(196,181,253,.18)!important;border-radius:14px!important;padding:11px!important;margin:0 0 10px!important}',
      '#unamesCard .nm{font-weight:800!important;color:#fff!important;font-size:.98rem!important;text-align:right!important}',
      '#unamesCard .sub2{font-size:.8rem!important;color:#c4b5fd!important;margin:3px 0 0!important;text-align:right!important}',
      '#unamesCard .ok2{font-size:.84rem!important;color:#a7f3d0!important;margin:8px 0 0!important;text-align:right!important}',
      '#unamesCard .bad2{font-size:.84rem!important;color:#fca5a5!important;margin:8px 0 0!important;text-align:right!important}',
      '#unamesCard .none{font-size:.86rem!important;color:#c4b5fd!important;padding:4px 0!important}',
      '#unamesCard .res{display:block!important;width:100%!important;margin:8px 0 0!important;padding:11px!important;border:0!important;' +
        'border-radius:12px!important;background:rgba(139,92,246,.22)!important;color:#fff!important;font-family:inherit!important;' +
        'font-size:.9rem!important;font-weight:800!important;text-align:right!important;cursor:pointer!important}',
      /* نخفي الكروت القديمة من قسم الحسابات */
      '#fpCard,#nacCard,#nunCard,#unBox{display:none!important}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ===== ١) طلبات الاسترجاع ===== */
  function paintReqs() {
    var box = $('unReqs'); if (!box) return;
    box.textContent = '';
    var list = reqs || [];
    if (!list.length) { box.appendChild(mk('div', 'none', 'مفيش طلبات دلوقتي.')); return; }
    list.forEach(function (r) {
      var it = mk('div', 'it');
      var dev = String(r.device || '').trim();
      it.appendChild(mk('div', 'nm', dev || String(r.who || '')));
      it.appendChild(mk('div', 'sub2', 'طلب استرجاع · ' + fmt(r.created_at || r.at)));
      var m = findAcct(dev) || findAcct(r.who);
      var msg = mk('div', 'ok2');
      var pick = null;
      if (m) msg.textContent = 'الحساب: ' + (m.nick || '') + (m.user ? ' · @' + m.user : '');
      else {
        msg.className = 'bad2';
        msg.textContent = 'مش عارفين الحساب — اختار من القايمة:';
        pick = mk('select'); pick.style.cssText = F; pick.style.marginTop = '8px';
        var o0 = mk('option', null, 'اختار الحساب'); o0.value = ''; pick.appendChild(o0);
        (accts || []).slice().sort(function (a, b) { return String(a.nick || '').localeCompare(String(b.nick || ''), 'ar'); })
          .forEach(function (a) { var o = mk('option', null, (a.nick || '') + (a.user ? ' · @' + a.user : '')); o.value = String(a.user || a.nick || ''); pick.appendChild(o); });
      }
      it.appendChild(msg);
      if (pick) {
        it.appendChild(pick);
        pick.onchange = function () {
          m = null;
          for (var i = 0; i < (accts || []).length; i++) if (String(accts[i].user || accts[i].nick || '') === pick.value) { m = accts[i]; break; }
          if (m) { msg.className = 'ok2'; msg.textContent = 'الحساب: ' + (m.nick || '') + (m.user ? ' · @' + m.user : ''); b1.disabled = false; b1.style.opacity = '1'; }
        };
      }
      var b1 = mk('button', null, 'باسورد مؤقت'); b1.type = 'button'; b1.style.cssText = BIG;
      if (!m) { b1.disabled = true; b1.style.opacity = '.5'; }
      var out = mk('div');
      b1.onclick = function () {
        if (!m) return;
        b1.disabled = true; b1.textContent = 'بيتعمل...';
        rpc('admin_acct_reset', { n: m.nick }).then(function (d) {
          b1.disabled = false; b1.textContent = 'باسورد مؤقت';
          out.textContent = '';
          if (typeof d === 'string' && d.indexOf('ok:') === 0) {
            var p = mk('div', 'ok2', 'الباسورد المؤقت: ' + d.slice(3));
            var cb = mk('button', null, 'انسخه'); cb.type = 'button'; cb.style.cssText = SOFT;
            cb.onclick = function () { try { navigator.clipboard.writeText(d.slice(3)); cb.textContent = 'اتنسخ ✅'; } catch (e) {} };
            out.appendChild(p); out.appendChild(cb);
          } else {
            out.appendChild(mk('div', 'bad2', 'ما اتعملش — جرّب تاني.'));
          }
        });
      };
      var b2 = mk('button', null, 'تم'); b2.type = 'button'; b2.style.cssText = SOFT;
      b2.onclick = function () { b2.disabled = true; markDone(r).then(load); };
      it.appendChild(b1); it.appendChild(b2); it.appendChild(out);
      box.appendChild(it);
    });
  }

  /* ===== ٢) طلبة ملهمش يوزر ===== */
  function paintNoUser() {
    var box = $('unNoUser'); if (!box) return;
    box.textContent = '';
    var list = (accts || []).filter(function (x) { return !x.user; });
    if (!list.length) { box.appendChild(mk('div', 'none', 'كل الطلبة عندهم يوزر ✅')); return; }
    var taken = {};
    (accts || []).forEach(function (x) { if (x.user) taken[String(x.user).toLowerCase()] = 1; });
    list.slice(0, 40).forEach(function (a) {
      var it = mk('div', 'it');
      it.appendChild(mk('div', 'nm', String(a.nick || '')));
      var inp = mk('input'); inp.value = suggest(a.nick, taken); taken[inp.value] = 1;
      inp.style.cssText = F; inp.style.marginTop = '8px'; inp.dir = 'ltr';
      var b = mk('button', null, 'حفظ'); b.type = 'button'; b.style.cssText = BIG;
      var bp = mk('button', null, 'حط باسورد (اختياري)'); bp.type = 'button'; bp.style.cssText = SOFT;
      var out = mk('div');
      b.onclick = function () {
        var u = (inp.value || '').trim().toLowerCase();
        out.textContent = '';
        if (!USER_RE.test(u)) { out.appendChild(mk('div', 'bad2', 'اليوزر: حروف إنجليزي وأرقام و _ و . من ٣ لـ٢٠')); return; }
        b.disabled = true; b.textContent = 'بيحفظ...';
        rpc('admin_acct_create', { p_nick: a.nick, p_user: u, p_pass: '' }).then(function (d) {
          b.disabled = false; b.textContent = 'حفظ';
          if (d === 'ok') {
            out.appendChild(mk('div', 'ok2', 'اتضاف اليوزر ✅ الطالب يدخل بيه على طول.'));
            acctsAt = 0; load();
          } else {
            out.appendChild(mk('div', 'bad2', d === 'user_taken' ? 'اليوزر ده مستخدم' : d === 'nick_has_account' ? 'الاسم ده عنده حساب' : 'ما اتحفظش، جرّب تاني'));
          }
        });
      };
      /* اختياري: باسورد للحساب ده */
      var pw = null;
      bp.onclick = function () {
        if (pw) { pw.remove(); pw = null; return; }
        pw = mk('input'); pw.placeholder = 'اكتب باسورد (٦ حروف على الأقل)'; pw.style.cssText = F; pw.style.marginTop = '8px'; pw.dir = 'ltr';
        var sv = mk('button', null, 'احفظ الباسورد'); sv.type = 'button'; sv.style.cssText = SOFT;
        sv.onclick = function () {
          var p = pw.value || '';
          out.textContent = '';
          if (p.length < 6) { out.appendChild(mk('div', 'bad2', 'الباسورد لازم ٦ حروف على الأقل')); return; }
          sv.disabled = true;
          rpc('admin_acct_set_pass', { n: a.nick, p: p }).then(function (d) {
            sv.disabled = false;
            if (d === 'ok') { out.appendChild(mk('div', 'ok2', 'اتحفظ الباسورد ✅')); pw.remove(); pw = null; acctsAt = 0; load(); }
            else out.appendChild(mk('div', 'bad2', d === 'noacct' ? 'اعمل اليوزر الأول' : 'ما اتحفظش، جرّب تاني'));
          });
        };
        it.insertBefore(pw, out); it.insertBefore(sv, out);
      };
      it.appendChild(inp); it.appendChild(b); it.appendChild(bp); it.appendChild(out);
      box.appendChild(it);
    });
  }

  /* ===== ٣) غيّر يوزر حد ===== */
  function paintChange() {
    var box = $('unChange'); if (!box) return;
    box.textContent = '';
    var q = mk('input'); q.type = 'search'; q.placeholder = 'اكتب اسم الطالب أو اليوزر'; q.style.cssText = F;
    var res = mk('div');
    var form = mk('div');
    box.appendChild(q); box.appendChild(res); box.appendChild(form);
    var render = function () {
      res.textContent = ''; form.textContent = ''; picked = null;
      var t = String(q.value || '').trim().toLowerCase();
      if (t.length < 2) return;
      var hits = (accts || []).filter(function (a) {
        return String(a.nick || '').toLowerCase().indexOf(t) > -1 || String(a.user || '').toLowerCase().indexOf(t) > -1;
      }).slice(0, 8);
      if (!hits.length) { res.appendChild(mk('div', 'none', 'مفيش نتايج.')); return; }
      hits.forEach(function (a) {
        var b = mk('button', null, (a.nick || '') + (a.user ? ' · @' + a.user : ' · ملوش يوزر')); b.type = 'button';
        b.style.cssText = 'display:block!important;width:100%!important;margin:8px 0 0!important;padding:11px!important;border:0!important;' +
          'border-radius:12px!important;background:rgba(139,92,246,.22)!important;color:#fff!important;font-family:inherit!important;' +
          'font-size:.9rem!important;font-weight:800!important;text-align:right!important;cursor:pointer!important';
        b.onclick = function () { picked = a; showForm(a); };
        res.appendChild(b);
      });
    };
    function showForm(a) {
      form.textContent = '';
      form.appendChild(mk('div', 'sub2', 'اليوزر الحالي: ' + (a.user ? '@' + a.user : 'مفيش')));
      var inp = mk('input'); inp.value = a.user || ''; inp.style.cssText = F; inp.style.marginTop = '8px'; inp.dir = 'ltr';
      inp.placeholder = 'اليوزر الجديد';
      var b = mk('button', null, 'حفظ اليوزر'); b.type = 'button'; b.style.cssText = BIG;
      var out = mk('div');
      b.onclick = function () {
        var u = (inp.value || '').trim().toLowerCase();
        out.textContent = '';
        if (!USER_RE.test(u)) { out.appendChild(mk('div', 'bad2', 'اليوزر: حروف إنجليزي وأرقام و _ و . من ٣ لـ٢٠')); return; }
        b.disabled = true; b.textContent = 'بيحفظ...';
        rpc('admin_acct_set_username', { n: a.nick, u: u }).then(function (d) {
          b.disabled = false; b.textContent = 'حفظ اليوزر';
          if (d === 'ok') { out.appendChild(mk('div', 'ok2', 'اتحفظ ✅ الطالب يدخل باليوزر الجديد')); acctsAt = 0; load(); }
          else out.appendChild(mk('div', 'bad2', d === 'user_taken' ? 'اليوزر ده مستخدم لحساب تاني' : 'ما اتحفظش، جرّب تاني'));
        });
      };
      form.appendChild(inp); form.appendChild(b); form.appendChild(out);
    }
    q.oninput = render;
  }

  /* ===== التاب والكارت ===== */
  function addTab() {
    var tabs = $('adminTabs');
    if (!tabs || tabs.querySelector('[data-t="unames"]')) return;
    var b = mk('button', null, 'اليوزرات'); b.setAttribute('data-t', 'unames');
    b.onclick = function () {
      var s = $('adminScreen'); if (s) s.setAttribute('data-tab', 'unames');
      [].forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === b); });
      try { window.scrollTo(0, 0); } catch (e) {}
    };
    tabs.appendChild(b);
  }

  function build() {
    if ($('unamesCard')) return;
    var scr = $('adminScreen'); if (!scr) return;
    css();
    var c = mk('div', 'card'); c.id = 'unamesCard'; c.setAttribute('data-grp', 'unames');
    c.appendChild(mk('h3', 'sec', 'اليوزرات'));
    c.appendChild(mk('div', 'lead', 'من هنا تعمل يوزر لطالب، أو تصفّر باسورد حد نسيه.'));

    var b1 = mk('div', 'blk');
    b1.appendChild(mk('h4', null, 'طلبات استرجاع كلمة السر'));
    var r1 = mk('div'); r1.id = 'unReqs'; b1.appendChild(r1);
    c.appendChild(b1);

    var b2 = mk('div', 'blk');
    b2.appendChild(mk('h4', null, 'طلبة ملهمش يوزر'));
    var r2 = mk('div'); r2.id = 'unNoUser'; b2.appendChild(r2);
    c.appendChild(b2);

    var b3 = mk('div', 'blk');
    b3.appendChild(mk('h4', null, 'غيّر يوزر حد'));
    var r3 = mk('div'); r3.id = 'unChange'; b3.appendChild(r3);
    c.appendChild(b3);

    scr.insertBefore(c, scr.firstChild);
  }

  function load() {
    return Promise.all([loadAccts(), loadReqs()]).then(function (r) {
      reqs = r[1] || [];
      paintReqs(); paintNoUser(); paintChange();
    });
  }

  function tick() {
    try {
      var s = $('adminScreen');
      if (!s || s.classList.contains('hidden')) return;
      css();
      addTab();
      build();
      var now = Date.now();
      if (!accts || now - acctsAt > 30000 || !reqs || now - reqsAt > 30000) { reqsAt = now; load(); }
    } catch (e) {}
  }
  setInterval(tick, 1000);
  tick();
  window.__unApi = { load: load, accts: function () { return accts; } };
})();


/* ===== شاشة الدخول: يوزر لوحده لحساب ملوش باسورد (بتشتغل للطالب، مش للأدمن) ===== */
(function () {
  'use strict';
  if (window.__nopass) return;
  window.__nopass = 1;

  function $(id) { return document.getElementById(id); }
  function devTok() {
    var k = ''; try { k = localStorage.getItem('ttt_dev') || ''; } catch (e) {}
    if (!k || k.length < 16) {
      var a = new Uint8Array(16);
      try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
      k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem('ttt_dev', k); } catch (e) {}
    }
    return k;
  }
  function err(t) { var e = $('acErr'); if (e) e.textContent = t; }

  function wire() {
    var go = $('acGo'), u = $('acUser'), p = $('acPass');
    if (!go || !u || !p) return;
    if (!p.getAttribute('data-np')) {
      p.setAttribute('data-np', '1');
      p.placeholder = 'سيبها فاضية لو حسابك لسه ملوش باسورد';
    }
    if (go.__np) return;
    go.__np = 1;
    go.addEventListener('click', function (e) {
      var un = (u.value || '').trim().toLowerCase(), pw = (p.value || '');
      if (!un || pw) return;                 /* لو فيه باسورد، السلوك الأصلي */
      e.preventDefault(); e.stopImmediatePropagation();
      if (typeof sb === 'undefined' || !sb) return;
      err('');
      go.disabled = true;
      Promise.resolve(sb.rpc('acct_login', { uname: un, pass: '', tok: devTok() })).then(function (r) {
        go.disabled = false;
        var d = r && r.data;
        if (d && d.r === 'ok') {
          try {
            localStorage.setItem('ttt_nick', d.nick); localStorage.setItem('ttt_bound', d.nick);
            localStorage.setItem('ttt_acct', d.user); localStorage.setItem('ttt_epoch', String(d.epoch || 0));
            localStorage.setItem('ttt_acct_done', '1');
          } catch (e) {}
          location.reload(); return;
        }
        if (d && d.r === 'locked') { err('محاولات غلط كتير، استنى ' + (d.wait_min || 10) + ' دقيقة وجرّب'); return; }
        if (d && d.r === 'blocked') { err('حسابك موقوف، كلّم الإدارة'); return; }
        if (d && d.r === 'must_change') { err('الحساب ده محتاج باسورد — اكتبه في الخانة'); return; }
        err('الحساب ده محتاج باسورد، اكتبه في الخانة');
      }, function () { go.disabled = false; err('مش قادر أدخّلك دلوقتي، جرّب تاني'); });
    }, true);
  }
  setInterval(wire, 900);
  wire();
})();
