/* gate58-forgot-pass.js — «نسيت كلمة السر» (نسخة تجربة، مش منشورة)
   فكرة: الطالب بيدوس «نسيت كلمة السر» في شاشة الدخول، بيكتب اسمه/اليوزر، والطلب بيتسجل
   في جدول pass_requests. الأدمن بيشوف الطلبات في كارت جوه لوحة الأدمن، وبيطلع باسورد
   مؤقت من نفس الزرار الموجود أصلًا (admin_acct_reset) — مفيش إشعار ولا إيميل تلقائي.
   ملف جديد مستقل، مفيش أي تعديل على الملفات الأساسية.
   • محتاج جدول pass_requests — شوف pass_requests.sql (مش هيتنفذ غير بعد موافقة).
   • وضع التجربة: window.__FP_DEMO = 1 → الطلبات بتتخزن في localStorage بدل الداتابيز.
   للرجوع: امسح سطر <script src="gate58-forgot-pass.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__fp) return;
  window.__fp = 1;

  var DEMO = !!window.__FP_DEMO;
  var LSKEY = 'ttt_fp_demo';
  var busy = false;

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); }); }
  function nowIso() { return new Date().toISOString(); }
  function fmt(t) {
    var d = new Date(t);
    if (isNaN(d.getTime())) return '';
    function p(n) { return ('0' + n).slice(-2); }
    return arNum(p(d.getDate()) + '/' + p(d.getMonth() + 1)) + ' · ' + arNum(p(d.getHours()) + ':' + p(d.getMinutes()));
  }

  /* ===== التخزين: ديمو (localStorage) أو الداتابيز ===== */
  function demoAll() {
    try { return JSON.parse(localStorage.getItem(LSKEY) || '[]'); } catch (e) { return []; }
  }
  function demoSave(a) { try { localStorage.setItem(LSKEY, JSON.stringify(a)); } catch (e) {} }

  function devName() {
    try { return String(window.nick || localStorage.getItem('ttt_nick') || '').trim(); } catch (e) { return ''; }
  }

  function send(who) {
    var dev = devName();
    if (DEMO) {
      var a = demoAll();
      if (a.some(function (r) { return r.who === who && !r.done; })) return Promise.resolve('dup');
      a.unshift({ who: who, device: dev, at: nowIso(), done: false });
      demoSave(a);
      return Promise.resolve('ok');
    }
    return Promise.resolve(sb.from('pass_requests').insert({ who: who, device: dev, done: false })).then(function (r) {
      if (!r || !r.error) return 'ok';
      /* لو عمود device لسه مش موجود، ابعت الطلب من غيره بدل ما يفشل */
      return Promise.resolve(sb.from('pass_requests').insert({ who: who, done: false })).then(function (r2) {
        if (r2 && r2.error) throw new Error(r2.error.message || 'err');
        return 'ok';
      });
    });
  }

  function list() {
    if (DEMO) return Promise.resolve(demoAll().filter(function (r) { return !r.done; }));
    return Promise.resolve(sb.from('pass_requests').select('id,who,device,created_at').eq('done', false)
      .order('created_at', { ascending: false }).limit(50)).then(function (r) {
      if (r && r.error) throw new Error(r.error.message || 'err');
      return (r && r.data) || [];
    });
  }

  function done(row) {
    if (DEMO) {
      var a = demoAll();
      a.forEach(function (r) { if (r.who === row.who && !r.done) r.done = true; });
      demoSave(a);
      return Promise.resolve();
    }
    return Promise.resolve(sb.from('pass_requests').update({ done: true }).eq('id', row.id)).then(function () {});
  }

  /* ===== الشكل ===== */
  function css() {
    if ($('fpCss')) return;
    var s = mk('style'); s.id = 'fpCss';
    s.textContent = [
      '#fpLink{display:block;text-align:center;margin:10px 0 2px;font-size:.85rem;color:#c4b5fd;',
      'text-decoration:underline;cursor:pointer;background:none;border:0;font-family:inherit;width:100%;padding:4px}',
      '#fpOv{position:fixed;inset:0;z-index:99997;background:rgba(8,4,30,.72);display:flex;align-items:center;',
      'justify-content:center;padding:16px;direction:rtl}',
      '#fpOv .bx{background:#2a1f6b;border:1px solid rgba(196,181,253,.3);border-radius:20px;padding:18px 16px;',
      'width:100%;max-width:380px;color:#f5f3ff;font-family:inherit}',
      '#fpOv h3{margin:0 0 6px;font-size:1.05rem;color:#fde68a;text-align:center}',
      '#fpOv p{margin:0 0 12px;font-size:.82rem;color:#c4b5fd;text-align:center;line-height:1.7}',
      '#fpOv label{display:block;font-size:.78rem;color:#fde68a;margin:0 2px 4px;font-weight:800}',
      '#fpOv input{width:100%;padding:11px 12px;border-radius:12px;border:1px solid rgba(196,181,253,.4);',
      'background:#1e1b4b;color:#fff;font-size:.95rem;text-align:right;font-family:inherit}',
      '#fpOv .go{width:100%;margin:12px 0 0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.98rem;font-weight:800;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;cursor:pointer}',
      '#fpOv .x{width:100%;margin:8px 0 0;padding:10px;border:0;border-radius:12px;background:rgba(148,163,184,.25);',
      'color:#f1f5f9;font-family:inherit;font-size:.88rem;font-weight:800;cursor:pointer}',
      '#fpMsg{min-height:18px;margin-top:8px;font-size:.84rem;text-align:center;color:#a7f3d0}',
      '#fpMsg.err{color:#fca5a5}',
      '#fpCard .fpIt{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);border-radius:14px;',
      'padding:10px 12px;margin-bottom:8px}',
      '#fpCard .fpIt .nm{font-weight:800;color:#fff;font-size:.95rem}',
      '#fpCard .fpIt .dt{font-size:.76rem;color:#c4b5fd;margin:2px 0 8px}',
      '#fpCard .fpIt .ops{display:flex;gap:6px}',
      '#fpCard .fpIt .ops button{flex:1;margin:0;padding:8px;border:0;border-radius:10px;font-family:inherit;',
      'font-size:.8rem;font-weight:800;cursor:pointer}',
      '#fpCard .ops .r{background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff}',
      '#fpCard .ops .d{background:rgba(148,163,184,.28);color:#f1f5f9}',
      '#fpCard .tmp{margin-top:8px;font-size:.84rem;color:#fde68a;word-break:break-all}',
      '#fpCard .tmp b{display:inline-block;margin:0 4px;color:#fff;font-family:ui-monospace,monospace;font-size:1rem}',
      '#fpCard .empty{color:#c4b5fd;font-size:.86rem;padding:6px 2px}',
      '#fpCard .mt{font-size:.78rem;color:#a7f3d0;margin:0 0 8px}',
      '#fpCard .mt.bad{color:#fca5a5}',
      '#fpCard .pk{width:100%;margin:0 0 8px;padding:9px 10px;border-radius:11px;border:1px solid rgba(196,181,253,.4);',
      'background:#1e1b4b;color:#fff;font-family:inherit;font-size:.82rem;text-align:right}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ===== شاشة الطالب ===== */
  function sheet() {
    if ($('fpOv')) { $('fpOv').style.display = ''; return; }
    var ov = mk('div'); ov.id = 'fpOv';
    var bx = mk('div', 'bx');
    bx.appendChild(mk('h3', null, 'نسيت كلمة السر'));
    bx.appendChild(mk('p', null, 'اكتب اسمك أو اليوزر، والطلب هيوصل للأدمن وهو يبعتلك باسورد مؤقت.'));
    var lab = mk('label', null, 'اسمك أو اليوزر'); lab.setAttribute('for', 'fpName');
    bx.appendChild(lab);
    var inp = mk('input'); inp.id = 'fpName'; inp.maxLength = 40; inp.placeholder = 'مثال: ahmed_1';
    bx.appendChild(inp);
    var go = mk('button', 'go', 'ابعت الطلب'); go.type = 'button';
    var x = mk('button', 'x', 'رجوع'); x.type = 'button';
    var msg = mk('div'); msg.id = 'fpMsg';
    bx.appendChild(go); bx.appendChild(x); bx.appendChild(msg);
    ov.appendChild(bx);
    document.body.appendChild(ov);
    x.onclick = function () { ov.style.display = 'none'; };
    ov.onclick = function (e) { if (e.target === ov) ov.style.display = 'none'; };
    go.onclick = function () {
      var who = (inp.value || '').trim();
      msg.className = '';
      if (!who) { msg.className = 'err'; msg.textContent = 'اكتب اسمك أو اليوزر الأول'; return; }
      if (busy) return;
      busy = true; go.disabled = true; go.textContent = 'بيبعت...';
      send(who).then(function (r) {
        if (r === 'dup') { msg.textContent = 'الطلب ده متسجل قبل كده، الأدمن هيشوفه.'; return; }
        msg.textContent = 'تم ✅ الطلب وصل، استنى الأدمن يبعتلك الباسورد المؤقت.';
        inp.value = '';
      }, function () {
        msg.className = 'err';
        msg.textContent = 'مش قادر أبعت الطلب دلوقتي، جرّب تاني بعد شوية.';
      }).then(function () { busy = false; go.disabled = false; go.textContent = 'ابعت الطلب'; });
    };
    if (DEMO && /[?&]fp=1/.test(location.search)) { inp.value = 'ahmed_1'; }
  }

  function mountLink() {
    if ($('fpLink')) return;
    var go = $('acGo');
    if (!go || !go.parentNode) return;
    /* في شاشة الدخول بس: لو الحقول بتاعة الدخول ظاهرة */
    if (!$('acUser')) return;
    var b = mk('button', null, 'نسيت كلمة السر؟');
    b.id = 'fpLink'; b.type = 'button';
    b.onclick = sheet;
    go.parentNode.insertBefore(b, go.nextSibling);
  }

  /* ===== مطابقة الطلب بالحساب الحقيقي ===== */
  var accts = null, acctsAt = 0, acctsBusy = false;

  function loadAccts() {
    if (accts && Date.now() - acctsAt < 60000) return Promise.resolve(accts);
    if (acctsBusy) return Promise.resolve(accts || []);
    if (typeof sb === 'undefined' || !sb) return Promise.resolve([]);
    acctsBusy = true;
    return Promise.resolve(sb.rpc('admin_acct_list', {})).then(function (r) {
      var d = r && r.data;
      accts = (Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : [])) || [];
      acctsAt = Date.now();
      return accts;
    }, function () { return accts || []; }).then(function (a) { acctsBusy = false; return a; });
  }

  function findAcct(who) {
    var t = String(who || '').trim().toLowerCase();
    if (!t || !accts) return null;
    var i, a;
    for (i = 0; i < accts.length; i++) {           /* اليوزر الأول (أدق حاجة) */
      a = accts[i];
      if (String(a.user || '').trim().toLowerCase() === t) return a;
    }
    for (i = 0; i < accts.length; i++) {           /* بعد كده الاسم الظاهر */
      a = accts[i];
      if (String(a.nick || '').trim().toLowerCase() === t) return a;
    }
    return null;
  }

  /* ===== كارت الأدمن ===== */
  var rows = [], lastLoad = 0, loading = false;

  var SEL = 'display:block!important;width:100%!important;box-sizing:border-box!important;padding:9px 10px!important;' +
    'border-radius:11px!important;border:1px solid rgba(196,181,253,.4)!important;background:#1e1b4b!important;' +
    'color:#fff!important;font-size:.86rem!important;text-align:right!important;margin:0!important;height:auto!important';

  function paintCard() {
    var card = $('fpCard'); if (!card) return;
    var box = $('fpList'); if (!box) return;
    box.textContent = '';
    if (!rows.length) { box.appendChild(mk('div', 'empty', 'مفيش طلبات استرجاع دلوقتي.')); return; }
    rows.forEach(function (r) {
      var it = mk('div', 'fpIt');
      it.appendChild(mk('div', 'nm', String(r.who || '')));
      var dev = String(r.device || '').trim();
      it.appendChild(mk('div', 'dt', 'الجهاز: ' + (dev || 'مش معروف') + ' · ' + fmt(r.created_at || r.at)));
      var m = findAcct(dev) || findAcct(r.who);       /* الجهاز الأول، وبعده الاسم المكتوب */
      var info = mk('div', 'mt');
      function showInfo(a) {
        if (a) { info.className = 'mt'; info.textContent = 'الحساب: ' + (a.nick || '') + (a.user ? ' · @' + a.user : ''); }
        else { info.className = 'mt bad'; info.textContent = 'الحساب مش متطابق — اكتب حرفين من الاسم أو اليوزر واختار.'; }
      }
      showInfo(m);
      it.appendChild(info);

      /* بحث سريع لو الاسم مش متطابق */
      var pick = null;
      if (!m && accts && accts.length) {
        var q = mk('input', 'fq'); q.type = 'search'; q.placeholder = 'دوّر: اكتب حرفين من الاسم أو اليوزر';
        q.style.cssText = SEL;
        pick = mk('select', 'pk'); pick.style.cssText = SEL; pick.style.marginTop = '6px';
        var fill = function () {
          var t = String(q.value || '').trim().toLowerCase();
          pick.textContent = '';
          var o0 = mk('option', null, t.length >= 2 ? 'اختار من النتايج' : 'اختار الحساب الصح'); o0.value = '';
          pick.appendChild(o0);
          var n = 0;
          accts.slice().sort(function (a, b) { return String(a.nick || '').localeCompare(String(b.nick || ''), 'ar'); })
            .forEach(function (a) {
              var label = (a.nick || '') + (a.user ? ' · @' + a.user : '');
              if (t.length >= 2 && label.toLowerCase().indexOf(t) < 0) return;
              var o = mk('option', null, label); o.value = String(a.user || a.nick || '');
              pick.appendChild(o); n++;
            });
          if (t.length >= 2 && n === 0) { var oe = mk('option', null, 'مفيش نتايج'); oe.value = ''; pick.appendChild(oe); }
        };
        fill();
        q.oninput = function () { fill(); };
        it.appendChild(q); it.appendChild(pick);
        pick.onchange = function () {
          var v = pick.value; m = null;
          if (v) { for (var i = 0; i < accts.length; i++) { if (String(accts[i].user || accts[i].nick || '') === v) { m = accts[i]; break; } } }
          showInfo(m);
          rb.disabled = !m; rb.style.opacity = m ? '1' : '.5'; rb.style.cursor = m ? 'pointer' : 'not-allowed';
        };
      }

      var ops = mk('div', 'ops');
      ops.style.cssText = 'display:flex!important;gap:8px!important;margin-top:8px!important';
      var rb = mk('button', 'r', 'باسورد مؤقت جديد'); rb.type = 'button';
      var db = mk('button', 'd', 'تم'); db.type = 'button';
      rb.style.cssText = 'flex:1 1 0!important;width:auto!important;margin:0!important;padding:9px!important;border:0!important;' +
        'border-radius:11px!important;background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;' +
        'font-family:inherit!important;font-size:.8rem!important;font-weight:800!important;cursor:pointer!important';
      db.style.cssText = 'flex:0 0 auto!important;width:auto!important;margin:0!important;padding:9px 16px!important;border:0!important;' +
        'border-radius:11px!important;background:rgba(148,163,184,.28)!important;color:#f1f5f9!important;' +
        'font-family:inherit!important;font-size:.8rem!important;font-weight:800!important;cursor:pointer!important';
      if (!m) { rb.disabled = true; rb.style.opacity = '.5'; rb.style.cursor = 'not-allowed'; }
      ops.appendChild(rb); ops.appendChild(db);
      it.appendChild(ops);
      var tmp = mk('div', 'tmp'); it.appendChild(tmp);
      rb.onclick = function () {
        if (!m || typeof sb === 'undefined' || !sb) return;
        rb.disabled = true; rb.textContent = 'بيتعمل...';
        tmp.className = 'tmp';
        Promise.resolve(sb.rpc('admin_acct_reset', { n: m.nick })).then(function (res) {
          var d = res && res.data;
          if (typeof d === 'string' && d.indexOf('ok:') === 0) {
            tmp.textContent = 'الباسورد المؤقت (بيظهر مرة واحدة): ' + d.slice(3);
            done(r).then(refresh);
          } else if (typeof d === 'string' && d) {
            tmp.textContent = 'ما اتعملش: ' + d;
          } else {
            tmp.textContent = 'ما اتعملش — جرّب تحديث الكارت وجرّب تاني.';
          }
        }, function () { tmp.textContent = 'حصلت مشكلة في الاتصال، جرّب تاني.'; })
        .then(function () { rb.disabled = false; rb.textContent = 'باسورد مؤقت جديد'; });
      };
      db.onclick = function () { db.disabled = true; done(r).then(refresh); };
      box.appendChild(it);
    });
  }

  function refresh() {
    if (loading) return;
    loading = true; lastLoad = Date.now();
    Promise.all([list(), loadAccts()]).then(function (res) {
      rows = res[0] || [];
      paintCard();
    }, function () {}).then(function () { loading = false; });
  }

  function card() {
    var scr = $('adminScreen');
    if (!scr || scr.classList.contains('hidden')) return;
    if (!$('fpCard')) {
      var c = mk('div', 'card'); c.id = 'fpCard'; c.setAttribute('data-grp', 'acc');
      c.appendChild(mk('h3', 'sec', '🔑 طلبات استرجاع كلمة السر'));
      var box = mk('div'); box.id = 'fpList'; c.appendChild(box);
      var rf = mk('button', null, 'تحديث'); rf.type = 'button';
      rf.onclick = refresh; c.appendChild(rf);
      var acc = $('accCard');
      if (acc && acc.parentNode) acc.parentNode.insertBefore(c, acc); else scr.appendChild(c);
      refresh();
    } else {
      if (Date.now() - lastLoad > 15000) refresh();
    }
    /* لوحة الحسابات بتفتح ملف حساب، الكارت يختفي عشان ميتلخبطش مع الملف */
    var prof = $('accProf');
    var inProfile = !!(prof && prof.style.display !== 'none' && (prof.textContent || '').trim() !== '');
    $('fpCard').style.display = inProfile ? 'none' : '';
  }

  function tick() {
    try {
      css();
      mountLink();
      card();
      if (DEMO && /[?&]fp=1/.test(location.search) && !$('fpOv') && $('acGo')) sheet();
    } catch (e) {}
  }
  setInterval(tick, 1000);
  tick();
  window.__fpApi = { send: send, list: list, done: done, demo: DEMO };
})();
