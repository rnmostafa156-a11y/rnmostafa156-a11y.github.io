/* ttt-pack.js — حزمة واحدة فيها كل الإضافات الجديدة (ملف واحد + سطر واحد في index.html)
   لتشغيل/إيقاف أي جزء: غيّر 1 إلى 0 قدامه في السطر اللي تحت ده بس، واحفظ الملف.
   1 = شغال، 0 = مقفول. مفيش أي حاجة تانية محتاجة تعديل.
   الرجوع الكامل: امسح سطر السكريبت بتاع الملف ده من index.html */
window.TTT_PACK = { grid:1, nav:1, badge:1, acct:1, ticker:1 };

/* ===== شبكة المواد في شاشة الأسئلة (quiz-grid.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.grid){
/* quiz-grid.js — شبكة مواد الأسئلة زي شاشة الملازم (ملف جديد مستقل، لا يعدّل أي ملف موجود)
   بيحوّل قائمة المواد في شاشة الأسئلة من كروت عريضة لمربعات (تايلز) بنفس شكل الملازم:
   أيقونة كبيرة + اسم المادة + سطر تقدّم صغير + شريط تقدّم رفيع تحت.
   لا يمس عرض الأسئلة نفسه ولا الدروس ولا أي شاشة تانية، والضغط على المادة يفتح دروسها زي الأول. */
