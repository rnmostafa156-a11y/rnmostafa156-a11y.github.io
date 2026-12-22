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

  var cfg = { mode: 'all', price_egp: 30, days: 15, max_devices: 2 };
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
    var p = cfg.price_egp || 30, dd = cfg.days || 15;
    if(d && d.reason === 'device'){
      return { title: 'الجهاز ده مش مفعّل',
        msg: 'اشتراكك شغال وفاضل <b>' + (d.days_left || 0) + ' يوم</b>، بس الجهاز ده مش من الأجهزة المفعّلة.<br>مسموح بجهازين — اكتب رمزك هنا تاني، أو كلّم الدعم يصفّر الأجهزة.' };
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
    var p = cfg.price_egp || 30, dd = cfg.days || 15;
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
