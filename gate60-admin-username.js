/* gate60-admin-username.js — تعديل يوزر حساب موجود من لوحة الأدمن (نسخة تجربة)
   في صفحة الحساب: حقل «اليوزر» جاهز بالقيمة الحالية + زرار «حفظ اليوزر».
   بيستخدم نفس دالة السيرفر الموجودة admin_acct_set_username (نفس قواعد التسجيل والتكرار).
   ملف جديد مستقل، مفيش تعديل على أي ملف أساسي، والشغل ما يبدأش غير لما لوحة الأدمن تتفتح.
   • وضع التجربة: window.__UNAME_DEMO = 1 → التعديل في localStorage بدل الداتابيز.
   للرجوع: امسح سطر <script src="gate60-admin-username.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__uname) return;
  window.__uname = 1;

  var DEMO = !!window.__UNAME_DEMO;
  var LSKEY = 'ttt_uname_demo';
  var USER_RE = /^[a-z0-9_.]{3,20}$/;
  var cur = { nick: '', user: '' };     /* الحساب المفتوح دلوقتي */

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  var MSG = {
    ok: 'تم حفظ اليوزر ✅ الطالب يدخل باليوزر الجديد فورًا.',
    bad_user: 'اليوزر: حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠ (بدون مسافات)',
    user_taken: 'اليوزر ده مستخدم لحساب تاني',
    noacct: 'الحساب مش موجود',
    denied: 'مرفوض: لازم تكون داخل بحساب الأدمن',
    same: 'اليوزر زي ما هو، مفيش حاجة تتغير'
  };

  /* ===== التقاط بيانات الحساب المفتوح من رد admin_acct_profile ===== */
  function hookProfile() {
    if (window.__unameRpc || typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function') return;
    window.__unameRpc = 1;
    var orig = sb.rpc.bind(sb);
    sb.rpc = function (name, args) {
      var p = orig(name, args);
      if (name !== 'admin_acct_profile' || !p || typeof p.then !== 'function') return p;
      return p.then(function (r) {
        var d = r && r.data;
        if (d && d.exists && d.nick) {
          cur = { nick: String(d.nick), user: String(d.user || '') };
          setTimeout(paintBlock, 0);
        }
        return r;
      });
    };
  }

  /* ===== الديمو ===== */
  function demoSet(nick, user) {
    var db = [];
    try { db = JSON.parse(localStorage.getItem(LSKEY) || '[]'); } catch (e) {}
    var k = String(user || '').trim().toLowerCase();
    if (!USER_RE.test(k)) return 'bad_user';
    if (db.some(function (r) { return r.user === k && r.nick !== nick; })) return 'user_taken';
    var row = db.filter(function (r) { return r.nick === nick; })[0];
    if (!row) { row = { nick: nick, user: k }; db.push(row); } else { row.user = k; }
    try { localStorage.setItem(LSKEY, JSON.stringify(db)); } catch (e) {}
    return 'ok';
  }

  function save(nick, user) {
    if (DEMO) return Promise.resolve(demoSet(nick, user));
    if (typeof sb === 'undefined' || !sb) return Promise.resolve('denied');
    return Promise.resolve(sb.rpc('admin_acct_set_username', { n: nick, u: user }))
      .then(function (r) { return (r && r.data) || 'err'; }, function () { return 'err'; });
  }

  /* ===== الشكل ===== */
  function css() {
    if ($('unCss')) return;
    var s = mk('style'); s.id = 'unCss';
    s.textContent = [
      '#unBox{margin:6px 0 12px;padding:11px 12px;border-radius:14px;background:rgba(255,255,255,.06);',
      'border:1px solid rgba(196,181,253,.22);direction:rtl;font-family:inherit}',
      '#unBox label{display:block;font-size:.78rem;color:#fde68a;font-weight:800;margin:0 2px 5px}',
      '#unBox .rw{display:flex;gap:6px}',
      '#unBox input{flex:1;padding:10px 11px;border-radius:11px;border:1px solid rgba(196,181,253,.4);',
      'background:#1e1b4b;color:#fff;font-size:.92rem;direction:ltr;text-align:left;font-family:inherit;margin:0}',
      '#unBox button{flex:0 0 auto;margin:0;padding:0 14px;border:0;border-radius:11px;font-family:inherit;',
      'font-size:.82rem;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff}',
      '#unBox button[disabled]{opacity:.55}',
      '#unBox .hint{font-size:.72rem;color:#c4b5fd;margin:5px 2px 0;line-height:1.6}',
      '#unMsg{min-height:16px;margin-top:6px;font-size:.8rem;color:#a7f3d0}',
      '#unMsg.err{color:#fca5a5}'
    ].join('');
    document.head.appendChild(s);
  }

  function paintBlock() {
    var P = $('accProf');
    if (!P || P.style.display === 'none' || !cur.nick) return;
    if ($('unBox')) {                       /* الحساب اتغيّر؟ حدّث القيمة */
      var inp = $('unUser');
      if (inp && inp.getAttribute('data-for') !== cur.nick) {
        inp.value = cur.user; inp.setAttribute('data-for', cur.nick);
        $('unMsg').textContent = '';
      }
      return;
    }
    css();
    var box = mk('div'); box.id = 'unBox';
    var lab = mk('label', null, 'اليوزر (تعديل)'); lab.setAttribute('for', 'unUser');
    box.appendChild(lab);
    var rw = mk('div', 'rw');
    var inp = mk('input'); inp.id = 'unUser'; inp.maxLength = 20; inp.dir = 'ltr';
    inp.value = cur.user; inp.setAttribute('data-for', cur.nick);
    inp.placeholder = 'username';
    var b = mk('button', null, 'حفظ اليوزر'); b.id = 'unSave'; b.type = 'button';
    rw.appendChild(inp); rw.appendChild(b); box.appendChild(rw);
    box.appendChild(mk('div', 'hint', 'حروف إنجليزي صغيرة وأرقام و _ و . بس، من ٣ لـ٢٠. التغيير بيسري فورًا.'));
    var msg = mk('div'); msg.id = 'unMsg'; box.appendChild(msg);
    /* نحطه فوق المحتوى مباشرة */
    P.insertBefore(box, P.firstChild);
    var doSave = function () {
      var v = (inp.value || '').trim().toLowerCase();
      msg.className = '';
      if (!USER_RE.test(v)) { msg.className = 'err'; msg.textContent = MSG.bad_user; return; }
      if (v === String(cur.user || '').toLowerCase()) { msg.className = 'err'; msg.textContent = MSG.same; return; }
      b.disabled = true; b.textContent = 'بيحفظ...';
      save(cur.nick, v).then(function (r) {
        if (r === 'ok') {
          msg.className = '';
          msg.textContent = MSG.ok;
          cur.user = v; inp.value = v; inp.setAttribute('data-for', cur.nick);
        } else {
          msg.className = 'err';
          msg.textContent = MSG[r] || ('ما اتحفظش: ' + r);
        }
      }).then(function () { b.disabled = false; b.textContent = 'حفظ اليوزر'; });
    };
    b.onclick = doSave;
    inp.onkeydown = function (e) { if (e && e.key === 'Enter') { e.preventDefault(); doSave(); } };
  }

  /* نشيل الزرار القديم اللي بيسأل بـprompt عشان مفيش طريقين لتغيير اليوزر */
  function hideOld() {
    var P = $('accProf'); if (!P) return;
    [].forEach.call(P.querySelectorAll('button'), function (x) {
      if (x.id !== 'unSave' && /تغيير اليوزر/.test(x.textContent || '') && x.style.display !== 'none') x.style.display = 'none';
    });
  }

  function tick() {
    try {
      var s = $('adminScreen');
      if (!s || s.classList.contains('hidden')) return;
      hookProfile();
      var P = $('accProf');
      if (!P) return;
      if (P.style.display === 'none' || !(P.textContent || '').trim()) {
        var box = $('unBox');
        if (box && box.parentNode) box.parentNode.removeChild(box);   /* رجعنا للقايمة */
        return;
      }
      paintBlock();
      hideOld();
    } catch (e) {}
  }
  setInterval(tick, 900);
  tick();
  window.__unameApi = { save: save, cur: function () { return cur; }, demo: DEMO };
})();
