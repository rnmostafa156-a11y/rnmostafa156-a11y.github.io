/* gate72-account-settings.js — بند واحد «إعدادات حسابك» في قائمة المزيد
   إيه: بيلغي من القائمة كل حاجة بتخص الطالب (تفعيل الاشتراك، تقدّمي، ملفي، تسجيل دخول/خروج)
        ويلمّها كلها في شاشة واحدة «إعدادات حسابك» مع إحصائيات الطالب وحسابه:
        - إضافة يوزر وكلمة سر / تغيير كلمة السر / تغيير اليوزر / حذف اليوزر
        - تغيير الاسم
        - النقاط، الترتيب في لوحة الشرف، عدد الأسئلة اللي حلها، أيام الاشتراك الفاضلة
        - تقدّمي، ملفي (نبذة عني)، تفعيل الاشتراك، تسجيل خروج
   القائمة بره: التعليقات، الإشعارات، مؤقّت المذاكرة، سؤال اليوم، شارك التطبيق، الوضع، الصوت، دخول الأدمن، تنافسي.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate72-account-settings.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate72) return;
    window.__gate72 = 1;

    var LS = localStorage;
    var OV = 'g72Ov';
    var MENU_ITEM = 'g72Item';

    function $(id) { return document.getElementById(id); }
    function ls(k) { try { return LS.getItem(k) || ''; } catch (e) { return ''; } }
    function lss(k, v) { try { LS.setItem(k, v); } catch (e) {} }
    function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function nick() { try { if (window.nick) return String(window.nick); } catch (e) {} return ls('ttt_nick'); }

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
    function hash16(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
        h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
      }
      function hex(x) { return ('00000000' + x.toString(16)).slice(-8); }
      return hex(h1) + hex(h2);
    }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
        screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function rpc(n, a) {
      if (typeof sb === 'undefined' || !sb) return Promise.resolve({ error: { message: 'no sb' } });
      return Promise.resolve(sb.rpc(n, a)).then(function (r) { return r || {}; }, function (e) { return { error: e }; });
    }

    /* ===== ستايل ===== */
    function css() {
      if ($('g72Style')) return;
      var s = document.createElement('style');
      s.id = 'g72Style';
      s.textContent = [
        '#g72Ov{position:fixed;inset:0;z-index:99960;background:rgba(5,4,25,.62);display:none;align-items:flex-end;justify-content:center}',
        '#g72Ov.on{display:flex}',
        '#g72Ov .sh{width:100%;max-width:480px;max-height:90dvh;overflow:auto;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
        'border-radius:22px 22px 0 0;padding:12px 14px calc(18px + env(safe-area-inset-bottom));color:#f5f3ff;direction:rtl}',
        '#g72Ov .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-weight:800;font-size:1.05rem;color:#fde68a}',
        '#g72Ov .hd button{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:inherit;font-size:1.1rem;margin:0;padding:0}',
        '#g72Ov .who{text-align:center;font-weight:800;font-size:1.12rem;margin:2px 0 12px}',
        '#g72Ov .who small{display:block;font-weight:600;font-size:.78rem;color:#c4b5fd;margin-top:3px}',
        '#g72Ov .gr{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}',
        '#g72Ov .st{background:rgba(255,255,255,.07);border:1px solid rgba(196,181,253,.22);border-radius:16px;padding:11px 12px;text-align:center}',
        '#g72Ov .st b{display:block;font-size:1.25rem;color:#fde68a;line-height:1.25}',
        '#g72Ov .st span{font-size:.78rem;color:#c4b5fd}',
        '#g72Ov .sec{font-size:.82rem;color:#c4b5fd;margin:0 4px 6px;font-weight:700}',
        '#g72Ov .row{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;',
        'margin:0 0 8px;padding:13px 14px;border-radius:16px;border:1px solid rgba(196,181,253,.22);background:rgba(255,255,255,.07);',
        'color:inherit;font-family:inherit;font-size:.98rem;font-weight:700;text-align:right}',
        '#g72Ov .row:active{transform:scale(.99)}',
        '#g72Ov .row .ar{color:#c4b5fd;font-weight:600;font-size:.85rem;direction:ltr}',
        '#g72Ov .row.gold{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;border:0}',
        '#g72Ov .row.dng{background:rgba(244,63,94,.14);border-color:rgba(244,63,94,.55);color:#fecdd3}',
        '#g72Ov label{display:block;font-size:.82rem;color:#c4b5fd;margin:10px 4px 4px}',
        '#g72Ov input{width:100%;box-sizing:border-box;margin:0;padding:12px;border-radius:14px;border:1px solid rgba(196,181,253,.35);',
        'background:rgba(255,255,255,.08);color:inherit;font:inherit;text-align:right}',
        '#g72Ov input.ltr{direction:ltr;text-align:left}',
        '#g72Ov .hint{font-size:.75rem;color:#a99bd8;margin:4px 4px 0}',
        '#g72Ov .msg{text-align:center;font-size:.88rem;min-height:1.2em;margin-top:8px;color:#fca5a5}',
        '#g72Ov .msg.ok{color:#86efac}',
        '#g72Ov .back{width:100%;margin:4px 0 0;padding:11px;border-radius:14px;border:1px solid rgba(196,181,253,.35);',
        'background:transparent;color:#c4b5fd;font-family:inherit;font-weight:700}',
        'html.xl #g72Ov .sh{background:#fff;color:#1e1b4b;border-color:#ddd6fe}',
        'html.xl #g72Ov .hd{color:#6d28d9}',
        'html.xl #g72Ov .st,html.xl #g72Ov .row{background:#f5f3ff;border-color:#ddd6fe}',
        'html.xl #g72Ov .st b{color:#92400e}',
        'html.xl #g72Ov .st span,html.xl #g72Ov .sec,html.xl #g72Ov .who small,html.xl #g72Ov label{color:#5b21b6}',
        'html.xl #g72Ov input{background:#f5f3ff;border-color:#ddd6fe;color:#1e1b4b}',
        /* البنود اللي دخلت جوه «إعدادات حسابك» تتشال من القائمة نفسها (بالـid، مضمون) */
        '#xML #g35subItem,#xML #xFP,#xML #pvAuthBtn{display:none!important}'
      ].join('');
      document.head.appendChild(s);
    }

    /* ===== القائمة: نخفي اللي دخل جوه ونضيف البند ===== */
    var KEEP_TEXTS = [/تحديث/, /التعليقات/, /الإشعارات|فعّل الإشعارات/, /مؤقّت المذاكرة|مؤقت المذاكرة/, /سؤال اليوم/,
      /شارك التطبيق/, /^الوضع/, /^الصوت/, /دخول الأدمن/, /تنافسي/];

    function isKeep(btn) {
      var t = (btn.textContent || '').trim();
      for (var i = 0; i < KEEP_TEXTS.length; i++) if (KEEP_TEXTS[i].test(t)) return true;
      return false;
    }

    function tidyMenu() {
      var list = $('xML');
      if (!list) return;
      var kids = [].slice.call(list.children);
      for (var i = 0; i < kids.length; i++) {
        var b = kids[i];
        if (b.id === MENU_ITEM) continue;
        if (b.tagName !== 'BUTTON') continue;
        if (isKeep(b)) { if (b.style.display !== '') b.style.display = ''; continue; }
        if (b.style.display !== 'none') { b.style.display = 'none'; b.setAttribute('data-g72hidden', '1'); }
      }
      if (!$('' + MENU_ITEM)) {
        var it = document.createElement('button');
        it.type = 'button';
        it.id = MENU_ITEM;
        it.innerHTML = '<span>إعدادات حسابك</span>';
        it.onclick = function () {
          var p = $('xMP'); if (p) p.classList.remove('on');
          open();
        };
        list.insertBefore(it, list.firstChild);
      }
    }

    function menuWatch() {
      var list = $('xML');
      if (!list || list.__g72) return;
      list.__g72 = 1;
      try {
        new MutationObserver(function () { try { tidyMenu(); } catch (e) {} })
          .observe(list, { childList: true });
      } catch (e) {}
      tidyMenu();
    }

    /* ===== الشاشة ===== */
    var data = { nick: '', user: '', has: false, bound: false, points: null, rank: null, solved: null, ok: null, days: null, busy: false };

    function el(tag, cls, text) { return mk(tag, cls, text); }

    function ov() {
      var o = $(OV);
      if (o) return o;
      o = document.createElement('div');
      o.id = OV;
      o.innerHTML = '<div class="sh" id="g72Sheet"></div>';
      o.addEventListener('click', function (e) { if (e.target === o) close(); });
      document.body.appendChild(o);
      return o;
    }
    function close() { var o = $(OV); if (o) o.classList.remove('on'); }
    function open() { css(); ov().classList.add('on'); load(); }

    function sheet() { return $('g72Sheet'); }

    function head(title) {
      var h = el('div', 'hd');
      h.appendChild(el('span', null, title || 'إعدادات حسابك'));
      var x = el('button', null, '✕');
      x.type = 'button';
      x.onclick = close;
      h.appendChild(x);
      return h;
    }

    function stat(big, label) {
      var d = el('div', 'st');
      d.appendChild(el('b', null, big));
      d.appendChild(el('span', null, label));
      return d;
    }

    function row(label, right, onclick, cls) {
      var b = el('button', 'row' + (cls ? ' ' + cls : ''));
      b.type = 'button';
      b.appendChild(el('span', null, label));
      if (right) b.appendChild(el('span', 'ar', right));
      if (onclick) b.onclick = onclick;
      return b;
    }

    function fmt(v) { return (v === null || v === undefined) ? '—' : String(v); }

    function render() {
      var s = sheet();
      if (!s) return;
      s.innerHTML = '';
      s.appendChild(head());

      var who = el('div', 'who', data.nick || 'مفيش اسم');
      who.appendChild(el('small', null, data.user ? ('يوزرك: ' + data.user) : 'لسه مفيش يوزر'));
      s.appendChild(who);

      var gr = el('div', 'gr');
      gr.appendChild(stat(fmt(data.points), 'نقطتك'));
      gr.appendChild(stat(data.rank ? ('#' + data.rank) : '—', 'ترتيبك في الشرف'));
      gr.appendChild(stat(fmt(data.solved), 'أسئلة حلّيتها'));
      gr.appendChild(stat(fmt(data.days), 'فاضل من الاشتراك'));
      s.appendChild(gr);

      s.appendChild(el('div', 'sec', 'الحساب'));
      if (!data.has) {
        s.appendChild(row('➕ أضف يوزر وكلمة سر', '', function () { form('add'); }, 'gold'));
      } else {
        s.appendChild(row('🔑 تغيير كلمة السر', '', function () { form('pass'); }));
        s.appendChild(row('👤 تغيير اليوزر', data.user || '', function () { form('user'); }));
        s.appendChild(row('🗑 حذف اليوزر', '', function () { form('del'); }, 'dng'));
      }
      s.appendChild(row('✏️ تغيير الاسم', data.nick || '', function () { form('nick'); }));

      s.appendChild(el('div', 'sec', 'حاجاتك'));
      s.appendChild(row('📈 تقدّمي', '', function () { close(); var b = $('xPB'); if (b) b.click(); }));
      s.appendChild(row('🙂 ملفي (نبذة عني)', '', function () { close(); var b = $('xFP'); if (b) b.click(); }));
      s.appendChild(row('💳 تفعيل الاشتراك', '', function () {
        close();
        try { if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return; } } catch (e) {}
        var b = $('g35subItem'); if (b) b.click();
      }));

      s.appendChild(el('div', 'sec', 'خروج'));
      s.appendChild(row('🚪 تسجيل خروج', '', function () { logout(); }, 'dng'));

      if (data.err) s.appendChild(el('div', 'msg', data.err));
    }

    function setMsg(t, ok) {
      var m = $('g72Msg');
      if (!m) return;
      m.textContent = t || '';
      m.className = 'msg' + (ok ? ' ok' : '');
    }

    /* ===== النماذج ===== */
    function form(kind) {
      var s = sheet();
      if (!s) return;
      s.innerHTML = '';
      s.appendChild(head(kind === 'add' ? 'أضف يوزر وكلمة سر' : kind === 'pass' ? 'تغيير كلمة السر'
        : kind === 'user' ? 'تغيير اليوزر' : kind === 'nick' ? 'تغيير الاسم' : 'حذف اليوزر'));

      if (kind === 'add' || kind === 'user') {
        s.appendChild(el('label', null, 'اليوزر (إنجليزي)'));
        var u = document.createElement('input');
        u.id = 'g72User'; u.className = 'ltr'; u.maxLength = 20; u.placeholder = 'ahmed_1';
        u.setAttribute('autocapitalize', 'none'); u.value = kind === 'user' ? (data.user || '') : '';
        s.appendChild(u);
        s.appendChild(el('div', 'hint', 'حروف إنجليزي وأرقام و _ و . بس (3 لـ 20)'));
      }
      if (kind === 'add' || kind === 'pass') {
        s.appendChild(el('label', null, kind === 'pass' ? 'كلمة السر الحالية' : 'كلمة السر'));
        var p0 = document.createElement('input');
        p0.id = kind === 'pass' ? 'g72Old' : 'g72Pass'; p0.type = 'password'; p0.maxLength = 64;
        s.appendChild(p0);
        s.appendChild(el('label', null, 'كلمة السر الجديدة'));
        var p1 = document.createElement('input');
        p1.id = 'g72Pass2'; p1.type = 'password'; p1.maxLength = 64;
        s.appendChild(p1);
        s.appendChild(el('div', 'hint', '٦ حروف أو أرقام على الأقل'));
      }
      if (kind === 'nick') {
        s.appendChild(el('label', null, 'الاسم اللي هيظهر لزمايلك'));
        var n = document.createElement('input');
        n.id = 'g72Nick'; n.maxLength = 20; n.value = data.nick || '';
        s.appendChild(n);
      }
      if (kind === 'del') {
        var w = el('div', 'hint', 'ده بيمسح اليوزر وكلمة السر بس. اسمك ونقطك وتقدمك بيفضلوا زي ما هما.');
        w.style.margin = '8px 4px 12px';
        s.appendChild(w);
      }

      var m = el('div', 'msg');
      m.id = 'g72Msg';
      s.appendChild(m);

      var go = el('button', 'row gold', kind === 'del' ? 'امسح اليوزر' : 'حفظ');
      go.type = 'button';
      go.id = 'g72Go';
      go.onclick = function () { submit(kind, go); };
      s.appendChild(go);

      var back = el('button', 'back', 'رجوع');
      back.type = 'button';
      back.onclick = render;
      s.appendChild(back);
    }

    function val(id) { var e = $(id); return e ? e.value : ''; }

    function submit(kind, btn) {
      if (data.busy) return;
      var u, p, p2;
      if (kind === 'add' || kind === 'user') {
        u = val('g72User').trim().toLowerCase();
        if (!/^[a-z0-9_.]{3,20}$/.test(u)) return setMsg('اليوزر: حروف إنجليزي وأرقام و _ و . بس، من ٣ لـ٢٠');
      }
      if (kind === 'add' || kind === 'pass') {
        p = val('g72Pass2');
        if (p.length < 6) return setMsg('كلمة السر لازم ٦ حروف على الأقل');
        if (kind === 'add') { p2 = val('g72Pass'); if (p2 !== p) return setMsg('كلمتين السر مش زي بعض'); }
      }
      if (kind === 'nick') {
        var nn = val('g72Nick').trim();
        if (nn.length < 2) return setMsg('الاسم لازم حرفين على الأقل');
        if (nn === data.nick) return setMsg('ده اسمك الحالي');
      }

      data.busy = true;
      btn.disabled = true;
      var old = btn.textContent;
      btn.textContent = '...';

      var job;
      if (kind === 'add') {
        job = rpc('acct_set', { nick: data.nick, uname: u, pass: p, tok: devTok() });
      } else if (kind === 'pass') {
        job = rpc('acct_change_pass', { uname: data.user, old_pass: val('g72Old'), new_pass: p });
      } else if (kind === 'user') {
        job = rpc('acct_set_username', { nick: data.nick, uname: u, tok: devTok() });
      } else if (kind === 'nick') {
        job = rpc('acct_rename', { nick: data.nick, new_nick: nn, tok: devTok() });
      } else {
        job = rpc('acct_delete', { nick: data.nick, tok: devTok() });
      }

      Promise.resolve(job).then(function (r) {
        data.busy = false;
        btn.disabled = false;
        btn.textContent = old;
        var d = r && r.data;
        var err = r && r.error;
        if (err) {
          var msg = String((err && err.message) || '') + ' ' + String((err && err.code) || '') + ' ' + String((err && err.details) || '');
          if (/PGRST202|could not find|does not exist|not found|schema cache/i.test(msg)) return setMsg('ده محتاج تحديث من السيرفر — قول لمصطفى');
          return setMsg('مشكلة في الاتصال، جرّب تاني');
        }
        var code = (typeof d === 'string') ? d : (d && (d.r || d.result)) || '';
        if (code === 'ok') {
          /* كاش الردود (gate42/gate64) بيخزّن acct_status — نمسحه عشان الشاشة متعرضش حالة قديمة */
          try {
            for (var i = LS.length - 1; i >= 0; i--) {
              var k = LS.key(i) || '';
              if (k.indexOf('ttt_g64_') === 0 && /acct_status|lock_status/.test(k)) LS.removeItem(k);
            }
          } catch (e) {}
          if (kind === 'add' || kind === 'user') { data.user = u; data.has = true; lss('ttt_acct', u); }
          if (kind === 'nick') { data.nick = val('g72Nick').trim(); lss('ttt_nick', data.nick); }
          if (kind === 'del') { data.user = ''; data.has = false; try { LS.removeItem('ttt_acct'); } catch (e) {} }
          render();
          var mm = $('g72Msg');
          if (mm) { mm.textContent = 'تم ✅'; mm.className = 'msg ok'; }
          return;
        }
        var M = {
          user_taken: 'اليوزر ده مستخدم، جرّب غيره',
          nick_has_account: 'الاسم ده عنده حساب بالفعل',
          bad_user: 'اليوزر مش صح (٣–٢٠ حرف إنجليزي/أرقام/_/.)',
          bad_pass: 'كلمة السر لازم ٦ حروف على الأقل',
          bad_nick: 'الاسم مش صح',
          bad: 'اليوزر أو كلمة السر غلط',
          denied: 'الجهاز ده مش مربوط بالاسم ده، سجّل دخول',
          blocked: 'الحساب موقوف، كلّم مصطفى',
          no_acct: 'مفيش يوزر على الاسم ده',
          not_bound: 'الجهاز ده مش مربوط، سجّل دخول الأول'
        };
        setMsg(M[code] || 'مش عارف أحفظ دلوقتي، جرّب تاني');
      }, function () {
        data.busy = false;
        btn.disabled = false;
        btn.textContent = old;
        setMsg('مشكلة في الاتصال، جرّب تاني');
      });
    }

    function logout() {
      try {
        var b = $('pvAuthBtn');
        if (b && /خروج/.test(b.textContent || '')) { close(); b.click(); return; }
      } catch (e) {}
      try {
        ['ttt_acct', 'ttt_bound', 'ttt_acct_done', 'ttt_epoch'].forEach(function (k) { LS.removeItem(k); });
      } catch (e) {}
      location.reload();
    }

    /* ===== تحميل البيانات ===== */
    function load() {
      data.nick = nick();
      data.err = '';
      render();
      if (!data.nick) { data.err = 'سجّل اسمك الأول'; render(); return; }

      if (typeof window.__G72_DEMO_USER === 'string' && window.__G72_DEMO_USER) {
        data.bound = true; data.has = true; data.user = window.__G72_DEMO_USER; render();
      }
      rpc('acct_status', { nick: data.nick, tok: devTok() }).then(function (r) {
        var d = (r && r.data) || {};
        if (!(typeof window.__G72_DEMO_USER === 'string' && window.__G72_DEMO_USER)) {
          data.bound = !!d.bound;
          data.has = !!d.has;
          data.user = d.user || '';
        }
        render();
      }, function () {});

      if (typeof sb !== 'undefined' && sb && sb.from) {
        Promise.resolve(sb.from('honor_board').select('nickname,ok,minutes,points').limit(800)).then(function (r) {
          var rows = (r && r.data) || [];
          var mine = null;
          for (var i = 0; i < rows.length; i++) if (String(rows[i].nickname || '').trim() === data.nick) { mine = rows[i]; break; }
          var sorted = rows.slice().sort(function (a, b) { return (b.points || 0) - (a.points || 0); });
          var rank = 0;
          for (var j = 0; j < sorted.length; j++) if (String(sorted[j].nickname || '').trim() === data.nick) { rank = j + 1; break; }
          data.points = mine ? (mine.points != null ? mine.points : null) : 0;
          data.rank = rank || null;
          render();
        }, function () {});
        Promise.resolve(sb.from('quiz_board').select('nickname,ok,n').limit(800)).then(function (r) {
          var rows = (r && r.data) || [];
          for (var i = 0; i < rows.length; i++) {
            if (String(rows[i].nickname || '').trim() === data.nick) {
              data.solved = rows[i].n || 0;
              data.ok = rows[i].ok || 0;
              break;
            }
          }
          if (data.solved === null) data.solved = 0;
          render();
        }, function () {});
      }

      rpc('lock_status', { p_nick: data.nick, p_tok: devTok(), p_fp: devFp() }).then(function (r) {
        var d = (r && r.data) || {};
        if (d && (d.days_left !== undefined || d.locked !== undefined)) {
          data.days = d.days_left != null ? d.days_left : (d.locked ? 0 : null);
          render();
        }
      }, function () {});
    }

    /* ===== التشغيل ===== */
    function start() {
      css();
      menuWatch();
      setInterval(function () { try { menuWatch(); tidyMenu(); } catch (e) {} }, 1500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.__g72 = { open: open, close: close, data: data, refresh: load };
  } catch (e) {}
})();
