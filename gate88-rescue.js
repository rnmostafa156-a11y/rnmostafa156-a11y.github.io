/* gate88-rescue.js — باسورد استعادة مشترك (مؤقت) للطلبة اللي نسوا كلمة السر
   إيه:
   ١) لو دخول الطالب فشل بكلمة سر غلط، التطبيق بيجرّب الباسورد المشترك اللي الأدمن ظابطه.
      لو ظابط: الطالب يدخل، وأول حاجة بتظهرله شاشة «اختار كلمة سر جديدة» إجبارية.
   ٢) كارت «باسورد الاستعادة» في لوحة الأدمن: تحديد/توليد الباسورد + المدة + إيقاف + سجل الاستخدام.
   الباسورد المشترك بيتخزّن مشفّر على السيرفر، وله صلاحية، والأدمن يقدر يوقفه في أي وقت.
   مفيش أي لمس لبيانات الطالب أو اشتراكه.
   الرجوع: امسح سطر <script src="gate88-rescue.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__g88) return;
    window.__g88 = 1;

    function $(id) { return document.getElementById(id); }
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function devTok() { try { return localStorage.getItem('ttt_dev') || ''; } catch (e) { return ''; } }

    /* ================= ١) دخول الطالب بالباسورد المشترك ================= */
    var hooked = false;
    function hook() {
      if (hooked) return true;
      if (typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function') return false;
      var orig = sb.rpc.bind(sb);
      sb.rpc = function (fn, args) {
        var p = orig(fn, args);
        if (String(fn) !== 'acct_login' || !args || !args.pass) return p;
        return p.then(function (res) {
          var d = res && res.data;
          if (!d || d.r !== 'bad') return res;
          return orig('acct_login_rescue', { uname: args.uname, pass: args.pass, tok: args.tok || devTok() })
            .then(function (r2) {
              var d2 = r2 && r2.data;
              if (d2 && d2.r === 'ok') { showChange(args.uname, args.pass); return new Promise(function () {}); }
              return res;
            }, function () { return res; });
        });
      };
      hooked = true;
      return true;
    }

    /* شاشة تغيير الباسورد الإجبارية بعد الدخول بالباسورد المشترك */
    function showChange(uname, rescuePass) {
      var box = $('acctBox');
      if (!box) return;
      box.innerHTML = '';
      var h = el('p', '', 'دخلت بالباسورد المؤقت — اختار كلمة سر جديدة لحسابك');
      h.setAttribute('style', 'text-align:center;margin-bottom:6px;font-weight:700');
      box.appendChild(h);
      var i1 = el('input'); i1.type = 'password'; i1.id = 'g88N1'; i1.placeholder = 'كلمة السر الجديدة'; i1.autocomplete = 'new-password';
      var i2 = el('input'); i2.type = 'password'; i2.id = 'g88N2'; i2.placeholder = 'اكتبها تاني'; i2.autocomplete = 'new-password';
      i2.setAttribute('style', 'margin-top:8px');
      var err = el('div', 'err', ''); err.id = 'g88Err';
      var go = el('button', 'join go', 'احفظ وادخل'); go.type = 'button'; go.id = 'g88Go';
      box.appendChild(i1); box.appendChild(i2); box.appendChild(err); box.appendChild(go);

      go.onclick = function () {
        var a = (i1.value || '').trim(), b2 = (i2.value || '').trim();
        if (a.length < 6) { err.textContent = 'كلمة السر لازم ٦ حروف على الأقل'; return; }
        if (a !== b2) { err.textContent = 'كلمتين السر مش زي بعض'; return; }
        go.disabled = true; err.textContent = '';
        sb.rpc('acct_rescue_change', { p_uname: uname, p_pass: rescuePass, p_new: a }).then(function (r) {
          var d = r && r.data;
          if (d !== 'ok') { go.disabled = false; err.textContent = (d === 'no_rescue' ? 'الباسورد المؤقت انتهت صلاحيته، كلّم مصطفى' : 'مقدرتش أحفظ، جرّب تاني'); return; }
          sb.rpc('acct_login', { uname: uname, pass: a, tok: devTok() }).then(function (r2) {
            var d2 = r2 && r2.data;
            if (d2 && d2.r === 'ok') {
              try {
                localStorage.setItem('ttt_nick', d2.nick);
                localStorage.setItem('ttt_bound', d2.nick);
                localStorage.setItem('ttt_acct', d2.user);
                localStorage.setItem('ttt_epoch', String(d2.epoch || 0));
                localStorage.setItem('ttt_acct_done', '1');
              } catch (e) {}
              location.reload();
            } else { go.disabled = false; err.textContent = 'اتحفظت، بس الدخول محتاج محاولة تانية'; }
          });
        }, function () { go.disabled = false; err.textContent = 'مقدرتش أحفظ، جرّب تاني'; });
      };
    }

    /* ================= ٢) كارت الأدمن ================= */
    var CARD = 'g88RescueCard';
    function fmt(d) {
      try { return new Date(d).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(d || ''); }
    }
    function genPass() {
      var a = 'abcdefghjkmnpqrstuvwxyz23456789', b = new Uint8Array(10), s = '';
      try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 10; i++) b[i] = Math.floor(Math.random() * 256); }
      for (var j = 0; j < 10; j++) s += a.charAt(b[j] % a.length);
      return s;
    }

    function buildCard() {
      var c = el('div', 'card'); c.id = CARD;
      var t = el('h3', 'sec', '🔑 باسورد الاستعادة');
      var st = el('div', 'sub', 'بحمّل…'); st.id = 'g88State';
      var inp = el('input'); inp.id = 'g88Pass'; inp.type = 'text'; inp.placeholder = 'الباسورد المشترك (٦ حروف على الأقل)';
      inp.setAttribute('style', 'margin-top:8px');
      var days = el('input'); days.id = 'g88Days'; days.type = 'number'; days.value = '2'; days.placeholder = 'عدد الأيام';
      days.setAttribute('style', 'margin-top:8px');
      var row = el('div'); row.setAttribute('style', 'display:flex;gap:8px;margin-top:8px');
      var gen = el('button', 'join', 'توليد'); gen.type = 'button'; gen.id = 'g88Gen'; gen.setAttribute('style', 'flex:1;margin:0');
      var save = el('button', 'join go', 'حفظ'); save.type = 'button'; save.id = 'g88Save'; save.setAttribute('style', 'flex:1;margin:0');
      row.appendChild(gen); row.appendChild(save);
      var row2 = el('div'); row2.setAttribute('style', 'display:flex;gap:8px;margin-top:8px');
      var off = el('button', 'join', 'إيقاف فوري'); off.type = 'button'; off.id = 'g88Off'; off.setAttribute('style', 'flex:1;margin:0;background:rgba(239,68,68,.25)');
      var logb = el('button', 'join', 'السجل'); logb.type = 'button'; logb.id = 'g88LogBtn'; logb.setAttribute('style', 'flex:1;margin:0');
      row2.appendChild(off); row2.appendChild(logb);
      var msg = el('div', 'sub', ''); msg.id = 'g88Msg'; msg.setAttribute('style', 'margin-top:6px');
      var log = el('div', 'sub', ''); log.id = 'g88Log'; log.setAttribute('style', 'margin-top:6px;white-space:pre-wrap');
      c.appendChild(t); c.appendChild(st); c.appendChild(inp); c.appendChild(days); c.appendChild(row); c.appendChild(row2); c.appendChild(msg); c.appendChild(log);

      gen.onclick = function () { inp.value = genPass(); msg.textContent = 'اتولّد — دوس حفظ عشان يتفعّل'; };
      save.onclick = function () {
        var p = (inp.value || '').trim(), d = parseInt(days.value, 10) || 2;
        if (p.length < 6) { msg.textContent = 'الباسورد لازم ٦ حروف على الأقل'; return; }
        save.disabled = true; msg.textContent = 'بحفظ…';
        sb.rpc('admin_rescue_set', { p_pass: p, p_days: d }).then(function (r) {
          save.disabled = false;
          var v = r && r.data;
          if (v === 'ok') { msg.textContent = 'اتحفظ ✅ الباسورد: ' + p + ' — ابعتّه للطالب'; refresh(); }
          else if (v === 'denied') { msg.textContent = 'مرفوض: لازم تكون داخل بحساب الأدمن'; }
          else { msg.textContent = 'مقدرتش أحفظ (' + (v || 'خطأ') + ')'; }
        }, function () { save.disabled = false; msg.textContent = 'مقدرتش أحفظ'; });
      };
      off.onclick = function () {
        msg.textContent = 'بوقف…';
        sb.rpc('admin_rescue_off', {}).then(function (r) {
          var v = r && r.data;
          msg.textContent = (v === 'ok') ? 'اتوقف ✅' : (v === 'denied' ? 'مرفوض: لازم حساب أدمن' : 'مقدرتش أوقفه');
          refresh();
        }, function () { msg.textContent = 'مقدرتش أوقفه'; });
      };
      logb.onclick = function () {
        sb.rpc('admin_rescue_log', { p_limit: 20 }).then(function (r) {
          var v = r && r.data;
          if (!v || v.r !== 'ok') { log.textContent = 'مقدرتش أجيب السجل'; return; }
          var u = v.uses || [];
          if (!u.length) { log.textContent = 'محدش استخدمه لسه'; return; }
          log.textContent = u.map(function (x) { return '• ' + (x.nick || '') + ' (' + (x.user || '') + ') — ' + fmt(x.at); }).join('\n');
        }, function () { log.textContent = 'مقدرتش أجيب السجل'; });
      };
      return c;
    }

    function refresh() {
      if (typeof sb === 'undefined' || !sb) return;
      sb.rpc('admin_rescue_info', {}).then(function (r) {
        var v = r && r.data, s = $('g88State');
        if (!s) return;
        if (!v || v.r !== 'ok') { s.textContent = 'محتاج دخول أدمن عشان تشوف الحالة'; return; }
        if (v.r === 'denied') { s.textContent = 'محتاج دخول أدمن'; return; }
        if (!v.set) { s.textContent = 'مفيش باسورد استعادة متظبط'; return; }
        if (!v.active) { s.textContent = 'متوقف — مفيش حد يقدر يستخدمه'; return; }
        s.textContent = 'فعّال لحد ' + fmt(v.expires_at);
      }, function () {});
    }

    var injected = false;
    function inject() {
      var adm = $('adminScreen');
      if (!adm || adm.classList.contains('hidden')) return;
      var ex = $(CARD);
      if (ex) { injected = true; return; }
      var c = buildCard();
      adm.appendChild(c);
      injected = true;
      refresh();
    }

    try {
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#xMAdmin') || (t.getAttribute && t.getAttribute('aria-label') === 'الأدمن')) {
          [300, 900, 1800, 3000].forEach(function (d) { setTimeout(inject, d); });
        }
      }, true);
    } catch (e) {}

    var tries = 0;
    var iv = setInterval(function () {
      hook();
      inject();
      tries++;
      if (tries > 40) clearInterval(iv);
    }, 500);
    setTimeout(function () { try { hook(); inject(); } catch (e) {} }, 1200);
  } catch (e) {}
})();
