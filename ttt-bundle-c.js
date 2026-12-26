/* ttt-bundle-c.js — مجمّع ١٧ ديسمبر ٢٠٢٦ من ٤٥ ملف (more-auth.js لحد gate44-code-location.js) بنفس ترتيب التحميل الأصلي.
   لصق بترتيب بس، مفيش أي تغيير في منطق الكود. الرجوع: شيل سطر ttt-bundle-c.js من index.html ورجّع سطور الملفات الأصلية. */
/* more-auth.js — زرار «تسجيل خروج» / «تسجيل دخول» في قائمة المزيد.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="more-auth.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__moreAuth) return; window.__moreAuth = 1;
  var LS = window.localStorage;
  var KEYS = ['ttt_nick', 'ttt_bound', 'ttt_tracked', 'ttt_acct', 'ttt_epoch'];

  function loggedIn() { return !!(LS.getItem('ttt_acct') || LS.getItem('ttt_nick')); }
  function closeMenu() { var p = document.getElementById('xMP'); if (p) p.classList.remove('on'); }
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var IC_OUT = '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>';
  var IC_IN = '<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>';

  function logout() {
    if (!confirm('تطلع من حسابك؟ هتحتاج تكتب الباسورد تاني لما تدخل.')) return;
    for (var i = 0; i < KEYS.length; i++) { try { LS.removeItem(KEYS[i]); } catch (e) {} }
    try { if (typeof sb !== 'undefined' && sb && sb.auth) sb.auth.signOut(); } catch (e) {}
    try { window.sessionStorage.clear(); } catch (e) {}
    location.reload();
  }

  function login() {
    closeMenu();
    ['campScreen', 'quizScreen', 'honorScreen', 'filesScreen', 'emptyScreen', 'adminScreen', 'loginScreen'].forEach(function (id) {
      var e = document.getElementById(id); if (e) e.classList.add('hidden');
    });
    var n = document.getElementById('nameScreen');
    if (n) n.classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  function add() {
    var list = document.getElementById('xML');
    if (!list || list.querySelector('#pvAuthBtn')) return;
    var li = loggedIn();
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'pvAuthBtn';
    b.innerHTML = svg(li ? IC_OUT : IC_IN);
    var s = document.createElement('span');
    s.textContent = li ? 'تسجيل خروج' : 'تسجيل دخول';
    b.appendChild(s);
    b.onclick = li ? logout : login;
    list.appendChild(b);
  }

  function watch() {
    var list = document.getElementById('xML');
    if (!list) { setTimeout(watch, 600); return; }
    try { new MutationObserver(add).observe(list, { childList: true }); } catch (e) {}
    add();
    setInterval(add, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
;
/* lock-gate.js — أقفال الاشتراك على أقسام التطبيق (ملف جديد تماماً، مفيش تعديل في أي ملف قديم)
   السلوك: الطالب بيدخل التطبيق ويتنقل عادي، بس أيقونات/أقسام المحتوى عليها علامة 🔒،
   وأول ما يدوس على أي حاجة مقفولة تطلعله شيت «اشترك الآن» + مكان إدخال الرمز.
   بعد تفعيل رمز صح من الداتابيز → الأقفال تتشال لمدة الاشتراك (15 يوم افتراضي).
   الرجوع: امسح سطر <script src="lock-gate.js..."> من index.html — التطبيق يرجع زي ما كان.
   الأمان: الحالة والتفعيل والمدة كلها من الداتابيز (lock_status / lock_activate)،
   ومفيش أي كتابة في الداتابيز من الواجهة غير التفعيل. لو الدوال مش موجودة أو الشبكة وقعت → الملف بيسكت خالص. */
(function(){
try{
  if(window.__tttLock) return; window.__tttLock = 1;
  var LS = window.localStorage;
  var MOCK = window.__LOCK_MOCK || null;              // للنسخة التجريبية بس
  var TEST = /[?&]locktest=1/.test(location.search);   // وضع تجربة للأدمن بس: يفتح الشيت من غير ما يشغّل القفل
  try{ if(TEST && sessionStorage.getItem('ttt_lt_ok')) TEST = false; }catch(e){}
  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var CHECK_EVERY = 5 * 60 * 1000;

  // الأقسام اللي بيتحط عليها قفل (تقدر تتظبط من إعدادات القفل في الداتابيز: gated)
  var DEFAULT_GATED = ['#navQuiz', '#navHonor', '#navFiles', '#navFb',
                       '#subjList > *', '#lessList > *', '#quizBoard > *', '#quizSubjects > *',
                       '#xFQ', '#xFT'];
  var GATED = DEFAULT_GATED;

  function $(id){ return document.getElementById(id); }
  function esc(s){ var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }
  function rpc(n, a){
    if(MOCK && MOCK.rpc) return Promise.resolve(MOCK.rpc(n, a));
    return Promise.resolve(sb.rpc(n, a)).then(function(r){ return r; }, function(e){ return { error: e }; });
  }
  function devTok(){
    var k = LS.getItem('ttt_dev');
    if(!k || k.length < 16){
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      try{ LS.setItem('ttt_dev', k); }catch(e){}
    }
    return k;
  }
  function hash16(s){
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for(var i = 0; i < s.length; i++){
      var c = s.charCodeAt(i);
      h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
      h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
    }
    function hex(x){ return ('00000000' + x.toString(16)).slice(-8); }
    return hex(h1) + hex(h2);
  }
  function devFp(){
    var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
             screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
             navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
    return hash16(s);
  }
  function arDate(t){ try{ return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); }catch(e){ return ''; } }
  function logo(){ var im = $('logoImg'); return im && im.src ? im.src : ''; }

  var CSS = ''
    + '.lkB{position:absolute;top:5px;left:5px;z-index:6;pointer-events:none;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#0f172a;border-radius:999px;padding:1px 7px 2px;font-size:.72rem;font-weight:800;line-height:1.5;box-shadow:0 2px 8px rgba(0,0,0,.4)}'
    + '#navQuiz,#navHonor{position:relative}'
    + '#lockSheet{position:fixed;inset:0;z-index:99990;background:rgba(2,6,23,.72);display:flex;align-items:flex-end;justify-content:center;font-family:system-ui,sans-serif;direction:rtl}'
    + '#lockSheet .sh{width:100%;max-width:480px;max-height:92vh;overflow:auto;background:linear-gradient(180deg,#1e293b,#0f172a);border:1px solid rgba(251,191,36,.28);border-bottom:none;border-radius:22px 22px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.55);animation:lkUp .2s ease;opacity:1}'
    + '#lockSheet .hd{display:flex;align-items:center;gap:10px;margin-bottom:6px}'
    + '#lockSheet .lg{width:44px;height:44px;border-radius:13px;border:2px solid #fbbf24;object-fit:cover;flex:none}'
    + '#lockSheet h3{font-size:1.18rem;color:#fbbf24;font-weight:800;flex:1;text-align:right;margin:0}'
    + '#lockSheet .x{width:34px;height:34px;border-radius:50%;border:none;background:rgba(255,255,255,.1);color:#e2e8f0;font-size:1.1rem;cursor:pointer;flex:none;padding:0;line-height:1}'
    + '#lockSheet .msg{color:#cbd5e1;font-size:.95rem;line-height:1.85;margin:4px 2px 12px}'
    + '#lockSheet .tag{display:inline-block;background:rgba(251,191,36,.16);color:#fbbf24;border:1px solid rgba(251,191,36,.4);border-radius:999px;padding:4px 12px;font-size:.82rem;font-weight:800;margin:0 2px 12px}'
    + '#lockSheet label{display:block;text-align:right;color:#94a3b8;font-size:.84rem;margin:0 4px 7px}'
    + '#lockSheet input{width:100%;padding:15px 12px;border-radius:14px;border:1px solid #334155;background:#0b1220;color:#f8fafc;font-size:1.25rem;text-align:center;direction:ltr;letter-spacing:3px;font-weight:700;font-family:ui-monospace,Menlo,monospace;text-transform:uppercase;box-sizing:border-box}'
    + '#lockSheet input:focus{outline:none;border-color:#fbbf24;box-shadow:0 0 0 3px rgba(251,191,36,.18)}'
    + '#lockSheet button.b{width:100%;padding:15px;border:none;border-radius:14px;font-size:1.05rem;font-weight:800;cursor:pointer;margin-top:10px;font-family:inherit;box-shadow:0 4px 12px rgba(0,0,0,.3);transition:transform .08s}'
    + '#lockSheet button.b:active{transform:scale(.97)}'
    + '#lockSheet button.b:disabled{opacity:.6}'
    + '#lockSheet .go{background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff}'
    + '#lockSheet .sub2{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#0f172a}'
    + '#lockSheet .lnk{background:rgba(255,255,255,.09);color:#e2e8f0;border:1px solid rgba(255,255,255,.16)}'
    + '#lockSheet .err{color:#fca5a5;font-size:.9rem;min-height:20px;margin-top:8px;line-height:1.6}'
    + '#lockSheet .okmsg{color:#86efac;font-size:1rem;line-height:1.9;text-align:center}'
    + '#lockSheet .big{font-size:2.6rem;text-align:center;margin:6px 0}'
    + '#lockSheet .foot{color:#94a3b8;font-size:.82rem;margin-top:10px;line-height:1.9;text-align:center}'
    + '#lockSheet ol{text-align:right;color:#cbd5e1;font-size:.94rem;line-height:2;margin:6px 20px 2px 0}'
    + '#lockPill{position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:45;background:rgba(251,191,36,.16);border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:.78rem;font-weight:700;padding:5px 12px;border-radius:999px;pointer-events:none}'
    + '@keyframes lkUp{from{transform:translateY(18px)}to{transform:none}}';

  function addCss(){ if($('lockCss')) return; var s = document.createElement('style'); s.id = 'lockCss'; s.textContent = CSS; document.head.appendChild(s); }

  var cfg = { mode: 'all', price_egp: 50, days: 21, max_devices: 2 };
  var nick = '', state = null, locked = false, busy = false, adminOk = false, sheetOpen = false, applied = [];

  function isAdminSync(){
    try{ if(typeof isAdmin !== 'undefined' && isAdmin) return true; }catch(e){}
    return adminOk;
  }
  function isAdminSoon(ms){                    // فحص جلسة الأدمن بمهلة: ما يعلّقش القفل أبداً
    return new Promise(function(res){
      var done = false;
      var t = setTimeout(function(){ if(!done){ done = true; res(isAdminSync()); } }, ms || 1200);
      try{
        Promise.resolve(sb.auth.getSession()).then(function(s){
          var em = s && s.data && s.data.session && s.data.session.user && s.data.session.user.email;
          if(em && String(em).toLowerCase() === ADMIN_EMAIL) adminOk = true;
          if(!done){ done = true; clearTimeout(t); res(isAdminSync()); }
        }, function(){ if(!done){ done = true; clearTimeout(t); res(isAdminSync()); } });
      }catch(e){ if(!done){ done = true; clearTimeout(t); res(isAdminSync()); } }
    });
  }

  // ===== الأقفال على العناصر =====
  function clearBadges(){
    applied.forEach(function(el){
      try{
        var b = el.querySelector(':scope > .lkB'); if(b) b.remove();
        if(el.getAttribute('data-lkpos') === '1'){ el.style.position = ''; el.removeAttribute('data-lkpos'); }
      }catch(e){}
    });
    applied = [];
  }
  function applyBadges(){
    if(!locked){ clearBadges(); return; }
    var els = [];
    GATED.forEach(function(sel){ try{ [].forEach.call(document.querySelectorAll(sel), function(e){ els.push(e); }); }catch(e){} });
    els.forEach(function(el){
      if(!el || el.querySelector(':scope > .lkB')) { if(applied.indexOf(el) < 0) applied.push(el); return; }
      try{
        var cs = window.getComputedStyle(el);
        if(cs.position === 'static'){ el.style.position = 'relative'; el.setAttribute('data-lkpos', '1'); }
        var b = document.createElement('span'); b.className = 'lkB'; b.textContent = '🔒';
        el.appendChild(b);
        applied.push(el);
      }catch(e){}
    });
  }

  // ===== الشيت =====
  function closeSheet(){
    var s = $('lockSheet'); if(s) s.remove();
    sheetOpen = false;
    document.documentElement.style.overflow = '';
  }
  function reasonText(d){
    var p = cfg.price_egp || 50, dd = cfg.days || 21;
    if(d && d.reason === 'device'){
      return { title: 'الجهاز ده مش مفعّل',
        msg: 'اشتراكك شغال وفاضل <b>' + (d.days_left || 0) + ' يوم</b>، بس الجهاز ده مش من الأجهزة المفعّلة.<br>مسموح بجهازين على كل حساب. لو الجهاز ده جديد، اكتب رمزك هنا تاني — ولو ظهر «الأجهزة اتملت»، كلّم الدعم يصفّر أجهزة حسابك.' };
    }
    if(d && d.reason === 'expired'){
      return { title: 'اشتراكك خلص',
        msg: 'اشتراكك كان خلص ' + (d.expires_at ? 'يوم ' + arDate(d.expires_at) : '') + '.<br>جدد بـ' + p + ' ج كل ' + dd + ' يوم وهيفتح على طول.' };
    }
    if(d && d.reason === 'throttle'){
      return { title: 'استنى شوية', msg: 'محاولات كتير في وقت قصير. استنى ربع ساعة وجرّب تاني.' };
    }
    if(d && d.reason === 'nonick'){
      return { title: 'اكتب اسمك الأول',
        msg: 'اكتب اسمك في الشاشة الأولى عشان نعرف مين بذاكر.<br>ولو عندك رمز اشتراك اكتبه هنا وهيفتح معاك.' };
    }
    return { title: 'المحتوى مقفول', msg: 'اشترك عشان تفتح كل الأقسام.<br>الاشتراك <b>' + p + ' ج كل ' + dd + ' يوم</b>.' };
  }
  function openSheet(){
    addCss();
    var o = $('lockSheet');
    if(!o){ o = document.createElement('div'); o.id = 'lockSheet'; document.body.appendChild(o); }
    sheetOpen = true;
    document.documentElement.style.overflow = 'hidden';
    var d = state || { reason: 'none' };
    var r = reasonText(d);
    var im = logo();
    o.innerHTML = '<div class="sh">'
      + '<div class="hd">' + (im ? '<img class="lg" src="' + im + '" alt="">' : '') + '<h3>' + esc(r.title) + '</h3><button class="x" id="lockX" type="button">✕</button></div>'
      + '<div class="msg">' + r.msg + '</div>'
      + (TEST ? '<div class="foot" style="color:#fbbf24;margin-top:-4px">وضع تجربة \u2014 الرابط ده بس، الطلبة مش متأثرين</div>' : '')
      + '<label>رمز التفعيل</label>'
      + '<input id="lockCode" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XX" maxlength="14">'
      + '<div class="err" id="lockErr"></div>'
      + '<button class="b go" id="lockGo" type="button">فعّل الرمز</button>'
      + '<button class="b sub2" id="lockSub" type="button">اشترك الآن</button>'
      + '</div>';
    var inp = $('lockCode');
    inp.oninput = function(){
      var v = inp.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10);
      var out = v.slice(0, 4);
      if(v.length > 4) out += '-' + v.slice(4, 8);
      if(v.length > 8) out += '-' + v.slice(8, 10);
      inp.value = out;
      $('lockErr').textContent = '';
    };
    inp.onkeydown = function(e){ if(e.key === 'Enter') activate(); };
    $('lockX').onclick = closeSheet;
    o.onclick = function(e){ if(e.target === o) closeSheet(); };
    $('lockGo').onclick = activate;
    $('lockSub').onclick = subView;
    setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 220);
  }
  window.__lockOpen = openSheet;   /* تصدير بس: عشان تاب المساعدة يقدر يفتح نفس الشاشة */
  function subView(){
    var o = $('lockSheet'); if(!o) return;
    var p = cfg.price_egp || 50, dd = cfg.days || 21;
    var wa = String(cfg.wa || '').replace(/[^0-9]/g, '');
    if(wa.indexOf('00') === 0) wa = wa.slice(2);                 // 0020... → 20...
    if(wa.charAt(0) === '0') wa = '20' + wa.slice(1);            // 01xxxxxxxxx → 201xxxxxxxxx
    else if(wa.length === 10 && wa.charAt(0) === '1') wa = '20' + wa;
    var tg = String(cfg.tg || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');
    var im = logo();
    o.innerHTML = '<div class="sh">'
      + '<div class="hd">' + (im ? '<img class="lg" src="' + im + '" alt="">' : '') + '<h3>الاشتراك</h3><button class="x" id="lockX2" type="button">✕</button></div>'
      + '<div style="text-align:center"><span class="tag">' + p + ' ج كل ' + dd + ' يوم</span></div>'
      + '<ol>'
      +   '<li>كلّم الدعم وخد رمز التفعيل.</li>'
      +   '<li>ادفع ' + p + ' ج كاش.</li>'
      +   '<li>ارجع هنا، اكتب الرمز، وهيفتح معاك ' + dd + ' يوم.</li>'
      + '</ol>'
      + (cfg.pay_note ? '<div class="foot">' + esc(cfg.pay_note) + '</div>' : '')
      + (wa ? '<button class="b sub2" id="lockWa" type="button">💬 واتساب الدعم</button>' : '')
      + (tg ? '<button class="b lnk" id="lockTg" type="button" style="background:rgba(56,189,248,.16);border-color:rgba(56,189,248,.45);color:#bae6fd">✈️ تيليجرام الدعم</button>' : '')
      + '<button class="b lnk" id="lockBack" type="button">عندي رمز</button>'
      + '</div>';
    $('lockX2').onclick = closeSheet;
    if(wa) $('lockWa').onclick = function(){ window.open('https://wa.me/' + wa, '_blank'); };
    if(tg) $('lockTg').onclick = function(){ window.open('https://t.me/' + tg, '_blank'); };
    $('lockBack').onclick = openSheet;
  }
  async function activate(){
    if(busy) return;
    var inp = $('lockCode'); if(!inp) return;
    var code = inp.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    var e = $('lockErr');
    if(code.length < 8){ e.textContent = 'اكتب الرمز كامل (زي XXXX-XXXX-XX)'; return; }
    busy = true;
    var btn = $('lockGo'); if(btn){ btn.disabled = true; btn.textContent = 'بنفعّل...'; }
    var r = await rpc('lock_activate', { p_code: code, p_nick: nick, p_tok: devTok(), p_fp: devFp(), p_ua: navigator.userAgent });
    busy = false;
    if(btn){ btn.disabled = false; btn.textContent = 'فعّل الرمز'; }
    var d = r && r.data;
    if((r && r.error) || !d){ e.textContent = 'مشكلة في الاتصال. جرّب تاني.'; return; }
    if(d.r === 'ok'){ successView(d); return; }
    var M = {
      bad: 'الرمز غلط. اتأكد من الحروف والأرقام.',
      used: 'الرمز ده مستخدم قبل كده على حساب تاني. كلّم الدعم.',
      expired: 'الرمز ده اشتراكه خلص. محتاج رمز جديد.',
      devices: 'الجهازين اتملوا. كلّم الدعم يصفّر أجهزة حسابك.',
      throttle: 'محاولات كتير. استنى ربع ساعة وجرّب تاني.',
      bad_dev: 'افتح التطبيق من متصفح عادي وجرّب تاني.',
      bad_nick: 'اكتب اسمك الأول (شاشة الاسم) وبعدين فعّل الرمز.'
    };
    e.textContent = M[d.r] || 'مش عارف أفعّل الرمز. جرّب تاني أو كلّم الدعم.';
  }
  function successView(d){
    var o = $('lockSheet'); if(!o) return;
    var dl = d.days_left || 0;
    o.innerHTML = '<div class="sh">'
      + '<div class="big">✅</div>'
      + '<h3 style="text-align:center;color:#fbbf24;margin-bottom:8px">تم التفعيل</h3>'
      + '<div class="okmsg">كل الأقسام فتحت معاك.<br>فاضل <b>' + dl + ' يوم</b>' + (d.expires_at ? ' (لحد ' + arDate(d.expires_at) + ')' : '') + '.</div>'
      + '<button class="b go" id="lockDone" type="button">تمام</button>'
      + '</div>';
    $('lockDone').onclick = function(){ closeSheet(); };
    try{ if(TEST) sessionStorage.setItem('ttt_lt_ok', '1'); }catch(e){}
    /* فورًا ومن غير تحديث الصفحة: الحالة بقت مشترك → نشيل الأقفال ونحدّث الشارات
       واللي على الشاشة. الكاش بيتمسح من gate64 مع رد lock_activate. */
    try{
      state = { locked: false, days_left: d.days_left || 0, expires_at: d.expires_at || null };
      setLocked(false);
      showPill(d.days_left || 0);
      if(typeof window.__tttSubBadgeCheck === 'function'){ try{ window.__tttSubBadgeCheck(); }catch(e){} }
      refresh(true);
      redrawCurrent();
    }catch(e){}
  }
  /* إعادة تحميل الشاشة اللي الطالب واقف عليها بعد التفعيل */
  function redrawCurrent(){
    try{
      var q = $('quizScreen'), h = $('honorScreen');
      if(q && !q.classList.contains('hidden') && typeof window.showQuiz === 'function'){ window.showQuiz(); return; }
      if(h && !h.classList.contains('hidden') && typeof window.loadHonor === 'function'){ window.loadHonor(); return; }
    }catch(e){}
  }

  // ===== الحالة =====
  function setLocked(v){
    if(locked === v){ applyBadges(); return; }
    locked = v;
    applyBadges();
    var pill = $('lockPill');
    if(!v && pill) pill.remove();
  }
  function showPill(daysLeft){
    if(daysLeft == null || daysLeft > 3) { var p = $('lockPill'); if(p) p.remove(); return; }
    var p = $('lockPill');
    if(!p){ p = document.createElement('div'); p.id = 'lockPill'; document.body.appendChild(p); }
    p.textContent = '⏳ فاضل ' + daysLeft + ' يوم على اشتراكك';
  }

  async function refresh(force){
    var n = LS.getItem('ttt_nick') || '';
    if(TEST){ nick = n; setLocked(true); return; }
    if(isAdminSync()){ setLocked(false); return; }
    if(!n){ nick = ''; state = { reason: 'nonick' }; setLocked(true); return; }
    if(!adminOk && await isAdminSoon(1200)){ setLocked(false); return; }
    if(!force && nick === n) return;
    nick = n;
    var r = await rpc('lock_status', { p_nick: n, p_tok: devTok(), p_fp: devFp() });
    if(r && r.error){ setLocked(false); return; }          // فشل اتصال: منقفلش بالغلط
    var d = r && r.data;
    if(!d || typeof d.locked === 'undefined'){ setLocked(false); return; }
    state = d;
    setLocked(!!d.locked);
    if(!d.locked) showPill(d.days_left); else showPill(null);
    if(locked && sheetOpen) openSheet();                    // حدّث محتوى الشيت لو مفتوح
  }

  // ===== اعتراض الدوس على أي حاجة مقفولة =====
  function guard(e){
    if(!locked) return;
    var t = e.target;
    if(!t || !t.closest) return;
    if(t.closest('#lockSheet')) return;
    var sel = GATED.join(',');
    var hit = null;
    try{ hit = t.closest(sel); }catch(err){}
    if(!hit) return;
    e.preventDefault(); e.stopPropagation();
    if(typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    openSheet();
  }

  // ===== التشغيل =====
  async function boot(){
    try{
      var c = await rpc('lock_config', {});
      if(c && c.data && c.data.mode) cfg = c.data;
    }catch(e){}
    if(cfg.mode === 'off' && !TEST){ return; }               // القفل مطفي: مفيش أي تغيير للمستخدمين
    if(Array.isArray(cfg.gated) && cfg.gated.length) GATED = cfg.gated;
    addCss();
    document.addEventListener('click', guard, true);
    if(TEST){
      setLocked(true);
      setTimeout(function(){ try{ state = { reason: 'none' }; openSheet(); }catch(e){} }, 1500);
    }
    await refresh(true);
    setInterval(function(){ if(!document.hidden) refresh(false); }, 2500);
    setInterval(function(){ if(!document.hidden) refresh(true); }, CHECK_EVERY);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(function(){ refresh(true); }, 400); });
    // الأقسام بتتبني من جديد كل شوية (مواد/دروس) → نعيد تركيب الأقفال
    var tmr = null;
    try{
      new MutationObserver(function(){ clearTimeout(tmr); tmr = setTimeout(function(){ if(locked) applyBadges(); }, 350); })
        .observe(document.body, { childList: true, subtree: true });
    }catch(e){}
  }

  window.__lockDbg = function(){ return { locked: locked, nick: nick, cfg: cfg, state: state, admin: isAdminSync(), sheet: sheetOpen, err: window.__lockErr || null }; };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ boot(); }); else boot();
}catch(e){ window.__lockErr = String(e && e.message || e); }
})();
;
/* gate12-code-input.js — يخلي خانة رمز التفعيل تقبل الأرقام العربية (٠-٩) وتحوّلها إنجليزي قبل الفحص */
(function(){
  var AR = "٠١٢٣٤٥٦٧٨٩", FA = "۰۱۲۳۴۵۶۷۸۹";
  function fix(s){
    var out = "";
    for (var i = 0; i < s.length; i++){
      var c = s.charAt(i), a = AR.indexOf(c), f = FA.indexOf(c);
      if (a > -1) out += String(a);
      else if (f > -1) out += String(f);
      else out += c;
    }
    return out;
  }
  function handle(el){
    if (!el || el.id !== "lockCode") return;
    var v = el.value, n = fix(v);
    if (n !== v){
      var p = el.selectionStart;
      el.value = n;
      try { el.setSelectionRange(p, p); } catch(e){}
    }
  }
  document.addEventListener("input", function(e){ handle(e.target); }, true);
  document.addEventListener("change", function(e){ handle(e.target); }, true);
  document.addEventListener("paste", function(){ setTimeout(function(){ handle(document.activeElement); }, 0); }, true);
  window.__gate12fix = fix;
})();
;
/* gate13-sub-badge.js — شارة صغيرة للمشترك بس: «مشترك ✅ فاضل ١٤ يوم»
   بترجع: امسح سطر <script src="gate13-sub-badge.js..."> من index.html — التطبيق يرجع زي ما كان.
   مفيش أي كتابة في الداتابيز: بتقرأ حالة الاشتراك من lock_status وخلاص. */
(function(){
  try{
    if(window.__tttSubBadge) return; window.__tttSubBadge = 1;
    var LS = window.localStorage;
    function $(id){ return document.getElementById(id); }

    function devTok(){
      var k = LS.getItem('ttt_dev');
      if(!k || k.length < 16) return '';
      return k;
    }
    function hash16(s){
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for(var i = 0; i < s.length; i++){
        var c = s.charCodeAt(i);
        h1 = Math.imul((h1 ^ c) >>> 0, 0x01000193) >>> 0;
        h2 = Math.imul((h2 + c * (i + 7)) >>> 0, 0x85ebca6b) >>> 0;
      }
      function hex(x){ return ('00000000' + x.toString(16)).slice(-8); }
      return hex(h1) + hex(h2);
    }
    function devFp(){
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
               screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
               navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function arNum(n){
      var d = '٠١٢٣٤٥٦٧٨٩', s = String(n), o = '';
      for(var i = 0; i < s.length; i++){ var c = s.charAt(i); o += (c >= '0' && c <= '9') ? d.charAt(+c) : c; }
      return o;
    }
    function css(){
      if($('subBadgeCss')) return;
      var st = document.createElement('style'); st.id = 'subBadgeCss';
      st.textContent = '#subBadge{position:fixed;top:42px;left:10px;z-index:9990;'
        + 'display:inline-flex;align-items:center;gap:5px;padding:2px 10px;border-radius:999px;'
        + 'background:rgba(15,23,42,.82);border:1px solid rgba(251,191,36,.55);color:#fbbf24;'
        + 'font:800 .62rem/1.6 system-ui,sans-serif;direction:rtl;white-space:nowrap;'
        + 'pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.35)}'
        + '#subBadge b{color:#f8fafc;font-weight:800}';
      (document.head || document.documentElement).appendChild(st);
    }
    var shownDays = null, known = false, tries = 0, lastTry = 0;
    function hide(){ shownDays = null; var b = $('subBadge'); if(b) b.remove(); }
    function chatVisible(){
      var e = document.elementFromPoint(150, 25);
      var h = e && e.closest ? e.closest('.hd') : null;
      return !!(h && /شات/.test(h.textContent || ''));
    }
    function place(){
      var b = $('subBadge');
      if(!b) return;
      if(chatVisible()){ b.style.top = '12px'; b.style.left = '56px'; }
      else { b.style.top = '42px'; b.style.left = '10px'; }
    }
    function show(days){
      shownDays = days;
      css();
      var b = $('subBadge');
      if(!b){ b = document.createElement('div'); b.id = 'subBadge'; document.body.appendChild(b); }
      b.innerHTML = '<span>مشترك ✅</span><b>فاضل ' + arNum(days) + ' يوم</b>';
      place();
    }

    function check(){
      var nick = (LS.getItem('ttt_nick') || '').trim();
      if(!nick){ hide(); return; }
      var p;
      try{ p = Promise.resolve(sb.rpc('lock_status', { p_nick: nick, p_tok: devTok(), p_fp: devFp() })); }
      catch(e){ return; }                                   // مفيش اتصال بالداتابيز: منعملش حاجة
      p.then(function(r){
        var d = r && r.data;
        known = true;
        if(!d || d.locked !== false || !d.expires_at || d.mode === 'admin' || d.mode === 'off'){ hide(); return; }
        var days = Math.max(0, Math.ceil((new Date(d.expires_at).getTime() - Date.now()) / 86400000));
        show(days);
      }, function(){ /* الشبكة وقعت: نسيب الحالة زي ما هي */ });
    }

    function boot(){
      check();
      document.addEventListener('click', function(){ setTimeout(place, 250); }, true);
      setInterval(function(){
        if(document.hidden) return;
        if(!known && tries < 25 && Date.now() - lastTry > 3000){ tries++; lastTry = Date.now(); check(); return; }
        if(shownDays != null && !$('subBadge')) show(shownDays); else place();
      }, 1000);
      window.addEventListener('resize', function(){ setTimeout(place, 200); });
      setInterval(function(){ if(!document.hidden) check(); }, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(check, 600); });
    }
    window.__tttSubBadgeCheck = check;
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }catch(e){}
})();
;
/* lock-admin.js — تبويب «الاشتراك والرموز» في لوحة الأدمن (ملف جديد تماماً)
   بيركب نفسه جوه تبويب «الحسابات» الموجود (كارت جديد data-grp="acc")، ومش بيعدّل أي ملف قديم.
   الرجوع: امسح سطر <script src="lock-admin.js..."> من index.html
   كل الأوامر بتروح لدوال الداتابيز (lock_admin_*) واللي بيتأكد من إيميل الأدمن جوه الداتابيز. */
(function(){
try{
  if(window.__tttLockAdmin) return; window.__tttLockAdmin = 1;
  var MOCK = window.__LOCK_MOCK || null;
  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  function $(id){ return document.getElementById(id); }
  function h(tag, props, kids){
    var e = document.createElement(tag);
    if(props) for(var k in props){
      if(k === 'cls') e.className = props[k];
      else if(k === 'text') e.textContent = props[k];
      else if(k.slice(0, 2) === 'on') e[k] = props[k];
      else e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function(c){ if(c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function rpc(n, a){
    if(MOCK && MOCK.rpc) return Promise.resolve(MOCK.rpc(n, a));
    return Promise.resolve(sb.rpc(n, a)).then(function(r){ return r; }, function(e){ return { error: e }; });
  }
  function toast(msg){
    var t = $('lockToast'); if(t) t.remove();
    t = h('div', { id: 'lockToast', text: msg });
    t.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99996;max-width:86vw;background:#fff;color:#0f172a;padding:11px 18px;border-radius:14px;font-weight:700;font-size:.9rem;box-shadow:0 8px 24px rgba(0,0,0,.45);text-align:center';
    document.body.appendChild(t); setTimeout(function(){ if(t.parentNode) t.remove(); }, 2600);
  }
  var CSS = ''
    + '#lockCard .lkStats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}'
    + '#lockCard .lkStats div{background:rgba(255,255,255,.08);border-radius:13px;padding:9px 4px;text-align:center;font-size:.72rem;color:#c4b5fd}'
    + '#lockCard .lkStats b{display:block;font-size:1.35rem;color:#fff;font-variant-numeric:tabular-nums}'
    + '#lockCard .lkBar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}'
    + '#lockCard .lkBar button{width:auto;flex:1 1 44%;margin:0;padding:10px 8px;font-size:.86rem;border-radius:12px}'
    + '#lockCard .lkMode{display:flex;gap:6px;margin-bottom:10px}'
    + '#lockCard .lkMode button{flex:1;margin:0;padding:9px 4px;font-size:.8rem;border-radius:12px;background:rgba(255,255,255,.1);color:#c4b5fd;box-shadow:none}'
    + '#lockCard .lkMode button.on{background:#fbbf24;color:#0f172a}'
    + '#lockCard input.s{margin:0 0 8px;padding:11px;font-size:.92rem;text-align:right}'
    + '#lockCard .lkNew{background:rgba(251,191,36,.12);border:1px dashed #fbbf24;border-radius:14px;padding:10px;margin-bottom:10px;font-size:.9rem;line-height:1.9;direction:ltr;text-align:center;letter-spacing:1px;word-break:break-all}'
    + '#lockCard .lkNew b{display:inline-block;margin:2px 4px;color:#fff;font-family:ui-monospace,Menlo,monospace}'
    + '#lockCard .lkList{max-height:46vh;overflow:auto;-webkit-overflow-scrolling:touch}'
    + '#lockCard .lkIt{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:13px;padding:9px 11px;margin-bottom:7px}'
    + '#lockCard .lkIt .top{display:flex;align-items:center;gap:8px}'
    + '#lockCard .lkIt .cd{direction:ltr;font-family:ui-monospace,Menlo,monospace;font-weight:800;font-size:.92rem;flex:1;color:#fff}'
    + '#lockCard .lkIt .meta{color:#c4b5fd;font-size:.76rem;margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    + '#lockCard .lkIt .meta b{color:#fde68a}'
    + '#lockCard .lkIt .ops{display:flex;gap:6px;margin-top:7px}'
    + '#lockCard .lkIt .ops button{flex:1;margin:0;padding:7px;font-size:.76rem;border-radius:10px}'
    + '.lkTag{font-size:.7rem;padding:2px 9px;border-radius:9px;font-weight:800;white-space:nowrap}'
    + '.lkTag.act{background:rgba(34,197,94,.2);color:#86efac}.lkTag.free{background:rgba(251,191,36,.2);color:#fde68a}'
    + '.lkTag.exp{background:rgba(148,163,184,.22);color:#cbd5e1}.lkTag.rev{background:rgba(239,68,68,.22);color:#fca5a5}'
    + '#lockCard .lkHint{font-size:.76rem;color:#c4b5fd;line-height:1.7;margin:2px 2px 8px}';

  var rows = [], cfg = null, loading = false;

  function fmt(c){ c = String(c||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase(); if(c.length!==10) return c; return c.slice(0,4)+'-'+c.slice(4,8)+'-'+c.slice(8,10); }
  function btn(text, cls, fn){ var b = h('button', { type: 'button', cls: cls || 'ghost', text: text }); if(fn) b.onclick = fn; return b; }

  function askNum(msg, def){
    return new Promise(function(res){
      var o = h('div'); o.style.cssText = 'position:fixed;inset:0;z-index:99995;background:rgba(2,6,23,.75);display:flex;align-items:center;justify-content:center;padding:18px';
      var inp = h('input', { cls: 's', type: 'number', value: String(def) });
      inp.style.cssText = 'width:100%;margin:0 0 12px;padding:12px;border-radius:12px;text-align:center;font-size:1.1rem';
      var ok = btn('تمام', 'join', function(){ o.remove(); res(inp.value); });
      var no = btn('إلغاء', 'ghost', function(){ o.remove(); res(null); });
      var bx = h('div', null, [h('p', { text: msg, style: 'margin-bottom:10px;text-align:center;color:#f1f5f9' }), inp, ok, no]);
      bx.style.cssText = 'width:100%;max-width:320px;background:linear-gradient(#1e293b,#0f172a);border:1px solid rgba(251,191,36,.3);border-radius:18px;padding:18px';
      o.appendChild(bx); document.body.appendChild(o);
      setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} }, 60);
      inp.onkeydown = function(e){ if(e.key === 'Enter') ok.click(); };
    });
  }

  function modeChips(){
    var box = h('div', { cls: 'lkMode' });
    var modes = [['all', 'مقفول للكل'], ['legacy', 'القديم مفتوح'], ['off', 'مطفي']];
    modes.forEach(function(m){
      var b = btn(m[1], '', function(){
        [].forEach.call(box.children, function(x){ x.classList.remove('on'); });
        b.classList.add('on'); box.setAttribute('data-mode', m[0]);
      });
      b.style.cssText = '';
      if(cfg && cfg.mode === m[0]) b.classList.add('on');
      box.appendChild(b);
    });
    if(!box.getAttribute('data-mode')) box.setAttribute('data-mode', (cfg && cfg.mode) || 'all');
    return box;
  }

  function draw(){
    var m = $('lockMain'); if(!m) return;
    m.textContent = '';
    var c = { free: 0, act: 0, exp: 0 };
    rows.forEach(function(r){ if(r.status === 'unused') c.free++; else if(r.status === 'active') c.act++; else c.exp++; });
    m.appendChild(h('div', { cls: 'lkStats' }, [
      h('div', null, [h('b', { text: String(c.free) }), 'رموز متاحة']),
      h('div', null, [h('b', { text: String(c.act) }), 'اشتراك شغال']),
      h('div', null, [h('b', { text: String(c.exp) }), 'خلص/ملغي'])
    ]));
    var bar = h('div', { cls: 'lkBar' }, [
      btn('➕ ولّد رموز', 'amber', gen),
      btn('⚙️ الإعدادات', 'ghost', toggleSettings),
      btn('🔄 تحديث', 'ghost', function(){ load(true); })
    ]);
    m.appendChild(bar);
    m.appendChild(h('div', { id: 'lockNewBox' }));
    m.appendChild(h('div', { id: 'lockSettings', style: 'display:none' }));
    m.appendChild(h('div', { cls: 'lkHint', text: 'كل رمز بيتفعّل لشخص واحد بس. المدة بتتحسب من لحظة التفعيل.' }));
    var list = h('div', { cls: 'lkList', id: 'lockList' });
    if(!rows.length) list.appendChild(h('div', { cls: 'lkHint', text: 'مفيش رموز لسه. دوس «ولّد رموز».' }));
    rows.forEach(function(r){ list.appendChild(item(r)); });
    m.appendChild(list);
  }

  function item(r){
    var tags = { active: ['act', 'شغال'], unused: ['free', 'متاح'], expired: ['exp', 'خلص'], revoked: ['rev', 'ملغي'] };
    var t = tags[r.status] || tags.unused;
    var meta = h('div', { cls: 'meta' });
    if(r.nick){
      meta.appendChild(h('b', { text: r.nick }));
      if(r.status === 'active') meta.appendChild(h('span', { text: 'فاضل ' + r.days_left + ' يوم' }));
      meta.appendChild(h('span', { text: 'أجهزة ' + (r.devices || 0) + '/' + (r.max || 2) }));
    } else {
      meta.appendChild(h('span', { text: 'لسه ما اتفاعلش · ' + r.days + ' يوم' }));
    }
    var it = h('div', { cls: 'lkIt' }, [
      h('div', { cls: 'top' }, [h('div', { cls: 'cd', text: fmt(r.code) }), h('span', { cls: 'lkTag ' + t[0], text: t[1] })]),
      meta
    ]);
    var ops = h('div', { cls: 'ops' });
    if(r.nick && (r.devices || 0) > 0){
      ops.appendChild(btn('📱 صفّر الأجهزة', 'ghost', async function(){
        var d = await rpc('lock_admin_reset_devices', { p_nick: r.nick });
        if(d && d.data && d.data.r === 'ok'){ toast('اتصفّرت أجهزة ' + r.nick + ' (' + (d.data.deleted || 0) + ')'); load(true); }
        else toast('مقدرتش. اتأكد إنك داخل بحساب الأدمن.');
      }));
    }
    if(r.status === 'active' || r.status === 'unused'){
      ops.appendChild(btn('⛔ إلغاء الرمز', 'leave', async function(){
        var d = await rpc('lock_admin_revoke', { p_code: r.code });
        if(d && d.data && d.data.r === 'ok'){ toast('اتلغى'); load(true); } else toast('مقدرتش ألغي الرمز');
      }));
    }
    if(ops.children.length) it.appendChild(ops);
    return it;
  }

  async function gen(){
    var n = await askNum('كام رمز تحب تولّد؟', 5); if(n == null) return;
    var d = await askNum('المدة بالأيام لكل رمز؟', (cfg && cfg.days) || 15); if(d == null) return;
    var r = await rpc('lock_admin_new', { p_count: parseInt(n, 10) || 1, p_days: parseInt(d, 10) || 15 });
    var data = r && r.data;
    if(!data || data.denied){ toast('مقدرتش أولّد. اتأكد إنك داخل بحساب الأدمن.'); return; }
    if(data.err){ toast('بيانات غلط'); return; }
    var box = $('lockNewBox');
    if(box){
      box.textContent = '';
      var list = h('div', { cls: 'lkNew' });
      (data.codes || []).forEach(function(c){ list.appendChild(h('b', { text: fmt(c) })); });
      box.appendChild(list);
      box.appendChild(h('div', { cls: 'lkBar' }, [
        btn('📋 انسخ الرموز', 'ghost', function(){
          var txt = (data.codes || []).map(fmt).join('\n');
          try{ navigator.clipboard.writeText(txt); toast('اتنسخت'); }catch(e){ toast(txt); }
        }),
        btn('✖ إخفاء', 'ghost', function(){ box.textContent = ''; })
      ]));
    }
    toast('اتولّد ' + (data.codes || []).length + ' رمز');
    load(true);
  }

  function toggleSettings(){
    var s = $('lockSettings'); if(!s) return;
    if(s.style.display !== 'none'){ s.style.display = 'none'; return; }
    s.style.display = '';
    s.textContent = '';
    var chips = modeChips();
    var price = h('input', { cls: 's', type: 'number', value: String((cfg && cfg.price_egp) || 50), placeholder: 'سعر الاشتراك بالجنيه' });
    var days = h('input', { cls: 's', type: 'number', value: String((cfg && cfg.days) || 15), placeholder: 'عدد أيام الاشتراك' });
    var maxd = h('input', { cls: 's', type: 'number', value: String((cfg && cfg.max_devices) || 2), placeholder: 'عدد الأجهزة المسموحة' });
    var wa = h('input', { cls: 's', value: String((cfg && cfg.wa) || ''), placeholder: 'واتساب للاشتراك (2010… أو فاضي)' });
    wa.style.direction = 'ltr'; wa.style.textAlign = 'left';
    var tg = h('input', { cls: 's', value: String((cfg && cfg.tg) || ''), placeholder: 'يوزر تيليجرام بدون @ (أو فاضي)' });
    tg.style.direction = 'ltr'; tg.style.textAlign = 'left';
    var note = h('input', { cls: 's', value: String((cfg && cfg.pay_note) || ''), placeholder: 'ملاحظة تظهر في شاشة الاشتراك (اختياري)' });
    s.appendChild(h('div', { cls: 'lkHint', text: 'وضع القفل' }));
    s.appendChild(chips);
    s.appendChild(price); s.appendChild(days); s.appendChild(maxd); s.appendChild(wa); s.appendChild(tg); s.appendChild(note);
    s.appendChild(btn('💾 احفظ الإعدادات', 'join', async function(){
      var mode = chips.getAttribute('data-mode') || 'all';
      var r = await rpc('lock_admin_set_config', {
        p_mode: mode,
        p_price: parseInt(price.value, 10),
        p_days: parseInt(days.value, 10),
        p_max: parseInt(maxd.value, 10),
        p_wa: wa.value.trim(),
        p_tg: tg.value.trim(),
        p_pay_note: note.value.trim()
      });
      if(r && r.data && !r.data.denied && !r.data.err){ toast('اتحفظ ✅'); cfg = r.data; load(true); }
      else toast('مقدرتش أحفظ. اتأكد إنك داخل بحساب الأدمن.');
    }));
    if(!(cfg && cfg.mode === 'all')) s.appendChild(h('div', { cls: 'lkHint', style: 'margin-top:8px', text: 'ملاحظة: «مطفي» معناها مفيش أقفال خالص لحد ما تختار «مقفول للكل».' }));
  }

  async function load(force){
    if(loading) return; loading = true;
    try{
      var c = await rpc('lock_config', {});
      if(c && c.data) cfg = c.data;
      var d = await rpc('lock_admin_list', {});
      var data = d && d.data;
      if(!data || data.denied || (d && d.error)){
        var m = $('lockMain');
        if(m) m.textContent = (d && d.error)
          ? 'مشكلة اتصال. دوس «تحديث».'
          : 'الداتابيز رفضت الطلب. دوس «تحديث»، ولو فضلت كده ابعتلي سكرين.';
        return false;
      }
      rows = Array.isArray(data) ? data : [];
      draw();
      return true;
    } catch(e){
      var m2 = $('lockMain'); if(m2) m2.textContent = 'مش قادر أحمّل الرموز. اتأكد إنك داخل بحساب الأدمن وإن ملف الـSQL اتنفذ.';
    } finally { loading = false; }
  }

  function build(){
    var scr = $('adminScreen'); if(!scr || $('lockCard')) return false;
    var st = h('style'); st.textContent = CSS; document.head.appendChild(st);
    var card = h('div', { cls: 'card', id: 'lockCard', 'data-grp': 'acc' });
    card.appendChild(h('h3', { cls: 'sec', text: '\uD83D\uDD10 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0648\u0627\u0644\u0631\u0645\u0648\u0632' }));
    card.appendChild(h('div', { id: 'lockMain', text: '\u0628\u062D\u0645\u0651\u0644...' }));
    card.style.display = 'none';                       // مخفي لحد ما نتأكد إن اللي فاتح أدمن
    // فوق تبويب الحسابات: أول حاجة تبان للأدمن من غير ما ينزل لتحت
    var bar = $('admBar'), acc = $('accCard');
    if(bar && bar.parentNode === scr) bar.parentNode.insertBefore(card, bar.nextSibling);
    else if(acc && acc.parentNode) acc.parentNode.insertBefore(card, acc);
    else scr.insertBefore(card, scr.firstChild);
    card.style.marginBottom = '14px';
    return true;
  }

  // ===== مين اللي فاتح؟ (من غير أي طلب للداتابيز) =====
  async function isAdminSession(){
    try{
      var r = await Promise.resolve(sb.auth.getSession());
      var s = r && r.data && r.data.session;
      var em = s && s.user && s.user.email ? String(s.user.email).toLowerCase() : '';
      return em === ADMIN_EMAIL;
    }catch(e){ return false; }
  }

  // ===== مزامنة: نظهر الكارت للأدمن بس، ونجيب البيانات كل مرة يفتح التبويب =====
  async function sync(force){
    var card = $('lockCard'); if(!card) return;
    var okAdmin = await isAdminSession();
    if(!okAdmin){ card.style.display = 'none'; return; }
    card.style.display = '';
    var st = $('lockSettings');
    if(st && st.style.display !== 'none') return;      // متلمسش الإعدادات وهي مفتوحة
    var ae = document.activeElement;
    if(ae && ae.tagName === 'INPUT' && card.contains(ae)) return;
    if(loading) return;
    try{ await load(force); }catch(e){}
  }

  var tries = 0;
  var iv = setInterval(function(){
    try{ if(build() || ++tries > 240) clearInterval(iv); }catch(e){}
  }, 300);
  if(document.readyState !== 'loading'){
    try{ if($('adminScreen') && $('accCard')) build(); }catch(e){}
  }

  // أول ما يدخل بحساب الأدمن → نظهر الكارت ونجيب الرموز
  try{ sb.auth.onAuthStateChange(function(){ setTimeout(function(){ sync(true); }, 500); }); }catch(e){}
  // أول ما يفتح شاشة الأدمن أو يدوس على أي تبويب → تحديث
  document.addEventListener('click', function(e){
    var t = e.target;
    if(t && t.closest && t.closest('#adminTabs button')) setTimeout(function(){ sync(true); }, 200);
  }, true);
  var scr0 = $('adminScreen');
  if(scr0 && window.MutationObserver){
    try{ new MutationObserver(function(){
      if(!scr0.classList.contains('hidden')) setTimeout(function(){ sync(false); }, 300);
    }).observe(scr0, { attributes: true, attributeFilter: ['class'] }); }catch(e){}
  }
  setInterval(function(){
    var s = $('adminScreen');
    if(s && !s.classList.contains('hidden')) sync(false);
  }, 15000);
}catch(e){}
})();
;
/* gate2-content.js — server-gated content for the study app (Phase 1)
   What it does: sends the questions and the lecture-files list through a server function
   that checks the subscription first, instead of reading the tables directly.
   Safety: if the server function is missing or fails, it falls back to the old direct read,
   so the app keeps working exactly as before. Admin (logged in) always reads the tables directly.
   Undo: delete the <script src="gate2-content.js?v=1"> line from index.html. */
(function () {
  try {
    if (window.__gate2 || typeof sb === 'undefined' || !sb || !sb.from) return;
    window.__gate2 = 1;
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var RPC = { quiz_questions: 'content_quiz_v1', lecture_files: 'content_files_v1' };
    var KEY = { quiz_questions: 'questions', lecture_files: 'files' };
    var orig = sb.from.bind(sb);
    var isAdmin = false;

    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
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
    function devTok() { return LS('ttt_dev'); }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '', (screen.width || 0) + 'x' + (screen.height || 0),
        screen.colorDepth || 0, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function checkAdmin() {
      try {
        sb.auth.getSession().then(function (r) {
          var u = r && r.data && r.data.session && r.data.session.user;
          isAdmin = !!(u && u.email === ADMIN_EMAIL);
        }, function () {});
        if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
          isAdmin = !!(s && s.user && s.user.email === ADMIN_EMAIL);
        });
      } catch (e) {}
    }
    checkAdmin();

    function applyOps(rows, ops) {
      var out = rows.slice();
      ops.forEach(function (o) {
        if (o[0] === 'eq') out = out.filter(function (r) { return r[o[1]] === o[2]; });
        else if (o[0] === 'in') out = out.filter(function (r) { return o[2].indexOf(r[o[1]]) > -1; });
      });
      var ord = null;
      ops.forEach(function (o) { if (o[0] === 'order') ord = o; });
      if (ord) {
        var col = ord[1], asc = !(ord[2] && ord[2].ascending === false);
        out.sort(function (a, b) {
          var x = a[col], y = b[col];
          if (x === y) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return (x > y ? 1 : -1) * (asc ? 1 : -1);
        });
      }
      var lim = null, rng = null;
      ops.forEach(function (o) { if (o[0] === 'limit') lim = o[1]; if (o[0] === 'range') rng = [o[1], o[2]]; });
      if (rng) out = out.slice(rng[0], rng[1] + 1);
      if (lim != null) out = out.slice(0, lim);
      return out;
    }

    function direct(table, ops) {
      var b = orig(table);
      var q = null;
      ops.forEach(function (o) {
        if (o[0] === 'select') { q = b.select.apply(b, o[1]); return; }
        if (!q) return;
        if (o[0] === 'eq') q = q.eq(o[1], o[2]);
        else if (o[0] === 'in') q = q.in(o[1], o[2]);
        else if (o[0] === 'order') q = q.order(o[1], o[2]);
        else if (o[0] === 'limit') q = q.limit(o[1]);
        else if (o[0] === 'range') q = q.range(o[1], o[2]);
      });
      return Promise.resolve(q || b);
    }

    function chain(table) {
      var ops = [];
      var api = {
        select: function () { ops.push(['select', Array.prototype.slice.call(arguments)]); return api; },
        eq: function (c, v) { ops.push(['eq', c, v]); return api; },
        in: function (c, v) { ops.push(['in', c, v]); return api; },
        order: function (c, o) { ops.push(['order', c, o]); return api; },
        limit: function (n) { ops.push(['limit', n]); return api; },
        range: function (a, b) { ops.push(['range', a, b]); return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      function run() {
        if (isAdmin) return direct(table, ops);
        var args = { p_nick: LS('ttt_nick'), p_tok: devTok(), p_fp: devFp() };
        return Promise.resolve(sb.rpc(RPC[table], args)).then(function (r) {
          if (!r || r.error || !r.data) return direct(table, ops);
          var payload = r.data;
          if (payload.locked) return { data: [], error: null, locked: true };
          var rows = payload[KEY[table]] || [];
          return { data: applyOps(rows, ops), error: null };
        }, function () { return direct(table, ops); });
      }
      return api;
    }

    sb.from = function (table) {
      if (!RPC[table]) return orig(table);
      var writer = orig(table);
      var api = chain(table);
      api.insert = writer.insert.bind(writer);
      api.update = writer.update.bind(writer);
      api.upsert = writer.upsert.bind(writer);
      api.delete = writer.delete.bind(writer);
      return api;
    };
  } catch (e) {}
})();
;
/* gate22-quiz-cap.js — يشيل سقف الـ1000 سؤال اللي العميل بيقصّ بيه الأسئلة.
   المشكلة: app2.js بيطلب أقدم 1000 سؤال منشور (order created_at asc + limit 1000)،
   فلما عدد الأسئلة المنشورة يعدّي 1000، الأسئلة الأحدث بتتقص وبتختفي من الوحدات.
   الحل: أي limit كبير (1000 وأكثر) على quiz_questions يتجاهَل فيرجع كل الأسئلة،
   وأي limit صغير (زي 15 في شاشة الأدمن) بيفضل شغال زي ما هو.
   مفيش طلب زيادة ولا كتابة: نفس استدعاء السيرفر بالظبط (بيرجّع كل الأسئلة أصلاً)،
   اللي بيتغيّر بس إن العميل مبقاش بيقصّ اللي وصله.
   الرجوع: امسح سطر <script src="gate22-quiz-cap.js?v=1"></script> من index.html. */
(function () {
  try {
    if (window.__gate22cap) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate22cap = 1;
    var orig = sb.from.bind(sb);
    sb.from = function (table) {
      var c = orig(table);
      if (String(table) !== 'quiz_questions' || !c || typeof c !== 'object') return c;
      var proxy = null;
      proxy = new Proxy(c, {
        get: function (o, p) {
          if (p === 'limit') return function (n) {
            if (typeof n === 'number' && n < 1000) { try { o.limit(n); } catch (e) {} }
            return proxy;
          };
          var v = o[p];
          if (typeof v !== 'function') return v;
          return function () { var r = v.apply(o, arguments); return r === o ? proxy : r; };
        }
      });
      return proxy;
    };
  } catch (e) {}
})();
;
/* gate23-blood-icon.js — أيقونات مادة «تمريض بالغين عملي» في تبويب الأسئلة
   ليه: أيقونة المادة بتتقرا من quiz_questions.icon، بس في كذا مكان التطبيق بيحوّل
   الإيموجي لـSVG من خريطة فيها 26 إيموجي بس، وأي إيموجي برّاها بيطلع ⭐.
   وأيقونة الدرس 📄 مكتوبة في الكود، مش من الداتابيز.
   اللي بيعمله: بيثبّت 🩸 على كارت المادة، و🩸 على درس نقل الدم، و🫁 على درس جهاز التنفس، و🫀 على درس القلب والأوعية، و🍽️ على درس الجهاز الهضمي، و💉 على درس الغدد الصماء، و🎗️ على درس الأورام.
   الدرس المقفول بيتساب 🔒. مفيش أي طلب سيرفر ولا كتابة.
   الرجوع: امسح سطر gate23 من index.html. */
(function () {
  try {
    if (window.__gate23) return;
    window.__gate23 = 1;
    var DROP = 'M12 3.3c3.4 4.2 6 7.5 6 10.7a6 6 0 0 1-12 0c0-3.2 2.6-6.5 6-10.7z';
    var SUBJ = 'تمريض بالغين عملي';
    var SUBJ_ICON = '🩸';
    var LESSONS = [['نقل الدم', '🩸'], ['جهاز التنفس', '🫁'], ['القلب والأوعية', '🫀'], ['الجهاز الهضمي', '🍽️'], ['الغدد الصماء', '💉'], ['الأورام', '🎗️']];
    function patchPath(svg) {
      var p = svg.querySelector('path');
      if (!p || p.getAttribute('d') === DROP) return;
      p.setAttribute('d', DROP);
      svg.style.color = '#e11d48';
    }
    function setIcon(el, emoji) {
      if (!el) return;
      var svg = el.querySelector('svg.ic');
      if (svg && emoji === SUBJ_ICON) { patchPath(svg); return; }
      var t = String(el.textContent || '').trim();
      if (t.indexOf(emoji) === 0) return;
      var m = t.match(/^([^\p{L}\p{N}\s]*)\s*([\s\S]*)$/u);
      var rest = m ? m[2] : t;
      el.textContent = emoji + (rest ? ' ' + rest : '');
    }
    function iconFor(text) {
      if (text.indexOf(SUBJ) > -1) return SUBJ_ICON;
      for (var i = 0; i < LESSONS.length; i++) if (text.indexOf(LESSONS[i][0]) > -1) return LESSONS[i][1];
      return '';
    }
    function run() {
      try {
        var i, cards = document.querySelectorAll('#subjList .subj, #lessList .subj, #fcQuiz .subj');
        for (i = 0; i < cards.length; i++) {
          var b = cards[i];
          var nm = b.querySelector('.qg-nm, .lg-nm, .t');
          var txt = String(nm ? nm.textContent : b.textContent || '');
          var em = iconFor(txt);
          if (!em) continue;
          if (String(b.textContent).indexOf('مقفول') > -1) continue;
          setIcon(b.querySelector('.qg-ic, .lg-ic, .t'), em);
        }
        var heads = document.querySelectorAll('#lessSubjTitle, #quizSubjTitle, #fcQuiz h3.sec');
        for (i = 0; i < heads.length; i++) {
          var em2 = iconFor(String(heads[i].textContent || ''));
          if (em2) setIcon(heads[i], em2);
        }
      } catch (e) {}
    }
    setInterval(run, 500);
    run();
  } catch (e) {}
})();
;
/* gate3-writes.js — Phase 2: the app's writes go through server functions (new file, no core edits)
   What it does:
     - members:      registration  -> member_touch  (the old study-time update is skipped: camp_leave
                     now adds the minutes and the streak on the server).
     - quiz_answers: an answer     -> answer_submit (the server reads the right answer and decides).
     - participants: join -> camp_join, heartbeat -> camp_heartbeat, leave -> camp_leave.
   Reads are never touched: they go to the real client exactly as before.
   Admin (logged in) always writes directly, exactly as before.
   Undo: delete the <script src="gate3-writes.js?v=1"> line from index.html. */
(function () {
  try {
    if (window.__gate3 || typeof sb === 'undefined' || !sb || !sb.from) return;
    window.__gate3 = 1;
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var TABLES = { members: 1, quiz_answers: 1, participants: 1 };
    var orig = sb.from.bind(sb);
    var isAdmin = false;

    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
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
    function call(name, extra) {
      var a = { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
      if (extra) for (var k in extra) a[k] = extra[k];
      return Promise.resolve(sb.rpc(name, a)).then(function (r) {
        if (!r || r.error) return { data: null, error: { message: 'اتصال', code: 'net' } };
        var d = r.data || {};
        if (d.r === 'device') return { data: null, error: { message: 'الجهاز ده مش مربوط بالاسم ده. كلّم الدعم.', code: 'device' } };
        if (d.r === 'bad_dev') return { data: null, error: { message: 'افتح التطبيق من متصفح عادي وجرّب تاني.', code: 'bad_dev' } };
        if (d.r === 'bad_nick') return { data: null, error: { message: 'اكتب اسمك الأول.', code: 'bad_nick' } };
        if (d.r === 'blocked') return { data: null, error: { message: 'الحساب موقوف. كلّم الدعم.', code: 'blocked' } };
        if (d.r === 'dup') return { data: null, error: { message: 'أنت داخل بالفعل.', code: '23505' } };
        return { data: d, error: null };
      }, function () { return { data: null, error: { message: 'اتصال', code: 'net' } }; });
    }

    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        isAdmin = !!(u && u.email === ADMIN_EMAIL);
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        isAdmin = !!(s && s.user && s.user.email === ADMIN_EMAIL);
      });
    } catch (e) {}

    /* remember which option the student picked, so the server can judge it */
    try {
      var origPick = window.pickAns;
      if (typeof origPick === 'function') {
        window.pickAns = function (i, btn) {
          window.__gate3Pick = { pick: i, at: Date.now() };
          return origPick.apply(this, arguments);
        };
      }
    } catch (e) {}

    function one(v) { return Array.isArray(v) ? (v[0] || {}) : (v || {}); }

    function writeChain(table, mode, payload) {
      var ops = [];
      var api = {
        select: function () { return api; },
        eq: function (c, v) { ops.push([c, v]); return api; },
        is: function (c, v) { ops.push([c, v]); return api; },
        in: function (c, v) { ops.push([c, v]); return api; },
        order: function () { return api; },
        limit: function () { return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      function f(key) { for (var i = 0; i < ops.length; i++) if (ops[i][0] === key) return ops[i][1]; return null; }
      function run() {
        var p = one(payload);
        if (table === 'members') {
          if (mode === 'upsert' || mode === 'insert') return call('member_touch');
          if (mode === 'update') return Promise.resolve({ data: null, error: null }); // camp_leave adds the time
        }
        if (table === 'quiz_answers' && (mode === 'upsert' || mode === 'insert')) {
          var gp = window.__gate3Pick;
          var pick = (gp && Date.now() - gp.at < 15000 && typeof gp.pick === 'number') ? gp.pick : null;
          if (pick === null) return Promise.resolve({ data: null, error: null });
          return call('answer_submit', { p_qid: p.qid, p_pick: pick });
        }
        if (table === 'participants') {
          if (mode === 'insert') return call('camp_join', { p_camp_id: p.camp_id });
          if (mode === 'update') {
            if (p && p.left_at) return call('camp_leave', { p_left_at: p.left_at, p_id: f('id'), p_camp_id: f('camp_id') });
            return call('camp_heartbeat', { p_camp_id: f('camp_id') });
          }
        }
        return Promise.resolve({ data: null, error: null });
      }
      return api;
    }

    sb.from = function (table) {
      if (!TABLES[table] || isAdmin) return orig(table);
      return {
        select: function () { var b = orig(table); return b.select.apply(b, arguments); },   // reads untouched
        insert: function (v) { return writeChain(table, 'insert', v); },
        update: function (v) { return writeChain(table, 'update', v); },
        upsert: function (v) { return writeChain(table, 'upsert', v); },
        delete: function () { return writeChain(table, 'delete'); }
      };
    };
  } catch (e) {}
})();
;
/* gate4-files.js — Gap 1: the lectures bucket is private, links are signed server-side.
   New file, no core edits. Undo: delete the <script src="gate4-files.js?v=1"> line.
   How it works:
     - The app still builds the old public link for each PDF. This script catches those links,
       asks the lecture-link function for a signed link (the function checks the device and the
       subscription first), and swaps the href in place. Opening and downloading look the same.
     - If a link is older than 10 minutes the click refreshes it first.
     - If the function refuses (no subscription), the link stays as it was: nothing opens. */
(function () {
  try {
    if (window.__gate4 || typeof sb === 'undefined' || !sb) return;
    window.__gate4 = 1;
    var MARK = '/object/public/lectures/';
    var FN = 'https://efqvrnbetfctayswjgvq.supabase.co/functions/v1/lecture-link';
    var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
    var TTL = 900, STALE = 600;
    var cache = {};          // path -> { url, at }
    var busy = false, again = false;

    function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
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
    function splitHref(href) {
      var i = href.indexOf(MARK);
      if (i < 0) return null;
      var rest = href.slice(i + MARK.length);
      var q = rest.indexOf('?');
      var raw = q < 0 ? rest : rest.slice(0, q);
      var query = q < 0 ? '' : rest.slice(q + 1);
      var path;
      try { path = decodeURIComponent(raw); } catch (e) { path = raw; }
      return { path: path, query: query };
    }

    function ask(paths) {
      if (busy) { again = true; return Promise.resolve(); }
      busy = true; again = false;
      var body = { nick: LS('ttt_nick'), tok: LS('ttt_dev'), fp: devFp(), paths: paths, ttl: TTL };
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
        body: JSON.stringify(body)
      }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (d && d.urls) {
          var now = Date.now();
          for (var p in d.urls) cache[p] = { url: d.urls[p], at: now };
        }
      }, function () {}).then(function () {
        busy = false;
        if (again) { again = false; return scan(); }
      });
    }

    function scan() {
      var anchors = document.querySelectorAll('a[href*="' + MARK + '"]');
      var need = [], now = Date.now();
      for (var i = 0; i < anchors.length; i++) {
        var a = anchors[i], info = splitHref(a.getAttribute('href') || '');
        if (!info) continue;
        var hit = cache[info.path];
        if (!hit || now - hit.at > STALE) { need.push(info.path); continue; }
        var want = hit.url + (info.query ? (hit.url.indexOf('?') < 0 ? '?' : '&') + info.query : '');
        if (a.getAttribute('href') !== want) a.setAttribute('href', want);
      }
      if (need.length) {
        var uniq = [];
        for (var j = 0; j < need.length; j++) if (uniq.indexOf(need[j]) < 0) uniq.push(need[j]);
        return ask(uniq).then(function () { rewriteOnly(); });
      }
      return Promise.resolve();
    }

    function rewriteOnly() {
      var anchors = document.querySelectorAll('a[href*="' + MARK + '"]');
      var now = Date.now();
      for (var i = 0; i < anchors.length; i++) {
        var a = anchors[i], info = splitHref(a.getAttribute('href') || '');
        if (!info) continue;
        var hit = cache[info.path];
        if (!hit || now - hit.at > STALE) continue;
        a.setAttribute('href', hit.url + (info.query ? (hit.url.indexOf('?') < 0 ? '?' : '&') + info.query : ''));
      }
    }

    /* a click on a link whose signed URL is old: refresh, then go */
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href*="' + MARK + '"]') : null;
      if (!a) return;
      var info = splitHref(a.getAttribute('href') || '');
      if (!info) return;
      var hit = cache[info.path];
      if (hit && Date.now() - hit.at <= STALE) return;      // fresh enough: let it go
      ev.preventDefault();
      var blank = a.getAttribute('target') === '_blank';
      var w = blank ? window.open('', '_blank') : null;
      ask([info.path]).then(function () {
        var h = cache[info.path];
        if (!h) { if (w) try { w.close(); } catch (e) {} return; }
        var url = h.url + (info.query ? (h.url.indexOf('?') < 0 ? '?' : '&') + info.query : '');
        if (w) { try { w.location.href = url; } catch (e) { window.open(url, '_blank'); } }
        else { window.location.href = url; }
      });
    }, true);

    try {
      var mo = new MutationObserver(function () { scan(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    setInterval(function () { try { scan(); } catch (e) {} }, 1500);
    setTimeout(function () { try { scan(); } catch (e) {} }, 800);
  } catch (e) {}
})();
;
/* gate5-hide-test.js — test accounts (zz- prefix) never show in student lists.
   New file, no core edits. Undo: delete the <script src="gate5-hide-test.js?v=1"> line.
   It wraps every read and drops any row whose
   nickname starts with zz- or zz_. The admin (signed in) still sees everything.
   If the client is not ready yet it waits for it, then repaints the boards. */
(function () {
  var isAdmin = false;

  function isTest(v) { return typeof v === 'string' && /^zz[-_]/i.test(v); }
  function drop(row) {
    if (!row || typeof row !== 'object') return false;
    return isTest(row.nickname) || isTest(row.from_handle) || isTest(row.nick);
  }
  function clean(res) {
    try {
      if (isAdmin || !res) return res;
      if (Array.isArray(res.data)) {
        var kept = res.data.filter(function (r) { return !drop(r); });
        if (kept.length !== res.data.length) res.data = kept;
      } else if (res.data && drop(res.data)) {
        res.data = null;
      }
    } catch (e) {}
    return res;
  }
  function wrap(b) {
    return new Proxy(b, {
      get: function (t, p) {
        if (p === 'then') return function (ok, bad) { return t.then(function (r) { return ok ? ok(clean(r)) : r; }, bad); };
        if (p === 'catch') return function (f) { return t.catch(f); };
        if (p === 'finally') return function (f) { return t.finally(f); };
        var v = t[p];
        if (typeof v === 'function') return function () { return wrap(v.apply(t, arguments)); };
        return v;
      }
    });
  }

  function boot() {
    try {
      if (window.__gate5 || typeof sb === 'undefined' || !sb || !sb.from) return false;
      window.__gate5 = 1;
      var orig = sb.from.bind(sb);
      try {
        sb.auth.getSession().then(function (r) {
          var u = r && r.data && r.data.session && r.data.session.user;
          isAdmin = !!(u && u.email === 'mostfayasserali@gmail.com');
        }, function () {});
        if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
          isAdmin = !!(s && s.user && s.user.email === 'mostfayasserali@gmail.com');
        });
      } catch (e) {}
      sb.from = function (table) {
        var b = orig(table);
        if (isAdmin) return b;
        return wrap(b);
      };
      /* lists that may have painted before us */
      try { if (typeof refreshBoard === 'function') refreshBoard(); } catch (e) {}
      try { if (window.__boardPts && typeof load === 'function') load(); } catch (e) {}
      return true;
    } catch (e) { return true; }
  }

  if (boot()) return;
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    if (boot() || tries > 400) clearInterval(timer);
  }, 50);
})();
;
/* gate6-admin-devices.js — admin view of the devices linked to each account.
   New file, no core edits. Undo: delete the <script src="gate6-admin-devices.js?v=1"> line.
   What it does:
     1. Sends the current device's screen size + language to device_note once per open.
        The fingerprint saved with a device is a one-way hash, so this is the only way the
        admin can tell two devices of the same model apart.
     2. Builds a card inside the admin screen only when the signed-in email is the admin.
        A normal student never gets the card, and the server refuses both calls anyway.
     3. Each device row has a remove button. Removing a device takes it out of the list the
        content check reads, so that device is locked out; the account keeps working on its
        other device. */
(function () {
  if (window.__gate6) return;
  window.__gate6 = 1;

  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var card = null, listEl = null, statusEl = null;

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function rpc(name, args) {
    return Promise.resolve(sb.rpc(name, args)).then(function (r) {
      if (!r || r.error) return null;
      return r.data;
    }, function () { return null; });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- 1. this device tells the server what it looks like ---------- */
  function note() {
    try {
      var nick = LS('ttt_nick'), tok = LS('ttt_dev');
      if (!nick || !tok || tok.length < 16) return;
      rpc('device_note', {
        p_nick: nick,
        p_tok: tok,
        p_screen: (screen.width || 0) + 'x' + (screen.height || 0),
        p_lang: navigator.language || ''
      });
    } catch (e) {}
  }

  /* ---------- 2. labels a human can read ---------- */
  var BROWSERS = [
    [/SamsungBrowser/i, 'Samsung Internet'], [/EdgA|Edg\//i, 'Edge'],
    [/Firefox|FxiOS/i, 'Firefox'], [/OPR|Opera/i, 'Opera'],
    [/CriOS|Chrome/i, 'Chrome'], [/Safari/i, 'Safari']
  ];
  function deviceLabel(d) {
    var ua = d.ua || '', b = '', os = '';
    for (var i = 0; i < BROWSERS.length; i++) if (BROWSERS[i][0].test(ua)) { b = BROWSERS[i][1]; break; }
    if (/Android/i.test(ua)) os = 'أندرويد';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'آيفون';
    else if (/Windows/i.test(ua)) os = 'ويندوز';
    else if (/Mac OS X/i.test(ua)) os = 'ماك';
    var parts = [];
    if (b) parts.push(b);
    if (os) parts.push(os);
    if (!b && !os) parts.push('جهاز غير معروف');
    if (d.screen) parts.push(d.screen);
    if (d.lang) parts.push(d.lang);
    return parts.join(' · ');
  }
  function ago(iso) {
    var t = Date.parse(iso);
    if (!t) return '—';
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return 'قبل ' + m + ' دقيقة';
    var h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + h + ' ساعة';
    var d = Math.round(h / 24);
    if (d === 1) return 'امبارح';
    if (d < 30) return 'قبل ' + d + ' يوم';
    var dt = new Date(t);
    return dt.getDate() + '/' + (dt.getMonth() + 1);
  }

  /* ---------- 3. the panel ---------- */
  function style() {
    if (document.getElementById('devStyle')) return;
    var s = document.createElement('style');
    s.id = 'devStyle';
    s.textContent =
      '.dev-acc{border-top:1px solid rgba(148,163,184,.25);padding:10px 0 4px}' +
      '.dev-acc:first-child{border-top:0}' +
      '.dev-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}' +
      '.dev-head b{font-size:1rem}' +
      '.dev-row{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
        'background:rgba(148,163,184,.10);border-radius:12px;padding:8px 10px;margin:6px 0}' +
      '.dev-info{min-width:0}' +
      '.dev-name{font-size:.95rem;line-height:1.3;word-break:break-word}' +
      '.dev-row .sub{font-size:.78rem;margin-top:2px}' +
      '.dev-del{width:auto!important;background:#7f1d1d!important;color:#fecaca!important;' +
        'font-size:.85rem;padding:6px 12px!important;border-radius:10px;flex:0 0 auto}' +
      '.dev-bar{display:flex;align-items:center;gap:8px;margin-bottom:4px}' +
      '.dev-bar button{width:auto!important;font-size:.85rem;padding:6px 12px!important}';
    document.head.appendChild(s);
  }

  function setStatus(t) { if (statusEl) statusEl.textContent = t || ''; }

  function render(data) {
    if (!listEl) return;
    listEl.textContent = '';
    if (!Array.isArray(data) || !data.length) {
      listEl.appendChild(el('div', 'sub', 'مفيش أجهزة مربوطة بأي حساب.'));
      return;
    }
    data.forEach(function (acc) {
      var box = el('div', 'dev-acc');
      var head = el('div', 'dev-head');
      head.appendChild(el('b', null, acc.nick || ''));
      var meta = [];
      if (acc.days_left != null) meta.push('باقي ' + acc.days_left + ' يوم');
      if (acc.max != null) meta.push(((acc.devices || []).length) + '/' + acc.max + ' جهاز');
      if (meta.length) head.appendChild(el('span', 'sub', meta.join(' · ')));
      box.appendChild(head);

      (acc.devices || []).forEach(function (d) {
        var row = el('div', 'dev-row');
        var info = el('div', 'dev-info');
        info.appendChild(el('div', 'dev-name', deviceLabel(d)));
        info.appendChild(el('div', 'sub', 'آخر ظهور: ' + ago(d.last_seen)));
        row.appendChild(info);
        var btn = el('button', 'dev-del', 'إزالة');
        btn.type = 'button';
        btn.onclick = function () { removeDevice(acc.nick, d, btn); };
        row.appendChild(btn);
        box.appendChild(row);
      });
      listEl.appendChild(box);
    });
  }

  function load() {
    setStatus('...');
    rpc('admin_devices_list').then(function (d) {
      if (d && d.denied) { setStatus('مش مسموح'); return; }
      render(d);
      setStatus('');
    });
  }

  function removeDevice(nick, dev, btn) {
    var label = deviceLabel(dev);
    if (!confirm('هيتقفل المحتوى على الجهاز ده:\n' + label + '\n\nمتأكد؟')) return;
    btn.disabled = true;
    setStatus('بيشيل...');
    rpc('admin_device_remove', { p_nick: nick, p_ref: dev.ref }).then(function (d) {
      if (d && d.removed) { setStatus('اتشال. باقي ' + d.left + ' جهاز.'); load(); }
      else { btn.disabled = false; setStatus('ماحصلش. جرّب تاني.'); }
    });
  }

  function build() {
    var scr = document.getElementById('adminScreen');
    if (!scr || card) return;
    style();
    card = el('div', 'card');
    card.id = 'devCard';
    card.appendChild(el('h3', 'sec', 'الأجهزة المربوطة'));
    var bar = el('div', 'dev-bar');
    var b = el('button', 'ghost', 'تحديث');
    b.type = 'button';
    b.onclick = load;
    bar.appendChild(b);
    statusEl = el('span', 'sub', '');
    bar.appendChild(statusEl);
    card.appendChild(bar);
    listEl = el('div', 'dev-list');
    card.appendChild(listEl);

    var anchor = null, kids = scr.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'BUTTON') { anchor = kids[i]; break; }
    if (anchor) scr.insertBefore(card, anchor); else scr.appendChild(card);
    load();
  }

  /* ---------- boot ---------- */
  function start() {
    note();
    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        if (u && u.email === ADMIN_EMAIL) build();
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        if (s && s.user && s.user.email === ADMIN_EMAIL) build();
      });
    } catch (e) {}
  }

  var tries = 0;
  (function wait() {
    if (typeof sb !== 'undefined' && sb && sb.rpc) { start(); return; }
    if (++tries > 100) return;
    setTimeout(wait, 200);
  })();
})();
;
/* gate8-catalog.js — the non-subscriber gets the real tabs with locks, not a sample box.
   New file, no core edits.
   Undo: in index.html delete <script src="gate8-catalog.js?v=1"></script>
         and put back <script src="gate7-free-samples.js?v=2"></script>
   What it does:
     1. Asks the server (free_catalog_v1) for the lesson list and the file list.
        A subscriber or the admin gets {subscribed:true} and this file then does nothing at all.
     2. A non-subscriber opens the questions tab and the files tab like a subscriber:
        every subject, every lesson with its question count, every file with its size.
        The one lesson that is free opens and can be solved; the rest carry a lock, and
        tapping a locked one opens the subscription sheet.
     3. The files tab works the same way: the free file opens, the rest are locked.
     4. The words «عينة» and «جرّب مجانًا», the floating button and the sample block inside
        the subscription sheet are gone from the student side.
     5. The admin card is unchanged: it still picks the free lesson and the free file per subject. */
(function () {
  if (window.__gate8) return;
  window.__gate8 = 1;

  var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
  var FN = 'https://efqvrnbetfctayswjgvq.supabase.co/functions/v1/free-file-link';
  var ANON = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
  var MOCK = window.__FC_MOCK || null;          // test copies only

  var catalog = null, samples = null, lockedMode = false;
  var freeLesson = {};        // subject -> first free lesson (kept for the old admin card)
  var qByLesson = {};         // subject|lesson -> questions
  var freeFileRef = {};       // subject -> [lecture_files.id as text] (any number can be open)
  var freeLessonRef = {};     // subject -> [lesson names]
  var pathById = {};          // id -> storage path (free files only)
  var links = {}, inflight = {}, adminCard = null;   // storage path -> { url, at }
  var view = '';              // '' = subject list, otherwise the open subject

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function rpc(name, args) {
    return Promise.resolve(sb.rpc(name, args)).then(function (r) {
      if (!r || r.error) return null;
      return r.data;
    }, function () { return null; });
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
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fmtSize(n) {
    if (!n) return '';
    return n > 1048576 ? (Math.round(n / 104857.6) / 10) + ' ميجا' : Math.round(n / 1024) + ' كيلو';
  }
  function args() {
    return { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
  }

  // ===== the two content tabs have to open for a non-subscriber =====
  // Registered while the page is still parsing, so this runs before the lock gate's own
  // click guard: the tab buttons are handled here instead of opening the paywall sheet.
  document.addEventListener('click', function (e) {
    if (!lockedMode) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#lockSheet') || t.closest('#freeOv')) return;
    if (t.closest('#navQuiz')) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openQuizTab();
      return;
    }
    if (t.closest('#navFiles')) {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      openFilesTab();
    }
  }, true);

  function openQuizTab() {
    paintQuiz();
    try {
      if (typeof window.showQuiz === 'function') {
        Promise.resolve(window.showQuiz()).then(paintQuiz, paintQuiz);
      }
    } catch (err) {}
    setTimeout(paintQuiz, 250);
    setTimeout(paintQuiz, 900);
  }
  function openFilesTab() {
    try {
      if (typeof window.showFiles === 'function') {
        Promise.resolve(window.showFiles()).then(paintFiles, paintFiles);
      }
    } catch (err) {}
    setTimeout(paintFiles, 400);
    setTimeout(paintFiles, 1200);
  }

  // ===== the questions tab =====
  function wrapEl() {
    var scr = document.getElementById('quizScreen');
    if (!scr) return null;
    var w = document.getElementById('fcQuiz');
    if (!w) {
      w = el('div');
      w.id = 'fcQuiz';
      scr.insertBefore(w, scr.firstChild);
    }
    return w;
  }
  function paintQuiz() {
    if (!lockedMode || !catalog) return;
    var w = wrapEl();
    if (!w) return;
    var play = document.getElementById('quizPlay');
    var playing = !!(play && !play.classList.contains('hidden'));
    w.className = playing ? '' : 'on';
    w.style.display = playing ? 'none' : '';   // the app's own CSS beats #fcQuiz{display:none}, so hide it inline
    w.textContent = '';
    if (!view) {
      w.appendChild(subjectsCard());
      return;
    }
    w.appendChild(lessonsCard(view));
    var back = el('button', 'ghost', '⬅️ رجوع للمواد');
    back.type = 'button';
    back.onclick = function () { view = ''; paintQuiz(); };
    w.appendChild(back);
  }
  function subjectsCard() {
    var card = el('div', 'card');
    var h = el('h3', 'sec', '📚 المواد');
    h.style.textAlign = 'center';
    card.appendChild(h);
    var box = el('div', 'fctiles');
    card.appendChild(box);
    var subs = (catalog && catalog.subjects) || [];
    if (!subs.length) { box.textContent = 'مفيش دروس لسه.'; return card; }
    subs.forEach(function (s) {
      var b = el('button', 'subj');
      b.type = 'button';
      b.appendChild(el('div', 't', (s.icon || '📘') + ' ' + s.subject));
      b.appendChild(el('div', 'm', s.total + ' سؤال · ' + (s.lessons || []).length + ' درس'));
      var bar = el('div', 'bar');
      var i = document.createElement('i');
      i.style.width = '0%';
      bar.appendChild(i);
      b.appendChild(bar);
      b.onclick = function () { view = s.subject; paintQuiz(); };
      box.appendChild(b);
    });
    return card;
  }
  function lessonsCard(name) {
    var s = null;
    ((catalog && catalog.subjects) || []).forEach(function (x) { if (x.subject === name) s = x; });
    if (!s) s = { subject: name, icon: '', lessons: [] };
    var card = el('div', 'card');
    var h = el('h3', 'sec', (s.icon || '📘') + ' ' + s.subject);
    h.style.textAlign = 'center';
    card.appendChild(h);
    var box = el('div', 'fctiles');
    card.appendChild(box);
    var free = freeLesson[s.subject] || '';
    var openList = freeList(freeLessonRef, s.subject);
    if (!openList.length && free) openList = [free];
    var list = (s.lessons || []).slice().sort(function (a, b) {
      return String(a.lesson).localeCompare(String(b.lesson), 'ar', { numeric: true });
    });
    list.forEach(function (l) {
      var isFree = openList.indexOf(l.lesson) > -1;
      var b = el('button', 'subj');
      b.type = 'button';
      b.appendChild(el('div', 't', (isFree ? '📄 ' : '🔒 ') + l.lesson));
      b.appendChild(el('div', 'm', l.n + ' سؤال · ' + (isFree ? 'مفتوح' : 'مقفول')));
      var bar = el('div', 'bar');
      var i = document.createElement('i');
      i.style.width = '0%';
      bar.appendChild(i);
      b.appendChild(bar);
      b.onclick = isFree
        ? function () { openLesson(s.subject, l.lesson); }
        : openSheet;
      box.appendChild(b);
    });
    return card;
  }

  // ===== the subscription sheet (same sheet the rest of the app uses) =====
  function openSheet() {
    var d = window.__lockDbg ? window.__lockDbg() : null;
    if (!d || !d.locked) return;
    var h = document.getElementById('navHonor');
    if (h) { h.click(); return; }
    var b = document.querySelector('#quizBoard > *');
    if (b) b.click();
  }

  // ===== the free lesson player =====
  function openLesson(subject, lesson) {
    var qs = qByLesson[subject + '|' + lesson] || [];
    if (!qs.length) return;
    // gate8-play.js (if loaded) opens this lesson in the app's own player, exactly like a subscriber's
    if (window.__FC_PLAY) { try { return window.__FC_PLAY(subject, lesson, qs, catalog); } catch (e) {} }
    var at = 0, right = 0;
    var ov = document.getElementById('freeOv');
    if (!ov) { ov = el('div'); ov.id = 'freeOv'; document.body.appendChild(ov); }
    document.documentElement.style.overflow = 'hidden';

    function draw() {
      ov.textContent = '';
      var head = el('div', 'ovh');
      var hb = el('b', null, subject + ' · ' + lesson);
      hb.dir = 'auto';
      head.appendChild(hb);
      var x = el('button', 'ovx', '✕');
      x.type = 'button';
      x.onclick = close;
      head.appendChild(x);
      ov.appendChild(head);

      if (at >= qs.length) {
        ov.appendChild(el('div', 'q', 'خلصت: ' + right + ' من ' + qs.length + ' صح.'));
        var b = el('button', 'nx', 'تمام');
        b.type = 'button';
        b.onclick = close;
        ov.appendChild(b);
        ov.appendChild(el('div', 'fcs', 'الاشتراك يفتح باقي الدروس والملفات كلها.'));
        return;
      }
      var q = qs[at];
      ov.appendChild(el('div', 'fcs', 'سؤال ' + (at + 1) + ' من ' + qs.length));
      var qe = el('div', 'q', q.question || '');
      qe.dir = 'auto';
      ov.appendChild(qe);

      var answered = false;
      (q.options || []).forEach(function (o, i) {
        var b = el('button', 'opt', o);
        b.type = 'button';
        b.dir = 'auto';
        b.onclick = function () {
          if (answered) return;
          answered = true;
          if (Number(q.answer) === i) right++;
          [].forEach.call(ov.querySelectorAll('.opt'), function (x, k) {
            if (k === Number(q.answer)) x.classList.add('ok');
            else if (k === i) x.classList.add('bad');
          });
          if (q.explanation) ov.appendChild(el('div', 'fcs', q.explanation));
          var nx = el('button', 'nx', at + 1 >= qs.length ? 'خلصت' : 'التالي');
          nx.type = 'button';
          nx.onclick = function () { at++; draw(); };
          ov.appendChild(nx);
        };
        ov.appendChild(b);
      });
    }
    function close() { ov.remove(); document.documentElement.style.overflow = ''; }
    draw();
  }

  // ===== the files tab =====
  function freeList(map, subject) {
    var v = map[subject];
    if (!v) return [];
    return Object.prototype.toString.call(v) === '[object Array]' ? v : [v];
  }
  function isFreeFile(f) {
    return freeList(freeFileRef, f.subject).map(String).indexOf(String(f.id)) > -1;
  }
  function paintFiles() {
    if (!lockedMode || !catalog) return;
    var box = document.getElementById('filesList');
    if (!box) return;
    if (box.getAttribute('data-fc') === '1' && box.querySelector('[data-fc]')) return;
    box.textContent = '';
    box.setAttribute('data-fc', '1');
    var files = (catalog && catalog.files) || [];
    if (!files.length) { box.textContent = 'مفيش ملازم لسه.'; return; }
    files.forEach(function (f) {
      var d = el('div', 'row');
      d.setAttribute('data-fc', '1');
      d.style.cssText = 'padding:10px 0;display:block';
      var free = isFreeFile(f);
      var t = el('div', null, (free ? '📄 ' : '🔒 ') + f.title);
      t.style.fontWeight = '700';
      d.appendChild(t);
      var m = el('div', null, [fmtSize(f.size), 'PDF'].filter(Boolean).join(' · '));
      m.style.cssText = 'font-size:.8rem;opacity:.75;margin:3px 0 8px';
      d.appendChild(m);
      var bx = el('div');
      bx.style.cssText = 'display:flex;gap:8px';
      var st = 'flex:1;text-align:center;padding:9px;border-radius:10px;background:#fbbf24;color:#1a1a1a;' +
        'font-weight:700;text-decoration:none';
      if (free) {
        var pth = pathById[String(f.id)] || '';
        ['👁 فتح', '⬇ تحميل'].forEach(function (label) {
          var a = el('a', null, label);
          a.style.cssText = st;
          a.setAttribute('data-fcopen', pth);
          a.target = '_blank';
          a.rel = 'noopener';
          var c = links[pth];
          if (c && Date.now() - c.at < 240000) a.href = c.url;
          else { a.href = '#'; prefetchFile(pth); }
          bx.appendChild(a);
        });
      } else {
        var lk = el('a', null, '🔒 مقفول');
        lk.href = '#';
        lk.style.cssText = st;
        lk.setAttribute('data-fclock', '1');
        bx.appendChild(lk);
      }
      d.appendChild(bx);
      box.appendChild(d);
    });
  }

  document.addEventListener('click', function (e) {
    if (!lockedMode) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var op = t.closest('[data-fcopen]');
    if (op) {
      var href = op.getAttribute('href') || '';
      if (href.indexOf('http') === 0) return;          // the signed link is ready: the browser opens it
      e.preventDefault();
      openFreeFile(op.getAttribute('data-fcopen'));
      return;
    }
    if (t.closest('[data-fclock]')) { e.preventDefault(); openSheet(); }
  }, false);

  function prefetchFile(path) {
    if (!path || inflight[path]) return;
    var c = links[path];
    if (c && Date.now() - c.at < 240000) return;
    inflight[path] = 1;
    fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
      body: JSON.stringify({ path: path, ttl: 600 })
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        inflight[path] = 0;
        if (!d || !d.url) return;
        links[path] = { url: d.url, at: Date.now() };
        [].forEach.call(document.querySelectorAll('[data-fcopen]'), function (a) {
          if (a.getAttribute('data-fcopen') === path) a.href = d.url;
        });
      })
      .catch(function () { inflight[path] = 0; });
  }

  function openFreeFile(path) {
    if (!path) return;
    var c = links[path];
    if (c && Date.now() - c.at < 240000) { window.open(c.url, '_blank'); return; }
    prefetchFile(path);
    var t = 0;
    var iv = setInterval(function () {
      t += 400;
      var n = links[path];
      if (n) { clearInterval(iv); window.open(n.url, '_blank'); return; }
      if (t >= 4000) { clearInterval(iv); alert('مش قادر أفتح الملف. جرّب تاني.'); }
    }, 400);
  }

  // ===== styles =====
  function css() {
    if (document.getElementById('gate8Style')) return;
    var s = document.createElement('style');
    s.id = 'gate8Style';
    s.textContent =
      '#quizSubjects,#quizLessons{display:none!important}' +
      '#navQuiz>.lkB,#navFiles>.lkB{display:none!important}' +
      '#fcQuiz{display:none}#fcQuiz.on{display:block}' +
      '.fclk{display:inline-block;margin-inline-start:6px;font-size:.95em;opacity:.95}' +
      '#freeOv{position:fixed;inset:0;z-index:10000;background:#0f172a;color:#f1f5f9;overflow:auto;' +
        'padding:16px;display:flex;flex-direction:column;gap:12px;font-family:inherit}' +
      '#freeOv .ovh{display:flex;align-items:center;justify-content:space-between;gap:10px}' +
      '#freeOv .ovh b{font-size:1rem;line-height:1.4}' +
      '#freeOv .ovx{width:auto;background:rgba(148,163,184,.2);color:#f1f5f9;border:0;border-radius:10px;' +
        'padding:8px 12px;font-size:.9rem;font-family:inherit;cursor:pointer}' +
      '#freeOv .q{background:rgba(148,163,184,.12);border-radius:14px;padding:14px;font-size:1rem;' +
        'line-height:1.6;text-align:start}' +
      '#freeOv .opt{display:block;width:100%;text-align:start;background:rgba(148,163,184,.16);color:#f1f5f9;' +
        'border:1px solid transparent;border-radius:12px;padding:12px;font-size:.95rem;margin:8px 0;' +
        'font-family:inherit;line-height:1.5;cursor:pointer}' +
      '#freeOv .opt.ok{background:rgba(34,197,94,.25);border-color:#22c55e}' +
      '#freeOv .opt.bad{background:rgba(239,68,68,.25);border-color:#ef4444}' +
      '#freeOv .nx{width:100%;background:#fbbf24;color:#1e293b;border:0;border-radius:12px;padding:12px;' +
        'font-size:1rem;font-weight:800;font-family:inherit;cursor:pointer;margin-top:6px}' +
      '#freeOv .fcs{font-size:.8rem;opacity:.75}';
    document.head.appendChild(s);
  }

  // ===== the admin card (unchanged from gate7) =====
  function adminRow(kind, subject, current, options, labelText) {
    var row = el('div', 'fr7');
    var name = el('div', 'fn7', subject);
    name.appendChild(el('span', 'fs7', 'المجاني دلوقتي: ' + labelText));
    row.appendChild(name);

    var sel = document.createElement('select');
    sel.className = 'sel7';
    options.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o.value;
      op.textContent = o.text;
      if (o.value === current) op.selected = true;
      sel.appendChild(op);
    });
    row.appendChild(sel);

    var save = el('button', 'b7', 'خلّي مجاني');
    save.type = 'button';
    save.onclick = function () {
      save.disabled = true;
      rpc('free_set', { p_kind: kind, p_subject: subject, p_ref: sel.value }).then(function (d) {
        save.disabled = false;
        if (d && d.ok) loadAdmin();
      });
    };
    row.appendChild(save);

    var off = el('button', 'b7 off', 'اقفل');
    off.type = 'button';
    off.onclick = function () {
      off.disabled = true;
      rpc('free_clear', { p_kind: kind, p_subject: subject }).then(function (d) {
        off.disabled = false;
        if (d && d.ok) loadAdmin();
      });
    };
    row.appendChild(off);
    return row;
  }

  function loadAdmin() {
    rpc('free_admin_list').then(function (d) {
      if (!d || d.denied || !adminCard) return;
      var body = adminCard.querySelector('.fbody');
      if (!body) return;
      body.textContent = '';

      body.appendChild(el('div', 'fsec', 'الدرس المجاني لكل مادة'));
      (d.lessons || []).forEach(function (s) {
        var opts = (s.options || []).map(function (l) { return { value: l, text: l }; });
        body.appendChild(adminRow('lesson', s.subject, s.free || '', opts, s.free || 'مفيش'));
      });

      body.appendChild(el('div', 'fsec', 'الملف المجاني لكل مادة'));
      (d.files || []).forEach(function (s) {
        var opts = (s.options || []).map(function (f) {
          return { value: f.id, text: f.title + ' (' + fmtSize(f.size) + ')' };
        });
        var cur = (s.options || []).filter(function (f) { return f.id === s.free; })[0];
        body.appendChild(adminRow('file', s.subject, s.free || '', opts, cur ? cur.title : 'مفيش'));
      });
    });
  }

  function adminCss() {
    if (document.getElementById('free7AdminStyle')) return;
    var s = document.createElement('style');
    s.id = 'free7AdminStyle';
    s.textContent =
      '.fr7{display:flex;align-items:center;gap:6px;flex-wrap:wrap;border-top:1px solid rgba(148,163,184,.2);' +
        'padding:8px 0}' +
      '.fr7 .fn7{flex:1 1 100%;font-size:.9rem;line-height:1.35;word-break:break-word}' +
      '.fr7 .fs7{display:block;font-size:.72rem;opacity:.7;margin-top:2px}' +
      '.fr7 .sel7{flex:1 1 60%;min-width:0;padding:8px;border-radius:10px;font-size:.82rem;' +
        'background:#1e293b;color:#f1f5f9;border:1px solid rgba(148,163,184,.35);font-family:inherit}' +
      '.fr7 .b7{flex:0 0 auto;width:auto!important;background:#22c55e;color:#052e16;border:0;' +
        'border-radius:10px;padding:8px 10px;font-size:.78rem;font-weight:700;font-family:inherit}' +
      '.fr7 .b7.off{background:#7f1d1d;color:#fecaca}' +
      '.fsec{font-weight:800;color:#fbbf24;font-size:.9rem;margin:10px 0 2px}';
    document.head.appendChild(s);
  }

  function buildAdmin() {
    var scr = document.getElementById('adminScreen');
    if (!scr || adminCard) return;
    adminCss();
    adminCard = el('div', 'card');
    adminCard.id = 'freeCard';
    adminCard.appendChild(el('h3', 'sec', 'العينة المجانية'));
    adminCard.appendChild(el('div', 'sub', 'اللي مش مشترك بيشوف درس واحد وملف واحد من كل مادة. غيّرهم من هنا، أو اقفلهم خالص.'));
    var body = el('div', 'fbody');
    adminCard.appendChild(body);
    var anchor = null, kids = scr.children;
    for (var i = 0; i < kids.length; i++) if (kids[i].tagName === 'BUTTON') { anchor = kids[i]; break; }
    if (anchor) scr.insertBefore(adminCard, anchor); else scr.appendChild(adminCard);
    loadAdmin();
  }

  // ===== boot =====
  function buildMaps() {
    var cat = catalog || {}, sam = samples || {};
    freeLesson = {};
    freeFileRef = {};
    pathById = {};
    (cat.subjects || []).forEach(function () {});
    freeLessonRef = {};
    if (cat.free_lessons) for (var k in cat.free_lessons) freeLesson[k] = cat.free_lessons[k];
    if (cat.free_files) for (var k2 in cat.free_files) freeFileRef[k2] = cat.free_files[k2];
    (sam.lessons || []).forEach(function (l) {
      freeLesson[l.subject] = l.lesson;
      if (!freeLessonRef[l.subject]) freeLessonRef[l.subject] = [];
      if (freeLessonRef[l.subject].indexOf(l.lesson) < 0) freeLessonRef[l.subject].push(l.lesson);
      qByLesson[l.subject + '|' + l.lesson] = l.questions || [];
    });
    (sam.files || []).forEach(function (f) {
      if (!freeFileRef[f.subject] || Object.prototype.toString.call(freeFileRef[f.subject]) !== '[object Array]') freeFileRef[f.subject] = [];
      if (freeFileRef[f.subject].map(String).indexOf(String(f.id)) < 0) freeFileRef[f.subject].push(String(f.id));
      if (f.path) pathById[String(f.id)] = f.path;
    });
  }

  function start() {
    var p = MOCK
      ? Promise.resolve(MOCK)
      : Promise.all([
          rpc('free_catalog_v1', args()),
          rpc('free_samples_v1', args())
        ]).then(function (r) { return { catalog: r[0], samples: r[1] }; });

    p.then(function (d) {
      var cat = d && d.catalog;
      if (!cat) return;                       // server unreachable: leave the app exactly as it is
      if (cat.subscribed) return;             // subscriber or admin: nothing at all
      catalog = cat;
      samples = (d && d.samples) || {};
      buildMaps();
      lockedMode = true;
      css();
      paintQuiz();
      paintFiles();
      try {
        var play = document.getElementById('quizPlay');
        if (play) {
          new MutationObserver(function () { paintQuiz(); })
            .observe(play, { attributes: true, attributeFilter: ['class'] });
        }
      } catch (e) {}
    }, function () {});

    try {
      sb.auth.getSession().then(function (r) {
        var u = r && r.data && r.data.session && r.data.session.user;
        if (u && u.email === ADMIN_EMAIL) buildAdmin();
      }, function () {});
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (_e, s) {
        if (s && s.user && s.user.email === ADMIN_EMAIL) buildAdmin();
      });
    } catch (e) {}
  }

  var tries = 0;
  (function wait() {
    if (typeof sb !== 'undefined' && sb && sb.rpc) { start(); return; }
    if (++tries > 100) return;
    setTimeout(wait, 200);
  })();
})();
;
/* gate8-play.js — the free lesson opens in the app's own player, not a look-alike.
   Why: a subscriber solves a lesson in the app's own screen (#quizPlay, drawn by startLesson/renderQuiz/
   pickAns in app2.js). The free lesson used to open in a separate overlay, so the card, the counter,
   صح/غلط, الشرح, the ending and the best-score line all looked different.
   How: this file only fills the app's own data (quizAll + the lesson's questions) and then calls the
   app's own startLesson. Everything the student sees is drawn by the app itself, so it matches a
   subscriber's screen by construction.
   New file, no edits to any app file.
   Undo: delete <script src="gate8-play.js?v=1"></script> from index.html (gate8 falls back to its own overlay). */
(function () {
  if (window.__FC_PLAY) return;

  var FREE = null;          // {subject, lesson, rows} while the free lesson is open
  var armed = false;

  function $(id) { return document.getElementById(id); }
  function mkId(subject, lesson, i) { return 'fc:' + subject + '|' + lesson + '|' + i; }

  // the app shows a lesson's questions oldest first; free_samples_v1 sends them in another order,
  // so line them up here (ties keep their order) and the counter and the order match a subscriber's
  function byCreated(list) {
    return list.slice().sort(function (a, b) {
      var x = (a && a.created_at) ? String(a.created_at) : '';
      var y = (b && b.created_at) ? String(b.created_at) : '';
      if (x === y) return 0;
      if (!x) return 1;
      if (!y) return -1;
      return x < y ? -1 : 1;
    });
  }

  // a non-subscriber has no row to save an answer to, so the app's save call is a quiet no-op here.
  // (a subscriber never reaches this file: gate8 stops for them before any of this.)
  function armNoSave() {
    if (armed || typeof sb === 'undefined' || !sb || !sb.from) return;
    var real = sb.from.bind(sb);
    sb.from = function (table) {
      var api = real(table);
      if (table === 'quiz_answers' && api && api.upsert) {
        api.upsert = function () { return Promise.resolve({ data: null, error: null }); };
      }
      return api;
    };
    armed = true;
  }

  function origStart() {
    var f = window.__FC_ORIG_START || window.startLesson;
    return f;
  }

  function start(retry) {
    if (!FREE) return;
    var rows = FREE.rows;
    var all = rows.slice();
    var subj = null;
    ((FREE.catalog && FREE.catalog.subjects) || []).forEach(function (s) { if (s.subject === FREE.subject) subj = s; });
    if (subj) {
      (subj.lessons || []).forEach(function (L) {
        if (L.lesson === FREE.lesson) return;
        for (var i = 0; i < (L.n || 0); i++) {
          all.push({ id: mkId(FREE.subject, L.lesson, i), subject: FREE.subject, lesson: L.lesson, icon: subj.icon || '📘' });
        }
      });
    }
    quizAll = all;                     // the whole subject, so the app's own score line counts right
    if (!quizMine) quizMine = {};
    quizSubject = FREE.subject;
    origStart()(FREE.lesson, !!retry); // the app's own player does the rest
  }

  function backToCatalog() {
    FREE = null;
    var play = $('quizPlay'); if (play) play.classList.add('hidden');
    var les = $('quizLessons'); if (les) les.classList.add('hidden');
  }

  window.__FC_PLAY = function (subject, lesson, qs, catalog) {
    if (!qs || !qs.length) return;
    armNoSave();
    var rows = byCreated(qs).map(function (q, i) {
      return { id: q.id || mkId(subject, lesson, i), subject: q.subject || subject, lesson: q.lesson || lesson,
               question: q.question, options: q.options, answer: q.answer, explanation: q.explanation,
               icon: q.icon, created_at: q.created_at };
    });
    FREE = { subject: subject, lesson: lesson, rows: rows, catalog: catalog };
    start(false);
  };

  // the ending's «🔁 أعيد الحل من الأول» calls the app's startLesson; send it back here
  // while the free lesson is the one open
  function hookStart() {
    if (typeof window.startLesson !== 'function' || window.startLesson.__fcHooked) return true;
    window.__FC_ORIG_START = window.startLesson;
    var wrapped = function (lesson, retry) {
      if (FREE && quizSubject === FREE.subject && (lesson === FREE.lesson || lesson === null)) return start(retry);
      return window.__FC_ORIG_START.apply(this, arguments);
    };
    wrapped.__fcHooked = 1;
    window.startLesson = wrapped;
    return true;
  }
  // «⬅️ رجوع للدروس» under the player goes back to the catalog, not to the app's own list
  function hookBack() {
    if (typeof window.renderLessons !== 'function' || window.renderLessons.__fcHooked) return true;
    var orig = window.renderLessons;
    var wrapped = function (name) {
      if (FREE && name === FREE.subject) { backToCatalog(); return; }
      return orig.apply(this, arguments);
    };
    wrapped.__fcHooked = 1;
    window.renderLessons = wrapped;
    return true;
  }
  function hookAll() { return hookStart() && hookBack(); }
  if (!hookAll()) {
    var t = setInterval(function () { if (hookAll()) clearInterval(t); }, 40);
    setTimeout(function () { clearInterval(t); }, 15000);
  }
})();
;
/* gate9-scroll.js — the content box scrolls inside itself; the header and the bottom bar stay put.
   Why: the non-subscriber's questions tab is drawn by gate8 inside #quizScreen. The app's own CSS makes
   that box flex, and gate8's catalog is taller than the screen (a subject with 11 lessons is 1117px on a
   390x844 phone), so the list could not be reached at all — the page itself is locked at 100dvh with
   overflow hidden. This file only gives that box its own scrollbar. Nothing about the look changes.
   New file, no edits to any app file.
   Undo: delete <script src="gate9-scroll.js?v=1"></script> from index.html */
(function () {
  if (window.__gate9) return;
  window.__gate9 = 1;
  var css = [
    /* the catalog scrolls in its own box */
    '#quizScreen>#fcQuiz.on{display:flex;flex-direction:column;flex:1 1 0;min-height:0;',
    'overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:10px}',
    '#quizScreen>#fcQuiz.on>.card{flex:0 0 auto}',
    /* the same for the files tab and the study/chat lists if their own box ever overflows */
    '#filesScreen>div:not(.hidden),#chatScreen>div:not(.hidden),#campScreen>div:not(.hidden){min-height:0}'
  ].join('');
  function add() {
    if (document.getElementById('gate9-scroll')) return;
    var s = document.createElement('style');
    s.id = 'gate9-scroll';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  add();
  setTimeout(add, 500);
})();
;
/* gate10-cards.js — the non-subscriber's subjects and lessons look like the app's own tiles.
   Why: gate8 drew them as one wide row after another with a long progress line under each. The app's
   own files tab is a 3-column tile grid (#filesTiles), so the same tiles are used here: same card,
   same colours, same corners, same spacing. A lock replaces the free/open word where it is locked.
   New file, no edits to any app file.
   Undo: delete <script src="gate10-cards.js?v=1"></script> from index.html */
(function () {
  if (window.__gate10) return;
  window.__gate10 = 1;
  var css = [
    '#fcQuiz .fctiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:6px}',
    '#fcQuiz .fctiles>button.subj{margin:0;padding:12px 8px;min-height:96px;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;text-align:center;gap:2px}',
    '#fcQuiz .fctiles>button.subj .t{font-size:.92rem;line-height:1.35;word-break:break-word}',
    '#fcQuiz .fctiles>button.subj .m{font-size:.7rem;margin-top:4px;opacity:.9}',
    '#fcQuiz .fctiles>button.subj .bar{display:none}',
    '@media (max-width:360px){#fcQuiz .fctiles{grid-template-columns:repeat(2,1fr)}}'
  ].join('');
  function add() {
    if (document.getElementById('gate10-cards')) return;
    var s = document.createElement('style');
    s.id = 'gate10-cards';
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  add();
  setTimeout(add, 600);
})();
;
/* gate11-free-admin.js — the free-content controls get their own clear corner in the admin screen.
   Why: the free card was mixed in with the other admin cards and read as a wall of rows on a phone.
   What: it is moved to the top of the admin screen, titled «🎁 المجاني», given a «اقفل المجاني كله»
   button, and every subject becomes its own block: a checkbox next to every lesson and every file,
   one «حفظ» button that saves the whole block, and a line showing how many are open now.
   Any number of lessons and files can be open in the same subject (free_set_many).
   New file, no edits to any app file. Admin only: it does nothing unless the admin card exists.
   Undo: delete <script src="gate11-free-admin.js?v=1"></script> from index.html */
(function () {
  if (window.__gate11) return;
  window.__gate11 = 1;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function rpc(name, args) {
    try { return Promise.resolve(sb.rpc(name, args)).then(function (r) { return (r && !r.error) ? r.data : null; }, function () { return null; }); }
    catch (e) { return Promise.resolve(null); }
  }
  function fmtSize(n) { return n ? Math.round(n / 1024) + ' كيلو' : ''; }

  function css() {
    if (document.getElementById('gate11Style')) return;
    var s = document.createElement('style');
    s.id = 'gate11Style';
    s.textContent = [
      '#freeCard{border:1px solid rgba(251,191,36,.45);border-radius:16px}',
      '#freeCard>h3{font-size:1.05rem}',
      '#freeCard .fbody{display:none}',                    /* the old rows are replaced by this file */
      '#freeCard .g11all{display:block;width:100%;padding:12px;border-radius:12px;background:#ef4444;color:#fff;',
      'border:0;font-weight:800;font-family:inherit;font-size:.95rem;margin:2px 0 10px;cursor:pointer}',
      '#freeCard .g11all[disabled]{opacity:.6}',
      '#freeCard .g11sec{display:block;margin:16px 0 4px;font-size:.95rem;font-weight:800;color:#fbbf24}',
      '#freeCard .g11blk{background:rgba(148,163,184,.10);border:1px solid rgba(148,163,184,.18);',
      'border-radius:14px;padding:10px;margin-top:8px}',
      '#freeCard .g11subj{font-weight:800;color:#fbbf24;font-size:.95rem}',
      '#freeCard .g11cnt{font-size:.76rem;color:#cbd5e1;margin:2px 0 6px}',
      '#freeCard .g11row{display:flex;align-items:center;gap:9px;padding:8px 6px;border-radius:10px;font-size:.86rem;line-height:1.45}',
      '#freeCard .g11row:active{background:rgba(251,191,36,.10)}',
      '#freeCard .g11row input{width:20px;height:20px;flex:none;accent-color:#22c55e}',
      '#freeCard .g11row span{flex:1;word-break:break-word}',
      '#freeCard .g11save{width:100%;margin-top:8px;padding:11px;border-radius:11px;border:0;',
      'background:#22c55e;color:#052e16;font-weight:800;font-family:inherit;font-size:.9rem;cursor:pointer}',
      '#freeCard .g11save[disabled]{opacity:.6}',
      '#freeCard .g11note{font-size:.78rem;color:#86efac;margin-top:6px;min-height:1em}'
    ].join('');
    document.head.appendChild(s);
  }

  function box() {
    var card = $('freeCard');
    if (!card) return null;
    var b = document.getElementById('g11box');
    if (!b) { b = el('div'); b.id = 'g11box'; card.appendChild(b); }
    return b;
  }

  function block(kind, subject, options, openNow, onChange) {
    var wrap = el('div', 'g11blk');
    wrap.appendChild(el('div', 'g11subj', subject));
    wrap.appendChild(el('div', 'g11cnt', openNow.length ? ('مفتوح دلوقتي: ' + openNow.length) : 'مقفول كله'));
    var boxes = [];
    options.forEach(function (o) {
      var row = el('label', 'g11row');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = o.value;
      cb.checked = openNow.map(String).indexOf(String(o.value)) > -1;
      row.appendChild(cb);
      row.appendChild(el('span', null, o.text));
      wrap.appendChild(row);
      boxes.push(cb);
    });
    var save = el('button', 'g11save', 'حفظ');
    save.type = 'button';
    var note = el('div', 'g11note', '');
    save.onclick = function () {
      save.disabled = true;
      var refs = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      rpc('free_set_many', { p_kind: kind, p_subject: subject, p_refs: refs }).then(function (d) {
        save.disabled = false;
        if (d && d.ok) { note.textContent = 'اتحفظ ✓ (' + (d.count || 0) + ' مفتوح)'; if (onChange) onChange(); }
        else note.textContent = 'مش اتحفظ. جرّب تاني.';
      });
    };
    wrap.appendChild(save);
    wrap.appendChild(note);
    return wrap;
  }

  function render() {
    var b = box();
    if (!b) return;
    rpc('free_admin_list').then(function (d) {
      b.textContent = '';
      if (!d || d.denied) { b.appendChild(el('div', 'g11cnt', 'مش مسموح.')); return; }
      var all = el('button', 'g11all', '🔒 اقفل المجاني كله');
      all.type = 'button';
      all.onclick = function () {
        all.disabled = true;
        var jobs = [];
        (d.lessons || []).forEach(function (s) { jobs.push(rpc('free_set_many', { p_kind: 'lesson', p_subject: s.subject, p_refs: [] })); });
        (d.files || []).forEach(function (s) { jobs.push(rpc('free_set_many', { p_kind: 'file', p_subject: s.subject, p_refs: [] })); });
        Promise.all(jobs).then(function () { all.disabled = false; render(); });
      };
      b.appendChild(all);

      b.appendChild(el('div', 'g11sec', '📚 الدروس'));
      (d.lessons || []).forEach(function (s) {
        var opts = (s.options || []).map(function (l) { return { value: l, text: l }; });
        b.appendChild(block('lesson', s.subject, opts, s.free || [], render));
      });

      b.appendChild(el('div', 'g11sec', '📄 الملفات'));
      (d.files || []).forEach(function (s) {
        var opts = (s.options || []).map(function (f) { return { value: f.id, text: f.title + (f.size ? ' (' + fmtSize(f.size) + ')' : '') }; });
        b.appendChild(block('file', s.subject, opts, s.free || [], render));
      });
    });
  }

  function place() {
    var card = $('freeCard');
    if (!card) return;
    var scr = $('adminScreen');
    if (scr && scr.firstElementChild !== card) scr.insertBefore(card, scr.firstElementChild);
    var h = card.querySelector('h3');
    if (h && h.textContent.trim() !== '🎁 المجاني') h.textContent = '🎁 المجاني';
    if (!document.getElementById('g11box')) render();
  }

  function boot() { css(); place(); setInterval(place, 1500); }
  setTimeout(boot, 1500);
  setTimeout(boot, 4000);
})();
;
/* gate15-free-menu.js — «🎁 الأسئلة والملازم المجانية» تبقى خانة في قائمة ⋯ بتاعة لوحة الأدمن،
   ومش بتظهر غير لما تدوس عليها.
   ليه: كارت «🎁 المجاني» كان أول حاجة في لوحة الأدمن، فبيبان فوق كل قسم (المعسكرات، الإحصائيات،
   الأسئلة، الملازم، الإشعارات، الآراء) وبيزق القسم نفسه لتحت.
   إيه: الكارت بيتخفي خالص، وبيتضاف عنصر جديد في دراور ⋯ جوه «المحتوى»، ولما تدوس عليه الكارت
   بيفتح على الشاشة كلها بزرار «رجوع».
   ملف جديد، مفيش أي تعديل على أي ملف موجود. للأدمن بس: لو الكارت مش موجود (طالب عادي) الملف مبيعملش حاجة.
   الرجوع: امسح سطر <script src="gate15-free-menu.js?v=1"></script> من index.html */
(function () {
  if (window.__gate15) return;
  window.__gate15 = 1;

  var ITEM_ID = 'g15freeItem';
  var OPEN_CLS = 'g15freeOpen';

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function css() {
    if ($('g15Style')) return;
    var s = el('style');
    s.id = 'g15Style';
    s.textContent = [
      /* الكارت مخفي في كل الأقسام */
      '#freeCard{display:none!important}',
      /* ولما يتفتح من القائمة: شاشة كاملة */
      '#freeCard.' + OPEN_CLS + '{display:block!important;position:fixed!important;inset:0;z-index:120;margin:0;',
      'max-width:none;border-radius:0;border:0;overflow-y:auto;background:#1b1245!important;',
      'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;',
      'padding:14px 14px calc(24px + env(safe-area-inset-bottom))}',
      '#freeCard.' + OPEN_CLS + ' .g15back{position:sticky;top:0;z-index:2;display:block;width:100%;',
      'padding:11px;margin:0 0 10px;border:0;border-radius:13px;background:rgba(148,163,184,.22);',
      'color:#f1f5f9;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      /* عنصر القائمة */
      '#admDr .it.g15new .ic{background:rgba(251,191,36,.18)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function closeOverlay() {
    var card = $('freeCard');
    if (card) card.classList.remove(OPEN_CLS);
    document.documentElement.style.overflow = '';
  }
  function openOverlay() {
    var card = $('freeCard');
    if (!card) return;
    card.classList.add(OPEN_CLS);
    if (!card.querySelector('.g15back')) {
      var back = el('button', 'g15back', '⬅️ رجوع للوحة');
      back.type = 'button';
      back.onclick = closeOverlay;
      card.insertBefore(back, card.firstChild);
    }
    card.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
  }

  function addItem() {
    var list = document.querySelector('#admDr .ls');
    if (!list || $('g15freeItem')) return !!$('g15freeItem');
    if (!$('freeCard')) return false;                 // admin only
    var it = el('button', 'it g15new');
    it.type = 'button';
    it.id = ITEM_ID;
    var ic = el('span', 'ic', '🎁');
    var lb = el('span', 'lb', 'الأسئلة والملازم المجانية');
    it.appendChild(ic); it.appendChild(lb);
    it.onclick = function () {
      var dr = $('admDr');
      if (dr) dr.classList.remove('on');
      var bk = $('admBk');
      if (bk) bk.classList.remove('on');
      openOverlay();
    };
    /* جوه مجموعة «المحتوى» لو لقيناها، وإلا آخر القائمة */
    var kids = list.children, put = null;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].classList.contains('grp') && /المحتوى/.test(kids[i].textContent || '')) { put = kids[i]; break; }
    }
    if (put) {
      var n = put.nextElementSibling;
      while (n && !n.classList.contains('grp')) { put = n; n = n.nextElementSibling; }
      if (put.nextSibling) list.insertBefore(it, put.nextSibling); else list.appendChild(it);
    } else {
      list.appendChild(it);
    }
    return true;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItem() || ++tries > 400) clearInterval(iv);
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
;
/* gate16-account-menu.js — «الاشتراك والرموز» و«الأجهزة والحسابات» يبقوا أقسام في قائمة ⋯
   بتاعة لوحة الأدمن، وتأكيد قبل أي عملية خطيرة.
   ليه: الكروت دي كانت بتتزق جوه اللوحة مع باقي الأقسام، والأزرار الخطيرة (تصفير الأجهزة،
   إلغاء رمز، إيقاف طالب، قفل المجاني كله) كانت بتنفذ من أول دوسة.
   إيه: الكروت بتتخفي من اللوحة، وبيتضاف عنصرين في دراور ⋯ («الاشتراك والرموز» و«الأجهزة والحسابات»)،
   ولما تدوس على واحد الكروت بتفتح على الشاشة كلها بزرار «رجوع». وأي عملية خطيرة بتعدي على
   رسالة تأكيد فيها زرارين: تأكيد / إلغاء.
   ملف جديد، مفيش أي تعديل على أي ملف موجود. للأدمن بس: لو الكروت مش موجودة (طالب عادي) الملف مبيعملش حاجة.
   الرجوع: امسح سطر <script src="gate16-account-menu.js?v=1"></script> من index.html */
(function () {
  if (window.__gate16) return;
  window.__gate16 = 1;

  var SECTIONS = [
    { key: 'lock', label: 'الاشتراك والرموز', icon: '🔐', cards: ['lockCard'], after: 'acc' },
    { key: 'acc',  label: 'الأجهزة والحسابات', icon: '📱', cards: ['accCard', 'devCard'], after: 'acc' }
  ];
  var SHEET = 'g16sheet', CF = 'g16cf', OPEN = 'g16on';
  var moved = [];            // [{el, parent, next}]

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function css() {
    if ($('g16Style')) return;
    var s = el('style');
    s.id = 'g16Style';
    s.textContent = [
      /* الكروت التلاتة مخفية من اللوحة */
      '#adminScreen #lockCard,#adminScreen #accCard,#adminScreen #devCard{display:none!important}',
      /* شاشة القسم */
      '#' + SHEET + '{display:none;position:fixed;inset:0;z-index:130;background:#1b1245!important;',
      'overflow-y:auto;padding:14px 14px calc(24px + env(safe-area-inset-bottom));',
      'backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
      '#' + SHEET + '.' + OPEN + '{display:block}',
      '#' + SHEET + ' .g16back{position:sticky;top:0;z-index:2;display:block;width:100%;padding:11px;',
      'margin:0 0 10px;border:0;border-radius:13px;background:rgba(148,163,184,.22);color:#f1f5f9;',
      'font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SHEET + '>.card{margin-bottom:14px}',
      /* رسالة التأكيد */
      '#' + CF + '{display:none;position:fixed;inset:0;z-index:150;background:rgba(5,3,20,.72);',
      'align-items:center;justify-content:center;padding:18px}',
      '#' + CF + '.' + OPEN + '{display:flex}',
      '#' + CF + ' .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff;direction:rtl;font-family:inherit}',
      '#' + CF + ' .tt{font-weight:800;font-size:1.02rem;margin-bottom:8px;color:#fde68a}',
      '#' + CF + ' .ms{font-size:.9rem;line-height:1.7;margin-bottom:14px}',
      '#' + CF + ' .row{display:flex;gap:8px}',
      '#' + CF + ' button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + CF + ' .ok{background:#ef4444;color:#fff}',
      '#' + CF + ' .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      /* عناصر القائمة */
      '#admDr .it.g16new .ic{background:rgba(124,58,237,.22)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function anyCard() { return !!( $('lockCard') || $('accCard') || $('devCard') ); }

  /* ---------- شاشة القسم ---------- */
  function sheet() {
    var sh = $(SHEET);
    if (sh) return sh;
    sh = el('div'); sh.id = SHEET;
    var back = el('button', 'g16back', '⬅️ رجوع للوحة');
    back.type = 'button';
    back.onclick = closeSheet;
    sh.appendChild(back);
    document.body.appendChild(sh);
    return sh;
  }
  function openSheet(key) {
    var sec = null;
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].key === key) sec = SECTIONS[i];
    if (!sec) return;
    var sh = sheet();
    moved = [];
    sec.cards.forEach(function (id) {
      var c = $(id);
      if (!c) return;
      moved.push({ el: c, parent: c.parentNode, next: c.nextSibling });
      sh.appendChild(c);
      c.style.display = '';
    });
    sh.classList.add(OPEN);
    document.documentElement.style.overflow = 'hidden';
    sh.scrollTop = 0;
  }
  function closeSheet() {
    var sh = $(SHEET);
    if (!sh) return;
    moved.forEach(function (m) {
      try {
        if (m.next && m.next.parentNode === m.parent) m.parent.insertBefore(m.el, m.next);
        else m.parent.appendChild(m.el);
      } catch (e) {}
      m.el.style.display = '';
    });
    moved = [];
    sh.classList.remove(OPEN);
    document.documentElement.style.overflow = '';
  }

  /* ---------- رسالة التأكيد ---------- */
  function ask(title, msg, onYes) {
    var box = $(CF);
    if (!box) {
      box = el('div'); box.id = CF;
      box.addEventListener('click', function (e) { if (e.target === box) closeCf(); });
      document.body.appendChild(box);
    }
    box.textContent = '';
    var bx = el('div', 'bx');
    bx.appendChild(el('div', 'tt', title));
    bx.appendChild(el('div', 'ms', msg));
    var row = el('div', 'row');
    var no = el('button', 'no', 'إلغاء');
    no.type = 'button'; no.onclick = closeCf;
    var ok = el('button', 'ok', 'تأكيد');
    ok.type = 'button';
    ok.onclick = function () { closeCf(); try { onYes(); } catch (e) {} };
    row.appendChild(ok); row.appendChild(no);
    bx.appendChild(row);
    box.appendChild(bx);
    box.classList.add(OPEN);
  }
  function closeCf() { var b = $(CF); if (b) b.classList.remove(OPEN); }

  /* ---------- اعتراض الأزرار الخطيرة ---------- */
  var DANGER = [
    { re: /صفّر الأجهزة/, t: 'تصفير أجهزة الاشتراك', m: 'ده هيقفل المحتوى على كل أجهزة صاحب الرمز لحد ما يفعّل من جديد. متأكد؟' },
    { re: /إلغاء الرمز/,   t: 'إلغاء الرمز',            m: 'الرمز هيتلغي نهائي ومش هينفع يتفعّل تاني. متأكد؟' },
    { re: /إيقاف الطالب/,  t: 'إيقاف الطالب',           m: 'حساب الطالب هيتوقف. متأكد؟' },
    { re: /اقفل المجاني كله/, t: 'قفل كل المجاني',      m: 'كل الدروس والملفات المجانية هتتقفل لكل المواد. متأكد؟' }
  ];
  document.addEventListener('click', function (e) {
    try {
      var t = e.target;
      var b = (t && t.closest) ? t.closest('button') : null;
      if (!b) return;
      if (window.__g16pass === b) { window.__g16pass = null; return; }
      var txt = (b.textContent || '').trim();
      if (!txt) return;
      for (var i = 0; i < DANGER.length; i++) {
        if (DANGER[i].re.test(txt)) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          (function (btn, d) {
            ask(d.t, d.m, function () { window.__g16pass = btn; btn.click(); });
          })(b, DANGER[i]);
          return;
        }
      }
    } catch (err) {}
  }, true);

  /* ---------- عناصر القائمة ---------- */
  function addItems() {
    var list = document.querySelector('#admDr .ls');
    if (!list || !anyCard()) return false;
    var done = true;
    SECTIONS.forEach(function (sec) {
      var id = 'g16item-' + sec.key;
      if ($(id)) return;
      var anchor = list.querySelector('.it[data-t="' + sec.after + '"]');
      if (!anchor) { done = false; return; }
      var it = el('button', 'it g16new');
      it.type = 'button'; it.id = id;
      it.appendChild(el('span', 'ic', sec.icon));
      it.appendChild(el('span', 'lb', sec.label));
      it.onclick = function () {
        var dr = $('admDr'); if (dr) dr.classList.remove('on');
        var bk = $('admBk'); if (bk) bk.classList.remove('on');
        openSheet(sec.key);
      };
      list.insertBefore(it, anchor.nextSibling);
      done = false;
    });
    return done;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItems() || ++tries > 400) clearInterval(iv);
    }, 250);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { closeCf(); closeSheet(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
;
/* gate17: بيخلي «المادة» المختارة في كارت رفع الملزمة تتحفظ في العمود subject (من غير لمس أي ملف أساسي) */
(function(){
  var NEW = '__new';
  function sbRef(){ try{ if (typeof sb !== 'undefined' && sb) return sb; }catch(e){} return window.sb || null; }
  function val(selId, newId){
    var s = document.getElementById(selId);
    if (!s) return '';
    var v = String(s.value || '').trim();
    if (v === NEW){
      var n = document.getElementById(newId);
      v = n ? String(n.value || '').trim() : '';
    }
    return v;
  }
  function subjectFor(payload){
    try{
      var p = String((payload && payload.path) || '');
      if (p.indexOf('link:') === 0) return val('lkSubj', 'lkNew');
      return val('upSubj', 'upNew');
    }catch(e){ return ''; }
  }
  function patch(){
    var c = sbRef();
    if (!c || typeof c.from !== 'function' || c.__g17patched) return;
    var of = c.from.bind(c);
    c.from = function(t){
      var q = of(t);
      try{
        if (t === 'lecture_files' && q && typeof q.insert === 'function'){
          var oi = q.insert.bind(q);
          q.insert = function(v){
            try{
              if (v && !Array.isArray(v) && !v.subject){
                var s = subjectFor(v);
                if (s) v.subject = s;
              }
            }catch(e){}
            return oi(v);
          };
        }
      }catch(e){}
      return q;
    };
    c.__g17patched = true;
  }
  setInterval(patch, 700);
  window.__g17 = { patched: function(){ var c = sbRef(); return !!(c && c.__g17patched); } };
})();
;
/* gate18-accounts-split.js — فصل شاشات الأدمن التلاتة من غير لمس أي ملف قديم.
   الحسابات = #accCard زي ما هي (أصحاب اليوزر والباسورد).
   الأجهزة والحسابات = عدادات المشتركين + قايمة المشتركين بالرموز + #devCard.
   الاشتراك والرموز = توليد + إعدادات + تحديث + سطر «رموز متاحة: N» بس.
   الرجوع: امسح سطر <script src="gate18-accounts-split.js?v=1"></script> من index.html */
(function () {
  if (window.__gate18) return;
  window.__gate18 = 1;

  var SHEET = 'g16sheet', OPEN = 'g16on', PANEL = 'g18subs';
  var rows = [], loading = false, loadedOnce = false, lastLoad = 0;

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function open16() { var s = $(SHEET); return !!(s && s.classList.contains(OPEN)); }

  function css() {
    if ($('g18Style')) return;
    var s = el('style'); s.id = 'g18Style';
    s.textContent = [
      '#adminScreen #accCard{display:block!important}',
      '#g16sheet #accCard{display:none!important}',
      '#lockCard .lkStats{display:none!important}',
      '#lockCard #lockList{display:none!important}',
      '#g18free{margin:8px 0;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.08);',
      'border:1px solid rgba(196,181,253,.22);color:#fde68a;font-size:.88rem;font-weight:800}',
      '#' + PANEL + '{margin:0 0 14px;direction:rtl;font-family:inherit}',
      '#' + PANEL + ' .g18h{display:block;margin:0 0 8px}',
      '#' + PANEL + ' .g18h h3{display:block;margin:0 0 6px;font-size:1rem;line-height:1.6;color:#fde68a}',
      '#' + PANEL + ' .g18h button{margin:0;padding:7px 12px;border:0;border-radius:11px;',
      'background:rgba(148,163,184,.24);color:#f1f5f9;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer;width:auto;display:inline-block;margin:0}',
      '#' + PANEL + ' .g18st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}',
      '#' + PANEL + ' .g18st>div{background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:10px 6px;text-align:center;color:#c4b5fd;font-size:.76rem}',
      '#' + PANEL + ' .g18st b{display:block;font-size:1.35rem;color:#fde68a}',
      '#' + PANEL + ' .g18row{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:10px 12px;margin-bottom:8px;color:#f5f3ff}',
      '#' + PANEL + ' .g18top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}',
      '#' + PANEL + ' .g18cd{direction:ltr;font-family:ui-monospace,monospace;font-size:.95rem;font-weight:800;color:#fff}',
      '#' + PANEL + ' .g18tag{font-size:.72rem;font-weight:800;padding:3px 9px;border-radius:999px;',
      'background:rgba(148,163,184,.25);color:#e2e8f0}',
      '#' + PANEL + ' .g18tag.act{background:rgba(16,185,129,.25);color:#a7f3d0}',
      '#' + PANEL + ' .g18tag.free{background:rgba(251,191,36,.22);color:#fde68a}',
      '#' + PANEL + ' .g18meta{font-size:.82rem;color:#c4b5fd;display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}',
      '#' + PANEL + ' .g18meta b{color:#fff}',
      '#' + PANEL + ' .g18ops{display:flex;gap:8px}',
      '#' + PANEL + ' .g18ops button{flex:1;margin:0;padding:9px;border:0;border-radius:11px;font-family:inherit;',
      'font-size:.82rem;font-weight:800;cursor:pointer}',
      '#' + PANEL + ' .g18rst{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#' + PANEL + ' .g18rev{background:rgba(239,68,68,.85);color:#fff}',
      '#' + PANEL + ' .g18empty{color:#c4b5fd;font-size:.88rem;padding:8px 2px}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function tagOf(st) {
    if (st === 'active') return ['act', 'شغال'];
    if (st === 'unused') return ['free', 'متاح'];
    if (st === 'revoked') return ['', 'ملغي'];
    return ['', 'خلص'];
  }
  function counts() {
    var c = { free: 0, act: 0, exp: 0 };
    rows.forEach(function (r) { if (r.status === 'unused') c.free++; else if (r.status === 'active') c.act++; else c.exp++; });
    return c;
  }

  function freeLine() {
    var lc = $('lockCard'); if (!lc) return;
    var box = $('g18free');
    if (!box) {
      box = el('div'); box.id = 'g18free';
      var m = $('lockMain');
      if (m && m.parentNode === lc) lc.insertBefore(box, m); else lc.appendChild(box);
    }
    var c = counts();
    box.textContent = 'رموز متاحة: ' + c.free + (loadedOnce ? '' : ' (بتحدّث...)');
  }

  function panel() {
    var sh = $(SHEET); if (!sh) return null;
    var p = $(PANEL);
    if (!p) { p = el('div'); p.id = PANEL; p.style.display = 'none'; sh.appendChild(p); }
    var dev = $('devCard');
    if (dev && dev.parentNode === sh && p.nextSibling !== dev) sh.insertBefore(p, dev);
    else if (p.parentNode !== sh) sh.appendChild(p);
    return p;
  }

  function rowSig(r) {
    return [r.status, r.nick, r.days_left, r.devices, r.max, r.days].join('|');
  }
  function buildRow(r) {
    var t = tagOf(r.status);
    var row = el('div', 'g18row');
    var top = el('div', 'g18top');
    top.appendChild(el('div', 'g18cd', String(r.code || '')));
    top.appendChild(el('span', 'g18tag ' + t[0], t[1]));
    row.appendChild(top);
    var meta = el('div', 'g18meta');
    if (r.nick) {
      meta.appendChild(el('b', null, String(r.nick)));
      if (r.status === 'active') meta.appendChild(el('span', null, 'فاضل ' + r.days_left + ' يوم'));
    } else {
      meta.appendChild(el('span', null, 'لسه ما اتفاعلش · ' + r.days + ' يوم'));
    }
    meta.appendChild(el('span', null, 'أجهزة ' + (r.devices || 0) + '/' + (r.max || 2)));
    row.appendChild(meta);
    var ops = el('div', 'g18ops');
    if (r.nick && (r.devices || 0) > 0) {
      var b1 = el('button', 'g18rst', '📱 صفّر الأجهزة'); b1.type = 'button';
      b1.onclick = function () { act('lock_admin_reset_devices', { p_nick: r.nick }, 'تصفير أجهزة ' + r.nick + '؟ المحتوى هيقفل على أجهزته لحد ما يفعّل من جديد.'); };
      ops.appendChild(b1);
    }
    if (r.status !== 'revoked') {
      var b2 = el('button', 'g18rev', 'إلغاء الرمز'); b2.type = 'button';
      b2.onclick = function () { act('lock_admin_revoke', { p_code: r.code }, 'إلغاء الرمز ' + r.code + ' نهائيًا؟'); };
      ops.appendChild(b2);
    }
    if (ops.children.length) row.appendChild(ops);
    return row;
  }
  /* بنرسم الكروت مرة واحدة، وبعد كده بنحدّث الكارت اللي اتغير بس —
     مفيش مسح للقايمة كلها، مفيش تغيير ترتيب، ومفيش وميض. */
  function paint() {
    freeLine();
    var p = $(PANEL); if (!p) return;
    var c = counts();
    var h = p.querySelector('.g18h');
    if (!h) {
      h = el('div', 'g18h');
      h.appendChild(el('h3', null, 'المشتركين'));
      var rf = el('button', null, 'تحديث'); rf.type = 'button';
      rf.onclick = function () { load(); };
      h.appendChild(rf);
      p.appendChild(h);
    }
    var st = p.querySelector('.g18st');
    if (!st) {
      st = el('div', 'g18st');
      [['رموز متاحة', c.free], ['اشتراك شغال', c.act], ['خلص/ملغي', c.exp]].forEach(function (x) {
        var d = el('div');
        d.appendChild(el('b', null, String(x[1])));
        d.appendChild(document.createTextNode(x[0]));
        st.appendChild(d);
      });
      p.appendChild(st);
    } else {
      var vals = [c.free, c.act, c.exp];
      [].slice.call(st.children).forEach(function (d, i) {
        var b = d.querySelector('b');
        if (b && typeof vals[i] !== 'undefined' && b.textContent !== String(vals[i])) b.textContent = String(vals[i]);
      });
    }
    if (!rows.length) {
      [].slice.call(p.querySelectorAll('.g18row')).forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); });
      if (!p.querySelector('.g18empty')) p.appendChild(el('div', 'g18empty', 'مفيش مشتركين لسه.'));
      return;
    }
    var emp = p.querySelector('.g18empty');
    if (emp && emp.parentNode) emp.parentNode.removeChild(emp);
    var byCode = {};
    [].slice.call(p.querySelectorAll('.g18row')).forEach(function (x) { byCode[x.getAttribute('data-code')] = x; });
    var seen = {};
    rows.forEach(function (r) {
      var code = String(r.code || '');
      seen[code] = 1;
      var sig = rowSig(r);
      var old = byCode[code];
      if (old && old.getAttribute('data-sig') === sig) return;
      var nw = buildRow(r);
      nw.setAttribute('data-code', code);
      nw.setAttribute('data-sig', sig);
      if (old && old.parentNode) old.parentNode.replaceChild(nw, old);
      else p.appendChild(nw);
    });
    Object.keys(byCode).forEach(function (code) {
      if (!seen[code]) { var x = byCode[code]; if (x.parentNode) x.parentNode.removeChild(x); }
    });
  }

  function act(name, args, msg) {
    if (!window.__gate16) { if (!window.confirm(msg)) return; }
    Promise.resolve(sb.rpc(name, args)).then(function (r) {
      var d = r && r.data;
      if (d && d.denied) { window.alert('مرفوض: لازم تكون داخل بحساب الأدمن.'); return; }
      return load();
    }, function () { window.alert('مش قادر أنفذ. جرّب تحديث.'); });
  }

  function load() {
    if (loading || typeof sb === 'undefined' || !sb) return;
    loading = true;
    Promise.resolve(sb.rpc('lock_admin_list', {})).then(function (r) {
      var d = r && r.data;
      rows = (Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : [])) || [];
      loadedOnce = true;
      lastLoad = Date.now();
      paint();
    }, function () {}).then(function () { loading = false; });
  }

  function tick() {
    try {
      css();
      var acc = $('accCard'), scr = $('adminScreen'), sh = $(SHEET);
      if (acc && scr && acc.parentNode !== scr && !open16()) scr.appendChild(acc);
      var p = panel();
      if (!p) return;
      var dev = $('devCard');
      var inAcc = !!(open16() && dev && dev.parentNode === sh);
      p.style.display = inAcc ? '' : 'none';
      var lockIn = !!($('lockCard') && $('lockCard').parentNode === sh);
      var inLock = !!(open16() && lockIn);
      if ((inAcc || inLock) && (!loadedOnce || Date.now() - lastLoad > 15000)) load();
      if (inAcc && !p.childNodes.length) paint();
      freeLine();
    } catch (e) {}
  }

  setInterval(tick, 800);
  window.__g18 = { rows: function () { return rows; }, reload: load };
})();
;
/* gate19-drafts.js — قسم «المسودات» في لوحة الأدمن.
   ليه: الأدمن بيجهّز الملازم والأسئلة على السيستم، والطلبة مش شايفينها، لحد ما يدوس «نشر».
   إيه: بند «المسودات» في قائمة ⋯ بيفتح شاشة لوحدها بزرار «رجوع للوحة» (نفس نمط gate16/gate18).
   جواها المواد ← دروسها وملفاتها، وكل عنصر جنبه زر نشر، وزرار «نشر الكل»، وتأكيد قبل أي نشر.
   النشر بينادي دالة drafts_publish على السيرفر (بتنقل الصف للجداول الحقيقية في معاملة واحدة،
   فإشعارات المحتوى بتطلع لوحدها)، و«رجوع» بينادي drafts_unpublish.
   ملف جديد، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate19-drafts.js?v=1"></script> من index.html */
(function () {
  if (window.__gate19) return;
  window.__gate19 = 1;

  var SCR = 'g19scr', ON = 'g19on', CF = 'g19cf';
  var files = [], qs = [], view = 'draft', busy = false, loaded = false, lastLoad = 0;

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function say(t, bad) { var m = $('g19msg'); if (!m) return; m.textContent = t || ''; m.style.color = bad ? '#fca5a5' : '#86efac'; }
  function fmtSize(n) { n = Number(n) || 0; if (!n) return ''; if (n > 1048576) return (Math.round(n / 104857.6) / 10) + ' MB'; return Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function isAdmin() { return !!(($('lockCard') || $('accCard') || $('devCard')) && $('adminScreen')); }

  function css() {
    if ($('g19Style')) return;
    var s = el('style'); s.id = 'g19Style';
    s.textContent = [
      '#' + SCR + '{display:none;position:fixed;inset:0;z-index:140;background:#1b1245;',
      'overflow-y:auto;padding:14px 14px calc(26px + env(safe-area-inset-bottom));',
      'direction:rtl;font-family:inherit;color:#f5f3ff}',
      '#' + SCR + '.' + ON + '{display:block}',
      '#' + SCR + ' .g19back{position:sticky;top:0;z-index:3;display:block;width:100%;padding:11px;margin:0 0 10px;',
      'border:0;border-radius:13px;background:rgba(148,163,184,.22);color:#f1f5f9;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SCR + ' .g19hd{font-size:1.1rem;font-weight:800;color:#fde68a;margin:2px 0 10px}',
      '#' + SCR + ' .g19cnt{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}',
      '#' + SCR + ' .g19cnt>div{background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'border-radius:14px;padding:9px 6px;text-align:center;color:#c4b5fd;font-size:.76rem}',
      '#' + SCR + ' .g19cnt b{display:block;font-size:1.3rem;color:#fde68a}',
      '#' + SCR + ' .g19tabs{display:flex;gap:8px;margin-bottom:10px}',
      '#' + SCR + ' .g19tabs button{flex:1;margin:0;padding:10px;border:0;border-radius:12px;font-family:inherit;',
      'font-size:.86rem;font-weight:800;cursor:pointer;background:rgba(148,163,184,.2);color:#e2e8f0}',
      '#' + SCR + ' .g19tabs button.on{background:rgba(124,58,237,.55);color:#fff}',
      '#' + SCR + ' .g19sub{margin:14px 0 6px;display:flex;align-items:center;justify-content:space-between;gap:8px;',
      'font-weight:800;color:#fbbf24;font-size:.98rem;flex-wrap:wrap}',
      '#' + SCR + ' .g19row{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.2);',
      'border-radius:14px;padding:10px 12px;margin-bottom:8px}',
      '#' + SCR + ' .g19nm{font-size:.94rem;line-height:1.5;word-break:break-word;margin-bottom:6px}',
      '#' + SCR + ' .g19nm small{display:block;opacity:.75;font-size:.78rem;margin-top:3px}',
      '#' + SCR + ' .g19ops{display:flex;gap:8px;flex-wrap:wrap}',
      '#' + SCR + ' .g19ops button{width:auto;margin:0;padding:8px 14px;border:0;border-radius:11px;',
      'font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;background:rgba(16,185,129,.85);color:#fff}',
      '#' + SCR + ' .g19ops .gh{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#' + SCR + ' .g19ops .rv{background:rgba(239,68,68,.8);color:#fff}',
      '#' + SCR + ' .g19pv{margin-top:8px;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,.07);',
      'font-size:.84rem;line-height:1.6;max-height:250px;overflow:auto}',
      '#' + SCR + ' .g19pv .ok{color:#86efac}',
      '#' + SCR + ' .g19msg{margin:10px 0;font-size:.88rem;min-height:1.2em}',
      '#' + SCR + ' .g19empty{color:#c4b5fd;font-size:.9rem;padding:10px 2px;line-height:1.7}',
      '#' + SCR + ' .g19all{display:block;width:100%;margin:12px 0 0;padding:12px;border:0;border-radius:13px;',
      'background:rgba(16,185,129,.9);color:#fff;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + SCR + ' .g19all[disabled]{opacity:.45}',
      '#' + CF + '{display:none;position:fixed;inset:0;z-index:160;background:rgba(5,3,20,.74);',
      'align-items:center;justify-content:center;padding:18px}',
      '#' + CF + '.' + ON + '{display:flex}',
      '#' + CF + ' .bx{width:100%;max-width:340px;background:#241b5e;border:1px solid rgba(196,181,253,.35);',
      'border-radius:18px;padding:16px;color:#f5f3ff;direction:rtl;font-family:inherit}',
      '#' + CF + ' .tt{font-weight:800;font-size:1.02rem;margin-bottom:8px;color:#fde68a}',
      '#' + CF + ' .ms{font-size:.9rem;line-height:1.7;margin-bottom:14px;white-space:pre-wrap}',
      '#' + CF + ' .rw{display:flex;gap:8px}',
      '#' + CF + ' button{flex:1;margin:0;padding:12px;border:0;border-radius:13px;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#' + CF + ' .ok{background:#10b981;color:#fff}',
      '#' + CF + ' .no{background:rgba(148,163,184,.24);color:#f1f5f9}',
      '#admDr .it.g19new .ic{background:rgba(16,185,129,.22)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- الشاشة ---------- */
  function screen() {
    var s = $(SCR);
    if (s) return s;
    s = el('div'); s.id = SCR;
    var back = el('button', 'g19back', '⬅️ رجوع للوحة');
    back.type = 'button'; back.onclick = close;
    s.appendChild(back);
    s.appendChild(el('div', 'g19hd', 'المسودات'));
    var cnt = el('div', 'g19cnt'); cnt.id = 'g19cnt'; s.appendChild(cnt);
    var tabs = el('div', 'g19tabs'); tabs.id = 'g19tabs'; s.appendChild(tabs);
    var body = el('div'); body.id = 'g19body'; s.appendChild(body);
    var msg = el('div', 'g19msg'); msg.id = 'g19msg'; s.appendChild(msg);
    var all = el('button', 'g19all', 'نشر الكل'); all.id = 'g19all'; all.type = 'button';
    all.onclick = function () { publishAll(); };
    s.appendChild(all);
    document.body.appendChild(s);
    return s;
  }
  function open() {
    var s = screen();
    s.classList.add(ON);
    document.documentElement.style.overflow = 'hidden';
    s.scrollTop = 0;
    say('');
    paint();
    if (!loaded || Date.now() - lastLoad > 20000) load();
  }
  function close() {
    var s = $(SCR);
    if (s) s.classList.remove(ON);
    document.documentElement.style.overflow = '';
  }

  /* ---------- تأكيد ---------- */
  function ask(title, msg, okTxt, onYes) {
    var box = $(CF);
    if (!box) {
      box = el('div'); box.id = CF;
      box.addEventListener('click', function (e) { if (e.target === box) hideCf(); });
      document.body.appendChild(box);
    }
    box.textContent = '';
    var bx = el('div', 'bx');
    bx.appendChild(el('div', 'tt', title));
    bx.appendChild(el('div', 'ms', msg));
    var rw = el('div', 'rw');
    var no = el('button', 'no', 'إلغاء'); no.type = 'button'; no.onclick = hideCf;
    var ok = el('button', 'ok', okTxt || 'تأكيد'); ok.type = 'button';
    ok.onclick = function () { hideCf(); try { onYes(); } catch (e) {} };
    rw.appendChild(ok); rw.appendChild(no); bx.appendChild(rw);
    box.appendChild(bx); box.classList.add(ON);
  }
  function hideCf() { var b = $(CF); if (b) b.classList.remove(ON); }

  /* ---------- بيانات ---------- */
  function load(cb) {
    if (typeof sb === 'undefined' || !sb) { say('مش قادر أوصل للسيرفر.', true); return; }
    var p1 = sb.from('drafts_lectures').select('id,subject,title,size,status').in('status', ['draft', 'published']).order('subject', { ascending: true }).range(0, 999);
    var p2 = sb.from('drafts_questions').select('id,subject,lesson,status').in('status', ['draft', 'published']).range(0, 4999);
    Promise.all([Promise.resolve(p1), Promise.resolve(p2)]).then(function (r) {
      var e1 = r[0] && r[0].error, e2 = r[1] && r[1].error;
      if (e1 || e2) { say('مش قادر أقرأ المسودات: ' + ((e1 || e2).message || ''), true); return; }
      files = (r[0] && r[0].data) || [];
      qs = (r[1] && r[1].data) || [];
      loaded = true; lastLoad = Date.now();
      paint();
      if (cb) cb();
    }, function () { say('مش قادر أقرأ المسودات. جرّب تحديث.', true); });
  }

  function counts() {
    var c = { df: 0, dq: 0, pf: 0, pq: 0 };
    files.forEach(function (f) { if (f.status === 'draft') c.df++; else if (f.status === 'published') c.pf++; });
    qs.forEach(function (q) { if (q.status === 'draft') c.dq++; else if (q.status === 'published') c.pq++; });
    return c;
  }

  /* تجميع: مادة -> {files:[], lessons:{lesson:[ids]}} */
  function group(list, key) {
    var subs = {}, order = [];
    list.forEach(function (r) {
      var s = String(r.subject || 'عام');
      if (!subs[s]) { subs[s] = { files: [], lessons: {}, order: [] }; order.push(s); }
      if (key === 'file') subs[s].files.push(r);
      else {
        var l = String(r.lesson || 'عام');
        if (!subs[s].lessons[l]) { subs[s].lessons[l] = []; subs[s].order.push(l); }
        subs[s].lessons[l].push(r);
      }
    });
    return { subs: subs, order: order };
  }
  function draftIdsOf(subj, g) {
    var out = { f: [], q: [] }, g2 = g.subs[subj];
    if (!g2) return out;
    g2.files.forEach(function (f) { out.f.push(f.id); });
    g2.order.forEach(function (l) { g2.lessons[l].forEach(function (r) { out.q.push(r.id); }); });
    return out;
  }
  function mergeIds(a, b) { return { f: a.f.concat(b.f), q: a.q.concat(b.q) }; }
  function idCount(x) { return x.f.length + x.q.length; }

  /* ---------- الرسم ---------- */
  function paint() {
    var s = $(SCR);
    if (!s) return;
    var c = counts();
    var cnt = $('g19cnt');
    if (cnt) {
      cnt.textContent = '';
      [['مسودات ملفات', c.df], ['مسودات أسئلة', c.dq], ['ملفات اتنشرت', c.pf], ['أسئلة اتنشرت', c.pq]].forEach(function (x) {
        var d = el('div'); d.appendChild(el('b', null, String(x[1]))); d.appendChild(document.createTextNode(x[0])); cnt.appendChild(d);
      });
    }
    var tabs = $('g19tabs');
    if (tabs) {
      tabs.textContent = '';
      [['draft', 'مسودات (' + (c.df + c.dq) + ')'], ['published', 'اتنشر (' + (c.pf + c.pq) + ')']].forEach(function (x) {
        var b = el('button', view === x[0] ? 'on' : '', x[1]); b.type = 'button';
        b.onclick = function () { view = x[0]; paint(); };
        tabs.appendChild(b);
      });
    }
    var body = $('g19body');
    if (!body) return;
    body.textContent = '';
    var want = view;
    var fl = files.filter(function (f) { return f.status === want; });
    var ql = qs.filter(function (q) { return q.status === want; });
    if (!fl.length && !ql.length) {
      body.appendChild(el('div', 'g19empty', want === 'draft'
        ? 'مفيش مسودات لسه. أي ملزمة أو أسئلة بتتحط هنا بتفضل مخفية عن الطلبة لحد ما تدوس نشر.'
        : 'مفيش حاجة اتنشرت من المسودات لسه.'));
      var ab = $('g19all'); if (ab) ab.style.display = 'none';
      return;
    }
    var gf = group(fl, 'file'), gq = group(ql, 'q');
    var subs = {};
    gf.order.forEach(function (x) { subs[x] = 1; });
    gq.order.forEach(function (x) { subs[x] = 1; });
    var names = Object.keys(subs).sort(function (a, b) { return a.localeCompare(b, 'ar'); });

    names.forEach(function (nm) {
      var head = el('div', 'g19sub');
      head.appendChild(el('span', null, nm));
      if (want === 'draft') {
        var ids = mergeIds(draftIdsOf(nm, gf), draftIdsOf(nm, gq));
        if (idCount(ids)) {
          var b = el('button', 'gh', 'نشر المادة (' + idCount(ids) + ')');
          b.type = 'button'; b.style.cssText = 'width:auto;margin:0;padding:7px 12px;border:0;border-radius:11px;background:rgba(148,163,184,.24);color:#f1f5f9;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer';
          b.onclick = function () { askPublish(nm, ids); };
          head.appendChild(b);
        }
      }
      body.appendChild(head);

      var g2 = gf.subs[nm];
      if (g2) g2.files.forEach(function (f) {
        var row = el('div', 'g19row');
        var nmEl = el('div', 'g19nm', String(f.title || ''));
        var sz = fmtSize(f.size);
        nmEl.appendChild(el('small', null, 'ملزمة' + (sz ? ' · ' + sz + ' · PDF' : '')));
        row.appendChild(nmEl);
        var ops = el('div', 'g19ops');
        if (want === 'draft') {
          var pb = el('button', null, 'نشر'); pb.type = 'button';
          pb.onclick = function () { askPublish(String(f.title || ''), { f: [f.id], q: [] }); };
          ops.appendChild(pb);
        } else {
          var rb = el('button', 'rv', '↩️ رجوع عن النشر'); rb.type = 'button';
          rb.onclick = function () { askUnpublish(String(f.title || ''), { f: [f.id], q: [] }); };
          ops.appendChild(rb);
        }
        row.appendChild(ops);
        body.appendChild(row);
      });

      var g3 = gq.subs[nm];
      if (g3) g3.order.forEach(function (l) {
        var list = g3.lessons[l];
        var row = el('div', 'g19row');
        var nmEl = el('div', 'g19nm', 'درس: ' + l);
        nmEl.appendChild(el('small', null, list.length + ' سؤال'));
        row.appendChild(nmEl);
        var ops = el('div', 'g19ops');
        if (want === 'draft') {
          var pv = el('button', 'gh', 'عرض'); pv.type = 'button';
          var box = el('div');
          pv.onclick = function () { preview(box, nm, l); };
          ops.appendChild(pv);
          var pb2 = el('button', null, 'نشر'); pb2.type = 'button';
          pb2.onclick = function () {
            askPublish(nm + ' — ' + l, { f: [], q: list.map(function (r) { return r.id; }) });
          };
          ops.appendChild(pb2);
          row.appendChild(ops);
          row.appendChild(box);
        } else {
          var rb2 = el('button', 'rv', '↩️ رجوع عن النشر'); rb2.type = 'button';
          rb2.onclick = function () {
            askUnpublish(nm + ' — ' + l, { f: [], q: list.map(function (r) { return r.id; }) });
          };
          ops.appendChild(rb2);
          row.appendChild(ops);
        }
        body.appendChild(row);
      });
    });

    var ab = $('g19all');
    if (ab) {
      var allIds = { f: [], q: [] };
      if (want === 'draft') names.forEach(function (nm) { allIds = mergeIds(allIds, mergeIds(draftIdsOf(nm, gf), draftIdsOf(nm, gq))); });
      ab.style.display = (want === 'draft' && idCount(allIds)) ? 'block' : 'none';
      ab.textContent = 'نشر الكل (' + idCount(allIds) + ')';
      ab.disabled = !!busy;
    }
  }

  function preview(box, subj, lesson) {
    if (box.firstChild) { box.textContent = ''; return; }
    box.appendChild(el('div', null, 'بحمّل...'));
    sb.from('drafts_questions').select('question,options,answer').eq('subject', subj).eq('lesson', lesson).eq('status', 'draft').order('created_at', { ascending: true }).range(0, 60).then(function (r) {
      box.textContent = '';
      var p = el('div', 'g19pv');
      var d = (r && r.data) || [];
      if (!d.length) { p.appendChild(el('div', null, 'مفيش أسئلة.')); box.appendChild(p); return; }
      d.forEach(function (q, i) {
        var w = el('div');
        w.appendChild(el('b', null, (i + 1) + '. ' + String(q.question || '(فاضي)')));
        (Array.isArray(q.options) ? q.options : []).forEach(function (o, k) {
          w.appendChild(el('div', k === q.answer ? 'ok' : '', (k === q.answer ? '✓ ' : '• ') + String(o)));
        });
        p.appendChild(w);
      });
      box.appendChild(p);
    }, function () { box.textContent = ''; box.appendChild(el('div', null, 'مش قادر أجيب الأسئلة.')); });
  }

  /* ---------- النشر ---------- */
  function askPublish(label, ids) {
    var n = idCount(ids);
    if (busy || !n) return;
    var msg = 'هتنشر ' + n + ' عنصر (' + label + ') للطلبة دلوقتي.\nهيظهر في التطبيق فورًا، وهيتبعت إشعار للطلبة.\nمتأكد؟';
    ask('تأكيد النشر', msg, 'انشر', function () { run(ids, 'publish'); });
  }
  function askUnpublish(label, ids) {
    var n = idCount(ids);
    if (busy || !n) return;
    ask('رجوع عن النشر', 'هتشيل ' + n + ' عنصر (' + label + ') من قدام الطلبة ويرجع مسودة.\nمفيش إشعار بيتبعت في الحالة دي.', 'رجوع', function () {
      run(ids, 'unpublish');
    });
  }
  function publishAll() {
    if (busy) return;
    var gf = group(files.filter(function (f) { return f.status === 'draft'; }), 'file');
    var gq = group(qs.filter(function (q) { return q.status === 'draft'; }), 'q');
    var ids = { f: [], q: [] };
    Object.keys(gf.subs).forEach(function (k) { ids = mergeIds(ids, draftIdsOf(k, gf)); });
    Object.keys(gq.subs).forEach(function (k) { ids = mergeIds(ids, draftIdsOf(k, gq)); });
    if (!idCount(ids)) return;
    ask('تأكيد نشر الكل', 'هتنشر ' + idCount(ids) + ' عنصر (كل المسودات) للطلبة دلوقتي.\nهيظهر في التطبيق فورًا، وهيتبعت إشعارات للطلبة.\nمتأكد؟', 'انشر الكل', function () {
      run(ids, 'publish');
    });
  }

  /* على دفعات: 10 عناصر في كل نداء، واحد ورا التاني، عشان الشاشة ما تتعلّقش لو العدد كبير */
  function run(ids, mode) {
    if (busy) return;
    var jobs = [];
    if (ids.f.length) jobs.push({ kind: 'file', list: ids.f });
    if (ids.q.length) jobs.push({ kind: 'question', list: ids.q });
    var total = ids.f.length + ids.q.length;
    if (!jobs.length) return;
    busy = true;
    var done = 0, failed = null, CH = 10;
    var ab = $('g19all'); if (ab) ab.disabled = true;
    say(mode === 'publish' ? 'بنشر...' : 'برجّع...');
    var j = 0, i = 0;
    var step = function () {
      if (j >= jobs.length) return finish();
      var job = jobs[j];
      if (i >= job.list.length) { j++; i = 0; return step(); }
      var chunk = job.list.slice(i, i + CH);
      var call = mode === 'publish'
        ? sb.rpc('drafts_publish', { p_kind: job.kind, p_ids: chunk })
        : sb.rpc('drafts_unpublish', { p_kind: job.kind, p_ids: chunk });
      Promise.resolve(call).then(function (r) {
        if (r && r.error) { failed = r.error.message || 'خطأ'; return finish(); }
        var d = r && r.data;
        done += (d && (d.published || d.unpublished)) || 0;
        i += CH;
        say((mode === 'publish' ? 'بنشر... ' : 'برجّع... ') + Math.min(done, total) + ' / ' + total);
        step();
      }, function (e) { failed = (e && e.message) || 'خطأ في الاتصال'; finish(); });
    };
    function finish() {
      busy = false;
      if (failed) { say('❌ وقفت: ' + failed + ' (اتعمل ' + done + ' من ' + total + '، والباقي زي ما هو)', true); load(); return; }
      say(mode === 'publish' ? ('✅ اتنشر ' + done + ' عنصر.') : ('↩️ رجع مسودة ' + done + ' عنصر.'), false);
      load();
    }
    step();
  }

  /* ---------- بند القائمة ---------- */
  function addItem() {
    var list = document.querySelector('#admDr .ls');
    if (!list || !isAdmin()) return false;
    if ($('g19item')) return true;
    var it = el('button', 'it g19new');
    it.type = 'button'; it.id = 'g19item';
    it.appendChild(el('span', 'ic', '🗂️'));
    it.appendChild(el('span', 'lb', 'المسودات'));
    it.onclick = function () {
      var dr = $('admDr'); if (dr) dr.classList.remove('on');
      var bk = $('admBk'); if (bk) bk.classList.remove('on');
      open();
    };
    var anchor = $('g16item-acc');
    if (anchor && anchor.parentNode === list) list.insertBefore(it, anchor.nextSibling);
    else list.appendChild(it);
    return true;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItem() || ++tries > 400) clearInterval(iv);
    }, 250);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { hideCf(); close(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__g19 = { open: open, load: load, counts: counts };
})();
;
/* gate20-quiz-image.js — صورة اختيارية مع السؤال في شاشة الأسئلة.
   ليه: بعض الأسئلة محتاجة شكل أو رسمة من الكتاب (زي صورة ساق وارمة).
   إيه: بيلفّ renderQuiz الأصلي (نفس طريقة quiznav.js) وبعد ما الشاشة ترسم، لو السؤال الحالي
   عنده image_url بيحط الصورة فوق نص السؤال بارتفاع محدود، والدوس عليها بيفتحها بالكامل.
   لو السؤال مالوش صورة: مفيش أي عنصر بيظهر ومفيش أي فراغ — الشاشة زي ما هي بالحرف.
   ملف جديد، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate20-quiz-image.js?v=1"></script> من index.html */
(function () {
  if (window.__gate20) return;
  window.__gate20 = 1;

  var WRAP = 'g20img', PIC = 'g20pic', ZOOM = 'g20zoom';

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  function css() {
    if ($('g20Style')) return;
    var s = el('style'); s.id = 'g20Style';
    s.textContent = [
      '#' + WRAP + '{display:none;margin:0 0 10px;text-align:center;line-height:0}',
      '#' + WRAP + ' img{max-width:100%;max-height:36vh;width:auto;height:auto;border-radius:12px;',
      'border:1px solid rgba(196,181,253,.32);cursor:zoom-in;display:inline-block}',
      '#' + ZOOM + '{display:none;position:fixed;inset:0;z-index:200;background:rgba(3,2,12,.95);',
      'align-items:center;justify-content:center;padding:10px}',
      '#' + ZOOM + '.on{display:flex}',
      '#' + ZOOM + ' img{max-width:100%;max-height:88vh;width:auto;height:auto;object-fit:contain;border-radius:8px}',
      '#' + ZOOM + ' .x{position:absolute;top:10px;left:12px;background:rgba(148,163,184,.34);color:#fff;',
      'border:0;border-radius:12px;padding:9px 16px;width:auto;font-family:inherit;font-weight:800;font-size:.9rem;cursor:pointer}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function zoom(src) {
    var z = $(ZOOM);
    if (!z) {
      z = el('div'); z.id = ZOOM;
      var im = el('img'); im.id = 'g20zoompic'; z.appendChild(im);
      var x = el('button', 'x', 'إغلاق ✕'); x.type = 'button';
      x.onclick = close; z.appendChild(x);
      z.addEventListener('click', function (e) { if (e.target === z || e.target === im) close(); });
      document.body.appendChild(z);
    }
    $('g20zoompic').src = src;
    z.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
  }
  function close() {
    var z = $(ZOOM);
    if (z) z.classList.remove('on');
    document.documentElement.style.overflow = '';
  }

  /* الصندوق بيتحط مرة واحدة فوق نص السؤال، ومش بيتشال تاني */
  function holder() {
    var box = $(WRAP);
    if (box) return box;
    var p = $('quizQ');
    if (!p || !p.parentNode) return null;
    box = el('div'); box.id = WRAP;
    var im = el('img'); im.id = PIC; im.alt = '';
    im.onclick = function () { var s = im.getAttribute('src'); if (s) zoom(s); };
    im.onerror = function () { box.style.display = 'none'; };
    box.appendChild(im);
    p.parentNode.insertBefore(box, p);
    return box;
  }

  function current() {
    try {
      if (typeof quizIdx === 'number' && typeof quizList !== 'undefined' && quizList && quizIdx >= 0 && quizIdx < quizList.length) return quizList[quizIdx];
    } catch (e) {}
    return null;
  }

  function sync() {
    var box = holder();
    if (!box) return;
    var im = $(PIC);
    var q = current();
    var u = (q && q.image_url) ? String(q.image_url).trim() : '';
    if (!u) {
      if (im && im.getAttribute('src')) im.removeAttribute('src');
      box.style.display = 'none';
      return;
    }
    if (im && im.getAttribute('src') !== u) im.setAttribute('src', u);
    box.style.display = 'block';
  }

  function wrap() {
    if (typeof window.renderQuiz !== 'function') return false;
    if (window.renderQuiz.__g20) return true;
    var orig = window.renderQuiz;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { sync(); } catch (e) {}
      return r;
    };
    fn.__g20 = 1;
    window.renderQuiz = fn;
    return true;
  }

  css();
  if (!wrap()) {
    var tries = 0;
    var iv = setInterval(function () { if (wrap() || ++tries > 200) clearInterval(iv); }, 200);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
;
/* gate25-quiz-paging.js — يكمّل قراءة الأسئلة لما السيرفر يقطعها عند 1000 صف.
   المشكلة: السيرفر بيرجّع 1000 صف كحد أقصى لأي قراءة عادية. لو دالة content_quiz_v1
   (اللي بترجّع كل الأسئلة مرة واحدة) فشلت أو اتأخرت، الكود بيرجع للقراءة العادية
   فياخد أول 1000 سؤال بس، ووحدات كاملة تطلع ناقصة (مثال: 31 أو 34 سؤال بدل 50).
   الحل: الملف ده بيلفّ قراءة quiz_questions، ولو أول قراءة رجّعت 1000 صف بالظبط
   بيكمّل باقي الصفحات (1000 كل صفحة) ويجمّعهم. مفيش أي كتابة، ومفيش طلب زيادة
   في الحالة العادية (لما الدالة شغالة وبترجّع كل الأسئلة، بيرجع على طول).
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate25-quiz-paging.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate25) return;
    if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return;
    window.__gate25 = 1;

    var PAGE = 1000;      /* حجم صفحة السيرفر */
    var MAXP = 20;        /* سقف أمان: 20 صفحة = 20000 سؤال */
    var TABLE = 'quiz_questions';
    var orig = sb.from.bind(sb);

    function build(ops) {
      var b = orig(TABLE), q = null;
      ops.forEach(function (o) {
        if (o[0] === 'select') { q = b.select.apply(b, o[1]); return; }
        if (!q) return;
        if (o[0] === 'eq') q = q.eq(o[1], o[2]);
        else if (o[0] === 'in') q = q.in(o[1], o[2]);
        else if (o[0] === 'is') q = q.is(o[1], o[2]);
        else if (o[0] === 'order') q = q.order(o[1], o[2]);
        else if (o[0] === 'range') q = q.range(o[1], o[2]);
        else if (o[0] === 'limit') {
          /* أي limit كبير (1000 وأكثر) معناه «كل الأسئلة» — منسيبهوش يقصّ */
          if (typeof o[1] === 'number' && o[1] >= PAGE) return;
          q = q.limit(o[1]);
        }
      });
      return q || b;
    }

    function keyOf(r, i) {
      if (r && r.id != null) return 'i' + r.id;
      try { return 'j' + JSON.stringify(r); } catch (e) { return 'x' + i; }
    }

    sb.from = function (table) {
      if (String(table) !== TABLE) return orig(table);

      var ops = [], head = false, single = false;
      var api = {
        select: function () {
          var a = [].slice.call(arguments), o = a[1] || {};
          if (o && (o.head || o.count)) head = true;
          ops.push(['select', a]);
          return api;
        },
        eq: function (c, v) { ops.push(['eq', c, v]); return api; },
        in: function (c, v) { ops.push(['in', c, v]); return api; },
        is: function (c, v) { ops.push(['is', c, v]); return api; },
        order: function (c, o) { ops.push(['order', c, o]); return api; },
        limit: function (n) { ops.push(['limit', n]); return api; },
        range: function (a, b) { ops.push(['range', a, b]); return api; },
        single: function () { single = true; return api; },
        maybeSingle: function () { single = true; return api; },
        then: function (res, rej) { return run().then(res, rej); },
        catch: function (f) { return run().catch(f); }
      };
      ['insert', 'update', 'upsert', 'delete'].forEach(function (m) {
        api[m] = function () { var b = orig(table); return b[m].apply(b, arguments); };
      });

      function run() {
        if (head || single) return Promise.resolve(build(ops));
        return Promise.resolve(build(ops)).then(function (first) {
          if (!first || first.error || !Array.isArray(first.data)) return first;
          if (first.data.length !== PAGE) return first;    /* مش 1000 بالظبط: مفيش قطع، خلاص */

          var seen = {}, out = [];
          first.data.forEach(function (r, i) { var k = keyOf(r, i); if (!seen[k]) { seen[k] = 1; out.push(r); } });

          var from = first.data.length, pages = 0;
          var base = ops.filter(function (o) { return o[0] !== 'limit' && o[0] !== 'range'; });

          function more() {
            if (pages++ >= MAXP) return { data: out, error: null };
            var pageOps = base.concat([['range', from, from + PAGE - 1]]);
            return Promise.resolve(build(pageOps)).then(function (r) {
              if (!r || r.error || !Array.isArray(r.data) || !r.data.length) return { data: out, error: null };
              var added = 0;
              r.data.forEach(function (x, i) {
                var k = keyOf(x, from + i);
                if (!seen[k]) { seen[k] = 1; out.push(x); added++; }
              });
              from += r.data.length;
              if (r.data.length < PAGE || !added) return { data: out, error: null };
              return more();
            }, function () { return { data: out, error: null }; });
          }
          return more();
        });
      }
      return api;
    };
  } catch (e) {}
})();
;
/* gate26-help-tab.js — تاب «المساعدة» (تواصل مع الدعم) في الشريط السفلي.
   ملف جديد مستقل، مفيش أي تعديل على أي ملف موجود.
   بيضيف زر سادس في #bottomNav بنفس ستايل باقي الأزرار، وشاشة فيها رقم الواتساب
   ويوزر التليجرام (نص عادي) وزرار لكل واحد فيهم بيفتح الرابط.
   الرجوع: امسح سطر <script src="gate26-help-tab.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate26) return;
    window.__gate26 = 1;

    var WA_NUM = '01144462949';
    var WA_URL = 'https://wa.me/201144462949';
    var TG_USER = '@mostafa152006';
    var TG_URL = 'https://t.me/mostafa152006';

    var HELP_ID = 'helpScreen';
    var BTN_ID = 'navHelp';

    var ICON = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.6v.4"/>' +
      '<path d="M12 17h.01"/></svg>';

    function $(id) { return document.getElementById(id); }

    function css() {
      if ($('g26Style')) return;
      var s = document.createElement('style');
      s.id = 'g26Style';
      s.textContent = [
        /* ستة أزرار لازم يعَدّوا على شاشة 360 من غير قطع */
        '#bottomNav button{flex:1 1 0!important;min-width:0!important;max-width:none!important;' +
          'font-size:.66rem!important;padding:6px 1px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '#bottomNav button .ic{width:21px!important;height:21px!important}',
        '#bottomNav #' + BTN_ID + '{flex:1.15 1 0!important;font-size:.5rem!important;line-height:1.1!important;'
          + 'letter-spacing:-.1px;white-space:normal!important;text-overflow:clip!important;overflow:visible!important}',
        '#' + HELP_ID + '{width:100%;max-width:480px;padding-bottom:90px}',
        '#' + HELP_ID + ' .g26row{display:flex;align-items:center;justify-content:space-between;gap:10px;' +
          'padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(255,255,255,.07);' +
          'border:1px solid rgba(196,181,253,.22)}',
        '#' + HELP_ID + ' .g26lab{font-size:.78rem;color:#c4b5fd}',
        '#' + HELP_ID + ' .g26val{font-weight:800;font-size:1.02rem;direction:ltr;text-align:left;unicode-bidi:plaintext}',
        '#' + HELP_ID + ' a.g26btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;' +
          'min-width:104px;padding:11px 16px;border-radius:14px;font-weight:800;font-size:.95rem;' +
          'text-decoration:none;color:#fff;background:linear-gradient(135deg,#8b5cf6,#6d28d9);' +
          'box-shadow:0 6px 18px rgba(109,40,217,.45)}',
        '#' + HELP_ID + ' a.g26btn.tg{background:linear-gradient(135deg,#38bdf8,#0284c7);box-shadow:0 6px 18px rgba(2,132,199,.45)}',
        'html.xl #' + HELP_ID + ' .g26row{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl #' + HELP_ID + ' .g26lab{color:#5b21b6!important}',
        'html.xl #' + HELP_ID + ' .g26val{color:#1e1b4b!important}'
      ].join('');
      document.head.appendChild(s);
    }

    function hideOthers() {
      var list = document.querySelectorAll('[id$="Screen"]');
      for (var i = 0; i < list.length; i++) {
        if (list[i].id !== HELP_ID) list[i].classList.add('hidden');
      }
      ['pvMe', 'pvFab'].forEach(function (id) { var e = $(id); if (e) e.classList.add('hidden'); });
    }

    function navOff() {
      var nav = $('bottomNav');
      if (!nav) return;
      var b = nav.querySelectorAll('button');
      for (var i = 0; i < b.length; i++) b[i].classList.remove('on');
    }

    function openHelp() {
      try { hideOthers(); } catch (e) {}
      var s = $(HELP_ID);
      if (!s) return;
      s.classList.remove('hidden');
      navOff();
      var btn = $(BTN_ID);
      if (btn) btn.classList.add('on');
      window.scrollTo(0, 0);
      try { history.replaceState(null, '', '#help'); } catch (e) {}
    }
    window.showHelp = openHelp;

    function buildScreen() {
      if ($(HELP_ID)) return;
      var d = document.createElement('div');
      d.id = HELP_ID;
      d.className = 'hidden';
      d.innerHTML =
        '<div class="card">' +
          '<h3 class="sec" style="text-align:center">تواصل مع الدعم</h3>' +
          '<div class="g26row">' +
            '<div><div class="g26lab">واتساب</div><div class="g26val">' + WA_NUM + '</div></div>' +
            '<a class="g26btn" href="' + WA_URL + '" target="_blank" rel="noopener">واتساب</a>' +
          '</div>' +
          '<div class="g26row">' +
            '<div><div class="g26lab">تليجرام</div><div class="g26val">' + TG_USER + '</div></div>' +
            '<a class="g26btn tg" href="' + TG_URL + '" target="_blank" rel="noopener">تليجرام</a>' +
          '</div>' +
        '</div>';
      var nav = $('bottomNav');
      if (nav && nav.parentNode) nav.parentNode.insertBefore(d, nav);
      else document.body.appendChild(d);
    }

    function buildButton() {
      var nav = $('bottomNav');
      if (!nav) return;
      if ($(BTN_ID)) return;
      var b = document.createElement('button');
      b.id = BTN_ID;
      b.type = 'button';
      b.innerHTML = ICON;
      b.appendChild(document.createTextNode('المساعدة والاشتراك'));
      b.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        openHelp();
      };
      nav.appendChild(b);
    }

    function watchOtherTabs() {
      var nav = $('bottomNav');
      if (!nav || nav.__g26) return;
      nav.__g26 = 1;
      nav.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== nav) {
          if (t.id === BTN_ID) return;
          t = t.parentNode;
        }
        var s = $(HELP_ID);
        if (s) s.classList.add('hidden');
      }, true);
    }

    function tick() {
      try { css(); buildScreen(); buildButton(); watchOtherTabs(); } catch (e) {}
    }

    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
;
/* gate45-help-contacts.js — محتوى تاب «المساعدة»: أرقام التفعيل + تحويل الكاش.
   إيه: بيحط كارت واحد جوه شاشة المساعدة (#helpScreen) فيه:
        - عنوان «للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية»
        - واتساب 01507444627 (زرار بيفتح wa.me)
        - تليجرام @togethertothetop12 (زرار بيفتح t.me)
        - محفظة الكاش 01507444627 (زرار نسخ)
        - سطر طريقة التفعيل، وسطر تحذير إن مفيش رد على أرقام تانية، وسطر التوقيع.
   بيخفي كارت gate26 القديم (الأرقام القديمة) من غير ما يمسحه، فكل حاجة ترجع بمسح السطر.
   مفيش أي قراءة أو كتابة في Supabase، ولا أي تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate45-help-contacts.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate45) return;
    window.__gate45 = 1;

    var TITLE  = 'للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية';
    var WA_NUM = '01144462949';
    var WA_URL = 'https://wa.me/201144462949';
    var TG_USER = '@mostafa152006';
    var TG_URL = 'https://t.me/mostafa152006';
    var CASH   = '01144462949';
    var LINE1  = 'ابعت سكرين التحويل على واتس أو تليجرام، وتستلم كود التفعيل';
    var WARN   = 'لن يتم الرد على أي رسائل تُرسَل على أرقام أخرى. التواصل والتفعيل على الأرقام المذكورة أعلاه فقط.';
    var FOOT   = 'كل اللي بينزل على التطبيق صنع بواسطة مصطفى ياسر.';

    var CARD = 'g45Card';
    var SUBCARD = 'g45Sub';
    var HELP = 'helpScreen';

    function $(id) { return document.getElementById(id); }

    function css() {
      if ($('g45Style')) return;
      var s = document.createElement('style');
      s.id = 'g45Style';
      s.textContent = [
        /* كارت gate26 القديم بيتخبى (الأرقام القديمة) من غير ما يتمسح */
        '#' + HELP + '>.card:not(#' + CARD + '):not(#' + SUBCARD + '){display:none!important}',
        '#' + HELP + '{width:100%;max-width:480px;padding-bottom:96px}',
        '#' + CARD + '{margin-top:2px}',
        '#' + CARD + ' h3{margin:0 0 12px!important;font-size:1.05rem!important;line-height:1.8;text-align:center}',
        '#' + CARD + ' .g45row{display:flex;align-items:center;justify-content:space-between;gap:8px;',
        'flex-wrap:wrap;padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(255,255,255,.07);',
        'border:1px solid rgba(196,181,253,.22)}',
        '#' + CARD + ' .g45txt{flex:1 1 auto;min-width:0}',
        '#' + CARD + ' .g45lab{font-size:.78rem;color:#c4b5fd;margin-bottom:2px}',
        '#' + CARD + ' .g45val{font-weight:800;font-size:1.02rem;direction:ltr;text-align:left;',
        'unicode-bidi:plaintext;letter-spacing:.3px;overflow-wrap:anywhere;word-break:break-word}',
        '#' + CARD + ' .g45btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;',
        'flex:0 0 auto;width:auto!important;min-width:86px;padding:11px 12px;border:0;border-radius:14px;font-family:inherit;font-weight:800;',
        'font-size:.92rem;text-decoration:none;color:#fff;background:linear-gradient(135deg,#8b5cf6,#6d28d9);',
        'box-shadow:0 6px 18px rgba(109,40,217,.45);cursor:pointer;margin:0}',
        '#' + CARD + ' .g45btn.tg{background:linear-gradient(135deg,#38bdf8,#0284c7);box-shadow:0 6px 18px rgba(2,132,199,.45)}',
        '#' + CARD + ' .g45btn.cash{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;box-shadow:0 6px 18px rgba(245,158,11,.4)}',
        '#' + CARD + ' .g45line{margin:0 0 10px;font-size:.95rem;line-height:1.9;color:#f5f3ff}',
        '#' + CARD + ' .g45warn{background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.55);',
        'border-radius:14px;padding:11px 13px;margin:0 0 12px;font-size:.92rem;font-weight:800;',
        'line-height:1.9;color:#fecdd3}',
        '#' + CARD + ' .g45foot{margin:0;padding-top:10px;border-top:1px solid rgba(196,181,253,.22);',
        'font-size:.82rem;line-height:1.8;text-align:center;color:#c4b5fd}',
        'html.xl ' + '#' + CARD + ' .g45row{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl ' + '#' + CARD + ' .g45lab{color:#5b21b6!important}',
        'html.xl ' + '#' + CARD + ' .g45val{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45line{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45warn{background:#fff1f2!important;border-color:#fda4af!important;color:#9f1239!important}',
        'html.xl ' + '#' + CARD + ' .g45foot{color:#5b21b6!important;border-color:#ddd6fe!important}',
        '#' + SUBCARD + '{margin-top:2px;margin-bottom:12px}',
        '#' + SUBCARD + ' .g45subhead{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 0 10px}',
        '#' + SUBCARD + ' .g45ico{width:26px;height:26px;border-radius:9px;display:inline-flex;align-items:center;',
        'justify-content:center;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;font-size:.95rem;',
        'font-weight:900;line-height:1;box-shadow:0 4px 12px rgba(245,158,11,.35)}',
        '#' + SUBCARD + ' .g45subhead h3{margin:0!important;font-size:1.05rem!important;text-align:center}',
        '#' + SUBCARD + ' .g45price{text-align:center;margin:0 0 12px;line-height:1.15;color:#fde68a}',
        '#' + SUBCARD + ' .g45amt{font-size:2.1rem;font-weight:900;letter-spacing:.5px;direction:ltr;unicode-bidi:isolate}',
        '#' + SUBCARD + ' .g45cur{font-size:1rem;font-weight:800;margin:0 7px;opacity:.9}',
        '#' + SUBCARD + ' .g45chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 14px}',
        '#' + SUBCARD + ' .g45chip{display:inline-block;padding:6px 13px;border-radius:999px;font-size:.85rem;',
        'font-weight:800;color:#fde68a;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45)}',
        '#' + SUBCARD + ' .g45steps{margin:0 0 14px;padding:0 18px 0 0;list-style:none;counter-reset:g45s}',
        '#' + SUBCARD + ' .g45steps li{counter-increment:g45s;position:relative;padding:0 34px 10px 0;font-size:.95rem;line-height:1.8}',
        '#' + SUBCARD + ' .g45steps li:before{content:counter(g45s);position:absolute;right:0;top:2px;width:24px;height:24px;',
        'border-radius:50%;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;font-size:.8rem;font-weight:800;',
        'display:flex;align-items:center;justify-content:center}',
        '#' + SUBCARD + ' .g45pay{display:block;width:100%!important;margin:0;padding:14px;border:0;border-radius:14px;',
        'font-family:inherit;font-weight:800;font-size:1rem;color:#1e1b4b;cursor:pointer;',
        'background:linear-gradient(135deg,#fbbf24,#f59e0b);box-shadow:0 6px 18px rgba(245,158,11,.4)}',
        'html.xl ' + '#' + SUBCARD + ' .g45price{color:#92400e!important}',
        'html.xl ' + '#' + SUBCARD + ' .g45chip{background:#fffbeb!important;border-color:#fcd34d!important;color:#92400e!important}',
        '@media (max-width:400px){',
        '#' + CARD + ' .g45val{font-size:.9rem}',
        '#' + CARD + ' .g45btn{min-width:78px;padding:10px 10px;font-size:.86rem}',
        '#' + CARD + ' .g45row{padding:10px 12px;gap:6px}',
        '}'
      ].join('');
      document.head.appendChild(s);
    }

    function el(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    }

    function row(label, value, btnText, btnCls, href) {
      var r = el('div', 'g45row');
      var left = el('div', 'g45txt');
      left.appendChild(el('div', 'g45lab', label));
      left.appendChild(el('div', 'g45val', value));
      r.appendChild(left);
      if (href) {
        var a = el('a', 'g45btn ' + (btnCls || ''), btnText);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        r.appendChild(a);
      } else {
        var b = el('button', 'g45btn ' + (btnCls || ''), btnText);
        b.type = 'button';
        r.appendChild(b);
        r.__copyBtn = b;
      }
      return r;
    }

    function copyText(txt, btn) {
      var done = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = 'اتنسخ ✅';
        setTimeout(function () { btn.textContent = old; }, 1800);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { fallback(); });
          return;
        }
      } catch (e) {}
      fallback();
      function fallback() {
        try {
          var t = document.createElement('textarea');
          t.value = txt;
          t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;top:-1000px;opacity:0';
          document.body.appendChild(t);
          t.select();
          document.execCommand('copy');
          document.body.removeChild(t);
          done();
        } catch (e) {
          if (btn) { btn.textContent = txt; }
        }
      }
    }

    function build() {
      var hs = $(HELP);
      if (!hs) return false;
      if ($(CARD)) return true;

      var card = el('div', 'card');
      card.id = CARD;

      var h = el('h3', 'sec', TITLE);
      card.appendChild(h);

      var rWa = row('واتس', WA_NUM, 'واتساب', '', WA_URL);
      card.appendChild(rWa);

      var rTg = row('تليجرام', TG_USER, 'تليجرام', 'tg', TG_URL);
      card.appendChild(rTg);

      var rCash = row('محفظة الكاش', CASH, 'نسخ', 'cash', null);
      card.appendChild(rCash);
      if (rCash.__copyBtn) {
        rCash.__copyBtn.addEventListener('click', function () { copyText(CASH, rCash.__copyBtn); });
      }

      card.appendChild(el('p', 'g45line', LINE1));
      card.appendChild(el('div', 'g45warn', WARN));
      card.appendChild(el('p', 'g45foot', FOOT));

      hs.appendChild(card);
      buildSub(hs);
      return true;
    }

    /* ===== بلوك الاشتراك: السعر والمدة والأرقام من lock_config وقت العرض ===== */
    var subBuilt = false, subTries = 0;

    function fillSub(cfg) {
      if (!cfg) return;
      var amt = $('g45Amt'), cur = $('g45Cur'), chips = $('g45Chips');
      var hasPrice = !!cfg.price_egp;
      if (amt) { amt.textContent = hasPrice ? String(cfg.price_egp) : ''; amt.style.display = hasPrice ? '' : 'none'; }
      if (cur) cur.style.display = hasPrice ? '' : 'none';
      if (chips) {
        chips.textContent = '';
        if (cfg.days) chips.appendChild(el('span', 'g45chip', cfg.days + ' يوم'));
        chips.appendChild(el('span', 'g45chip', 'كل المواد والأسئلة'));
      }
    }

    function loadSub() {
      if (subBuilt || subTries >= 5) return;
      var c = null;
      try { if (typeof sb !== 'undefined' && sb && sb.rpc) c = sb; } catch (e) {}
      if (!c) return;
      subTries++;
      try {
        Promise.resolve(c.rpc('lock_config', {})).then(function (r) {
          var cfg = r && r.data;
          if (cfg && (cfg.price_egp || cfg.days)) { subBuilt = true; fillSub(cfg); }
        }, function () {});
      } catch (e) {}
    }

    function openLock() {
      try {
        if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return; }
      } catch (e) {}
      var msg = $('g45SubMsg');
      if (msg) { msg.style.display = ''; msg.textContent = 'افتح التطبيق من نفس الجهاز وجرّب تاني.'; }
    }

    function buildSub(hs) {
      if ($(SUBCARD)) return;
      var card = el('div', 'card');
      card.id = SUBCARD;

      var head = el('div', 'g45subhead');
      head.appendChild(el('span', 'g45ico', '\u2605'));
      head.appendChild(el('h3', 'sec', 'الاشتراك'));
      card.appendChild(head);

      var price = el('div', 'g45price');
      var amt = el('span', 'g45amt', '');
      amt.id = 'g45Amt';
      var cur = el('span', 'g45cur', 'جنيه');
      cur.id = 'g45Cur';
      amt.style.display = 'none';
      cur.style.display = 'none';
      price.appendChild(amt);
      price.appendChild(cur);
      card.appendChild(price);

      var chips = el('div', 'g45chips');
      chips.id = 'g45Chips';
      card.appendChild(chips);

      var ol = el('ol', 'g45steps');
      ol.appendChild(el('li', null, 'حوّل على محفظة الكاش (الرقم تحت)'));
      ol.appendChild(el('li', null, 'ابعت سكرين التحويل على واتس أو تليجرام'));
      ol.appendChild(el('li', null, 'تستلم كود التفعيل'));
      card.appendChild(ol);

      var btn = el('button', 'g45pay', 'فعّل رمزك');
      btn.type = 'button';
      btn.id = 'g45Pay';
      btn.addEventListener('click', openLock);
      card.appendChild(btn);

      var msg = el('div', 'g45line');
      msg.id = 'g45SubMsg';
      msg.style.display = 'none';
      msg.style.marginTop = '8px';
      msg.style.textAlign = 'center';
      card.appendChild(msg);

      var contact = $(CARD);
      if (contact && contact.parentNode === hs) hs.insertBefore(card, contact);
      else hs.appendChild(card);
      loadSub();
    }

    function tick() {
      try { css(); build(); loadSub(); } catch (e) {}
    }

    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
;
/* gate47-admin-cards.js — كروت لوحة الأدمن: كل قسم لوحده، ومفيش كارت راكب على التاني.
   المشكلة: كروت الأدمن اللي اتضافت من ملفات تانية (الحسابات، المدفوعات، أسئلة مستنية النشر،
   استفتاء الشات، إضافة رابط شرح، رفع الملازم) ملهاش data-grp، فقاعدة الإخفاء في bundle1
   (#adminScreen[data-tab="x"]>.card[data-grp]:not([data-grp="x"])) مش بتشتغل عليها،
   فكل الأقسام بتظهر مع بعض على كل تاب. وكمان شريط التابات نفسه بيطلع تحت الشريط العلوي
   والكروت بتزحم عليه.
   الحل: نحدّد لكل كارت قسمه (بالـid أو بعنوانه)، ونحط data-grp، ونظبط الشريط اللاصق.
   ملف جديد مستقل، مفيش تعديل على أي ملف موجود. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate47) return;
    window.__gate47 = 1;

    /* كارت -> تاب. اللي مش موجود هنا بنسيبه زي ما هو (مش بنخفي حاجة مش عارفينها) */
    var MAP = {
      accCard: 'acc', payCard: 'pay', pubCard: 'quiz', pollCard: 'notes',
      linkAdmin: 'files', filesAdmin: 'files', boardCard: 'notes',
      statTiles: 'stats', adminCamps: 'camps', adminParts: 'camps',
      adminMembers: 'stats', visStats: 'stats', fbList: 'fb'
    };
    /* لو الكارت مالوش id: نعرف قسمه من عنوانه */
    var BY_TITLE = [
      [/أسئلة مستنية النشر/, 'quiz'],
      [/استفتاء الشات/, 'notes'],
      [/إضافة رابط شرح/, 'files'],
      [/رفع ملزمة/, 'files'],
      [/الحسابات/, 'acc'],
      [/المدفوعات/, 'pay'],
      [/الإعلانات|إشعار/, 'notes'],
      [/لوحة الشرف|الترتيب/, 'notes'],
      [/الأعضاء/, 'stats'],
      [/المعسكرات/, 'camps']
    ];

    function tabOf(card) {
      if (card.id && MAP[card.id]) return MAP[card.id];
      var t = (card.textContent || '').slice(0, 120);
      for (var i = 0; i < BY_TITLE.length; i++) if (BY_TITLE[i][0].test(t)) return BY_TITLE[i][1];
      return null;
    }

    function css() {
      if (document.getElementById('g47css')) return;
      var s = document.createElement('style');
      s.id = 'g47css';
      s.textContent = [
        /* الشريط اللاصق فوق الكروت ومش بيتغطى */
        '#adminTabs{position:sticky!important;top:0!important;z-index:60!important;background:#241b5e!important;',
        'padding:6px 0 8px!important;margin:0 0 10px!important;box-shadow:0 6px 14px rgba(0,0,0,.35)}',
        '#admBar{position:sticky!important;top:0!important;z-index:50!important}',
        /* كل كارت لوحده: مسافة ومفيش تراكب */
        '#adminScreen>.card{margin:0 0 12px!important;position:relative;z-index:1}',
        '#adminScreen>.card:last-child{margin-bottom:96px!important}',
        /* الكروت المخفية متاخدش مساحة */
        '#adminScreen>.card[data-g47="off"]{display:none!important}',
        /* #adminScreen مكتوب مرتين عن قصد: كارت الحسابات عنده قاعدة display:block!important
           من gate18 بـidين، فمحتاجين نفس القوة عشان الإخفاء يكسب */
        '#adminScreen#adminScreen[data-tab="camps"] .card[data-grp]:not([data-grp="camps"]),'+
        '#adminScreen#adminScreen[data-tab="stats"] .card[data-grp]:not([data-grp="stats"]),'+
        '#adminScreen#adminScreen[data-tab="quiz"] .card[data-grp]:not([data-grp="quiz"]),'+
        '#adminScreen#adminScreen[data-tab="files"] .card[data-grp]:not([data-grp="files"]),'+
        '#adminScreen#adminScreen[data-tab="notes"] .card[data-grp]:not([data-grp="notes"]),'+
        '#adminScreen#adminScreen[data-tab="fb"] .card[data-grp]:not([data-grp="fb"]),'+
        '#adminScreen#adminScreen[data-tab="acc"] .card[data-grp]:not([data-grp="acc"]),'+
        '#adminScreen#adminScreen[data-tab="pay"] .card[data-grp]:not([data-grp="pay"]){display:none!important}'
      ].join('');
      document.head.appendChild(s);
    }

    var TABIDS = ['camps', 'stats', 'quiz', 'files', 'notes', 'fb', 'acc', 'pay'];

    function mark() {
      var scr = document.getElementById('adminScreen');
      if (!scr) return;
      var kids = scr.querySelectorAll('.card');
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (!c.classList || !c.classList.contains('card')) continue;
        if (c.__g47) continue;
        var t = tabOf(c);
        if (!t) continue;
        c.__g47 = 1;
        c.setAttribute('data-grp', t);
        if (TABIDS.indexOf(t) < 0) c.setAttribute('data-grp', 'camps');
      }
      /* الكروت اللي لسه من غير data-grp: نخليها تظهر في تاب واحد بس (المعسكرات) عشان مفيش تكديس */
      for (var j = 0; j < kids.length; j++) {
        var d = kids[j];
        if (!d.classList || !d.classList.contains('card')) continue;
        if (!d.getAttribute('data-grp') && !d.id) {
          if (!d.__g47b) { d.__g47b = 1; }
        }
      }
    }

    function watch() {
      css();
      mark();
    }
    watch();
    setInterval(watch, 1200);
    try { new MutationObserver(watch).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.__g47 = { mark: mark };
  } catch (e) {}
})();

/* ===== شاشة إنشاء المعسكر (١٧ ديسمبر ٢٠٢٦) =====
   شاشة واحدة: اسم + تاريخ + من/إلى + زرار إنشاء + معاينة لشكل المعسكر عند الطالب.
   • بتتبني أول مرة لوحة الأدمن تتفتح بس — مفيش أي طلب أو تحميل زيادة.
   • نفس صف الداتابيز القديم بالظبط: { name, duration_minutes, starts_at }.
   • شكل المعسكر عند الطالب ما اتغيرش: المعاينة جوه لوحة الأدمن بس.
   • الكارت القديم (campNameIn/campDurIn) بيفضل موجود ومخفي، ويرجع يظهر لما تدوس «تعديل» على معسكر.
   الرجوع: امسح البلوك ده من gate47-admin-cards.js وأعد بناء الحزمة. */
(function () {
  'use strict';
  if (window.__campNew) return;
  window.__campNew = 1;
  var built = false, OLD = ['campNameIn', 'campDurIn', 'saveCampBtn'], oldCard = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmt(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); }); }

  function hideOld(on) {
    OLD.forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = on ? 'none' : ''; });
    if (oldCard) oldCard.style.display = on ? 'none' : '';
  }

  /* الحساب من المدخلات: نفس منطق schedule.js (وقت محلي، ولو النهاية قبل البداية يبقى بكرة) */
  function calc() {
    var d = document.getElementById('ncDate'), f = document.getElementById('ncFrom'), t = document.getElementById('ncTo');
    if (!d || !f || !t || !d.value || !f.value || !t.value) return null;
    var start = new Date(d.value + 'T' + f.value + ':00');
    var end = new Date(d.value + 'T' + t.value + ':00');
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
    if (end <= start) end.setDate(end.getDate() + 1);
    var dur = Math.round((end - start) / 60000);
    return { start: start, end: end, dur: dur };
  }

  function paint() {
    var box = document.getElementById('ncPrev');
    if (!box) return;
    var name = (document.getElementById('ncName').value || '').trim();
    var c = calc();
    var nm = name || 'اسم المعسكر';
    var line = c ? ('يبدأ ' + c.start.toLocaleDateString('ar-EG') + ' الساعة ' + fmt(c.start) + ' · ينتهي ' + fmt(c.end) + ' · ' + arNum(c.dur) + ' دقيقة')
                 : 'اختار التاريخ ووقت البداية والنهاية';
    box.innerHTML =
      '<div style="font-size:.8rem;opacity:.75;margin-bottom:6px">معاينة — كده الطالب هيشوفها</div>' +
      '<div style="background:#1e293b;border-radius:16px;padding:16px;text-align:center">' +
        '<div style="font-size:1.4rem;font-weight:800;margin-bottom:6px">' + nm.replace(/</g, '&lt;') + '</div>' +
        '<div style="font-size:2rem;font-weight:800;color:#fbbf24;direction:ltr">--:--:--</div>' +
        '<div class="sub" style="margin:6px 0 10px">' + line + '</div>' +
        '<button class="join" type="button" disabled style="opacity:.55;cursor:default">ادخل المعسكر</button>' +
      '</div>';
  }

  async function make() {
    var name = (document.getElementById('ncName').value || '').trim();
    var c = calc();
    if (!name) { alert('اكتب اسم المعسكر'); return; }
    if (!c) { alert('اختار التاريخ ووقت البداية والنهاية'); return; }
    if (c.dur < 5 || c.dur > 1440) { alert('المدة لازم تكون بين ٥ دقايق و٢٤ ساعة'); return; }
    var ok = confirm('المعسكر "' + name + '"\nيبدأ ' + c.start.toLocaleDateString('ar-EG') + ' الساعة ' + fmt(c.start) +
      '\nينتهي ' + fmt(c.end) + ' (المدة ' + c.dur + ' دقيقة)\n\nأعمل المعسكر؟');
    if (!ok) return;
    var btn = document.getElementById('ncGo');
    btn.disabled = true; btn.textContent = 'بيتعمل...';
    try {
      var r = await sb.from('camps').insert({ name: name, duration_minutes: c.dur, starts_at: c.start.toISOString() });
      if (r && r.error) { alert('مشكلة: ' + r.error.message); return; }
      document.getElementById('ncName').value = '';
      document.getElementById('ncFrom').value = ''; document.getElementById('ncTo').value = '';
      paint();
      if (typeof loadAdminData === 'function') loadAdminData();
      alert('المعسكر اتعمل ✅');
    } catch (e) { alert('مشكلة: ' + (e && e.message ? e.message : e)); }
    finally { btn.disabled = false; btn.textContent = 'إنشاء المعسكر'; }
  }

  function build() {
    if (built) return;
    var nm = document.getElementById('campNameIn');
    if (!nm) return;
    var card = nm.closest ? nm.closest('.card') : null;
    if (!card) return;
    built = true;
    oldCard = card;
    var wrap = document.createElement('div');
    wrap.id = 'ncCard';
    wrap.className = 'card';
    wrap.innerHTML =
      '<h3 class="sec">معسكر جديد</h3>' +
      '<input id="ncName" maxlength="40" placeholder="اسم المعسكر (مثال: معسكر الباطنة)">' +
      '<div style="font-size:.8rem;opacity:.75;margin:8px 0 4px">التاريخ — من — إلى</div>' +
      '<div style="display:flex;gap:6px;direction:ltr">' +
        '<input id="ncDate" type="date" style="flex:1.3">' +
        '<input id="ncFrom" type="time" style="flex:1">' +
        '<input id="ncTo" type="time" style="flex:1">' +
      '</div>' +
      '<button class="join" id="ncGo" type="button">إنشاء المعسكر</button>' +
      '<div id="ncPrev"></div>';
    card.parentNode.insertBefore(wrap, card);
    hideOld(true);
    document.getElementById('ncDate').value = today();
    document.getElementById('ncGo').onclick = make;
    ['ncName', 'ncDate', 'ncFrom', 'ncTo'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) { e.addEventListener('input', paint); e.addEventListener('change', paint); }
    });
    paint();
    /* لو داس «تعديل» على معسكر قائم، الكارت القديم يرجع يظهر */
    try {
      var ed = window.editCamp;
      if (typeof ed === 'function' && !window.__campEditWrap) {
        window.__campEditWrap = 1;
        window.editCamp = function () { hideOld(false); return ed.apply(this, arguments); };
      }
    } catch (e) {}
  }

  function tick() {
    try {
      var s = document.getElementById('adminScreen');
      if (s && !s.classList.contains('hidden')) build();
    } catch (e) {}
  }
  setInterval(tick, 700);
  tick();
})();
;
/* gate48-locked-tap.js — الحساب المقفول: أي دوسة على حاجة مقفولة تودّيه لشيت الاشتراك، وعليها علامة قفل.
   الطريقة (بدون أي capture على window وبدون MutationObserver عشان مفيش احتمال تعليق):
   1) نسيب التطبيق يفتح الصفحة عادي زي ما هو.
   2) مؤقت كل ٨٠٠ مللي: لو الحساب مقفول وصفحة المحتوى (الأسئلة/الملفات) بانت → نقفلها ونفتح شيت الاشتراك.
   3) نفس المؤقت بيحط/يشيل علامة 🔒 على الكروت.
   المجاني (#freeOv) وشيت الاشتراك (#lockSheet) مش بنلمسهم.
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate48) return;
    window.__gate48 = 1;

    function isLocked() {
      try {
        if (typeof window.__lockDbg === 'function') {
          var d = window.__lockDbg();
          if (d && typeof d.locked === 'boolean') return d.locked;
        }
      } catch (e) {}
      return false;
    }
    function shown(id) {
      var e = document.getElementById(id);
      return !!(e && !e.classList.contains('hidden'));
    }
    function openSheet() {
      try {
        if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return true; }
      } catch (e) {}
      return false;
    }

    function css() {
      if (document.getElementById('g48css')) return;
      var s = document.createElement('style');
      s.id = 'g48css';
      s.textContent = 'html.g48locked .card{position:relative}' +
        'html.g48locked .card::after{content:"🔒";position:absolute;top:6px;left:6px;width:24px;height:24px;' +
        'border-radius:50%;background:rgba(244,63,94,.9);color:#fff;font-size:13px;line-height:24px;text-align:center;' +
        'box-shadow:0 3px 10px rgba(0,0,0,.35);pointer-events:none;z-index:5}' +
        'html.g48locked #lockSheet .card::after,html.g48locked #freeOv .card::after,html.g48locked #adminScreen .card::after{content:none!important}';
      document.head.appendChild(s);
    }

    var lastState = null;
    function badges(locked) {
      if (lastState === locked) return;        /* مفيش أي تغيير في الـDOM غير لما الحالة تتغير */
      lastState = locked;
      try {
        css();
        document.documentElement.classList.toggle('g48locked', !!locked);
      } catch (e) {}
    }

    var lastOpen = 0;
    function tick() {
      var locked = isLocked();
      try {
        if (locked) {
          var sheet = document.getElementById('lockSheet');
          if (!sheet && (shown('quizScreen') || shown('filesScreen')) && Date.now() - lastOpen > 1500) {
            var q = document.getElementById('quizScreen'), f = document.getElementById('filesScreen');
            if (q) q.classList.add('hidden');
            if (f) f.classList.add('hidden');
            if (openSheet()) lastOpen = Date.now();
          }
        }
      } catch (e) {}
      badges(locked);
    }

    setTimeout(tick, 1200);
    setInterval(tick, 800);
    window.__g48 = { locked: isLocked, open: openSheet, tick: tick };
  } catch (e) {}
})();
;
/* gate49-acct-after-sub.js — كارت «أمّن حسابك» يظهر بس بعد ما الطالب يدوس «اشترك الآن».
   قبل كده كان بيطلع لوحده فوق شيت الاشتراك وبيغطي زرار الاشتراك.
   الطريقة (بدون أي observer وبدون لمس الأساسي):
   1) بنأجّل ظهوره التلقائي: بنكتب مفتاح التأجيل اللي التطبيق نفسه بيستخدمه (ttt_acct_snz) لتاريخ بعيد.
   2) لما الطالب يدوس «اشترك الآن» جوه شيت الاشتراك (#lockSub)، بعد لحظة بنفتح كارت الحساب
      بنفس دالة التطبيق (window.tttAcct.open).
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate49) return;
    window.__gate49 = 1;

    var SNOOZE = 'ttt_acct_snz';
    var FAR = String(Date.now() + 100 * 365 * 24 * 3600 * 1000);

    function quiet() {
      try {
        var cur = parseInt(localStorage.getItem(SNOOZE) || '0', 10);
        if (!(cur > Date.now())) localStorage.setItem(SNOOZE, FAR);
      } catch (e) {}
    }
    quiet();
    /* التطبيق ممكن يكتب المفتاح تاني بعد ما يقفل الكارت، فبنعيد التأجيل كل شوية */
    setInterval(quiet, 5000);

    function openAcct() {
      try {
        if (document.getElementById('acctOv')) return;
        try { if (localStorage.getItem('ttt_acct')) return; } catch (e) {}  /* عنده حساب خلاص: مفيش داعي للكارت */
        if (window.tttAcct && typeof window.tttAcct.open === 'function') window.tttAcct.open();
      } catch (e) {}
    }

    document.addEventListener('click', function (e) {
      try {
        var t = e.target;
        if (!t || !t.closest) return;
        if (!t.closest('#lockSub')) return;
        /* بعد ما الشيت يعرض تفاصيل الاشتراك */
        setTimeout(openAcct, 400);
      } catch (err) {}
    }, true);

    window.__g49 = { openAcct: openAcct, quiet: quiet };
  } catch (e) {}
})();
;
/* gate50-acct-compact.js — كارت «أمّن حسابك» بقى صغير ومظبوط، مش بيكدّس فوق شيت الاشتراك.
   المشكلة: الكارت كان طويل (حشو كبير + خطوط كبيرة + نص توضيحي طويل)، فبيغطي السعر ورقم الواتساب.
   الحل: CSS بس — مسافات وخطوط وحقول أصغر، والنص التوضيحي بقى سطر واحد قصير،
   والكارت قعد تحت الشاشة عشان السعر ورقم الواتساب يفضلوا باينين فوقه.
   مفيش أي عنصر جديد بيتضاف للصفحة (ده اللي كان بيعمل لفة إعادة رسم ويعطّل التطبيق).
   ملف جديد مستقل. للرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate50) return;
    window.__gate50 = 1;

    function css() {
      if (document.getElementById('g50css')) return;
      var st = document.createElement('style');
      st.id = 'g50css';
      st.textContent = [
        /* الكارت يقعد فوق: السعر وزرار الواتساب يفضلوا باينين تحته */
        '#acctOv{align-items:flex-start!important;padding:10px!important}',
        '#acctOv .bx{padding:14px 14px 12px!important;border-radius:18px!important;max-height:88vh!important}',

        /* العنوان */
        '#acctOv h3{font-size:1.05rem!important;margin:0 0 2px!important;line-height:1.3!important}',
        /* النص الطويل بيتشال، وبداله سطر قصير من غير أي عنصر جديد */
        '#acctOv .bx>p{display:none!important}',
        '#acctOv h3:after{content:"يوزر وكلمة سر عشان بياناتك ترجعلك من أي موبايل";display:block;',
        'font-size:.72rem!important;font-weight:400;color:#c4b5fd;margin-top:3px;text-align:center}',

        /* العناوين والحقول */
        '#acctOv label{font-size:.74rem!important;margin:8px 2px 3px!important}',
        '#acctOv input{padding:9px 11px!important;font-size:.92rem!important;border-radius:11px!important;height:40px!important}',
        '#acctOv .pw input{padding-left:58px!important}',
        '#acctOv .pw button{padding:5px 9px!important;font-size:.74rem!important;border-radius:8px!important}',

        /* سطر التوضيح: سطر واحد صغير */
        '#acctOv .hint{font-size:.62rem!important;margin:3px 2px 0!important;line-height:1.2!important;',
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',

        /* رسالة الخطأ */
        '#acctOv .err{font-size:.8rem!important;min-height:14px!important;margin-top:4px!important}',

        /* الأزرار */
        '#acctOv .join.go{margin-top:8px!important;padding:11px!important;font-size:.95rem!important;border-radius:12px!important}',
        '#acctOv .ghost{margin-top:6px!important;padding:9px!important;font-size:.86rem!important;border-radius:12px!important}'
      ].join('');
      document.head.appendChild(st);
    }

    css();
    setInterval(css, 2000);   /* لو حد شال الستايل أو الصفحة ركّبت من جديد */
  } catch (e) {}
})();
;
/* gate51-lock-failclosed.js — القفل يبقى «مقفول» لما السؤال يفشل، والمشترك ميتقفلش عليه.
   قاعدة g52 (١٧ ديسمبر ٢٠٢٦): ممنوع أي حالة «مقفول للأبد».
   العطل اللي حصل فعلًا: lock-gate.js بيعتبر الجهاز «مش مقفول» لو نداء lock_status رجع خطأ،
   وgate51 القديم كان بيفتح شيت الاشتراك ويكتب ttt_lock_state=1 ويتوقف عن السؤال للأبد،
   فالتطبيق يقفل على الطالب حتى بعد ما النت يرجع.
   الحل:
   • رد صريح locked:false → العلامة تتشال، الكارت بيختفي، والشاشات بترجع لوحدها.
   • رد صريح locked:true  → قفلة شرعية: شيت الاشتراك (نفس سلوك lock-gate).
   • فشل أو رد ناقص مرتين ورا بعض → كارت «في مشكلة في الاتصال» + زرار «جرّب تاني»
     (مفيش قفل دائم، ومفيش رسالة «اشترك» كدبة، ومفيش علامة محفوظة على الجهاز).
   • إعادة التحقق: بسرعة وهو بيفشل (~٣٠ ثانية)، وكل ٥ دقايق وهو سليم، وعند فتح التطبيق
     تاني (visibilitychange/focus)، والرجوع أونلاين، ودوسة الزرار.
   • أي رد سليم بيمسح العلامة القديمة، فمفيش علامة بتفضل من جلسة سابقة.
   ملف مدمج في الحزمة، مفيش طلبات جديدة في الحالة الطبيعية.
   للرجوع: امسح البلوك ده من ttt-bundle-c.js */
(function () {
  'use strict';
  try {
    if (window.__gate51) return;
    window.__gate51 = 1;

    var KEY = 'ttt_lock_state';        /* '0' = آخر رد سليم: مشترك · '1' = آخر رد سليم: مقفول */
    var FAST = 30000, SLOW = 300000, QUICK = 3000, MAXFAIL = 2;
    var fails = 0, busy = false, lastTry = 0, wait = QUICK, booted = false;

    function hash16(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        h1 ^= c; h1 = (h1 * 16777619) >>> 0;
        h2 = (h2 + c) >>> 0;
      }
      return (h1.toString(16) + h2.toString(16)).slice(0, 16);
    }
    function devFp() {
      var s = [navigator.userAgent || '', navigator.language || '',
               (screen.width || 0) + 'x' + (screen.height || 0), screen.colorDepth || 0,
               new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
               navigator.platform || '', navigator.maxTouchPoints || 0].join('|');
      return hash16(s);
    }
    function devTok() {
      var k = null;
      try { k = localStorage.getItem('ttt_dev'); } catch (e) {}
      if (!k || k.length < 16) {
        try {
          var a = new Uint8Array(16); window.crypto.getRandomValues(a);
          k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
          localStorage.setItem('ttt_dev', k);
        } catch (e) { k = '0123456789abcdef0123456789abcdef'; }
      }
      return k;
    }
    function lastKnown() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function remember(v) { try { if (v == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (e) {} }
    function nickNow() { try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; } }
    function client() {
      try { if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') return sb; } catch (e) {}
      try { if (window.sb && typeof window.sb.rpc === 'function') return window.sb; } catch (e) {}
      return null;
    }
    function dbg() { try { return (window.__lockDbg && window.__lockDbg()) || null; } catch (e) { return null; } }
    function sheetOpen() {
      try {
        var s = document.getElementById('lockSheet');
        if (!s) return false;
        var cs = getComputedStyle(s);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && s.offsetHeight > 0;
      } catch (e) { return false; }
    }

    var SCREENS = ['nameScreen', 'campScreen', 'emptyScreen', 'loginScreen', 'adminScreen', 'quizScreen', 'honorScreen'];
    function appOnScreen() {
      try {
        for (var i = 0; i < SCREENS.length; i++) {
          var el = document.getElementById(SCREENS[i]);
          if (el && !el.classList.contains('hidden') && el.getClientRects().length) return true;
        }
        return false;
      } catch (e) { return true; }
    }

    /* ===== الكارت ===== */
    function css() {
      if (document.getElementById('g51Css')) return;
      var s = document.createElement('style');
      s.id = 'g51Css';
      s.textContent = [
        '#g51Card{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;',
        'padding:18px;background:rgba(2,6,23,.97);direction:rtl;font-family:system-ui,sans-serif}',
        '#g51Card .bx{width:100%;max-width:360px;text-align:center}',
        '#g51Card .ic{width:62px;height:62px;margin:0 auto 10px;border-radius:50%;display:flex;align-items:center;',
        'justify-content:center;background:rgba(251,191,36,.16);border:1px solid rgba(251,191,36,.4);',
        'font-size:1.9rem;line-height:1;overflow:hidden}',
        '#g51Card .tt{font-size:1.15rem;font-weight:800;color:#fbbf24;margin:10px 0 8px}',
        '#g51Card .ms{color:#cbd5e1;font-size:.95rem;line-height:1.85;margin:0 0 6px}',
        '#g51Card .au{color:#94a3b8;font-size:.8rem;line-height:1.7;margin:0 0 14px}',
        '#g51Card .go{display:block;width:100%;margin:0;padding:14px;border:0;border-radius:14px;',
        'background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#0f172a;font-family:inherit;',
        'font-size:1.05rem;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.3)}',
        '#g51Card .go:disabled{opacity:.65}',
        '#g51Card .rl{display:block;width:100%;margin:8px 0 0;padding:11px;border:1px solid rgba(148,163,184,.35);',
        'border-radius:14px;background:rgba(51,65,85,.55);color:#e2e8f0;font-family:inherit;',
        'font-size:.9rem;font-weight:700;cursor:pointer}',
        'html.xl #g51Card{background:rgba(245,243,255,.96)}',
        'html.xl #g51Card .ms{color:#3b0764}',
        'html.xl #g51Card .au{color:#6d28d9}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    }

    function cardEl() { return document.getElementById('g51Card'); }

    function build() {
      var o = document.createElement('div');
      o.id = 'g51Card';
      o.innerHTML = '<div class="bx">'
        + '<div class="ic">\u26A0\uFE0F</div>'
        + '<div class="tt">في مشكلة في الاتصال</div>'
        + '<div class="ms" id="g51Msg">اتأكد من النت وجرّب تاني. بياناتك محفوظة ومفيش حاجة اتلخبطت في حسابك.</div>'
        + '<div class="au" id="g51Auto">بنحاول نوصل للسيرفر تاني لوحدنا.. أول ما الشبكة ترجع التطبيق هيفتح لوحده.</div>'
        + '<button class="go" id="g51Btn" type="button">جرّب تاني</button>'
        + '<button class="rl" id="g51Reload" type="button">تحديث الصفحة</button>'
        + '</div>';
      document.body.appendChild(o);
      var b = document.getElementById('g51Btn');
      if (b) b.onclick = function () {
        if (b.disabled) return;
        b.disabled = true;
        var m = document.getElementById('g51Msg');
        if (m) m.textContent = 'بنجرّب نوصل...';
        if (!client()) { try { location.reload(); } catch (e) {} return; }
        setTimeout(function () { try { b.disabled = false; } catch (e) {} }, 6000);
        check(true);
      };
      var r = document.getElementById('g51Reload');
      if (r) r.onclick = function () { try { location.reload(); } catch (e) {} };
      return o;
    }
    function showCard() {
      css();
      if (!cardEl()) build();
    }
    function hideCard() {
      var o = cardEl();
      if (o && o.parentNode) o.parentNode.removeChild(o);
    }

    /* ===== الردود ===== */
    function verified(locked) {
      /* القفل الشرعي (badges + شيت الاشتراك عند الدوس) مسؤولية lock-gate نفسها.
         gate51 مابيفتحش شيت من نفسه — عشان ما يفاجئش طالب لسه مشتركش بشيت أول ما يدخل. */
      remember(locked ? '1' : '0');
      hideCard();
    }
    function bad() {
      fails++;
      if (fails < MAXFAIL) { wait = QUICK; return; }
      wait = FAST;
      if (lastKnown() === '0') return;      /* آخر رد سليم على الجهاز ده: مشترك → منقفلش عليه بسبب نت */
      showCard();
    }

    function check(force) {
      if (busy) return;
      var now = Date.now();
      if (!force && (now - lastTry) < wait) return;
      var d = dbg();
      if (!d || d.admin) return;            /* القفل مش شغال أو ده أدمن: منلمسش */
      var nick = nickNow();
      if (!nick) { hideCard(); return; }    /* لسه مكتبش اسمه: شاشة الاسم هي اللي بتتعامل */
      var c = client();
      if (!c) { lastTry = now; bad(); return; }
      lastTry = now;
      busy = true;
      var done = function () { busy = false; };
      try {
        /* في حالة الفشل نمسح كاش النداء (٤٥ ثانية) عشان نشوف الوضع الحقيقي */
        if (wait === FAST) { try { if (window.__gate55 && window.__gate55.clear) window.__gate55.clear(); } catch (e) {} }
        Promise.resolve(c.rpc('lock_status', { p_nick: nick, p_tok: devTok(), p_fp: devFp() }))
          .then(function (r) {
            var x = r && r.data;
            if (!r || r.error || !x || typeof x.locked === 'undefined') { bad(); done(); return; }
            fails = 0;
            if (x.locked === true) { wait = FAST; verified(true); }
            else { wait = SLOW; verified(false); }
            done();
          }, function () { bad(); done(); });
      } catch (e) { bad(); done(); }
    }

    function forceCheck() { check(true); }

    function start() {
      if (booted) return;
      booted = true;
      setTimeout(function () { check(true); }, 3500);
      setInterval(function () { check(false); }, 3000);
      try { document.addEventListener('visibilitychange', function () { if (!document.hidden) forceCheck(); }); } catch (e) {}
      try { window.addEventListener('focus', forceCheck); } catch (e) {}
      try { window.addEventListener('online', function () { forceCheck(); if (cardEl() && !client()) { try { location.reload(); } catch (e) {} } }); } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    window.__g51 = { check: forceCheck, last: lastKnown, fails: function () { return fails; }, wait: function () { return wait; } };
  } catch (e) {}
})();
;
/* gate55-fewer-requests.js — نفس الشاشات، طلبات أقل للداتابيز.
   ليه: من قياسات الداتابيز (٢٤ ساعة)، أكتر تلات نداءات بتاكل وقت:
   content_quiz_v1 (٨٦٤٦ نداء × ٢٦١ مللي = ~٣٧ دقيقة CPU)، lock_status (٥٦٦٢ × ٦١ مللي)،
   acct_status (١٢٨٤٩ × ٣٧ مللي). والنداءات دي بتتكرر كل ما الطالب يفتح شاشة أو كل دقيقة.
   إيه: كاش صغير في المتصفح — نفس النداء بنفس المدخلات بيرجع من الذاكرة بدل ما ينزل للداتابيز:
   • محتوى الأسئلة: دقيقتين (وبس لما المحتوى مفتوح، مش مقفول).
   • حالة القفل: ٤٥ ثانية.
   • حالة الحساب: ١٠٠ ثانية (نبضة الحضور بدل كل دقيقة).
   وأي عملية تغيير (تفعيل كود، دخول، إنشاء حساب، ربط جهاز) بتفضّي الكاش فورًا، فاللي بيشوفه الطالب بعدها جديد.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate55) return;
  window.__gate55 = 1;

  var TTL = {
    content_quiz_v1: 600000,   /* محتوى الأسئلة: ١٠ دقايق (توفير في استهلاك البيانات) */
    content_files_v1: 600000,  /* محتوى الملازم: ١٠ دقايق */
    lock_status: 45000,        /* حالة القفل: ٤٥ ثانية */
    acct_status: 100000        /* نبضة الحساب: ١٠٠ ثانية بدل ٦٠ */
  };

  /* أي نداء من دول بيفضّي الكاش: بعديه لازم نشوف الداتا الجديدة */
  var FLUSH = {
    acct_signup: 1, acct_set: 1, acct_change_pass: 1, acct_login: 1,
    lock_activate: 1, bind_device: 1, lock_admin_revoke: 1, lock_admin_new: 1
  };

  var store = {};

  function keyOf(name, args) {
    try { return name + '|' + JSON.stringify(args || {}); } catch (e) { return name + '|'; }
  }

  function thenable(p) {
    return {
      then: function (a, b) { return p.then(a, b); },
      catch: function (b) { return p.catch(b); },
      finally: function (f) { return p.finally(f); }
    };
  }

  function ok(name, data) {
    if (!data || typeof data !== 'object') return false;
    if (name === 'content_quiz_v1' || name === 'content_files_v1') return data.locked === false;
    return true;
  }

  function wrap(c) {
    if (!c || typeof c.rpc !== 'function') return false;
    if (c.__gate55) return true;
    var orig = c.rpc.bind(c);

    c.rpc = function (name, args) {
      try {
        if (FLUSH[name]) store = {};
        var ttl = TTL[name];
        if (!ttl) return orig(name, args);

        var k = keyOf(name, args);
        var hit = store[name];
        if (hit && hit.k === k && (Date.now() - hit.t) < ttl) {
          return thenable(Promise.resolve({ data: hit.v, error: null }));
        }

        var p = Promise.resolve(orig(name, args)).then(function (r) {
          if (r && !r.error && ok(name, r.data)) store[name] = { k: k, t: Date.now(), v: r.data };
          return r;
        }, function (e) { throw e; });
        return thenable(p);
      } catch (e) {
        return orig(name, args);
      }
    };
    c.__gate55 = 1;
    return true;
  }

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {}
    try { if (window.sb && window.sb.rpc) return window.sb; } catch (e) {}
    return null;
  }

  var tries = 0;
  var iv = setInterval(function () {
    try { if (wrap(client())) { clearInterval(iv); return; } } catch (e) {}
    if (++tries > 600) clearInterval(iv);
  }, 100);
  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  window.__gate55 = {
    clear: function () { store = {}; },
    stats: function () {
      var o = {};
      for (var k in store) if (store.hasOwnProperty(k)) o[k] = { age_ms: Date.now() - store[k].t, ttl: TTL[k] };
      return o;
    }
  };
})();
;
/* gate56-honor-refresh.js — لوحة الشرف تفضل «لحظية» من غير realtime على quiz_answers.
   ليه: قناة live-honor في app1.js بتعمل subscribe على quiz_answers وmembers؛ وإدخال أي إجابة
   في quiz_answers بيكلّف الـrealtime شغل لكل الأجهزة المتصلة (كان ~٤٧ دقيقة CPU في اليوم).
   إيه: بنشيل الاعتماد على الإشعار اللحظي: لوحة الشرف بتحدّث نفسها كل ٦٠ ثانية — وبس وهي مفتوحة —
   وأول ما تتفتح، وكمان أول ما ترجع للتاب من مكان تاني.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم، ومفيش أي حاجة بتتنفذ وهي اللوحة مقفولة.
   الرجوع: امسح سطر السكربت بتاعه من index.html */
(function () {
  'use strict';
  if (window.__gate56) return;
  window.__gate56 = 1;

  var EVERY = 60000;
  var timer = null;
  var last = 0;

  function $(id) { return document.getElementById(id); }

  function open() {
    var s = $('honorScreen');
    return !!(s && !s.classList.contains('hidden'));
  }

  function refresh(force) {
    try {
      if (!open()) return false;
      if (!force && Date.now() - last < 15000) return false;
      if (typeof window.loadHonor !== 'function') return false;
      last = Date.now();
      window.loadHonor();
      return true;
    } catch (e) { return false; }
  }

  function start() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () { refresh(false); }, EVERY);
  }

  /* أول ما الشاشة تتفتح: تحديث بعد لحظة (بعد ما التطبيق يرسم) */
  function watchScreen() {
    var s = $('honorScreen');
    if (!s || !window.MutationObserver) return;
    try {
      new MutationObserver(function () {
        if (!open()) return;
        setTimeout(function () { refresh(true); }, 700);
      }).observe(s, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  /* أول ما يرجع للتاب: لو اللوحة مفتوحة، حدّث (لو عدّى وقت) */
  document.addEventListener('visibilitychange', function () {
    try { if (!document.hidden) refresh(false); } catch (e) {}
  });

  function boot() {
    start();
    watchScreen();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__gate56 = {
    refresh: refresh,
    every: function (ms) { EVERY = ms; start(); },
    isOpen: open
  };
})();
;
/* gate57-quiz-subject.js — تحميل الأسئلة بالمادة بدل ما البنك كله ينزل كل مرة.
   ليه: كل فتحة لشاشة الأسئلة كانت بتنزّل البنك كله (١٠١٧ كيلو / ١٦٨٦ سؤال) — ده أكبر بند في
   استهلاك البيانات. الدالة content_quiz_v1 بقت بتقبل p_subject (مادة واحدة) وp_light (فهرس خفيف).
   إيه:
   • __quizLight()  → فهرس خفيف (id + مادة + درس + أيقونة) ≈ ٢٠٩ كيلو بدل ١٠١٧ كيلو.
   • __quizHydrate(مادة) → أسئلة المادة كاملة لما الطالب يفتحها (~٥٠–١١٦ كيلو للمادة).
   • أي قراءة لـquiz_questions بتطلب حقول الفهرس بس (id / subject / lesson / icon) بتتحوّل للفهرس الخفيف
     كمان، عشان الملفات التانية (quiz-best, student-stats) ما تسحبش البنك كله من غير داعي.
   أي فشل أو محتوى مقفول → بيرجع للطريقة القديمة بالكامل (fallback)، ومفيش أي تغيير في الكتابة
   (insert/update/delete) — دي بتعدّي زي ما هي.
   ملف جديد مستقل. الرجوع: امسح سطر السكربت بتاعه من index.html + رجّع سطر app2.js زي ما كان. */
(function () {
  'use strict';
  if (window.__gate57) return;
  window.__gate57 = 1;

  function LS(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  /* نفس بصمة الجهاز اللي gate2 بيبعتها، عشان فحص القفل يعدّي */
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
  function baseArgs() {
    return { p_nick: LS('ttt_nick'), p_tok: LS('ttt_dev'), p_fp: devFp() };
  }
  function args(extra) {
    var a = baseArgs();
    for (var k in extra) if (extra.hasOwnProperty(k)) a[k] = extra[k];
    return a;
  }

  /* v2 (٢٥ ديسمبر): نداء بـ fetch مباشر بدل sb.rpc — عشان gate55 بيحتفظ بالرد في الذاكرة
     ١٠ دقايق، وكان بيأخّر ظهور أي درس جديد للطالب اللي فاتح التطبيق. أي فشل = sb.rpc زي الأول. */
  var ANON2 = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
  var RPC_URL2 = 'https://efqvrnbetfctayswjgvq.supabase.co/rest/v1/rpc/content_quiz_v1';
  function rawCall2(extra) {
    try {
      if (typeof fetch !== 'function') return Promise.resolve(undefined);
      return fetch(RPC_URL2, {
        method: 'POST',
        headers: { 'apikey': ANON2, 'Authorization': 'Bearer ' + ANON2, 'Content-Type': 'application/json' },
        body: JSON.stringify(args(extra))
      }).then(function (r) { return r && r.ok ? r.json() : undefined; }, function () { return undefined; });
    } catch (e) { return Promise.resolve(undefined); }
  }
  function call(extra) {
    return rawCall2(extra).then(function (d) {
      if (d !== undefined) {
        if (!d || d.locked) return null;
        var q0 = d.questions;
        return (q0 && q0.length) ? q0 : null;
      }
      try {
        if (typeof sb === 'undefined' || !sb || !sb.rpc) return Promise.resolve(null);
        return Promise.resolve(sb.rpc('content_quiz_v1', args(extra))).then(function (r) {
          if (!r || r.error || !r.data || r.data.locked) return null;
          var q = r.data.questions;
          return (q && q.length) ? q : null;
        }, function () { return null; });
      } catch (e) { return Promise.resolve(null); }
    });
  }

  var cache = {};

  window.__quizLight = function () {
    return call({ p_light: true }).then(function (rows) { return rows ? { data: rows } : null; });
  };

  window.__quizHydrate = function (subject) {
    if (!subject) return Promise.resolve(null);
    if (cache[subject]) return Promise.resolve(cache[subject]);
    return call({ p_subject: subject, p_light: false }).then(function (rows) {
      if (!rows) return null;
      cache[subject] = rows;
      return rows;
    });
  };

  /* ---------- قراءات الفهرس الخفيفة ---------- */
  var LIGHT_FIELDS = /^(id|subject|lesson|icon)(\s*,\s*(id|subject|lesson|icon))*$/i;

  function isLightSelect(list) {
    if (!list || !list.length) return false;
    var s = String(list[0] == null ? '' : list[0]).replace(/\s+/g, '');
    if (s === '*' || s === '' || s.indexOf('*') > -1) return false;
    return LIGHT_FIELDS.test(s);
  }

  function pick(rows, fields) {
    var f = fields.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return rows.map(function (r) {
      var o = {};
      f.forEach(function (k) { o[k] = r[k]; });
      return o;
    });
  }

  function wrapFrom() {
    try {
      if (typeof sb === 'undefined' || !sb || typeof sb.from !== 'function') return false;
      if (sb.__gate57w) return true;
      var orig = sb.from.bind(sb);

      sb.from = function (table) {
        var real = orig(table);
        if (table !== 'quiz_questions' || !real) return real;

        var ops = [];
        var api = {
          select: function () { ops.push(['select', Array.prototype.slice.call(arguments)]); return api; },
          eq: function (c, v) { ops.push(['eq', c, v]); return api; },
          in: function (c, v) { ops.push(['in', c, v]); return api; },
          order: function (c, o) { ops.push(['order', c, o]); return api; },
          limit: function (n) { ops.push(['limit', n]); return api; },
          range: function (a, b) { ops.push(['range', a, b]); return api; },
          then: function (res, rej) { return run().then(res, rej); },
          catch: function (f) { return run().catch(f); }
        };
        ['insert', 'update', 'upsert', 'delete'].forEach(function (k) {
          if (typeof real[k] === 'function') api[k] = real[k].bind(real);
        });

        function run() {
          var sel = null, subj = null;
          ops.forEach(function (o) {
            if (o[0] === 'select') sel = o[1];
            if (o[0] === 'eq' && o[1] === 'subject') subj = o[2];
          });
          if (!sel || !isLightSelect(sel)) {
            /* مش مسار خفيف: بنجيب الحقيقي وبنطبّق نفس الشروط عليه بدل ما نرجّعه خام */
            return Promise.resolve(real).then(function (res) {
              try {
                if (!res || res.error || !Array.isArray(res.data)) return res;
                var data = res.data.slice();
                ops.forEach(function (o) {
                  if (o[0] === 'eq') data = data.filter(function (r) { return r && r[o[1]] === o[2]; });
                  else if (o[0] === 'in') data = data.filter(function (r) { return r && o[2].indexOf(r[o[1]]) >= 0; });
                  else if (o[0] === 'order') {
                    var col = o[1], asc = !!(o[2] && o[2].ascending);
                    data.sort(function (x, y) {
                      var p1 = x ? x[col] : null, p2 = y ? y[col] : null;
                      if (p1 === p2) return 0;
                      return (p1 > p2 ? 1 : -1) * (asc ? 1 : -1);
                    });
                  } else if (o[0] === 'limit') data = data.slice(0, o[1]);
                  else if (o[0] === 'range') data = data.slice(o[1], o[2] + 1);
                });
                return { data: data, error: null };
              } catch (e) { return res; }
            }, function () { return real; });
          }
          return call({ p_light: true, p_subject: subj || null }).then(function (rows) {
            if (!rows) return real;
            var out = pick(rows, String(sel[0]));
            var lim = null;
            ops.forEach(function (o) { if (o[0] === 'limit') lim = o[1]; });
            if (lim != null) out = out.slice(0, lim);
            return { data: out, error: null };
          }, function () { return real; });
        }

        return api;
      };
      sb.__gate57w = 1;
      return true;
    } catch (e) { return false; }
  }

  var tries = 0;
  var iv = setInterval(function () {
    try { if (wrapFrom()) { clearInterval(iv); return; } } catch (e) {}
    if (++tries > 600) clearInterval(iv);
  }, 100);
  try { if (wrapFrom()) clearInterval(iv); } catch (e) {}

  window.__gate57 = { clear: function () { cache = {}; } };
})();
;
/* gate30-fb-reply.js — رد الأدمن على الآراء في تاب «المساعدة».
   إيه: الرد بيتحفظ في نفس جدول app_feedback (عمودين reply و reply_at الموجودين أصلًا).
   الرد بيظهر تحت الرأي لكل الناس، والأدمن بس اللي بيشوف زر «رد» ويقدر يكتب أو يعدّل.
   السيرفر نفسه بيرفض أي حد غير الأدمن (policy fb_admin_update) وبيحدد الرد بـ٥٠٠ حرف.
   ملف جديد، مفيش أي تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate30-fb-reply.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate30) return;
    window.__gate30 = 1;

    var TABLE = 'app_feedback';
    var ADMIN_EMAIL = 'mostfayasserali@gmail.com';
    var MAX = 500;

    function $(id) { return document.getElementById(id); }
    function client() {
      try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {}
      return window.sb || null;
    }
    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
    function arDate(t) {
      try { return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }

    var isAdmin = false, replies = {}, loading = false, editing = '';

    function css() {
      if ($('g30Style')) return;
      var s = document.createElement('style');
      s.id = 'g30Style';
      s.textContent = [
        '#g27List .g30rep{margin-top:7px;padding:7px 9px;border-radius:11px;background:rgba(251,191,36,.1);border-right:3px solid #fbbf24}',
        '#g27List .g30lab{font-size:.68rem;font-weight:800;color:#fbbf24;margin-bottom:3px;display:flex;justify-content:space-between;gap:8px}',
        '#g27List .g30tx{font-size:.88rem;line-height:1.6;white-space:pre-wrap;word-break:break-word;color:#f8fafc}',
        '#g27List .g30dt{font-size:.66rem;color:#c4b5fd;font-weight:400}',
        '#g27List .g30btn{width:auto!important;margin:7px 0 0!important;padding:3px 10px!important;font-size:.72rem!important;' +
          'border-radius:9px!important;background:rgba(251,191,36,.16)!important;color:#fde68a!important;' +
          'border:1px solid rgba(251,191,36,.45)!important;box-shadow:none!important}',
        '#g27List .g30ed{margin-top:7px}',
        '#g27List .g30ta{width:100%;box-sizing:border-box;min-height:58px;border-radius:10px;border:1px solid rgba(251,191,36,.45);' +
          'background:rgba(15,12,60,.5);color:#f8fafc;padding:7px 9px;font:inherit;font-size:.86rem;line-height:1.6;resize:vertical;direction:rtl}',
        '#g27List .g30row{display:flex;gap:6px;margin-top:6px}',
        '#g27List .g30sv{width:auto!important;margin:0!important;padding:5px 12px!important;font-size:.76rem!important;border-radius:9px!important;' +
          'background:linear-gradient(135deg,#22c55e,#16a34a)!important;color:#fff!important;border:0!important;box-shadow:none!important}',
        '#g27List .g30cx{width:auto!important;margin:0!important;padding:5px 12px!important;font-size:.76rem!important;border-radius:9px!important;' +
          'background:rgba(255,255,255,.1)!important;color:#e2e8f0!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:none!important}',
        '#g27List .g30ct{font-size:.68rem;color:#c4b5fd;margin-top:3px;text-align:left;direction:ltr}'
      ].join('');
      document.head.appendChild(s);
    }

    function loadReplies() {
      var c = client();
      if (!c || loading) return;
      loading = true;
      Promise.resolve(c.from(TABLE).select('id,reply,reply_at')).then(function (r) {
        loading = false;
        var d = r && r.data;
        if (!Array.isArray(d)) return;
        d.forEach(function (x) { if (x && x.id) replies[x.id] = { reply: x.reply, at: x.reply_at }; });
        paint();
      }, function () { loading = false; });
    }

    var pending = false;
    function schedulePaint() {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; paint(); }, 250);
    }

    function paint() {
      var list = $('g27List');
      if (!list) return;
      var items = list.querySelectorAll('.g27it');
      [].forEach.call(items, function (it) {
        var id = it.getAttribute('data-id') || '';
        if (!id) return;
        var rec = replies[id] || {};
        var has = rec.reply && String(rec.reply).trim() !== '';

        var old = it.querySelector('.g30rep');
        if (old && !has) { old.remove(); old = null; }
        if (has) {
          if (!old) { old = document.createElement('div'); old.className = 'g30rep'; it.appendChild(old); }
          var html = '<div class="g30lab"><span>رد الأدمن</span>'
            + (rec.at ? '<span class="g30dt">' + esc(arDate(rec.at)) + '</span>' : '') + '</div>'
            + '<div class="g30tx">' + esc(rec.reply) + '</div>';
          if (old.getAttribute('data-h') !== html) { old.setAttribute('data-h', html); old.innerHTML = html; }
        }

        var btn = it.querySelector('.g30btn');
        if (!isAdmin) { if (btn) btn.remove(); }
        else if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'g30btn';
          btn.textContent = has ? '✏️ تعديل الرد' : '↩️ رد';
          btn.onclick = function () { openEditor(it, id); };
          it.appendChild(btn);
        }

        if (editing !== id) {
          var ed = it.querySelector('.g30ed');
          if (ed) ed.remove();
        }
      });
    }

    function openEditor(it, id) {
      editing = id;
      var old = it.querySelector('.g30ed');
      if (old) old.remove();
      var rec = replies[id] || {};
      var box = document.createElement('div');
      box.className = 'g30ed';
      box.innerHTML = '<textarea class="g30ta" maxlength="' + MAX + '" placeholder="اكتب ردك هنا...">'
        + esc(rec.reply || '') + '</textarea>'
        + '<div class="g30row"><button type="button" class="g30sv">حفظ الرد</button>'
        + '<button type="button" class="g30cx">إلغاء</button></div>'
        + '<div class="g30ct"><span class="g30n">0</span>/' + MAX + '</div>';
      it.appendChild(box);
      var ta = box.querySelector('.g30ta');
      var cnt = box.querySelector('.g30n');
      function tick() { cnt.textContent = String(ta.value.length); }
      ta.addEventListener('input', tick); tick();
      try { ta.focus(); } catch (e) {}
      box.querySelector('.g30cx').onclick = function () { editing = ''; box.remove(); };
      box.querySelector('.g30sv').onclick = function () { save(id, ta.value, box); };
    }

    function save(id, text, box) {
      var c = client();
      if (!c) return;
      var t = String(text || '').trim();
      if (!t) { alert('اكتب الرد الأول.'); return; }
      if (t.length > MAX) { alert('الرد أطول من ' + MAX + ' حرف.'); return; }
      var btn = box.querySelector('.g30sv');
      btn.disabled = true; btn.textContent = 'بنحفظ...';
      var now = new Date().toISOString();
      Promise.resolve(c.from(TABLE).update({ reply: t, reply_at: now }).eq('id', id)).then(function (r) {
        btn.disabled = false; btn.textContent = 'حفظ الرد';
        if (r && r.error) { alert('مش قادر أحفظ الرد. جرّب تاني.'); return; }
        replies[id] = { reply: t, at: now };
        editing = '';
        box.remove();
        paint();
      }, function () {
        btn.disabled = false; btn.textContent = 'حفظ الرد';
        alert('مش قادر أحفظ الرد. جرّب تحديث الصفحة.');
      });
    }

    function admin() {
      var c = client();
      if (!c || !c.auth) return;
      Promise.resolve(c.auth.getSession()).then(function (s) {
        var em = s && s.data && s.data.session && s.data.session.user && s.data.session.user.email;
        var v = !!em && String(em).toLowerCase() === ADMIN_EMAIL;
        if (v !== isAdmin) { isAdmin = v; paint(); }
      }, function () {});
    }

    function start() {
      css();
      admin();
      loadReplies();
      try {
        new MutationObserver(function () { if ($('g27List')) schedulePaint(); })
          .observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      setInterval(function () { if ($('g27List')) { admin(); } }, 4000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) { window.__g30err = String(e && e.message || e); }
})();
;
/* gate31-exam-mode.js — «امتحان» جوه تاب الأسئلة.
   إيه:
     • زرار «⏱️ امتحان» صغير تحت «إعادة الحل من الأول» و«حسّن درجتك» في كل درس وفي «كل الدروس».
     • دوسة واحدة عليه تبدأ نفس الدرس في مود الامتحان: عدّاد تنازلي للمدة كلها = عدد الأسئلة × دقيقة
       (الطالب مش بيحددها)، وشريط «سؤال ن من م»، ومفيش أي صح/غلط ولا تفسير أثناء الحل.
     • زرار «تسليم الآن» بيظهر بعد نص الوقت، والتسليم فوري. ولو الوقت خلص بيتسلّم لوحده.
     • شاشة نتيجة في الآخر: صح/غلط/فاضي + الوقت اللي خده + أول سؤال بالإجابة الصح والتفسير.
     • «إعادة الحل من الأول» و«حسّن درجتك» وquiz-best زي ما هما — الامتحان بيكتب الإجابات صف واحد
       صف واحد عشان حماية الدرجة بتاعت التحسين تفضل شغالة على كل سؤال.
   طريقة الشغل: بيلف دوال المحرك الموجودة (renderQuiz / pickAns / nextQ / startLesson) من غير تعديل أي ملف قديم.
   الرجوع: امسح سطر <script src="gate31-exam-mode.js?v=1"></script> من index.html */
(function () {
  'use strict';
  try {
    if (window.__gate31) return;
    window.__gate31 = 1;

    var FAST = !!window.__G31_FAST;          // وضع تجربة بس: ثانية مكان الدقيقة
    var $ = function (id) { return document.getElementById(id); };

    var st = null;            // حالة امتحان شغال
    var wantExam = false;     // الدوسة الجاية على startLesson جاية من زرار «امتحان»
    var orig = {};
    var hooked = false;
    var lastPaint = '';

    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
    function mmss(sec) {
      sec = Math.max(0, Math.round(sec));
      var m = Math.floor(sec / 60), s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }
    function shown(el) { return el && !el.classList.contains('hidden'); }

    function css() {
      if ($('g31Style')) return;
      var s = document.createElement('style');
      s.id = 'g31Style';
      s.textContent = [
        '.g31exam{width:100%;margin-top:6px;padding:8px;font-family:inherit;font-size:.76rem;font-weight:700;',
        'border:1px solid rgba(251,191,36,.55);background:rgba(251,191,36,.10);color:#fde68a;border-radius:12px;cursor:pointer}',
        'html.xl .g31exam{background:rgba(251,191,36,.18);color:#7c2d12;border-color:rgba(180,83,9,.45)}',
        '#g31Bar{display:none;align-items:center;justify-content:space-between;gap:8px;background:rgba(15,12,60,.62);',
        'border:1px solid rgba(251,191,36,.38);border-radius:13px;padding:8px 11px;margin:0 0 10px}',
        '#g31Bar.on{display:flex}',
        '#g31Bar .cl{font-family:ui-monospace,Menlo,monospace;font-size:1.05rem;font-weight:800;color:#fbbf24;letter-spacing:1px}',
        '#g31Bar .cl.low{color:#f87171}',
        '#g31Bar .qn{font-size:.76rem;color:#c4b5fd;font-weight:800}',
        '#g31Sub{background:rgba(244,63,94,.18);border:1px solid rgba(244,63,94,.55);color:#fda4af;border-radius:10px;',
        'padding:5px 10px;font-size:.72rem;font-weight:800;font-family:inherit;display:none}',
        '#g31Sub.on{display:inline-block}',
        '#g31Res{position:fixed;inset:0;z-index:99985;background:#150f3d;overflow-y:auto;padding:16px 14px 24px;direction:rtl}',
        '#g31Res .in{max-width:480px;margin:0 auto}',
        '#g31Res h3{font-size:1.1rem;color:#fde68a;text-align:center;margin:4px 0 12px}',
        '#g31Res .st{display:flex;gap:8px;margin-bottom:10px}',
        '#g31Res .st div{flex:1;text-align:center;border-radius:14px;padding:10px 6px;border:1px solid}',
        '#g31Res .st b{display:block;font-size:1.3rem;line-height:1.25}',
        '#g31Res .st span{font-size:.7rem}',
        '#g31Res .ok{background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.45);color:#86efac}',
        '#g31Res .bad{background:rgba(244,63,94,.15);border-color:rgba(244,63,94,.45);color:#fda4af}',
        '#g31Res .skip{background:rgba(148,163,184,.15);border-color:rgba(148,163,184,.4);color:#cbd5e1}',
        '#g31Res .tm{display:flex;justify-content:space-between;background:rgba(15,12,60,.62);border:1px solid rgba(196,181,253,.22);',
        'border-radius:12px;padding:9px 12px;font-size:.8rem;color:#c4b5fd;margin-bottom:12px}',
        '#g31Res .rev{background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);border-radius:16px;padding:12px}',
        '#g31Res .qq{font-size:.9rem;line-height:1.85;margin-bottom:9px;unicode-bidi:plaintext}',
        '#g31Res .ans{font-size:.84rem;line-height:1.7;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.45);',
        'border-radius:12px;padding:8px 10px;color:#bbf7d0;unicode-bidi:plaintext}',
        '#g31Res .ex{margin-top:9px;font-size:.8rem;line-height:1.9;color:#ddd6fe;background:rgba(99,102,241,.16);',
        'border-radius:12px;padding:9px 10px;border:1px solid rgba(129,140,248,.35);unicode-bidi:plaintext}',
        '#g31Res .ex b{color:#fde68a}',
        '#g31Res .row{display:flex;gap:8px;margin-top:12px}',
        '#g31Res .row button{flex:1;padding:13px;border-radius:14px;font-weight:800;font-size:.92rem;border:0;font-family:inherit}',
        '#g31Res .row .a{background:rgba(255,255,255,.1);color:#e2e8f0;border:1px solid rgba(255,255,255,.16)}',
        '#g31Res .row .b{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b}'
      ].join('');
      document.head.appendChild(s);
    }

    /* ---------- زرار «امتحان» تحت كل درس ---------- */
    function subjectLessonNames() {
      try {
        var subj = (typeof quizSubject !== 'undefined') ? quizSubject : '';
        var set = {};
        (typeof quizAll !== 'undefined' && quizAll ? quizAll : []).forEach(function (q) {
          if ((q.subject || 'عام') === subj) set[q.lesson || 'عام'] = 1;
        });
        return Object.keys(set).sort(function (x, y) { return x.localeCompare(y, 'ar', { numeric: true }); });
      } catch (e) { return []; }
    }

    function cardKey(w, names) {
      var txt = String(w.textContent || '');
      if (!txt) return undefined;
      if (txt.indexOf('كل الدروس') > -1) return null;          // كارت «كل الدروس» = كل دروس المادة
      var best = undefined;
      (names || []).forEach(function (n) {
        if (n && txt.indexOf(n) > -1 && (best === undefined || n.length > best.length)) best = n;
      });
      return best;
    }

    function addExamButtons() {
      var list = $('lessList');
      if (!list || !shown($('quizLessons'))) return;
      var names = subjectLessonNames();
      var wraps = [].slice.call(list.children);
      wraps.forEach(function (w) {
        if (!w || !w.querySelector) return;
        if (w.querySelector('.g31exam')) return;
        var key = cardKey(w, names);
        if (key === undefined) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'g31exam';
        b.textContent = '⏱️ امتحان';
        b.onclick = function (ev) {
          try { ev.stopPropagation(); } catch (e) {}
          wantExam = true;
          try { startLesson(key, true); } catch (e) { wantExam = false; }
        };
        w.appendChild(b);
      });
    }

    /* ---------- شريط العداد ---------- */
    function ensureBar() {
      var host = $('quizPlay');
      if (!host) return null;
      var bar = $('g31Bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'g31Bar';
        bar.innerHTML = '<div style="display:flex;align-items:center;gap:7px">'
          + '<span style="font-size:13px">⏱️</span><span class="cl" id="g31Clock">00:00</span></div>'
          + '<div style="display:flex;align-items:center;gap:8px">'
          + '<span class="qn" id="g31Qn"></span>'
          + '<button type="button" id="g31Sub">تسليم الآن</button></div>';
        var q = $('quizQ');
        if (q && q.parentNode === host) host.insertBefore(bar, q);
        else host.insertBefore(bar, host.firstChild);
        $('g31Sub').onclick = function () { submit(true); };
      }
      return bar;
    }

    function paintBar() {
      var bar = ensureBar();
      if (!bar) return;
      var on = !!(st && st.running);
      bar.classList.toggle('on', on);
      if (!on) return;
      var left = Math.max(0, st.endsAt - Date.now()) / 1000;
      var sig = mmss(left) + '|' + st.idx + '|' + (left <= st.total / 2);
      if (sig === lastPaint) return;
      lastPaint = sig;
      var cl = $('g31Clock'), qn = $('g31Qn'), sb = $('g31Sub');
      if (cl) { cl.textContent = mmss(left); cl.classList.toggle('low', left <= 10); }
      if (qn) qn.textContent = 'سؤال ' + Math.min(st.idx + 1, st.list.length) + ' من ' + st.list.length;
      if (sb) sb.classList.toggle('on', left <= st.total / 2);
    }

    /* ---------- الامتحان ---------- */
    function startExam() {
      var list = (typeof quizList !== 'undefined' && Array.isArray(quizList)) ? quizList : [];
      if (!list.length) { st = null; return; }
      var total = FAST ? Math.max(4, Math.round(list.length * 0.2)) : list.length * 60;
      st = {
        list: list.slice(), idx: 0, total: total,
        endsAt: Date.now() + total * 1000, startedAt: Date.now(),
        picks: {}, running: true
      };
      lastPaint = '';
      var exp = $('quizExp'); if (exp) exp.textContent = '';
      paintBar();
    }

    function results(o) {
      var used = Math.min(st.total, Math.round((Date.now() - st.startedAt) / 1000));
      var first = st.list[0] || {};
      var opts = Array.isArray(first.options) ? first.options : [];
      var ansTxt = opts[first.answer] != null ? opts[first.answer] : '';
      var old = $('g31Res'); if (old) old.remove();
      var el = document.createElement('div');
      el.id = 'g31Res';
      el.innerHTML = '<div class="in">'
        + '<h3>نتيجة الامتحان</h3>'
        + '<div class="st">'
        + '<div class="ok"><b>' + o.ok + '</b><span>صح</span></div>'
        + '<div class="bad"><b>' + o.bad + '</b><span>غلط</span></div>'
        + '<div class="skip"><b>' + o.skip + '</b><span>فاضي</span></div>'
        + '</div>'
        + '<div class="tm"><span>الوقت اللي خدته</span><span dir="ltr" style="font-family:ui-monospace,monospace;color:#fbbf24;font-weight:800">'
        + mmss(used) + ' / ' + mmss(st.total) + '</span></div>'
        + '<div class="rev"><div class="qq">' + esc(first.question) + '</div>'
        + '<div class="ans">الإجابة الصح: ' + esc(ansTxt) + '</div>'
        + (first.explanation ? '<div class="ex"><b>ليه دي الصح:</b> ' + esc(first.explanation) + '</div>' : '')
        + '</div>'
        + '<div class="row"><button type="button" class="a" id="g31Back">كل الأسئلة</button>'
        + '<button type="button" class="b" id="g31Again">امتحان تاني</button></div>'
        + '</div>';
      document.body.appendChild(el);
      $('g31Back').onclick = function () { el.remove(); };
      $('g31Again').onclick = function () {
        el.remove();
        wantExam = true;
        try { startLesson(quizLessonKey, true); } catch (e) {}
      };
    }

    function submit() {
      if (!st || !st.running) return;
      st.running = false;
      var bar = $('g31Bar'); if (bar) bar.classList.remove('on');
      var ok = 0, bad = 0, skip = 0, rows = [];
      st.list.forEach(function (q, i) {
        var p = st.picks[i];
        if (p === undefined || p === null) { skip++; return; }
        var good = (p === q.answer);
        if (good) ok++; else bad++;
        rows.push({ qid: q.id, nickname: (typeof nick !== 'undefined' ? nick : ''), correct: good });
        try { quizMine[q.id] = good; } catch (e) {}
      });
      try { sessN += (ok + bad); sessOk += ok; } catch (e) {}
      // صف واحد صف واحد: كده حماية الدرجة بتاعت «التحسين» بتشتغل على كل سؤال زي العادي
      window.__g31dbg = { rows: rows.length, nick: (typeof nick !== 'undefined' ? String(nick) : 'undef') };
      rows.forEach(function (r) {
        try {
          Promise.resolve(sb.from('quiz_answers').upsert(r, { onConflict: 'qid,nickname' }))
            .then(function () {}, function (e) { window.__g31dbg.err = String(e); });
        } catch (e) { window.__g31dbg.throw = String(e); }
      });
      if (rows.length) {
        setTimeout(function () { try { if (typeof loadQuizBoard === 'function') loadQuizBoard(); } catch (e) {} }, 600);
      }
      results({ ok: ok, bad: bad, skip: skip });
    }

    function tick() {
      if (!st || !st.running) return;
      if (Date.now() >= st.endsAt) { submit(); return; }
      paintBar();
    }

    /* ---------- لف دوال المحرك ---------- */
    function hook() {
      if (hooked) return true;
      if (typeof renderQuiz !== 'function' || typeof pickAns !== 'function' || typeof startLesson !== 'function') return false;
      orig.renderQuiz = renderQuiz;
      orig.pickAns = pickAns;
      orig.nextQ = (typeof nextQ === 'function') ? nextQ : null;
      orig.startLesson = startLesson;

      window.startLesson = function () {
        var exam = wantExam;
        wantExam = false;
        st = null; lastPaint = '';
        var bar = $('g31Bar'); if (bar) bar.classList.remove('on');
        var r = orig.startLesson.apply(this, arguments);
        if (exam) setTimeout(function () { if (!st) startExam(); }, 40);
        return r;
      };

      window.renderQuiz = function () {
        var r = orig.renderQuiz.apply(this, arguments);
        try {
          if (st && st.running) {
            if (typeof quizIdx !== 'undefined' && quizIdx >= st.list.length) { submit(); return r; }
            var exp = $('quizExp'); if (exp) exp.textContent = '';
            paintBar();
          }
        } catch (e) {}
        return r;
      };

      window.pickAns = function (i, btn) {
        if (!st || !st.running) return orig.pickAns.apply(this, arguments);
        if (typeof quizAnswered !== 'undefined' && quizAnswered) return;
        try { quizAnswered = true; } catch (e) {}
        st.picks[st.idx] = i;
        var btns = $('quizOpts') ? $('quizOpts').querySelectorAll('button') : [];
        [].forEach.call(btns, function (b) { b.style.opacity = '0.6'; });
        if (btn) { btn.style.opacity = '1'; btn.style.outline = '2px solid #818cf8'; }
        var exp = $('quizExp'); if (exp) exp.textContent = '';
        var nx = $('quizNext'); if (nx) nx.classList.remove('hidden');
        paintBar();
      };

      window.nextQ = function () {
        if (st && st.running) {
          st.idx = Math.min(st.idx + 1, st.list.length);
          try { quizIdx = st.idx; } catch (e) {}
          try { renderQuiz(); } catch (e) {}
          if (st.idx >= st.list.length) submit();
          return;
        }
        if (orig.nextQ) return orig.nextQ.apply(this, arguments);
      };

      hooked = true;
      return true;
    }

    var pending = false;
    function schedulePaint() {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; addExamButtons(); }, 200);
    }

    function boot() {
      css();
      if (!hook()) { setTimeout(boot, 250); return; }
      addExamButtons();
      setInterval(tick, 500);
      setInterval(addExamButtons, 1500);
      try {
        new MutationObserver(function () { if ($('lessList')) schedulePaint(); })
          .observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__g31err = String(e && e.message || e); }
})();
;
/* gate32-lock-texts.js
   نصوص كارت «المحتوى مقفول» — نصوص بس، نفس التصميم والألوان والوظائف.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم.
   الإلغاء = امسح سطر <script src="gate32-lock-texts.js"> من index.html.
   ملاحظة: مفيش CSS جديد خالص؛ بنستخدم نفس كلاسات lock-gate.js الموجودة. */
(function () {
  'use strict';
  try {
    var TITLE  = 'المحتوى ده للمشتركين';
    /* السعر والمدة من إعدادات السيرفر — مش مكتوبين في الكود */
    function lineText() {
      var c = cfgOf(), p = c.price_egp || 50, d = c.days || 21;
      var wa = String(c.wa || '01144462949').replace(/[^0-9]/g, '') || '01144462949';
      return 'الاشتراك ' + p + ' جنيه / ' + d + ' يوم — الدفع كاش على ' + wa + '، والكود بيوصلك على واتساب أو تلجرام بعد ما تبعت سكرين التحويل';
    }
    var LABEL  = 'عندك كود؟ اكتبه هنا';
    var GREEN  = 'تفعيل الرمز';
    var ORANGE = 'اشترك الآن';

    function $(id) { return document.getElementById(id); }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function cfgOf() {
      try { var d = window.__lockDbg && window.__lockDbg(); return (d && d.cfg) || {}; } catch (e) { return {}; }
    }
    /* نفس منطق أرقام lock-gate.js: نشيل أي حروف ونجهّز الرقم الدولي */
    function waNum() {
      var w = String(cfgOf().wa || '').replace(/[^0-9]/g, '');
      if (w.indexOf('00') === 0) w = w.slice(2);
      if (w.charAt(0) === '0') w = '20' + w.slice(1);
      else if (w.length === 10 && w.charAt(0) === '1') w = '20' + w;
      return w;
    }
    /* لينك التلجرام: بنستخدم اللي في إعدادات التطبيق نفسها، ومش بنخترع حاجة */
    function tgName() {
      return String(cfgOf().tg || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');
    }

    /* اختيار صغير: واتساب / تلجرام — نفس شكل أزرار الكارت الموجودة */
    function buildChoice() {
      var row = document.createElement('div');
      row.id = 'g32Choice';
      row.setAttribute('style', 'display:none;gap:8px;margin-top:8px');
      var wa = document.createElement('button');
      wa.type = 'button'; wa.className = 'b lnk'; wa.textContent = 'واتساب';
      wa.setAttribute('style', 'flex:1;margin-top:0;padding:12px;font-size:.98rem');
      var tg = document.createElement('button');
      tg.type = 'button'; tg.className = 'b lnk'; tg.textContent = 'تلجرام';
      tg.setAttribute('style', 'flex:1;margin-top:0;padding:12px;font-size:.98rem');
      wa.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var n = waNum(); if (!n) return;
        try { window.open('https://wa.me/' + n, '_blank'); } catch (e) {}
      };
      tg.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var t = tgName(); if (!t) return;
        try { window.open('https://t.me/' + t, '_blank'); } catch (e) {}
      };
      row.appendChild(wa); row.appendChild(tg);
      return row;
    }

    /* تعديل النصوص على الكارت المفتوح. آمن: لو العنصر مش موجود، بنسكت. */
    function patch() {
      var o = $('lockSheet');
      if (!o) return;
      var hd  = o.querySelector('.hd h3');
      var msg = o.querySelector('.msg');
      /* العنوان بيتغيّر بس في كارت «المحتوى مقفول»
         (شاشة «اكتب اسمك الأول» وشاشة «الجهاز ده مش مفعّل» بنسيبها زي ما هي) */
      if (hd && txt(hd) === 'المحتوى مقفول') {
        hd.textContent = TITLE;
        if (msg) msg.innerHTML = lineText();
      }
      var lab = o.querySelector('label');
      if (lab && txt(lab) !== LABEL) lab.textContent = LABEL;

      var go = $('lockGo');
      if (go && txt(go) === 'فعّل الرمز') go.textContent = GREEN;

      var sub = $('lockSub');
      if (sub) {
        if (txt(sub) !== ORANGE) sub.textContent = ORANGE;
        if (!sub.getAttribute('data-g32')) {
          sub.setAttribute('data-g32', '1');
          sub.onclick = function (ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            var row = $('g32Choice');
            if (!row) return;
            var open = row.style.display === 'none';
            row.style.display = open ? 'flex' : 'none';
          };
        }
        var row = $('g32Choice');
        if (!row) { row = buildChoice(); if (sub.parentNode) sub.parentNode.insertBefore(row, sub.nextSibling); }
      }
    }

    /* فتح الكارت تلقائي أول ما الزائر غير المشترك يدخل (مرة واحدة بس) */
    var opened = false;
    function tryOpen() {
      if (opened) return false;
      var d = null;
      try { d = window.__lockDbg && window.__lockDbg(); } catch (e) { return false; }
      if (!d) return false;                              // لسه lock-gate ما اشتغلتش
      if (d.admin) { opened = true; return false; }      // الأدمن مش بيتقفل عليه
      if (!d.locked) return false;                       // مشترك: مفيش كارت
      if (d.sheet) { opened = true; patch(); return false; }
      var st = d.state || {};
      if (st.reason === 'nonick') return false;          // شاشة الاسم لها نصها
      var el = null, gated = (d.cfg && d.cfg.gated) || [];
      for (var i = 0; i < gated.length; i++) {
        try { el = document.querySelector(gated[i]); } catch (e) { el = null; }
        if (el) break;
      }
      if (!el) el = $('navQuiz');
      if (!el) return false;
      opened = true;
      /* نفس اللي بيعمله دوس الطالب على قسم مقفول */
      try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } catch (e) {}
      setTimeout(patch, 50);
      return true;
    }

    try {
      new MutationObserver(function () { if ($('lockSheet')) patch(); })
        .observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}

    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var done = tryOpen();
      if (done || opened || tries > 30) { clearInterval(t); }
    }, 400);
    setTimeout(function () { try { patch(); } catch (e) {} }, 1200);
  } catch (e) { /* لو حصل أي خطأ: منعملش حاجة، التطبيق بيفضل زي ما هو */ }
})();
;
/* gate33-pay-status.js
   قسم «المدفوعات» جوه لوحة الأدمن (قائمة المزيد).
   بيعرض بس الحسابات اللي فعّلت كود اشتراك شغّال (مصدر الحقيقة: lock_admin_list، نفس اللي لوحة الرموز بتقراه)،
   مع علامة ✅ مدفوع / ⏳ لسه، وملخص فوق، وتاريخ آخر دفعة.
   المفتاح = اليوزر الفريد (u:<user>)، ولو الحساب من غير يوزر مفتاحه n:<الاسم الظاهر>.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم.
   الإلغاء = امسح سطر <script src="gate33-pay-status.js"> من index.html.
   محتاج جدول ودالتين في الداتابيز (gate33-pay-status.sql). */
(function () {
  'use strict';
  try {
    if (window.__gate33) return;
    window.__gate33 = 1;

    var PAID = '✅ مدفوع';
    var DUE  = '⏳ لسه';
    var TAB_TXT = '💰 المدفوعات';
    var BADGE_CSS = 'flex:none;width:auto;margin:0 0 0 6px;padding:3px 9px;font-size:.72rem;' +
                    'align-self:center;cursor:pointer;border:none;font-family:inherit;line-height:1.6';

    var map = {};          // handle -> {paid, paid_at}
    var subs = null;       // [{nick, status, expires_at}] من lock_admin_list
    var accounts = null;   // [{nick, user}] من admin_acct_list (للعرض واليوزر)
    var loaded = false, loading = false, subsLoaded = false, accLoaded = false, note = '';

    function $(id) { return document.getElementById(id); }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function client() {
      try { if (typeof sb !== 'undefined' && sb) return sb; } catch (e) {}
      try { return window.sb || null; } catch (e) { return null; }
    }
    function callRpc(n, a) {
      var c = client();
      if (!c) return Promise.resolve({ data: null, error: { message: 'no client' } });
      return Promise.resolve(c.rpc(n, a || {})).then(function (r) { return r || {}; }, function (e) { return { error: e }; });
    }
    function arDate(t) {
      if (!t) return '';
      try { return new Date(t).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
    }
    function handleOf(nick, user) {
      var u = user ? String(user).trim().toLowerCase() : '';
      if (u) return 'u:' + u;
      var n = nick ? String(nick).trim() : '';
      return n ? 'n:' + n : '';
    }
    function accountFor(nick) {
      if (!accounts) return null;
      for (var i = 0; i < accounts.length; i++) if (accounts[i] && accounts[i].nick === nick) return accounts[i];
      return null;
    }
    /* الأسماء اللي عندها اشتراك شغّال، من نفس مصدر لوحة الرموز */
    function activeNicks() {
      if (!subs) return [];
      var seen = {}, out = [];
      subs.forEach(function (s) {
        if (!s || s.status !== 'active' || !s.nick) return;
        if (seen[s.nick]) return;
        seen[s.nick] = 1;
        out.push({ nick: s.nick, expires_at: s.expires_at || null });
      });
      return out;
    }

    function loadSubs(cb) {
      return callRpc('lock_admin_list').then(function (r) {
        var d = r && r.data;
        if (!Array.isArray(d)) { note = 'مش قادر أقرأ قايمة الاشتراكات.'; subsLoaded = false; renderPay(); return; }
        subs = d; subsLoaded = true; note = '';
        renderPay();
        if (cb) cb();
      }, function () { note = 'مش قادر أقرأ قايمة الاشتراكات.'; renderPay(); });
    }
    function loadAccounts(cb) {
      if (accLoaded) { if (cb) cb(); return; }
      return callRpc('admin_acct_list').then(function (r) {
        var d = r && r.data;
        if (!Array.isArray(d)) { accLoaded = false; if (cb) cb(); return; }
        accounts = d; accLoaded = true;
        renderPay();
        if (cb) cb();
      }, function () { accLoaded = false; if (cb) cb(); });
    }
    function load(force) {
      if (loading) return Promise.resolve();
      if (loaded && !force) return Promise.resolve();
      loading = true;
      return callRpc('pay_list').then(function (r) {
        loading = false;
        var d = r && r.data;
        if (!d || d.denied) { renderPay(); return; }
        map = {};
        (Array.isArray(d) ? d : []).forEach(function (x) {
          if (x && x.handle) map[String(x.handle).toLowerCase()] = { paid: !!x.paid, paid_at: x.paid_at || null };
        });
        loaded = true;
        renderPay();
      }, function () { loading = false; renderPay(); });
    }

    function toggle(handle, nick, btn) {
      var now = !(map[handle] && map[handle].paid);
      if (btn) btn.disabled = true;
      return callRpc('pay_set', { p_handle: handle, p_paid: now, p_nick: nick }).then(function (r) {
        if (btn) btn.disabled = false;
        var d = r && r.data;
        if (!d || d.denied || d.r !== 'ok') return;
        map[handle] = { paid: now, paid_at: d.paid_at || (now ? new Date().toISOString() : null) };
        renderPay();
      }, function () { if (btn) btn.disabled = false; });
    }

    function summaryText() {
      var list = activeNicks();
      var paid = 0, last = null;
      list.forEach(function (x) {
        var a = accountFor(x.nick);
        var st = map[handleOf(x.nick, a && a.user)];
        if (st && st.paid) { paid++; if (st.paid_at && (!last || st.paid_at > last)) last = st.paid_at; }
      });
      return 'مدفوع: ' + paid + ' — لسه: ' + (list.length - paid) + (last ? ' — آخر دفعة: ' + arDate(last) : '');
    }

    /* ---------- القسم ---------- */
    function addCss() {
      if ($('g33Style')) return;
      var st = document.createElement('style');
      st.id = 'g33Style';
      st.textContent = [
        '#adminScreen[data-tab="pay"] > .card:not(#payCard){display:none!important}',
        '#payCard .it{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;',
        'background:rgba(255,255,255,.06);border:1px solid rgba(196,181,253,.22);margin-bottom:8px;color:#f5f3ff}',
        '#payCard .it .av{flex:0 0 auto;width:38px;height:38px;border-radius:12px;',
        'background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;display:flex;align-items:center;',
        'justify-content:center;font-weight:800;font-size:1rem}',
        '#payCard .it .nm{flex:1 1 auto;min-width:0}',
        '#payCard .it .nm b{display:block;font-size:.95rem;line-height:1.5}',
        '#payCard .it .nm small{display:block;font-size:.74rem;color:#c4b5fd;line-height:1.6}'
      ].join('');
      document.head.appendChild(st);
    }

    function ensureCard() {
      var scr = $('adminScreen'); if (!scr) return null;
      var card = $('payCard');
      if (card) return card;
      card = document.createElement('div');
      card.className = 'card';
      card.id = 'payCard';
      card.setAttribute('data-grp', 'pay');
      card.innerHTML = '<h3 class="sec">💰 المدفوعات</h3>' +
        '<div class="sub" id="paySum" style="margin:0 2px 10px;font-size:.85rem;color:#fde68a"></div>' +
        '<div id="payList"></div>';
      var first = scr.querySelector('.card');
      if (first && first.parentNode) first.parentNode.insertBefore(card, first);
      else scr.appendChild(card);
      return card;
    }

    function renderPay() {
      addCss();
      var card = ensureCard(); if (!card) return;
      var sum = $('paySum');
      var list = activeNicks();
      if (sum) {
        var s = subsLoaded ? summaryText() : (note || 'بحمّل...');
        if (txt(sum) !== s) sum.textContent = s;
      }
      var L = $('payList'); if (!L) return;
      if (!subsLoaded) { L.textContent = ''; L.removeAttribute('data-sig'); return; }
      var sig = list.map(function (x) {
        var a = accountFor(x.nick);
        var st = map[handleOf(x.nick, a && a.user)];
        return x.nick + (a && a.user ? '@' + a.user : '') + (st && st.paid ? '1' : '0');
      }).join('|');
      if (L.getAttribute('data-sig') === sig) return;
      L.setAttribute('data-sig', sig);
      L.textContent = '';
      if (!list.length) {
        var empty = document.createElement('div');
        empty.className = 'sub';
        empty.setAttribute('style', 'text-align:center;padding:12px;color:#c4b5fd');
        empty.textContent = 'مفيش اشتراكات شغّالة دلوقتي.';
        L.appendChild(empty);
        return;
      }
      list.forEach(function (x) {
        var a = accountFor(x.nick);
        var handle = handleOf(x.nick, a && a.user);
        if (!handle) return;
        var st = map[handle] || { paid: false };
        var it = document.createElement('div');
        it.className = 'it';
        it.setAttribute('data-g33row', handle);
        var av = document.createElement('div'); av.className = 'av'; av.textContent = (x.nick || '?').trim().charAt(0);
        var nm = document.createElement('div'); nm.className = 'nm';
        var b = document.createElement('b'); b.textContent = x.nick;
        var u = document.createElement('small'); u.className = 'u'; u.textContent = (a && a.user) ? '@' + a.user : '—';
        nm.appendChild(b); nm.appendChild(document.createTextNode(' ')); nm.appendChild(u);
        if (st.paid && st.paid_at) {
          var d = document.createElement('small');
          d.setAttribute('style', 'display:block;margin-top:2px;color:#a7f3d0');
          d.textContent = 'آخر دفعة: ' + arDate(st.paid_at);
          nm.appendChild(d);
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'accTag ' + (st.paid ? 'ok' : 'no');
        btn.setAttribute('style', BADGE_CSS);
        btn.title = 'دوس لتبديل حالة الدفع';
        btn.textContent = st.paid ? PAID : DUE;
        btn.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } toggle(handle, x.nick, btn); };
        it.appendChild(av); it.appendChild(nm); it.appendChild(btn);
        L.appendChild(it);
      });
    }

    /* ---------- التنقل ---------- */
    function openPay() {
      ensureCard();
      var scr = $('adminScreen');
      if (scr) {
        scr.setAttribute('data-tab', 'pay');
        var tabs = $('adminTabs');
        if (tabs) [].forEach.call(tabs.children, function (x) { x.classList.toggle('on', x.getAttribute('data-t') === 'pay'); });
        try { window.scrollTo(0, 0); } catch (e) {}
      }
      renderPay();
      loadAccounts();
      loadSubs();
      load(false);
    }

    function ensureNav() {
      var tabs = $('adminTabs');
      if (tabs && !tabs.querySelector('button[data-t="pay"]')) {
        var b = document.createElement('button');
        b.setAttribute('data-t', 'pay');
        b.textContent = TAB_TXT;
        b.onclick = function () { openPay(); };
        tabs.appendChild(b);
      }
      var ls = document.querySelector('#admDr .ls');
      if (ls && !ls.querySelector('[data-t="pay"]')) {
        var gh = document.createElement('div'); gh.className = 'grp'; gh.textContent = 'الفلوس';
        var it = document.createElement('button');
        it.type = 'button'; it.className = 'it'; it.setAttribute('data-t', 'pay');
        var ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = '💰';
        var lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = 'المدفوعات';
        it.appendChild(ic); it.appendChild(lb);
        it.onclick = function () {
          openPay();
          var bk = $('admBk'); if (bk && bk.onclick) bk.onclick({ target: bk });
        };
        var kids = [].slice.call(ls.children);
        var at = -1, inGroup = false;
        for (var i = 0; i < kids.length; i++) {
          if (kids[i].classList.contains('grp')) {
            if (inGroup) { at = i; break; }
            inGroup = (txt(kids[i]) === 'الطلاب');
          }
          if (inGroup) at = i + 1;
        }
        if (at >= 0 && at <= kids.length) {
          var ref = kids[at] || null;
          ls.insertBefore(gh, ref);
          ls.insertBefore(it, ref);
        } else {
          ls.appendChild(gh); ls.appendChild(it);
        }
      }
    }

    /* ---------- التشغيل ---------- */
    var t = null;
    function schedule() { clearTimeout(t); t = setTimeout(function () { try { ensureNav(); } catch (e) {} }, 150); }
    try {
      new MutationObserver(function () { if ($('adminScreen')) schedule(); })
        .observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}

    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      var scr = $('adminScreen');
      if (scr && !scr.classList.contains('hidden')) {
        ensureNav();
        if (scr.getAttribute('data-tab') === 'pay' && !subsLoaded) { loadSubs(); load(false); }
      }
      if (tries > 60) clearInterval(iv);
    }, 500);
  } catch (e) { /* أي خطأ: منعملش حاجة، اللوحة بتفضل زي ما هي */ }
})();
;
/* gate35-sub-entry.js — مدخل واضح للاشتراك للطالب:
   ١) خانة «تفعيل الاشتراك» في أول قائمة المزيد (للطالب غير المشترك بس).
   ٢) علامة «مش مشترك · اضغط للتفعيل» بقت زرار بيفتح نفس شيت الاشتراك.
   نفس الشيت الموجود بتاع lock-gate.js (السعر + رقم المحفظة + خانة الكود + تفعيل الرمز + اشترك الآن) — مفيش أي شيت جديد.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم، ولا أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate35-sub-entry.js..."> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate35) return;
    window.__gate35 = 1;

    var ITEM = 'g35subItem', PROBE = 'g35probe';
    var PILL_TXT = 'مش مشترك (اضغط للاشتراك)';

    function $(id) { return document.getElementById(id); }
    function dbg() { try { return window.__lockDbg ? window.__lockDbg() : null; } catch (e) { return null; } }
    /* مقفول = طالب مش مشترك. لو القفل مطفي أو الحالة مش معروفة، منعرضش حاجة. */
    function locked() { var d = dbg(); return !!(d && d.locked); }
    function price() { var d = dbg(), c = (d && d.cfg) || {}; return { p: c.price_egp || 50, d: c.days || 21 }; }
    function arNum(n) { var m = '٠١٢٣٤٥٦٧٨٩'; return String(n).replace(/[0-9]/g, function (d) { return m.charAt(+d); }); }

    function css() {
      if ($('g35css')) return;
      var s = document.createElement('style');
      s.id = 'g35css';
      s.textContent = [
        /* العلامة بقت قابلة للدوس — نفس المكان ونفس المقاس، لون مختلف */
        '#notSubPill{pointer-events:auto!important;cursor:pointer;top:113px!important;left:10px!important;',
        'background:rgba(56,189,248,.18)!important;border-color:rgba(56,189,248,.75)!important;color:#bae6fd!important}',
        '#notSubPill.g35chat{top:12px!important;left:56px!important}',
        '#notSubPill:active{transform:scale(.96)}',
        /* خانة القائمة */
        '#xMP .ls button#' + ITEM + '{background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.45)}',
        '#xMP .ls button#' + ITEM + ' svg{stroke:#38bdf8!important}',
        'html.xl #xMP .ls button#' + ITEM + '{background:#e0f2fe;border-color:#7dd3fc}',
        'html.xl #xMP .ls button#' + ITEM + ' svg{stroke:#0284c7!important}'
      ].join('');
      (document.head || document.documentElement).appendChild(s);
    }

    /* ===== فتح شيت الاشتراك الموجود =====
       openSheet جوه lock-gate.js مش مكشوفة، فبنفتح الشيت بنفس طريقة الطالب:
       دوسة على عنصر من العناصر المقفولة → lock-gate بيعترضها ويفتح الشيت.
       العنصر اللي بندوسه مخفي (span جوه زر «الملازم»)، فلو الاعتراض مشتغلش مفيش أي حاجة بتحصل. */
    function probe() {
      var p = $(PROBE);
      if (p && p.parentNode) return p;
      p = document.createElement('span');
      p.id = PROBE;
      p.style.cssText = 'display:none!important';
      var host = $('navFiles') || $('subjList');
      if (!host) return null;
      host.appendChild(p);
      return p;
    }

    /* محاولة واحدة: دوسة على عنصر مخفي جوه زر «الملازم» → lock-gate بيعترضها ويفتح الشيت.
       لو القفل لسه مش مسلّح (بيقفل بعد ثانية أو اتنين من فتح التطبيق) بنعيد المحاولة شوية. */
    function tryOnce() {
      var p = probe();
      if (p) {
        try { p.click(); } catch (e) {}
        if ($('lockSheet')) return true;
      }
      if (locked()) {
        var nf = $('navFiles');
        if (nf) {
          try { nf.click(); } catch (e) {}
          if ($('lockSheet')) return true;
        }
      }
      return false;
    }

    function openSub() {
      var m = $('xMP');
      if (m && m.classList.contains('on')) { var x = $('xMC'); if (x) x.click(); }
      if (tryOnce()) return true;
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        if (tryOnce() || tries >= 8) clearInterval(t);
      }, 250);
      return false;
    }

    /* ===== ١) خانة «تفعيل الاشتراك» في قائمة المزيد ===== */
    function addItem() {
      var list = $('xML');
      if (!list) return;
      var it = $(ITEM);
      if (!locked()) { if (it && it.style.display !== 'none') it.style.display = 'none'; return; }
      if (it) {
        if (it.style.display !== '') it.style.display = '';
        if (it.parentNode !== list || list.firstChild !== it) list.insertBefore(it, list.firstChild);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.id = ITEM;
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="3" y="10" width="9" height="8" rx="2"/><path d="M7 10V7a2 2 0 0 1 4 0v3"/>'
        + '<path d="M15 8h4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4"/></svg>';
      var sp = document.createElement('span');
      sp.textContent = 'تفعيل الاشتراك';
      b.appendChild(sp);
      var sm = document.createElement('small');
      var c = price();
      sm.textContent = arNum(c.p) + ' ج · ' + arNum(c.d) + ' يوم';
      b.appendChild(sm);
      b.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        openSub();
      };
      list.insertBefore(b, list.firstChild);
    }

    /* ===== ٢) علامة «مش مشترك» تبقى زرار ===== */
    function patchPill() {
      var b = $('notSubPill');
      if (!b) return;
      if (b.textContent.replace(/\s+/g, ' ').trim() !== PILL_TXT) b.textContent = PILL_TXT;
      if (!b.getAttribute('data-g35')) {
        b.setAttribute('data-g35', '1');
        b.setAttribute('role', 'button');
        b.setAttribute('tabindex', '0');
        b.setAttribute('aria-label', 'مش مشترك — اضغط لتفعيل الاشتراك');
        b.setAttribute('title', 'اضغط لتفعيل الاشتراك');
      }
    }

    /* لما قائمة «المزيد» تتفتح، القائمة بتتبني من جديد — بنعيد الخانة على طول */
    function menuOpened() {
      tick();
      [60, 200, 500, 900].forEach(function (d) { setTimeout(tick, d); });
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#xMP') || (t.getAttribute && t.getAttribute('aria-label') === 'المزيد')) menuOpened();
      if (!t.closest('#notSubPill')) return;
      e.preventDefault(); e.stopPropagation();
      openSub();
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || !t.id || t.id !== 'notSubPill') return;
      e.preventDefault();
      openSub();
    }, true);

    function chatHeader() {
      try {
        var e = document.elementFromPoint(150, 25);
        var h = e && e.closest ? e.closest('.hd') : null;
        return !!(h && /شات/.test(h.textContent || ''));
      } catch (e) { return false; }
    }

    /* مكان العلامة ثابت في الـCSS تحت اللوجو (فوق شريط التحديث مش بيغطيها).
       هنا بس بنبدّل الكلاس لو شاشة الشات مفتوحة، زي ما gate34/gate13 بيعملوا. */
    function placePill() {
      var b = $('notSubPill');
      if (!b) return;
      if (chatHeader()) b.classList.add('g35chat');
      else b.classList.remove('g35chat');
    }

    /* بعد ما الطالب يفعّل الرمز: نشيل علامة «مش مشترك» على طول
       (وبعد الريلود بتظهر شارة «مشترك ✅ فاضل N يوم» من gate13). */
    function afterActivate() {
      var o = $('lockSheet');
      if (!o) return;
      var t = o.textContent || '';
      if (t.indexOf('تم التفعيل') === -1) return;
      var b = $('notSubPill');
      if (b) b.remove();
      var it = $(ITEM);
      if (it) it.style.display = 'none';
    }

    function tick() {
      try {
        css();
        patchPill();
        placePill();
        afterActivate();
        addItem();
      } catch (e) {}
    }

    function boot() {
      tick();
      var tmr = null;
      try {
        new MutationObserver(function () {
          if (tmr) return;
          tmr = setTimeout(function () { tmr = null; tick(); }, 150);
        }).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
      setInterval(tick, 500);
    }

    window.__g35open = openSub;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__gate35Err = String(e && e.message || e); }
})();
;
/* gate37-subfix.js — يخلي كل مداخل الاشتراك تفتح شيت التفعيل فعليًا.
   المشكلة: gate35 كان بيدوس على عنصر مخفي جوه #navFiles، ولو العنصر مش جوه حاجة من قايمة
   الأقسام المقفولة (cfg.gated) اعتراض lock-gate مش بيشتغل، فمفيش حاجة بتفتح.
   الحل: نقرأ قايمة gated من window.__lockDbg() وندوس على أول عنصر حقيقي فيها،
   فاعتراض lock-gate يشتغل بالظبط زي دوسة الطالب.
   ملف مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكريبت من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate37) return;
    window.__gate37 = 1;

    function dbg() { try { return window.__lockDbg ? window.__lockDbg() : null; } catch (e) { return null; } }

    function openSheet() {
      var d = dbg();
      if (!d || !d.locked) return false;
      var gated = (d.cfg && Array.isArray(d.cfg.gated)) ? d.cfg.gated : [];
      for (var i = 0; i < gated.length; i++) {
        var el = null;
        try { el = document.querySelector(gated[i]); } catch (e) { continue; }
        if (!el) continue;
        try {
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
          var after = dbg();
          if (after && after.sheet) return true;
        } catch (e) {}
      }
      return false;
    }
    window.__g37open = openSheet;

    var TEXTS = ['تفعيل الاشتراك', 'مؤقت المذاكرة', 'سؤال اليوم'];

    function wire() {
      var d = dbg();
      if (!d) return;
      var pill = document.getElementById('notSubPill');
      if (pill && !pill.__g37) {
        pill.__g37 = 1;
        pill.addEventListener('click', function (e) {
          if (openSheet()) { e.preventDefault(); e.stopPropagation(); }
        }, true);
      }
      var nodes = document.querySelectorAll('#xMP button, #xMP a, #xMP div');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.__g37) continue;
        var t = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 60) continue;
        for (var j = 0; j < TEXTS.length; j++) {
          if (t.indexOf(TEXTS[j]) !== -1) {
            n.__g37 = 1;
            n.addEventListener('click', function (e) {
              if (openSheet()) { e.preventDefault(); e.stopPropagation(); }
            }, true);
            break;
          }
        }
      }
    }

    function boot() { wire(); setInterval(wire, 1200); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__gate37err = String((e && e.message) || e); }
})();
;
/* gate39-pillfix.js — يخلي البادج «مش مشترك (اضغط للاشتراك)» يفتح شيت الاشتراك.
   السبب الحقيقي: gate35 مسجّل ليستنر على document في phase capture، ولما الدوسة تبقى على
   البادج بينادي stopPropagation — فالحدث عمره ما بيوصل لأي ليستنر على البادج نفسه،
   ولا لليستنر gate37 اللي متسجل على البادج. وكمان openSub بتاع gate35 بيرجع false من غير شيت.
   الحل: ليستنر على document برضه في capture، بيتسجل بعد gate35 فبيتنفذ بعد ما هو يمنع
   الانتشار (هو بيمنع الانتشار مش بيمنع باقي ليستنرات نفس العنصر)، ويفتح الشيت بنفس دالة gate37.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم، ومفيش أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate39-pillfix.js..."> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate39) return;
    window.__gate39 = 1;

    function sheetOpen() { return !!document.getElementById('lockSheet'); }

    /* نفس دالة gate37 اللي بتفتح شيت lock-gate (بتقرأ قايمة المقفولات من الإعدادات). */
    function openViaG37() {
      if (sheetOpen()) return true;
      try { if (window.__g37open && window.__g37open()) return true; } catch (e) {}
      return false;
    }

    function handle(ev) {
      var t = ev && ev.target;
      if (!t || !t.closest) return false;
      if (!t.closest('#notSubPill')) return false;
      if (sheetOpen()) return true;              /* مفتوح خلاص: منعملش حاجة */
      if (!openViaG37()) return false;           /* القفل مش مسلّح أو الحالة مش معروفة: منلمسش حاجة */
      if (ev.preventDefault) ev.preventDefault();
      if (ev.stopPropagation) ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      return true;
    }

    /* الليستنر الفعّال: على document في capture، متسجل بعد gate35 */
    document.addEventListener('click', handle, true);

    /* ليستنر احتياطي على البادج نفسه (بيشتغل لو gate35 اتشال يوم من الأيام) */
    function wirePill() {
      var p = document.getElementById('notSubPill');
      if (!p || p.__g39) return;
      p.__g39 = 1;
      p.addEventListener('click', function (ev) { handle(ev); }, true);
    }
    setInterval(wirePill, 1000);

    /* نفس الحكاية للكيبورد (Enter / مسافة) */
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var t = ev.target;
      if (!t || t.id !== 'notSubPill') return;
      if (sheetOpen()) return;
      if (openViaG37()) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);

    window.__g39open = openViaG37;
    if (document.readyState !== 'loading') wirePill();
    else document.addEventListener('DOMContentLoaded', wirePill);
  } catch (e) {
    window.__gate39err = String((e && e.message) || e);
  }
})();
;
/* gate40-nick-taken-notice.js — «الاسم ده مستخدم على جهاز تاني» تبقى رسالة في الصفحة، مش صندوق حوار بيوقف الشاشة.
   ليه: schedule.js بينادي alert() وبعدها بيمسح الاسم ويعمل reload، فالصفحة بتقف على صندوق حوار
   والطالب مش فاهم يعمل ايه. الرسالة هنا بتظهر جوه الصفحة، والطالب يكمّل عادي ويختار اسم تاني.
   اللي بيعمله: بيلفّ window.alert — لو الرسالة عن اسم مستخدم، بيسجّل علم في المتصفح ويعرض تنبيه في الصفحة
   بدل صندوق الحوار، وأي alert تاني بيفضل زي ما هو. وبيقرأ العلم بعد الـreload ويعرض التنبيه تاني.
   مفيش أي كتابة على السيرفر، ومفيش أي تعديل على أي ملف موجود.
   للرجوع: امسح سطر <script src="gate40-nick-taken-notice.js..."> من index.html. */
(function () {
  if (window.__g40nick) return;
  window.__g40nick = 1;

  var FLAG = 'ttt_nick_taken';
  var TAKEN = /الاسم ده مستخدم/;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) { localStorage.removeItem(k); return null; } localStorage.setItem(k, v); } catch (e) { return null; } }

  function css() {
    if (document.getElementById('g39css')) return;
    var s = document.createElement('style');
    s.id = 'g39css';
    s.textContent =
      '#g39n{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99990;width:calc(100% - 24px);max-width:420px;' +
      'background:linear-gradient(160deg,#1e293b,#0f172a);border:1.5px solid #fbbf24;border-radius:16px;padding:12px 14px;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.45);direction:rtl;font-family:system-ui,sans-serif;display:flex;gap:10px;align-items:flex-start}' +
      '#g39n .ic{font-size:1.4rem;line-height:1.2;flex:none}' +
      '#g39n .tx{flex:1;min-width:0}' +
      '#g39n .tt{color:#fde68a;font-weight:800;font-size:.92rem;line-height:1.5}' +
      '#g39n .ss{color:#e2e8f0;font-size:.8rem;line-height:1.7;margin-top:3px}' +
      '#g39n .x{flex:none;width:28px;height:28px;border:0;border-radius:9px;background:rgba(148,163,184,.2);color:#e2e8f0;' +
      'font-size:1rem;line-height:1;padding:0;margin:0;cursor:pointer}' +
      '#g39n .go{display:inline-block;margin-top:8px;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#0f172a;' +
      'border:0;border-radius:10px;padding:8px 14px;font-weight:800;font-size:.8rem;font-family:inherit;cursor:pointer}';
    (document.head || document.documentElement).appendChild(s);
  }

  function show() {
    css();
    var old = document.getElementById('g39n');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'g39n';
    d.innerHTML = '<div class="ic">⚠️</div><div class="tx">' +
      '<div class="tt">الاسم ده مستخدم على جهاز تاني</div>' +
      '<div class="ss">اختار اسم تاني من الشاشة دي، أو سجّل دخول لو الاسم بتاعك.</div>' +
      '<button class="go" id="g39go" type="button">أختار اسم تاني</button>' +
      '</div><button class="x" id="g39x" type="button">✕</button>';
    document.body.appendChild(d);
    var x = document.getElementById('g39x');
    if (x) x.onclick = function () { d.remove(); };
    var go = document.getElementById('g39go');
    if (go) go.onclick = function () {
      d.remove();
      var inp = document.getElementById('nickInput');
      if (inp) { try { inp.focus(); inp.select(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
    };
    var inp = document.getElementById('nickInput');
    if (inp) { try { inp.focus(); } catch (e) {} }
    setTimeout(function () { var e = document.getElementById('g39n'); if (e) e.remove(); }, 20000);
    /* لو الصفحة اتعملها reload بعد شوية، العلم بيتقرأ هناك ويعرض التنبيه. لو مفيش reload، بيتشال لوحده. */
    setTimeout(function () { ls(FLAG, null); }, 6000);
  }

  var real = window.alert;
  window.alert = function (msg) {
    try {
      if (TAKEN.test(String(msg))) { ls(FLAG, '1'); show(); return; }
    } catch (e) {}
    try { return real.apply(window, arguments); } catch (e) {}
  };

  function boot() {
    if (ls(FLAG) === '1') { ls(FLAG, null); show(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 600);
})();
;
/* gate41-badge-fix.js — مكان بادج «مش مشترك» وترتيب زرار «غيّر اسمي».
   ليه: البادج كان قاعد فوق الشاشة وبيغطي عناوين (شاشة اللعب، الشات، وكارت لوحة الشرف)،
   وزرار «غيّر اسمي» في «تقدّمي» كان لازق في إطار الشاشة.
   اللي بيعمله:
     ١) بيصغّر البادج شوية ويحطّه في المساحة الفاضية جنب زرار «...» فوق شمال، بعيد عن اللوجو والكلام.
     ٢) لما شات الطلاب يبقى مفتوح، بينقله فوق يمين (مكانه الفاضي) عشان ما يغطيش عنوان الشات.
     ٣) بيوسّط صف الاسم في «تقدّمي» ويدّي الزرار مسافة من الإطار زي باقي الكروت.
   مفيش أي كتابة على السيرفر، ومفيش أي تعديل على أي ملف موجود، ومفيش أي تغيير في نص أو وظيفة البادج.
   للرجوع: امسح سطر <script src="gate41-badge-fix.js..."> من index.html. */
(function () {
  if (window.__g41badge) return;
  window.__g41badge = 1;

  var CSS = [
    '#notSubPill{font:800 .52rem/1.5 system-ui,sans-serif!important;padding:4px 8px!important;',
    'height:auto!important;max-width:122px!important;overflow:hidden!important;text-overflow:ellipsis!important;',
    'white-space:nowrap!important;z-index:9992!important;box-shadow:0 2px 8px rgba(0,0,0,.35)!important}',
    '#xPBd .nmr{margin:0 4px 10px!important;padding:10px 12px!important;box-sizing:border-box!important;width:auto!important}',
    '#xPBd .nmr b{min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}',
    '#xPBd .nmr #xPN{flex:0 0 auto!important;white-space:nowrap!important}'
  ].join('');

  function css() {
    if (document.getElementById('g41css')) return;
    var s = document.createElement('style');
    s.id = 'g41css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function chatOpen() {
    var c = document.getElementById('xChat');
    return !!(c && (c.classList.contains('on') || getComputedStyle(c).display !== 'none'));
  }

  function place() {
    var p = document.getElementById('notSubPill');
    if (!p) return;
    if (chatOpen()) {
      p.style.setProperty('top', '6px', 'important');
      p.style.setProperty('left', '56px', 'important');
      p.style.setProperty('right', 'auto', 'important');
      p.style.setProperty('max-width', '108px', 'important');
    } else {
      p.style.setProperty('top', '8px', 'important');
      p.style.setProperty('left', '44px', 'important');
      p.style.setProperty('right', 'auto', 'important');
      p.style.setProperty('max-width', '122px', 'important');
    }
  }

  function boot() { css(); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(function () { try { css(); place(); } catch (e) {} }, 500);
})();
;
/* gate43-admin-timeout.js — شاشة «الحسابات» في لوحة الأدمن ما تفضلش فاضية للأبد.
   ملف جديد مستقل، مش بيعدّل أي ملف موجود.
   اللي بيعمله:
   ١) أي نداء أدمن (admin_* أو lock_admin_list) ليه مهلة ٢٠ ثانية. لو السيرفر ما ردّش،
      النداء يفشل بوضوح بدل ما يفضل معلّق، والشاشة تعرض رسالة الخطأ بتاعتها بدل الفراغ.
   ٢) لو تاب «الحسابات» اتفتح وفضل فاضي أكتر من ١٢ ثانية، بيظهر تنبيه مكان الفراغ
      فيه زرارين: «جرّب تاني» و«تحديث الصفحة».
   لإلغاء كل ده: امسح سطر <script src="gate43-admin-timeout.js?v=1"></script> من index.html
*/
(function () {
  'use strict';
  if (window.__gate43) return;
  window.__gate43 = 1;

  var RPC_TIMEOUT = 20000;   /* مهلة نداءات الأدمن */
  var BLANK_AFTER = 12000;   /* بعد كام ملي ثانية نعتبر الشاشة فاضية */

  function client() {
    try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {}
    try { if (window.sb && window.sb.rpc) return window.sb; } catch (e) {}
    return null;
  }

  function thenable(p) {
    return {
      then: function (a, b) { return p.then(a, b); },
      catch: function (b) { return p.catch(b); },
      finally: function (f) { return p.finally(f); }
    };
  }

  function isAdminCall(name) {
    return /^admin_/.test(name) || name === 'lock_admin_list';
  }

  function withTimeout(p, ms, name) {
    var done = false;
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('timeout: ' + name));
      }, ms);
      Promise.resolve(p).then(function (v) {
        if (done) return;
        done = true; clearTimeout(t); resolve(v);
      }, function (e) {
        if (done) return;
        done = true; clearTimeout(t); reject(e);
      });
    });
  }

  function wrap(c) {
    if (!c) return false;
    var orig = c.rpc;
    if (typeof orig !== 'function') return false;
    if (c.__gate43wrapped && c.__gate43fn === orig) return true;   /* ملف تاني غيّر النداء؟ نلفّه تاني */
    var bound = orig.bind(c);
    var w = function (name, args) {
      var p;
      try { p = bound(name, args); } catch (e) { return thenable(Promise.reject(e)); }
      if (!isAdminCall(name)) return p;
      return thenable(withTimeout(p, RPC_TIMEOUT, name));
    };
    c.rpc = w;
    c.__gate43fn = w;
    c.__gate43wrapped = 1;
    return true;
  }

  /* ---------- تنبيه مكان الفراغ ---------- */
  var shownAt = 0;

  function btn(text, bg, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'margin:6px 6px 0 0;padding:9px 14px;border:0;border-radius:11px;font-family:inherit;' +
      'font-size:.85rem;font-weight:800;cursor:pointer;background:' + bg + ';color:#0f172a';
    b.onclick = onClick;
    return b;
  }

  function notice() {
    var m = document.getElementById('accMain');
    if (!m) return;
    if (document.getElementById('g43note')) return;
    var box = document.createElement('div');
    box.id = 'g43note';
    box.style.cssText = 'margin:10px 0;padding:12px 14px;border-radius:14px;background:rgba(251,191,36,.16);' +
      'border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:.9rem;line-height:1.7;text-align:right';
    box.appendChild(document.createTextNode('الحسابات مش بترد. جرّب تاني، ولو فضلت فاضية اعمل تحديث للصفحة.'));
    box.appendChild(document.createElement('br'));
    box.appendChild(btn('جرّب تاني', '#fbbf24', function () {
      var b = document.querySelector('#adminTabs button[data-t="acc"]');
      if (b) b.click();
      else if (window.location) window.location.reload();
    }));
    box.appendChild(btn('تحديث الصفحة', '#94a3b8', function () { window.location.reload(); }));
    m.appendChild(box);
    shownAt = Date.now();
  }

  function accTabOpen() {
    try {
      var s = document.getElementById('adminScreen');
      if (!s || s.classList.contains('hidden')) return false;
      return s.getAttribute('data-tab') === 'acc';
    } catch (e) { return false; }
  }

  function blank() {
    var m = document.getElementById('accMain');
    if (!m) return false;
    if (m.getClientRects().length === 0) return false;
    var txt = (m.textContent || '').trim();
    if (txt !== '') return false;
    var list = document.getElementById('accList');
    if (list && list.childElementCount) return false;
    return true;
  }

  function tick() {
    try {
      if (document.hidden) return;
      if (document.getElementById('g43note')) return;
      if (!accTabOpen()) return;
      if (!blank()) return;
      var m = document.getElementById('accMain');
      if (!m) return;
      if (!m.__g43since) m.__g43since = Date.now();
      if (Date.now() - m.__g43since > BLANK_AFTER) notice();
    } catch (e) {}
  }

  /* صفّر العدّاد أول ما الشاشة تعرض أي حاجة */
  function hook() {
    try {
      var m = document.getElementById('accMain');
      if (m && window.MutationObserver) {
        new MutationObserver(function () {
          try {
            if ((m.textContent || '').trim() !== '') m.__g43since = 0;
          } catch (e) {}
        }).observe(m, { childList: true, characterData: true, subtree: true });
      }
    } catch (e) {}
    setInterval(tick, 1000);
  }

  var tries = 0;
  var iv = setInterval(function () {
    try {
      if (wrap(client())) { clearInterval(iv); return; }
      if (++tries > 1200) clearInterval(iv);
    } catch (e) {}
  }, 100);
  try { if (wrap(client())) clearInterval(iv); } catch (e) {}

  /* لو أي ملف تاني استبدل النداء بعدنا، نرجّع اللفّة كل شوية */
  setInterval(function () { try { wrap(client()); } catch (e) {} }, 2000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();
})();
;
/* Keep unassigned subscription codes in the existing generation panel.
   Undo: remove the single gate44-code-location.js script tag. */
(function () {
  'use strict';
  if (document.getElementById('g44CodeLocation')) return;
  var style = document.createElement('style');
  style.id = 'g44CodeLocation';
  style.textContent = [
    '#lockCard #lockNewBox .lkNew b{display:block}',
    // Default to the existing behavior on browsers that cannot select by row contents.
    '@supports selector(:has(*)){',
    '#g16sheet.g16on>#lockCard #lockList:has(>.lkIt .lkTag.free){display:block!important;max-height:none;overflow:visible}',
    '#g16sheet.g16on>#lockCard #lockList>.lkIt:not(:has(.lkTag.free)){display:none!important}',
    '#g16sheet.g16on>#g18subs>.g18row:has(>.g18top>.g18tag.free):not(:has(>.g18meta>b)){display:none!important}',
    '}'
  ].join('\n');
  document.head.appendChild(style);
})();
;

;
/* gate52-admin-polish.js — تلات تحسينات في لوحة الأدمن (١٧ ديسمبر ٢٠٢٦)
   (أ) قايمة الحسابات: الأحدث ظهورًا فوق (وبعده الأحدث إنشاءً).
   (ب) زرار 📋 نسخ جنب كل كود بيظهر (كودات المشتركين + كودات الأجهزة + الكود الجديد).
   (ج) كارت «نتائج تنافس» بقى له قسمه (تاب 🔥 تنافس) مش عايم على كل الأقسام.
   القواعد: كله جوه الحزمة الموجودة (مفيش ملف ولا طلب جديد)، والشغل ما يبدأش
   غير لما لوحة الأدمن تتفتح — الطالب العادي مش بيتنفذ عنده أي حاجة.
   للرجوع: امسح البلوك ده من آخر ttt-bundle-c.js وأعد بناء الحزمة. */
(function () {
  'use strict';
  if (window.__g52) return;
  window.__g52 = 1;

  var started = false;

  /* ============ (أ) الحسابات: الأحدث ظهورًا فوق ============ */
  function ts(v) { var t = v ? Date.parse(v) : 0; return isNaN(t) ? 0 : t; }

  function sortRows(a) {
    try {
      a.sort(function (x, y) {
        var sx = ts(x.seen), sy = ts(y.seen);
        if (sx !== sy) return sy - sx;              /* الأحدث ظهورًا الأول */
        var cx = ts(x.created), cy = ts(y.created);
        if (cx !== cy) return cy - cx;              /* اللي لسه ما ظهرش: الأحدث إنشاءً الأول */
        return String(x.nick || '').localeCompare(String(y.nick || ''));
      });
    } catch (e) {}
    return a;
  }

  function hookRpc() {
    if (window.__g52rpc || typeof sb === 'undefined' || !sb || typeof sb.rpc !== 'function') return;
    window.__g52rpc = 1;
    var orig = sb.rpc.bind(sb);
    sb.rpc = function (name, args) {
      var p = orig(name, args);
      if (name !== 'admin_acct_list' || !p || typeof p.then !== 'function') return p;
      return p.then(function (r) {
        if (r && Array.isArray(r.data)) sortRows(r.data);
        else if (r && r.data && Array.isArray(r.data.rows)) sortRows(r.data.rows);
        return r;
      });
    };
  }

  /* ============ (ب) زرار نسخ جنب الكود ============ */
  function clean(t) { return String(t || '').replace(/[^A-Za-z0-9]/g, ''); }

  function copied(btn) {
    if (!btn) return;
    var o = btn.getAttribute('data-o') || btn.textContent;
    btn.setAttribute('data-o', o);
    btn.textContent = '✅';
    setTimeout(function () { btn.textContent = o; }, 1100);
  }

  function fbCopy(txt, btn) {
    try {
      var t = document.createElement('textarea');
      t.value = txt;
      t.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
      document.body.appendChild(t);
      t.select(); t.setSelectionRange(0, txt.length);
      document.execCommand('copy');
      t.parentNode.removeChild(t);
      copied(btn);
    } catch (e) {}
  }

  function doCopy(txt, btn) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { copied(btn); }, function () { fbCopy(txt, btn); });
        return;
      }
    } catch (e) {}
    fbCopy(txt, btn);
  }

  function mkBtn(txt) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'g52cp';
    b.textContent = '📋';
    b.title = 'نسخ الكود';
    b.onclick = function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      doCopy(txt, b);
    };
    return b;
  }

  /* الكود يتلف ويتحط جنبه الزرار، من غير ما نغيّر أي حاجة تانية في الصف */
  function attach(el, txt, wide) {
    if (!el || el.__g52 || !txt) return;
    el.__g52 = 1;
    var b = mkBtn(txt);
    var w = document.createElement('span');
    w.className = 'g52w' + (wide ? ' wide' : '');
    if (el.parentNode) el.parentNode.insertBefore(w, el);
    w.appendChild(el);
    w.appendChild(b);
  }

  function addCopy() {
    var i, el;
    /* كودات المشتركين في قسم «الاشتراك والرموز» (gate18) */
    var subs = document.querySelectorAll('#g18subs .g18cd');
    for (i = 0; i < subs.length; i++) attach(subs[i], clean(subs[i].textContent), false);
    /* كودات الأجهزة في #lockCard */
    var cds = document.querySelectorAll('#lockCard .lkIt .cd');
    for (i = 0; i < cds.length; i++) attach(cds[i], clean(cds[i].textContent), true);
    /* الكود الجديد اللي بيطلع بعد التوليد */
    var nw = document.querySelectorAll('#lockCard .lkNew b');
    for (i = 0; i < nw.length; i++) {
      el = nw[i];
      if (el.__g52) continue;
      el.__g52 = 1;
      el.parentNode.insertBefore(mkBtn(clean(el.textContent)), el.nextSibling);
    }
  }

  /* ============ (ج) كارت «نتائج تنافس» في قسمه ============ */
  function placeTan() {
    var c = document.getElementById('tanAdmCard');
    if (c && c.getAttribute('data-grp') !== 'tan') c.setAttribute('data-grp', 'tan');
  }

  function tabClick(e) {
    var b = e && e.target && e.target.closest ? e.target.closest('#adminTabs button[data-t="tan"],#admDr [data-t="tan"]') : null;
    if (!b) return;
    var s = document.getElementById('adminScreen');
    if (s) s.setAttribute('data-tab', 'tan');
    var t = document.getElementById('adminTabs');
    if (t) [].forEach.call(t.children, function (x) { x.classList.toggle('on', x.getAttribute('data-t') === 'tan'); });
  }

  function css() {
    if (document.getElementById('g52css')) return;
    var s = document.createElement('style');
    s.id = 'g52css';
    s.textContent = [
      '.g52w{display:flex;align-items:center;gap:6px;min-width:0}',
      '.g52w.wide{flex:1}',
      '.g52w .g52cp{flex:0 0 auto;margin:0;padding:2px 7px;border:1px solid rgba(196,181,253,.3);',
      'border-radius:9px;background:rgba(255,255,255,.1);color:#fff;font-size:.8rem;line-height:1.5;cursor:pointer}',
      '.g52w .g52cp:active{background:rgba(255,255,255,.25)}',
      '#lockCard .lkNew .g52cp{margin:0 3px;vertical-align:middle}',
      /* كارت نتائج تنافس: بيبان في تاب تنافس بس */
      '#adminScreen[data-tab]:not([data-tab="tan"])>#tanAdmCard{display:none!important}',
      '#adminScreen[data-tab="tan"]>.card[data-grp]:not([data-grp="tan"]){display:none!important}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  /* ============ التشغيل: أول ما لوحة الأدمن تتفتح بس ============ */
  function boot() {
    var s = document.getElementById('adminScreen');
    if (!s || s.classList.contains('hidden')) return false;
    css();
    if (!started) {
      started = true;
      hookRpc();
      document.addEventListener('click', tabClick, true);
    }
    addCopy();
    placeTan();
    return true;
  }

  setInterval(boot, 1200);
  boot();
  window.__g52 = { sort: sortRows, boot: boot };
})();

;

;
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
    bx.appendChild(mk('p', null, 'اكتب اسمك أو اليوزر، والطلب هيوصل للأدمن وهو هيبعتلك يوزر وباسورد تدخل بيهم على طول.'));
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
      rb.style.display = 'none';   /* g53: الباسورد المؤقت اتشال — الباسورد النهائي من قسم اليوزرات */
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

;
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

;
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

;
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

;
/* gate62-unames.js — قسم «اليوزرات» في لوحة الأدمن (نسخة تجربة) — g52 ١٧ ديسمبر ٢٠٢٦
   المدخل بقى من زرار «المزيد» (⋯) جوه لوحة الأدمن، مش تاب جديد في شريط التابات:
   عنصر «👤 اليوزرات» تحت «الحسابات»، بيفتح شاشة القسم بزرار «رجوع للوحة».
   القسم فيه تلات حاجات بس، كل واحدة بخطوة واحدة:
     ١) طلبات استرجاع كلمة السر  ٢) طلبة ملهمش يوزر (يوزر + باسورد اختياري)  ٣) غيّر يوزر حد
   الباسورد وقت الإنشاء (اختياري): لو الأدمن كتبه، الحساب بيتعمل باليوزر وبعديه فورًا
   admin_acct_set_pass بنفس الباسورد → الطالب يدخل بيه على طول. لو سابه فاضي، الحساب
   بيفضل باليوزر لوحده زي الأول. الباسورد مبيتعرضش تاني بعد الحفظ ومبيتسجلش في أي لوج.
   بيستخدم الدوال الموجودة بس (admin_acct_list / admin_acct_set_username /
   admin_acct_create / admin_acct_set_pass) — مفيش أي تغيير في الداتابيز.
   g53: الباسورد المؤقت اتشال خالص — الباسورد النهائي بس (must_change بيبقى false لوحده).
   للأدمن بس: لو الحساب مش أدمن، مفيش عنصر ولا قسم خالص.
   وضع تجربة: window.__UN_DEMO = 1.
   للرجوع: امسح البلوك ده من ttt-bundle-c.js */
(function () {
  'use strict';
  if (window.__un) return;
  window.__un = 1;

  var DEMO = !!window.__UN_DEMO;
  var USER_RE = /^[a-z0-9_.]{3,20}$/;
  var SHEET = 'unSheet', OPEN = 'unOn';
  var accts = null, acctsAt = 0;
  var reqs = null, reqsAt = 0;
  var picked = null;             /* الحساب المختار في «غيّر يوزر حد» */
  var lastLoad = 0;              /* g55: آخر مرة قعدنا نقرأ من الداتابيز (كان الشرط القديم بيخليها كل ثانية) */
  var pendingPaint = false;      /* g55: بيانات جديدة مستنية لحد ما الأدمن يسيب خانة الكتابة */

  function $(id) { return document.getElementById(id); }
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+c); }); }
  function fmt(t) {
    var d = new Date(t); if (isNaN(d.getTime())) return '';
    function p(n) { return ('0' + n).slice(-2); }
    return arNum(p(d.getDate()) + '/' + p(d.getMonth() + 1));
  }
  /* الأدمن بس: نفس اللي التطبيق بيعتمد عليه في إظهار اللوحة */
  function adminOn() {
    try { if (typeof isAdmin !== 'undefined' && isAdmin) return true; } catch (e) {}
    return false;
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
    if (name === 'admin_acct_set_username') { var k = String(a.u || '').toLowerCase();
      if (!USER_RE.test(k)) out = 'bad_user';
      else if (db.accounts.some(function (x) { return x.user === k && x.nick !== a.n; })) out = 'user_taken';
      else { db.accounts.forEach(function (x) { if (x.nick === a.n) x.user = k; }); out = 'ok'; } }
    if (name === 'admin_acct_create') { var u = String(a.p_user || '').toLowerCase();
      if (!USER_RE.test(u)) out = 'bad_user';
      else if (db.accounts.some(function (x) { return x.user === u; })) out = 'user_taken';
      else { db.accounts.push({ nick: a.p_nick, user: u }); out = 'ok'; } }
    if (name === 'admin_acct_set_pass') out = 'ok';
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
      /* شاشة القسم (نفس أسلوب شاشات ⋯) */
      '#' + SHEET + '{display:none;position:fixed;inset:0;z-index:132;background:#1b1245;overflow-y:auto;',
      'padding:14px 14px calc(24px + env(safe-area-inset-bottom));direction:rtl;font-family:inherit}',
      '#' + SHEET + '.' + OPEN + '{display:block}',
      '#' + SHEET + ' .unback{position:sticky;top:0;z-index:2;display:block;width:100%;padding:11px;margin:0 0 10px;',
      'border:0;border-radius:13px;background:rgba(148,163,184,.22);color:#f1f5f9;font-family:inherit;',
      'font-size:.95rem;font-weight:800;cursor:pointer}',
      '#admDr .it.unNew .ic{background:rgba(251,191,36,.18)}',
      '#unamesCard{position:relative!important;z-index:1!important;margin-top:4px!important}',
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
      '#unamesCard .hint{font-size:.76rem!important;color:#a78bfa!important;margin:6px 2px 0!important;text-align:right!important;line-height:1.6!important}',
      '#unamesCard .res{display:block!important;width:100%!important;margin:8px 0 0!important;padding:11px!important;border:0!important;' +
        'border-radius:12px!important;background:rgba(139,92,246,.22)!important;color:#fff!important;font-family:inherit!important;' +
        'font-size:.9rem!important;font-weight:800!important;text-align:right!important;cursor:pointer!important}',
      '#unNote{display:none;margin:0 0 12px!important;padding:11px 12px!important;border-radius:14px!important;',
      'background:rgba(16,185,129,.16)!important;border:1px solid rgba(16,185,129,.45)!important;',
      'color:#a7f3d0!important;font-size:.88rem!important;font-weight:800!important;text-align:right!important;line-height:1.7!important}',
      /* صندوق «آخر حساب اتعمل» */
      '#unCreds{display:none;margin:0 0 14px!important;padding:12px!important;border-radius:16px!important;',
      'background:rgba(16,185,129,.14)!important;border:1px solid rgba(16,185,129,.45)!important}',
      '#unCreds .ch{font-size:.9rem!important;font-weight:800!important;color:#a7f3d0!important;text-align:right!important;margin:0 0 8px!important}',
      '#unCreds .cu{font-size:.95rem!important;color:#fff!important;direction:ltr!important;text-align:left!important;',
      'font-family:ui-monospace,Menlo,monospace!important;background:rgba(0,0,0,.28)!important;border-radius:10px!important;',
      'padding:9px 11px!important;margin:0 0 6px!important;word-break:break-all!important}',
      '#unCreds .cw{font-size:.76rem!important;color:#c4b5fd!important;text-align:right!important;margin:6px 0 0!important;line-height:1.6!important}',
      /* نخفي الكروت القديمة من قسم الحسابات */
      '#fpCard,#nacCard,#nunCard,#unBox{display:none!important}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ===== شاشة القسم ===== */
  function sheet() {
    var s = $(SHEET);
    if (s) return s;
    s = mk('div'); s.id = SHEET;
    var back = mk('button', 'unback', '⬅️ رجوع للوحة');
    back.type = 'button';
    back.onclick = closeSheet;
    s.appendChild(back);
    document.body.appendChild(s);
    return s;
  }
  function openSheet() {
    css();
    build();
    var s = sheet();
    s.classList.add(OPEN);
    document.documentElement.style.overflow = 'hidden';
    s.scrollTop = 0;
    load();
  }
  function closeSheet() {
    var s = $(SHEET);
    if (s) s.classList.remove(OPEN);
    document.documentElement.style.overflow = '';
    dropCreds();
  }

  /* ===== صندوق بيانات آخر حساب (بيتعرض مرة واحدة وقت الإنشاء) ===== */
  function dropCreds() {
    var b = $('unCreds');
    if (!b) return;
    b.textContent = '';
    b.style.display = 'none';
  }
  var noteT = null;
  function note(txt) {
    var b = $('unNote');
    if (!b) return;
    b.textContent = txt;
    b.style.display = 'block';
    if (noteT) clearTimeout(noteT);
    noteT = setTimeout(function () { try { b.style.display = 'none'; b.textContent = ''; } catch (e) {} }, 9000);
  }
  function showCreds(user, pass) {
    var b = $('unCreds');
    if (!b) return;
    b.textContent = '';
    b.style.display = 'block';
    b.appendChild(mk('div', 'ch', '✅ الحساب جاهز — انسخ اليوزر والباسورد دلوقتي'));
    b.appendChild(mk('div', 'cu', 'اليوزر: ' + user));
    b.appendChild(mk('div', 'cu', 'الباسورد: ' + pass));
    var cb = mk('button', null, 'انسخ اليوزر والباسورد'); cb.type = 'button'; cb.style.cssText = BIG;
    var txt = 'اليوزر: ' + user + '\nالباسورد: ' + pass;
    cb.onclick = function () {
      var done = function () { cb.textContent = 'اتنسخ ✅'; setTimeout(function () { cb.textContent = 'انسخ اليوزر والباسورد'; }, 1400); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, done); return; }
      } catch (e) {}
      try {
        var t = mk('textarea'); t.value = txt;
        t.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
        document.body.appendChild(t); t.select(); document.execCommand('copy');
        document.body.removeChild(t); done();
      } catch (e) {}
    };
    var cl = mk('button', null, 'خلاص، شفته'); cl.type = 'button'; cl.style.cssText = SOFT;
    cl.onclick = dropCreds;
    b.appendChild(cb); b.appendChild(cl);
    b.appendChild(mk('div', 'cw', 'الباسورد مش هيتعرض تاني — لو قفلت الصندوق هتضطر تحطه من جديد.'));
  }

  /* ===== حفظ يوزر و/أو باسورد نهائي لحساب =====
     مشترك بين بلوك الطلبات وبلوك «غيّر يوزر حد».
     • admin_acct_set_pass بتخلي must_change = false لوحدها → الطالب يدخل على طول
       (مفيش باسورد مؤقت ومفيش إجبار على تغييره).
     • اليوزر لو اتغيّر بيتحفظ الأول، والباسورد بعده. */
  function saveCreds(m, u, pw, out, btn, after) {
    var cur = String(m.user || '').trim().toLowerCase();
    var userChanged = (u !== cur);
    if (userChanged && !USER_RE.test(u)) { out.appendChild(mk('div', 'bad2', 'اليوزر: حروف إنجليزي وأرقام و _ و . من ٣ لـ٢٠')); return; }
    if (pw && pw.length < 6) { out.appendChild(mk('div', 'bad2', 'الباسورد لازم ٦ حروف على الأقل — أو سيبه فاضي')); return; }
    if (!userChanged && !pw) { out.appendChild(mk('div', 'bad2', 'اكتب يوزر جديد و/أو باسورد.')); return; }
    btn.disabled = true; btn.textContent = 'بيحفظ...';
    var step1 = userChanged ? rpc('admin_acct_set_username', { n: m.nick, u: u }) : Promise.resolve('ok');
    step1.then(function (d1) {
      if (d1 !== 'ok') {
        btn.disabled = false; btn.textContent = 'حفظ';
        out.appendChild(mk('div', 'bad2', d1 === 'user_taken' ? 'اليوزر ده مستخدم لحساب تاني' : 'اليوزر ما اتحفظش، جرّب تاني'));
        return;
      }
      if (!pw) {
        btn.disabled = false; btn.textContent = 'حفظ';
        out.appendChild(mk('div', 'ok2', 'اتحفظ اليوزر ✅ الطالب يدخل باليوزر الجديد'));
        note('✅ اتغيّر يوزر «' + m.nick + '» — @' + u);
        acctsAt = 0; load(); if (after) after();
        return;
      }
      btn.textContent = 'بيحفظ الباسورد...';
      rpc('admin_acct_set_pass', { n: m.nick, p_pass: pw }).then(function (d2) {
        btn.disabled = false; btn.textContent = 'حفظ';
        if (d2 === 'ok') {
          out.appendChild(mk('div', 'ok2', (userChanged ? 'اتحفظ اليوزر والباسورد ✅' : 'اتحفظ الباسورد ✅') + ' الطالب يدخل بيهم على طول'));
          note('✅ اتظبط «' + m.nick + '» — انسخ اليوزر والباسورد من الصندوق فوق');
          showCreds(u, pw);
        } else {
          out.appendChild(mk('div', 'bad2', (userChanged ? 'اليوزر اتحفظ، لكن الباسورد ' : 'الباسورد ') + 'ما اتحفظش (' + (d2 || 'مشكلة اتصال') + ') — جرّب تاني'));
        }
        acctsAt = 0; load(); if (after) after();
      });
    });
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
      /* g54: مفيش اختيار حساب يدوي هنا خالص — عشان محدش يدّي باسورد حساب طالب لطالب تاني بالغلط.
         لو الحساب مش متطابق، الطلب بيظهر بالاسم والتاريخ بس + إحالة على «غيّر يوزر حد». */
      if (!m) {
        it.appendChild(mk('div', 'bad2', 'مش عارفين الحساب من الاسم المكتوب.'));
        it.appendChild(mk('div', 'hint', 'دوّر على الطالب في «غيّر يوزر حد» تحت، وحطله اليوزر والباسورد من هناك.'));
        box.appendChild(it);
        return;
      }
      it.appendChild(mk('div', 'ok2', 'الحساب: ' + (m.nick || '') + (m.user ? ' · @' + m.user : '')));
      var form = mk('div');
      it.appendChild(form);
      var inp = mk('input'); inp.value = m.user || ''; inp.dir = 'ltr'; inp.placeholder = 'اليوزر';
      inp.style.cssText = F; inp.style.marginTop = '8px';
      var pin = mk('input'); pin.type = 'text'; pin.value = ''; pin.dir = 'ltr';
      pin.autocomplete = 'off'; pin.spellcheck = false;
      pin.placeholder = 'باسورد نهائي (اختياري — سيبه فاضي لو عايز يوزر بس)';
      pin.style.cssText = F; pin.style.marginTop = '8px';
      var b = mk('button', null, 'حفظ اليوزر والباسورد'); b.type = 'button'; b.style.cssText = BIG;
      var out = mk('div');
      b.onclick = function () {
        out.textContent = '';
        saveCreds(m, (inp.value || '').trim().toLowerCase(), pin.value || '', out, b, function () {
          pin.value = '';
          markDone(r).then(function () { reqsAt = 0; load(); });
        });
      };
      form.appendChild(inp); form.appendChild(pin); form.appendChild(b); form.appendChild(out);
      box.appendChild(it);
    });
  }

  /* ===== ٢) طلبة ملهمش يوزر ===== */
  function paintNoUser() {
    var box = $('unNoUser'); if (!box) return;
    /* g55: نحتفظ باللي الأدمن كتبه (يوزر/باسورد) قبل إعادة الرسم */
    var prev = {};
    [].forEach.call(box.querySelectorAll('.it'), function (it) {
      var nm = it.querySelector('.nm'), ins = it.querySelectorAll('input');
      if (nm && ins[0]) prev[nm.textContent] = { u: ins[0].value, p: ins[1] ? ins[1].value : '' };
    });
    box.textContent = '';
    var list = (accts || []).filter(function (x) { return !x.user; });
    if (!list.length) { box.appendChild(mk('div', 'none', 'كل الطلبة عندهم يوزر ✅')); return; }
    var taken = {};
    (accts || []).forEach(function (x) { if (x.user) taken[String(x.user).toLowerCase()] = 1; });
    list.slice(0, 40).forEach(function (a) {
      var pv = prev[String(a.nick || '')] || {};
      var it = mk('div', 'it');
      it.appendChild(mk('div', 'nm', String(a.nick || '')));
      var inp = mk('input'); inp.value = pv.u || suggest(a.nick, taken); taken[inp.value] = 1;
      inp.style.cssText = F; inp.style.marginTop = '8px'; inp.dir = 'ltr';
      inp.placeholder = 'اليوزر';
      var pin = mk('input'); pin.type = 'text'; pin.value = pv.p || ''; pin.dir = 'ltr';
      pin.autocomplete = 'off'; pin.spellcheck = false;
      pin.placeholder = 'باسورد (اختياري — سيبه فاضي لو عايز يوزر بس)';
      pin.style.cssText = F; pin.style.marginTop = '8px';
      var b = mk('button', null, 'حفظ'); b.type = 'button'; b.style.cssText = BIG;
      var out = mk('div');
      b.onclick = function () {
        var u = (inp.value || '').trim().toLowerCase();
        var pw = pin.value || '';
        out.textContent = '';
        if (!USER_RE.test(u)) { out.appendChild(mk('div', 'bad2', 'اليوزر: حروف إنجليزي وأرقام و _ و . من ٣ لـ٢٠')); return; }
        if (pw && pw.length < 6) { out.appendChild(mk('div', 'bad2', 'الباسورد لازم ٦ حروف على الأقل — أو سيبه فاضي')); return; }
        b.disabled = true; b.textContent = 'بيحفظ...';
        rpc('admin_acct_create', { p_nick: a.nick, p_user: u, p_pass: '' }).then(function (d) {
          if (d !== 'ok') {
            b.disabled = false; b.textContent = 'حفظ';
            out.appendChild(mk('div', 'bad2', d === 'user_taken' ? 'اليوزر ده مستخدم' : d === 'nick_has_account' ? 'الاسم ده عنده حساب' : d === 'denied' ? 'مش مسموح — سجّل دخول الأدمن' : 'ما اتحفظش، جرّب تاني'));
            return;
          }
          if (!pw) {
            b.disabled = false; b.textContent = 'حفظ';
            out.appendChild(mk('div', 'ok2', 'اتضاف اليوزر ✅ الطالب يدخل بيه على طول.'));
            note('✅ اتعمل يوزر لـ«' + a.nick + '» — @' + u + ' (يدخل باليوزر لوحده)');
            acctsAt = 0; load();
            return;
          }
          b.textContent = 'بيحفظ الباسورد...';
          rpc('admin_acct_set_pass', { n: a.nick, p_pass: pw }).then(function (d2) {
            b.disabled = false; b.textContent = 'حفظ';
            pin.value = '';
            if (d2 === 'ok') {
              out.appendChild(mk('div', 'ok2', 'اتعمل الحساب باليوزر والباسورد ✅ الطالب يدخل بيهم على طول.'));
              note('✅ اتعمل الحساب باليوزر والباسورد لـ«' + a.nick + '» — انسخهم من الصندوق فوق');
              showCreds(u, pw);
            } else {
              out.appendChild(mk('div', 'bad2', 'اتعمل اليوزر بس الباسورد ما اتحفظش (' + (d2 || 'مشكلة اتصال') + ') — جرّب تحطه من «غيّر يوزر حد» أو تاني.'));
            }
            acctsAt = 0; load();
          });
        });
      };
      it.appendChild(inp); it.appendChild(pin); it.appendChild(b); it.appendChild(out);
      box.appendChild(it);
    });
    box.appendChild(mk('div', 'hint', 'لو سيبت الباسورد فاضي: الطالب يدخل باليوزر لوحده. لو كتبته: يدخل باليوزر والباسورد، وبيتعرض هنا مرة واحدة بس بعد الحفظ.'));
  }

  /* ===== ٣) غيّر يوزر حد ===== */
  function paintChange() {
    var box = $('unChange'); if (!box) return;
    if (picked) return;             /* g55: فيه طالب مفتوح — نسيب الفورم اللي بيتكتب فيه زي ما هو */
    var oldQ = box.querySelector('input'), keepQ = oldQ ? oldQ.value : '';
    box.textContent = '';
    var q = mk('input'); q.type = 'search'; q.placeholder = 'اكتب اسم الطالب أو اليوزر'; q.style.cssText = F;
    q.value = keepQ;
    var res = mk('div');
    var form = mk('div');
    box.appendChild(q); box.appendChild(res); box.appendChild(form);
    box.appendChild(mk('div', 'hint', 'اختار الطالب، وبعدين عدّل اليوزر و/أو اكتب باسورد جديد — ينفع واحد منهم أو الاتنين.'));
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
      inp.placeholder = 'اليوزر';
      var pin = mk('input'); pin.type = 'text'; pin.value = ''; pin.dir = 'ltr';
      pin.autocomplete = 'off'; pin.spellcheck = false;
      pin.placeholder = 'باسورد نهائي (اختياري — سيبه فاضي لو مش هتغيّره)';
      pin.style.cssText = F; pin.style.marginTop = '8px';
      var b = mk('button', null, 'حفظ'); b.type = 'button'; b.style.cssText = BIG;
      var out = mk('div');
      b.onclick = function () {
        out.textContent = '';
        saveCreds(a, (inp.value || '').trim().toLowerCase(), pin.value || '', out, b, function () { pin.value = ''; });
      };
      form.appendChild(inp); form.appendChild(pin); form.appendChild(b); form.appendChild(out);
    }
    q.oninput = render;
    if (String(keepQ || '').trim().length >= 2) render();   /* g55: نرجّع النتايج بعد إعادة الرسم */
  }

  /* ===== الكارت + عنصر ⋯ ===== */
  function build() {
    if ($('unamesCard')) return;
    css();
    var s = sheet();
    var c = mk('div', 'card'); c.id = 'unamesCard';
    c.appendChild(mk('h3', 'sec', 'اليوزرات'));
    c.appendChild(mk('div', 'lead', 'من هنا تعمل يوزر لطالب، أو تحطله يوزر وباسورد نهائي — والطالب يدخل بيهم على طول.'));
    var nt = mk('div'); nt.id = 'unNote'; c.appendChild(nt);

    var cb = mk('div'); cb.id = 'unCreds'; c.appendChild(cb);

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

    s.appendChild(c);
  }

  function addItem() {
    var list = document.querySelector('#admDr .ls');
    if (!list) return false;
    if ($('unItem')) return true;
    var anchor = list.querySelector('.it[data-t="acc"]');
    if (!anchor) return false;
    var it = mk('button', 'it unNew');
    it.type = 'button'; it.id = 'unItem';
    it.appendChild(mk('span', 'ic', '👤'));
    it.appendChild(mk('span', 'lb', 'اليوزرات'));
    it.onclick = function () {
      var dr = $('admDr'); if (dr) dr.classList.remove('on');
      var bk = $('admBk'); if (bk) bk.classList.remove('on');
      openSheet();
    };
    list.insertBefore(it, anchor.nextSibling);
    return true;
  }

  /* g55: لو الأدمن بيكتب جوه القسم، مانعيدش رسم البلوكات: إعادة الرسم بتشيل الـinput
     اللي واخد الفوكس، فالكيبورد بيتقفل والشاشة بتنط لفوق. بنستنى لحد ما يسيب الخانة. */
  function busy() {
    var a = document.activeElement, s = $(SHEET);
    return !!(a && s && s.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function paintAll() { paintReqs(); paintNoUser(); paintChange(); }

  function load() {
    return Promise.all([loadAccts(), loadReqs()]).then(function (r) {
      reqs = r[1] || [];
      if (busy()) { pendingPaint = true; return; }
      pendingPaint = false;
      paintAll();
    });
  }
  document.addEventListener('focusout', function () {
    if (!pendingPaint) return;
    setTimeout(function () { if (!busy()) { pendingPaint = false; paintAll(); } }, 400);
  }, true);

  function tick() {
    try {
      if (!adminOn()) {                       /* مش أدمن: مفيش عنصر ولا قسم خالص */
        var it = $('unItem'); if (it && it.parentNode) it.parentNode.removeChild(it);
        var sh = $(SHEET); if (sh && sh.parentNode) { sh.parentNode.removeChild(sh); }
        var c = $('unamesCard'); if (c && c.parentNode) c.parentNode.removeChild(c);
        return;
      }
      var s = $('adminScreen');
      if (!s || s.classList.contains('hidden')) return;
      css();
      addItem();
      build();
      /* g55: الشرط القديم كان بيقارن بـ acctsAt اللي بيتحدّث كل ٦٠ ثانية، فمن الدقيقة ٣٠
         لـ٦٠ كان صح كل ثانية → إعادة رسم ٣٠ مرة ورا بعض. بقى عدّاد واحد للقراءة. */
      var now = Date.now();
      if (!accts || !reqs || now - lastLoad > 30000) { lastLoad = now; load(); }
    } catch (e) {}
  }
  setInterval(tick, 1000);
  tick();
  window.__unApi = { load: load, accts: function () { return accts; }, open: openSheet, close: closeSheet };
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

;
