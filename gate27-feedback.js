/* gate27-feedback.js — صندوق آراء جوه تاب «المساعدة».
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود. بيقرأ ويكتب في نفس جدول app_feedback
   اللي قسم «التعليقات» بيقرأ منه (مفيش نسخة تانية من البيانات).
   الشكل: مربع «الآراء» بسكرول جوه المربع نفسه (الأحدث فوق)، وتحتيه خانة كتابة + زر إرسال.
   الأدمن بس (إيميل mostfayasserali@gmail.com) بيظهرله زر حذف على كل رأي.
   الرجوع: امسح سطر <script src="gate27-feedback.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate27) return;
    window.__gate27 = 1;

    var TABLE = 'app_feedback';
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var LIMIT = 60;

    function $(id) { return document.getElementById(id); }
    function client() {
      try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {}
      return window.sb || null;
    }
    function nick() { try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; } }
    function dev() { try { return localStorage.getItem('ttt_dev') || ''; } catch (e) { return ''; } }
    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
    function arDate(t) {
      try { return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    var isAdmin = false, rows = [], loading = false, busy = false, host = null;

    function css() {
      if ($('g27Style')) return;
      var s = document.createElement('style');
      s.id = 'g27Style';
      s.textContent = [
        '#g27Card{margin-top:2px}',
        '#helpScreen{display:flex;flex-direction:column;gap:10px;padding-bottom:84px!important}',
        '#helpScreen>.card:first-child{padding:12px 14px!important;margin-bottom:0!important}',
        '#helpScreen>.card:first-child h3{margin:0 0 8px!important;font-size:1rem!important}',
        '#helpScreen .g26row{padding:8px 10px!important;margin-bottom:7px!important;border-radius:13px!important}',
        '#helpScreen .g26row:last-child{margin-bottom:0!important}',
        '#helpScreen .g26lab{font-size:.68rem!important}',
        '#helpScreen .g26val{font-size:.9rem!important}',
        '#helpScreen a.g26btn{min-width:82px!important;padding:8px 12px!important;font-size:.85rem!important;border-radius:12px!important}',
        '#g27Card{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;margin-bottom:0!important;padding:14px!important}',
        '#g27Card h3{margin:0 0 8px!important;font-size:1rem!important}',

        '#g27Wrap{position:relative;display:flex;flex-direction:column;min-height:0;flex:1 1 auto}',
        '#g27Wrap:after{content:"";position:absolute;left:0;right:0;bottom:0;height:26px;pointer-events:none;' +
          'border-radius:0 0 16px 16px;background:linear-gradient(to top,rgba(15,12,60,.92),rgba(15,12,60,0))}',
        '#g27List{flex:1 1 auto;min-height:130px;max-height:195px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;' +
          'border:1px solid rgba(196,181,253,.22);border-radius:16px;background:rgba(15,12,60,.35);padding:8px;display:flex;flex-direction:column;gap:8px}',
        '#g27List .g27it{background:rgba(255,255,255,.07);border:1px solid rgba(196,181,253,.18);border-radius:14px;padding:9px 11px;position:relative}',
        '#g27List .g27tx{font-size:.95rem;line-height:1.7;white-space:pre-wrap;word-break:break-word;padding-left:2px}',
        '#g27List .g27mt{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;font-size:.75rem;color:#c4b5fd}',
        '#g27List .g27nm{font-weight:700;color:#fde68a}',
        '#g27Del{background:rgba(244,63,94,.16)!important;color:#fda4af!important;border:1px solid rgba(244,63,94,.45)!important;' +
          'border-radius:10px!important;padding:3px 9px!important;font-size:.72rem!important;margin:0!important;width:auto!important;box-shadow:none!important}',
        '#g27Empty{color:#c4b5fd;font-size:.9rem;text-align:center;padding:14px 6px}',
        '#g27List .g27cf{display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap}',
        '#g27List .g27cf .g27q{font-size:.76rem;color:#fecdd3;flex:1 1 100%}',
        '#g27List .g27cf button{margin:0!important;width:auto!important;border-radius:10px!important;padding:5px 12px!important;font-size:.74rem!important;box-shadow:none!important}',
        '#g27List .g27cf .g27yes{background:linear-gradient(135deg,#f43f5e,#be123c)!important;color:#fff!important;border:0!important}',
        '#g27List .g27cf .g27no{background:rgba(255,255,255,.12)!important;color:#e2e8f0!important;border:1px solid rgba(255,255,255,.2)!important}',
        'html.xl #g27List .g27cf .g27q{color:#9f1239!important}',
        'html.xl #g27List .g27cf .g27no{background:#ede9fe!important;color:#4c1d95!important;border-color:#c4b5fd!important}',
        '#g27Ta{width:100%;min-height:62px;margin-top:10px;resize:vertical;border-radius:14px;padding:12px;font-size:.95rem;font-family:inherit;direction:rtl;text-align:right;' +
          'background:rgba(15,12,60,.55);border:1px solid rgba(196,181,253,.22);color:#f5f3ff}',
        '#g27Send{margin-top:8px;background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;color:#fff!important;border:0;' +
          'border-radius:14px!important;padding:13px!important;font-weight:800;width:100%}',
        '#g27Send:disabled{opacity:.6}',
        '#g27Msg{font-size:.85rem;color:#86efac;min-height:18px;margin-top:6px;text-align:center}',
        'html.xl #g27List{background:#f5f3ff!important;border-color:#ddd6fe!important}',
        'html.xl #g27Wrap:after{background:linear-gradient(to top,#f5f3ff,rgba(245,243,255,0))!important}',
        'html.xl #g27List .g27it{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl #g27List .g27tx{color:#1e1b4b!important}',
        'html.xl #g27List .g27mt{color:#5b21b6!important}',
        'html.xl #g27Ta{background:#fff!important;border-color:#ddd6fe!important;color:#1e1b4b!important}'
      ].join('');
      document.head.appendChild(s);
    }


    function fit() {
      try {
        var card = $('g27Card'), list = $('g27List'), nav = $('bottomNav');
        if (!card || !list) return;
        var navH = nav ? nav.getBoundingClientRect().height : 70;
        var cardTop = card.getBoundingClientRect().top;
        var listH = list.getBoundingClientRect().height;
        var cardH = card.getBoundingClientRect().height;
        var nonList = Math.max(0, cardH - listH);
        var maxH = Math.round(window.innerHeight - navH - 10 - cardTop - nonList);
        if (maxH < 130) maxH = 130;
        list.style.maxHeight = maxH + 'px';
      } catch (e) {}
    }

    function mount() {
      var hs = $('helpScreen');
      if (!hs || $('g27Card')) return;
      host = hs;
      var card = document.createElement('div');
      card.className = 'card';
      card.id = 'g27Card';
      card.innerHTML =
        '<h3 class="sec" style="text-align:center">الآراء</h3>' +
        '<div id="g27Wrap"><div id="g27List"><div id="g27Empty">بحمّل الآراء...</div></div></div>' +
        '<textarea id="g27Ta" placeholder="اكتب رأيك في التطبيق..."></textarea>' +
        '<button id="g27Send" type="button">إرسال</button>' +
        '<div id="g27Msg"></div>';
      hs.appendChild(card);

      $('g27Send').onclick = submit;
      try { window.addEventListener('resize', function () { setTimeout(fit, 120); }); window.addEventListener('orientationchange', function () { setTimeout(fit, 250); }); } catch (e) {}
      $('g27Ta').addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }
      });
      load();
      setTimeout(fit, 60);
    }

    function item(r) {
      var d = document.createElement('div');
      d.className = 'g27it';
      d.setAttribute('data-id', r.id || '');
      var tx = document.createElement('div');
      tx.className = 'g27tx';
      tx.textContent = r.body || '';
      d.appendChild(tx);
      var mt = document.createElement('div');
      mt.className = 'g27mt';
      var left = document.createElement('span');
      left.className = 'g27nm';
      left.textContent = (r.nickname || '').trim();
      mt.appendChild(left);
      var right = document.createElement('span');
      right.textContent = arDate(r.created_at);
      mt.appendChild(right);
      d.appendChild(mt);
      if (isAdmin) {
        var b = document.createElement('button');
        b.type = 'button';
        b.id = 'g27Del';
        b.textContent = 'حذف';
        b.onclick = function () { askDelete(r.id, d, b); };
        d.appendChild(b);
      }
      return d;
    }

    function render() {
      var list = $('g27List');
      if (!list) return;
      list.textContent = '';
      if (!rows.length) {
        var e = document.createElement('div');
        e.id = 'g27Empty';
        e.textContent = 'مفيش آراء لسه. كن أول واحد يكتب.';
        list.appendChild(e);
        return;
      }
      rows.forEach(function (r) { list.appendChild(item(r)); });
      list.scrollTop = 0;
      fit();
    }

    function load() {
      var c = client();
      if (!c || loading) return;
      loading = true;
      Promise.resolve(c.from(TABLE).select('id,nickname,body,created_at').order('created_at', { ascending: false }).limit(LIMIT))
        .then(function (r) {
          loading = false;
          if (r && r.error) return;
          rows = (r && r.data) || [];
          render();
        }, function () { loading = false; });
    }

    function submit() {
      var ta = $('g27Ta'), msg = $('g27Msg');
      if (!ta || busy) return;
      var body = String(ta.value || '').trim();
      if (!body) { if (msg) { msg.style.color = '#fca5a5'; msg.textContent = 'اكتب رأيك الأول.'; } return; }
      var c = client();
      if (!c) return;
      busy = true;
      var btn = $('g27Send');
      if (btn) btn.disabled = true;
      var payload = { body: body.slice(0, 2000) };
      var n = nick(); if (n) payload.nickname = n;
      var dv = dev(); if (dv) payload.dev = dv;
      Promise.resolve(c.from(TABLE).insert(payload).select('id,nickname,body,created_at')).then(function (r) {
        busy = false;
        if (btn) btn.disabled = false;
        if (r && r.error) {
          if (msg) { msg.style.color = '#fca5a5'; msg.textContent = 'مقدرتش أبعت، جرّب تاني.'; }
          return;
        }
        var row = (r && r.data && r.data[0]) || { id: '', nickname: payload.nickname || '', body: payload.body, created_at: new Date().toISOString() };
        rows.unshift(row);
        render();
        ta.value = '';
        if (msg) { msg.style.color = '#86efac'; msg.textContent = 'شكرًا، رأيك وصل'; }
        setTimeout(function () { if (msg && msg.textContent === 'شكرًا، رأيك وصل') msg.textContent = ''; }, 4000);
      }, function () {
        busy = false;
        if (btn) btn.disabled = false;
        if (msg) { msg.style.color = '#fca5a5'; msg.textContent = 'مقدرتش أبعت، جرّب تاني.'; }
      });
    }


    function askDelete(id, el, btn) {
      if (!id || !isAdmin || !el) return;
      if (el.querySelector('.g27cf')) return;
      var cf = document.createElement('div');
      cf.className = 'g27cf';
      var q = document.createElement('span');
      q.className = 'g27q';
      q.textContent = 'متأكد إنك عايز تحذف الرأي؟';
      var yes = document.createElement('button');
      yes.type = 'button'; yes.className = 'g27yes'; yes.textContent = 'حذف';
      var no = document.createElement('button');
      no.type = 'button'; no.className = 'g27no'; no.textContent = 'إلغاء';
      no.onclick = function () {
        if (cf.parentNode) cf.parentNode.removeChild(cf);
        if (btn) btn.style.display = '';
      };
      yes.onclick = function () {
        yes.disabled = true;
        del(id, el);
      };
      cf.appendChild(q); cf.appendChild(yes); cf.appendChild(no);
      if (btn) btn.style.display = 'none';
      el.appendChild(cf);
    }

    function del(id, el) {
      if (!id || !isAdmin) return;
      var c = client();
      if (!c) return;
      Promise.resolve(c.from(TABLE).delete().eq('id', id)).then(function (r) {
        if (r && r.error) return;
        rows = rows.filter(function (x) { return x.id !== id; });
        if (el && el.parentNode) el.parentNode.removeChild(el);
        if (!rows.length) render();
      }, function () {});
    }

    function watchAdmin() {
      var c = client();
      if (!c || !c.auth) return;
      try {
        Promise.resolve(c.auth.getSession()).then(function (r) {
          var u = r && r.data && r.data.session && r.data.session.user;
          var v = !!(u && u.email === ADMIN_EMAIL);
          if (v !== isAdmin) { isAdmin = v; if (rows.length) render(); }
        }, function () {});
        if (c.auth.onAuthStateChange) c.auth.onAuthStateChange(function (_e, s) {
          var v = !!(s && s.user && s.user.email === ADMIN_EMAIL);
          if (v !== isAdmin) { isAdmin = v; if (rows.length) render(); }
        });
      } catch (e) {}
    }

    function tick() {
      try { css(); mount(); } catch (e) {}
    }
    watchAdmin();
    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