(function () {
  try {
    if (window.__quizGridLoaded) return;
    window.__quizGridLoaded = true;

    var css = [
      /* الشبكة نفسها: 3 أعمدة زي الملازم بالظبط */
      '#subjList{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:10px;align-content:start}',
      /* التايل: نفس تدرّج وحواف مربعات الملازم */
      '#subjList .subj.qg{aspect-ratio:1/1;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:8px!important;border-radius:18px;background:linear-gradient(160deg,rgba(124,58,237,.45),rgba(49,46,129,.75));border:1px solid rgba(167,139,250,.4);color:#f5f3ff;font-weight:700;font-size:.82rem;line-height:1.35;text-align:center;cursor:pointer;margin:0!important;width:auto;overflow:hidden;position:relative;word-break:break-word}',
      /* الأيقونة كبيرة فوق */
      '#subjList .subj.qg .qg-ic{font-size:1.9rem;line-height:1.1;flex:none}',
      /* اسم المادة: سطرين كحد أقصى */
      '#subjList .subj.qg .qg-nm{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.8rem;font-weight:800;color:#f5f3ff}',
      /* سطر التقدم المختصر */
      '#subjList .subj.qg .qg-st{font-size:.68rem;font-weight:600;color:#e9d5ff;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      /* شريط التقدم: شريط رفيع دهبي في أسفل التايل */
      '#subjList .subj.qg .bar{position:absolute;left:0;right:0;bottom:0;top:auto;width:auto;height:5px;margin:0;background:rgba(255,255,255,.15);border-radius:0}',
      '#subjList .subj.qg .bar i{display:block;height:100%;background:#fbbf24;border-radius:0}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'quizGridCss';
    st.textContent = css;
    document.head.appendChild(st);

    /* تقسيم "🩺 اسم المادة" لأيقونة + اسم */
    function splitIcon(raw) {
      var m = String(raw || '').trim().match(/^([^\p{L}\p{N}\s]+)\s*([\s\S]*)$/u);
      if (m && m[1]) return [m[1], m[2] || ''];
      return ['📘', String(raw || '').trim()];
    }
    /* اختصار سطر "171 سؤال · خلصت 40 · صح 30 · فاضل 131" إلى "40/171" مع الحفاظ على الدقة */
    function shortStats(txt) {
      var s = String(txt || '').trim();
      if (!s) return '';
      var tot = s.match(/(\d+)\s*سؤال/);
      var dn = s.match(/خلصت\s*(\d+)/);
      if (tot && dn) return (s.indexOf('✅') > -1) ? '✅ خلصتها كلها' : ('خلصت ' + dn[1] + ' من ' + tot[1]);
      return s; /* لو الصيغة اتغيرت يومًا، نعرض النص الأصلي زي ما هو */
    }

    function tile(b) {
      if (!b || b.__qg) return;
      b.__qg = 1;
      var t = b.querySelector('.t');
      var m = b.querySelector('.m');
      var bar = b.querySelector('.bar');
      var parts = splitIcon(t ? t.textContent : '');
      var stats = m ? shortStats(m.textContent) : '';
      b.textContent = '';
      var ic = document.createElement('div'); ic.className = 'qg-ic'; ic.textContent = parts[0];
      var nm = document.createElement('div'); nm.className = 'qg-nm'; nm.textContent = parts[1];
      b.appendChild(ic); b.appendChild(nm);
      if (stats) { var s = document.createElement('div'); s.className = 'qg-st'; s.textContent = stats; b.appendChild(s); }
      if (bar) b.appendChild(bar);
      b.classList.add('qg');
    }

    function scan() {
      try {
        var l = document.getElementById('subjList');
        if (!l) return;
        var bs = l.querySelectorAll('.subj');
        for (var i = 0; i < bs.length; i++) tile(bs[i]);
      } catch (e) {}
    }
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== المزيد لأعلى الشمال + تبويب الشات تحت + دخول الأدمن (nav-more-chat.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.nav){
/* nav-more-chat.js — المزيد لأعلى الشمال كنقط، تبويب الشات تحت، دخول الأدمن في قائمة المزيد
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - زر «المزيد» بيتشال من الشريط السفلي (يفضل موجود مخفي عشان قائمته تشتغل).
   - زر نقط (⋮) أعلى شمال الشاشة بنفس شكل أيقونات الجرس، بيفتح قائمة المزيد.
   - تبويب «الشات» في الشريط السفلي مكان المزيد، بنفس مقاس وترتيب باقي التبويبات بالظبط.
   - أيقونة الشات اللي فوق (جنب الجرس) بتختفي، والشات يبقى من التبويب اللي تحت بس.
   - نقطة الرسائل الجديدة اللي كانت على أيقونة الشات فوق بتتنقل على تبويب الشات تحت.
   - عنصر «دخول الأدمن» آخر قائمة المزيد، بيفتح شاشة دخول الأدمن.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__navMoreChat) return;
    window.__navMoreChat = 1;

    var st = document.createElement('style');
    st.id = 'navMoreChatCss';
    st.textContent = [
      /* إخفاء زر المزيد من الشريط السفلي، وإخفاء أيقونة الشات اللي فوق */
      '#bottomNav #navMore{display:none!important}',
      '#xCB{display:none!important}',
      /* زر النقط أعلى الشمال بنفس شكل أيقونات الشريط العلوي */
      '#xMoreDot{position:fixed;top:8px;left:8px;z-index:60;width:34px;height:34px;margin:0;padding:0;border-radius:50%;border:1px solid rgba(196,181,253,.4);background:rgba(30,27,75,.85);color:#fde68a;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(10,8,40,.35);cursor:pointer}',
      '#xMoreDot svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
      'html.xl #xMoreDot{background:#fff;color:#6d28d9;border-color:#c4b5fd}',
      'html.xg #xMoreDot{background:rgba(0,0,0,.7);color:#f5d77a;border-color:rgba(212,175,55,.5)}',
      'html.xg.xl #xMoreDot{background:#fff;color:#a16207;border-color:#e0cc85}',
      /* نقطة الرسائل الجديدة على تبويب الشات */
      '#navChat{position:relative}',
      '#navChatDot{position:absolute;top:2px;right:8px;width:11px;height:11px;border-radius:50%;background:#f43f5e;border:2px solid #fff;display:none}'
    ].join('\n');
    document.head.appendChild(st);

    var DOTS = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
    var CHAT_IC = '<span class="icw"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.7 7L3 21l2-5.3A8 8 0 1 1 21 12z"/></svg> الشات</span>';

    /* نفس تنسيق باقي تبويبات الشريط السفلي بالظبط */
    function tabStyle(el) {
      el.style.padding = '8px 2px';
      el.style.fontSize = '0.74rem';
      el.style.flex = '1 1 0px';
      el.style.minWidth = '0px';
      el.style.whiteSpace = 'nowrap';
      el.style.lineHeight = '1.3';
    }

    /* نقل نقطة الرسائل الجديدة من أيقونة الشات المخفية لتبويب الشات */
    function syncDot() {
      try {
        var src = document.getElementById('xCD');
        var dot = document.getElementById('navChatDot');
        if (!dot) return;
        var on = false;
        try { on = src && getComputedStyle(src).display !== 'none' && src.style.display === 'block'; } catch (e) {}
        dot.style.display = on ? 'block' : 'none';
      } catch (e) {}
    }

    function install() {
      try {
        var nav = document.getElementById('bottomNav');
        var more = document.getElementById('navMore');

        /* ١) زر النقط أعلى الشمال — بيفتح قائمة المزيد الأصلية */
        if (more && !document.getElementById('xMoreDot')) {
          var d = document.createElement('button');
          d.id = 'xMoreDot';
          d.type = 'button';
          d.setAttribute('aria-label', 'المزيد');
          d.innerHTML = DOTS;
          d.onclick = function () { try { more.click(); } catch (e) {} };
          document.body.appendChild(d);
        }

        /* ٢) تبويب الشات في الشريط السفلي مكان المزيد */
        if (nav && !document.getElementById('navChat')) {
          var b = document.createElement('button');
          b.id = 'navChat';
          b.type = 'button';
          tabStyle(b);
          b.innerHTML = CHAT_IC + '<span id="navChatDot"></span>';
          b.onclick = function () {
            try {
              var cb = document.getElementById('xCB');
              if (cb) cb.click();
            } catch (e) {}
          };
          nav.appendChild(b);
          syncDot();
        }

        /* ٣) عنصر «دخول الأدمن» في آخر قائمة المزيد (القائمة بتتبني من جديد كل ما تتفتح) */
        var xml = document.getElementById('xML');
        if (xml && !document.getElementById('xMAdmin')) {
          var a = document.createElement('button');
          a.id = 'xMAdmin';
          a.type = 'button';
          a.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
          var sp = document.createElement('span');
          sp.textContent = 'دخول الأدمن';
          a.appendChild(sp);
          a.onclick = function () {
            try { var xc = document.getElementById('xMC'); if (xc) xc.click(); } catch (e) {}
            try { showLogin(); } catch (e) {}
          };
          xml.appendChild(a);
        }
      } catch (e) {}
    }

    install();
    new MutationObserver(install).observe(document.body, { childList: true, subtree: true });

    /* متابعة نقطة الرسائل الجديدة */
    function watchDot() {
      try {
        var src = document.getElementById('xCD');
        if (src && !src.__navWatched) {
          src.__navWatched = 1;
          new MutationObserver(syncDot).observe(src, { attributes: true, attributeFilter: ['style'] });
        }
      } catch (e) {}
      syncDot();
    }
    watchDot();
    setInterval(watchDot, 5000);
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== الرقم الأحمر على أيقونة المعسكرات (camps-badge.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.badge){
/* camps-badge.js — رقم أحمر على أيقونة الساعة الرملية بعدد المعسكرات المتجدولة
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - بيقرأ المعسكرات من نفس الجدول اللي التطبيق بيقرأ منه (camps).
   - الرقم = عدد المعسكرات اللي لسه ما بدأتش (وقت بدايتها بعد دلوقتي).
   - المعسكر اللي شغال دلوقتي مش بيتحسب، والمعسكر اللي خلص مش بيتحسب.
   - لو مفيش ولا معسكر متجدول، الرقم بيختفي.
   - بيحدّث نفسه كل دقيقة، وكل ما ترجع للتطبيق.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__campsBadge) return;
    window.__campsBadge = 1;

    var st = document.createElement('style');
    st.id = 'campsBadgeCss';
    st.textContent = [
      '#xHG{position:relative}',
      '#xHGb{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;border-radius:9px;background:#f43f5e;color:#fff;font-size:.68rem;font-weight:800;display:none;align-items:center;justify-content:center;padding:0 4px;border:1.5px solid #fff;line-height:1;z-index:2}'
    ].join('\n');
    document.head.appendChild(st);

    function ensureBadge() {
      var hg = document.getElementById('xHG');
      if (!hg) return null;
      var b = document.getElementById('xHGb');
      if (!b) {
        b = document.createElement('span');
        b.id = 'xHGb';
        hg.appendChild(b);
      }
      return b;
    }

    function paint(n) {
      var b = ensureBadge();
      if (!b) return;
      if (n > 0) {
        b.textContent = n > 99 ? '99+' : String(n);
        b.style.display = 'flex';
      } else {
        b.textContent = '';
        b.style.display = 'none';
      }
    }

    async function load() {
      try {
        if (document.hidden) return;
        if (typeof sb === 'undefined' || !sb) return;
        var r = await sb.from('camps').select('id,starts_at,duration_minutes').order('starts_at', { ascending: true }).limit(60);
        if (!r || r.error) return;
        var now = Date.now(), n = 0;
        (r.data || []).forEach(function (c) {
          var s = new Date(c.starts_at).getTime();
          if (s > now) n++;
        });
        paint(n);
      } catch (e) {}
    }

    function install() {
      var hg = document.getElementById('xHG');
      if (!hg) return;
      var existed = !!document.getElementById('xHGb');
      ensureBadge();
      if (!existed) load();
    }

    install();
    new MutationObserver(install).observe(document.body, { childList: true, subtree: true });
    setInterval(load, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== بانر أنشئ يوزر وكلمة سر يفضل ظاهر (acct-entry-keep.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.acct){
/* acct-entry-keep.js — يخلّي بانر «أنشئ يوزر وكلمة سر» ظاهر دايمًا لحد ما الطالب يعمل حساب
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - بيستخدم نفس شكل وزر account-entry.js الموجود (نفس #acctEntry)، مش بيعمل بانر تاني.
   - بيحاول يشوف حالة الحساب بسرعة أول ما التطبيق يفتح (بعد ثانية ونص، وبعدها كذا محاولة)،
     فالبانر بيظهر في أول ثواني بدل ما يستنى دقيقة.
   - أول ما يتأكد إن الطالب ماعملش حساب، البانر بيفضل ظاهر ولو الحالة اتلخبطت بعد كده
     أو النت فصل، ومش بيتشال غير لما يعمل الحساب فعلاً.
   - بيظهر في شاشة المعسكر وفي شاشة «مفيش معسكر دلوقتي» (الشاشة اللي بعد ما المعسكر يخلص).
   - لو حد شاله من الصفحة، بيرجع تاني لوحده.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__acctEntryKeep) return;
    window.__acctEntryKeep = 1;

    var LS = localStorage;
    var known = false;   /* عرفنا حالة الطالب؟ */
    var noAcct = false;  /* متأكدين إنه لسه ماعملش حساب؟ */
    var pollTimer = null;

    function $(id) { return document.getElementById(id); }

    var st = document.createElement('style');
    st.id = 'acctEntryKeepCss';
    st.textContent = '#acctEntry{width:100%;margin:0 0 10px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border:2px solid #fbbf24;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:right;font-family:inherit;box-shadow:0 4px 14px rgba(124,58,237,.35);box-sizing:border-box}'
      + '#acctEntry .ic{font-size:22px;flex:none}'
      + '#acctEntry .tx{flex:1}'
      + '#acctEntry .t1{font-weight:800;font-size:15px}'
      + '#acctEntry .t2{font-size:12px;opacity:.92;margin-top:2px}'
      + '#acctEntry:active{transform:scale(.98)}';
    document.head.appendChild(st);

    function devTok() {
      var k = LS.getItem('ttt_dev');
      if (!k || k.length < 16) {
        var a = new Uint8Array(16);
        (window.crypto || window.msCrypto).getRandomValues(a);
        k = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        LS.setItem('ttt_dev', k);
      }
      return k;
    }

    function makeBtn() {
      var b = document.createElement('button');
      b.id = 'acctEntry';
      b.type = 'button';
      b.innerHTML = '<span class="ic">&#128272;</span><span class="tx"><div class="t1">أنشئ يوزر وكلمة سر</div><div class="t2">أمّن حسابك عشان تدخل من أي موبايل وبياناتك ترجعلك</div></span>';
      b.onclick = function () {
        try { if (window.tttAcct && window.tttAcct.open) window.tttAcct.open(); } catch (e) {}
      };
      return b;
    }

    /* الشاشة اللي الطالب واقف عليها دلوقتي */
    function host() {
      var cs = $('campScreen'), es = $('emptyScreen');
      if (cs && !cs.classList.contains('hidden')) return cs;
      if (es && !es.classList.contains('hidden')) return es;
      return null;
    }

    function place() {
      try {
        var n = LS.getItem('ttt_nick');
        var b = $('acctEntry');
        var show = !!(n && known && noAcct);
        if (!show) { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
        var h = host();
        if (!h) return; /* مش على شاشة المعسكر/الفراغ دلوقتي، سيبها زي ما هي */
        if (!b) b = makeBtn();
        if (b.parentNode !== h) h.insertBefore(b, h.firstChild);
      } catch (e) {}
    }

    async function refresh() {
      try {
        var n = LS.getItem('ttt_nick');
        if (!n) { known = false; noAcct = false; place(); return; }
        if (typeof sb === 'undefined' || !sb) return;
        var r = await sb.rpc('acct_status', { nick: n, tok: devTok() });
        var d = r && r.data;
        if (!d) return;
        if (d.has === true) { noAcct = false; known = true; }
        else if (d.has === false && d.bound === true) { noAcct = true; known = true; }
        /* غير كده (bound:false أو رد ناقص): نسيب الحالة اللي عرفناها زي ما هي */
        place();
      } catch (e) {}
    }

    function start() {
      if (!document.body) { setTimeout(start, 300); return; }
      /* محاولات سريعة أول ما يفتح، بعدين كل 45 ثانية */
      [1200, 2500, 4000, 6000, 9000, 13000, 18000, 25000, 35000].forEach(function (ms) {
        setTimeout(refresh, ms);
      });
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(refresh, 45000);

      /* لو حد شال البانر من الصفحة يرجّعه فورًا */
      new MutationObserver(function () {
        if (known && noAcct && !$('acctEntry')) place();
      }).observe(document.body, { childList: true, subtree: true });

      /* لو اتقفل كارت «أمّن حسابك» نعيد الفحص */
      var hadOv = false;
      new MutationObserver(function () {
        var o = !!$('acctOv');
        if (hadOv && !o) { hadOv = false; setTimeout(refresh, 700); }
        else hadOv = o;
      }).observe(document.body, { childList: true });

      /* البانر يفضل مكانه لو الطالب رجع للتطبيق أو غيّر الشاشة */
      setInterval(place, 2000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { refresh(); place(); }
      });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();

} }catch(e){} })();

/* ===== شريط العبارات التحفيزية المتحرك (mot-ticker.js) ===== */
(function(){ try{ if(!window.TTT_PACK || window.TTT_PACK.ticker){
/* mot-ticker.js — شريط العبارات التحفيزية في شاشة المعسكر: بيتحرك باستمرار زي شريط إخباري
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - نفس العبارات ونفس التبديل كل 20 ثانية اللي التطبيق بيعمله، مفيش أي تغيير في المنطق.
   - العبارة بتتحرك من أول لآخر الشريط بسلاسة وبتلف تاني من غير ما تقف ولا تعمل فراغ.
   - الشريط بيتكرر بعدد كافي على حسب طول العبارة، فمفيش أي لحظة يبقى فيها فراغ.
   - الحواف بتتلاشى بنعومة، وبين كل تكرار نجمة ذهبية صغيرة.
   - النص واضح ومقروء (ذهبي فاتح على البطاقة البنفسجية).
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__motTicker) return;
    window.__motTicker = 1;

    var st = document.createElement('style');
    st.id = 'motTickerCss';
    st.textContent = [
      /* النص الأصلي بيتخبى (بس بيفضل موجود عشان تبديل العبارات يشتغل عادي) */
      '#motPhrase{display:none!important}',
      /* شكل الشريط: أيقونة صغيرة ثابتة على اليمين + شريط متحرك بياخد باقي العرض */
      '#motivation{display:flex!important;align-items:center!important;gap:8px!important;padding:7px 10px!important;overflow:hidden!important;box-shadow:inset 0 0 0 1px rgba(251,191,36,.22),0 4px 14px rgba(10,8,40,.25)!important}',
      '#motEmoji{flex:0 0 auto!important;transform:none!important;margin:0!important;width:30px!important;height:30px!important;font-size:16px!important;box-shadow:none!important}',
      '#motEmoji .ic{width:16px!important;height:16px!important}',
      '#motTick{flex:1 1 auto;min-width:0;overflow:hidden;direction:ltr;position:relative;padding:0;',
      '-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%);',
      'mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%)}',
      '#motTick .mtRow{display:inline-flex;flex-wrap:nowrap;will-change:transform}',
      '#motTick .mtSeg{direction:rtl;unicode-bidi:isolate;white-space:nowrap;font-size:.98rem;font-weight:800;color:#fde68a;letter-spacing:0;padding:0 18px;text-shadow:0 1px 10px rgba(251,191,36,.28)}',
      '#motTick .mtSeg::after{content:" ✦ ";color:#fbbf24;font-weight:400;opacity:.75}',
      '@keyframes mtMove{from{transform:translateX(0)}to{transform:translateX(var(--mtEnd,0px))}}',
      '@media (prefers-reduced-motion:reduce){#motTick .mtRow{animation:none!important;justify-content:center}}'
    ].join('');
    document.head.appendChild(st);

    var box = null, row = null;

    function ensure() {
      var card = document.getElementById('motivation');
      var phrase = document.getElementById('motPhrase');
      if (!card || !phrase) return false;
      if (!document.getElementById('motTick')) {
        box = document.createElement('div');
        box.id = 'motTick';
        row = document.createElement('div');
        row.className = 'mtRow';
        box.appendChild(row);
        card.appendChild(box);
      } else {
        box = document.getElementById('motTick');
        row = box.querySelector('.mtRow');
      }
      return true;
    }

    function build() {
      try {
        if (!ensure()) return;
        var phrase = document.getElementById('motPhrase');
        var text = (phrase.textContent || '').trim();
        if (!text) return;
        row.textContent = '';
        row.style.animation = 'none';
        row.style.setProperty('--mtEnd', '0px');

        var seg = document.createElement('span');
        seg.className = 'mtSeg';
        seg.textContent = text;
        row.appendChild(seg);

        /* نجيب عرض القطعة وعرض الشريط، ونكرر بعدد يمنع أي فراغ */
        var segW = seg.getBoundingClientRect().width || 0;
        var boxW = box.clientWidth || 0;
        var n = 2;
        if (segW > 0) n = Math.max(2, Math.ceil(boxW / segW) + 1);
        for (var i = 1; i < n; i++) row.appendChild(seg.cloneNode(true));

        var speed = 58; /* بيكسل في الثانية */
        var dur = Math.max(6, (segW * n) / speed);
        row.style.setProperty('--mtEnd', (-segW) + 'px');
        void row.offsetWidth;
        row.style.animation = 'mtMove ' + dur.toFixed(2) + 's linear infinite';
      } catch (e) {}
    }

    var last = '';
    function watch() {
      try {
        var phrase = document.getElementById('motPhrase');
        if (!phrase) return;
        var t = (phrase.textContent || '').trim();
        if (t !== last) { last = t; build(); }
        else if (!document.getElementById('motTick')) build();
      } catch (e) {}
    }

    function start() {
      if (!document.body) { setTimeout(start, 300); return; }
      watch();
      new MutationObserver(watch).observe(document.body, { childList: true, subtree: true, characterData: true });
      setInterval(watch, 3000);
      window.addEventListener('resize', build);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e) {}
})();

} }catch(e){} })();
