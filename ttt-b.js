/* ttt-b.js — الجزء التاني: القايمة الجانبية للأدمن + الاحتفال والمستويات + إضافات الشات + شكل الشات
   ملف واحد مجمّع من ٤ ملفات مختبرة، كل جزء محمي لوحده: لو جزء حصله خطأ الباقي يكمل عادي. */
/* admin-drawer.js: قائمة جانبية (دراور) للوحة الأدمن بدل بلوك التبويبات
   ملف جديد تماماً، مفيش أي تعديل في ملفات اللوحة القديمة.
   - بيخفي #adminTabs ويحط مكانه شريط صغير فيه زرار ☰ واسم القسم الحالي.
   - الدراور مخفي افتراضياً، بيفتح من اليمين بضغطة، وبيتقفل بالضغط على الخلفية أو ✕.
   - كل عنصر في الدراور بينفذ نفس ضغطة زرار التبويب الأصلي، فمفيش منطق مكرر.
   - شارات العدد (الحسابات / الآراء) بتتحمل مرة كل دقيقة، ولو فشلت بتتخفي بهدوء.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttAdminDrawer) return;
    window.__tttAdminDrawer = 1;

    var css = [
      /* اخفاء بلوك التبويبات القديم */
      '#adminTabs{display:none!important}',
      /* الشريط الصغير فوق اللوحة */
      '#admBar{display:flex;align-items:center;gap:10px;padding:6px 2px 10px;margin:0 0 4px;position:sticky;top:0;z-index:30}',
      '#admBar .mb{flex:0 0 auto;width:44px;height:40px;border-radius:14px;border:1px solid rgba(196,181,253,.22);',
      'background:rgba(255,255,255,.08);color:#e9d5ff;display:flex;align-items:center;justify-content:center;cursor:pointer;',
      'transition:transform .12s ease,background .18s ease;margin:0;padding:0}',
      '#admBar .mb:active{transform:scale(.92)}',
      '#admBar .mb svg{width:20px;height:20px}',
      '#admBar .cur{flex:1 1 auto;font-weight:800;font-size:1rem;color:#f5f3ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      'html.xl #admBar .mb{background:#ede9fe;color:#4c1d95;border-color:rgba(124,58,237,.18)}',
      'html.xl #admBar .cur{color:#3b0764}',
      /* الخلفية الداكنة */
      '#admBk{position:fixed;inset:0;z-index:95;background:rgba(5,3,20,.6);opacity:0;pointer-events:none;transition:opacity .22s ease}',
      '#admBk.on{opacity:1;pointer-events:auto}',
      /* الدراور نفسه */
      '#admDr{position:fixed;top:0;bottom:0;right:0;z-index:96;width:min(84vw,340px);max-width:100%;',
      'background:linear-gradient(180deg,#221657,#150e35);border-inline-start:1px solid rgba(196,181,253,.18);',
      'box-shadow:-12px 0 40px rgba(0,0,0,.45);transform:translateX(105%);transition:transform .26s cubic-bezier(.22,.9,.3,1);',
      'display:flex;flex-direction:column}',
      '#admDr.on{transform:none}',
      '#admDr .hd{display:flex;align-items:center;gap:10px;padding:18px 18px 14px;border-bottom:1px solid rgba(196,181,253,.14)}',
      '#admDr .hd .tt{flex:1 1 auto}',
      '#admDr .hd .tt b{display:block;font-size:1.02rem;color:#f5f3ff}',
      '#admDr .hd .tt span{font-size:.78rem;color:#c4b5fd}',
      '#admDr .hd .av{flex:0 0 auto;width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#f59e0b,#fbbf24);',
      'color:#3b0764;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:1.1rem}',
      '#admDr .hd .x{flex:0 0 auto;width:36px;height:36px;border-radius:12px;border:0;background:rgba(255,255,255,.08);color:#e9d5ff;',
      'font-size:1rem;cursor:pointer;margin:0;padding:0}',
      /* القايمة بتتسكرول جوه الدراور بس */
      '#admDr .ls{flex:1 1 auto;overflow-y:auto;padding:10px 14px 18px;-webkit-overflow-scrolling:touch}',
      '#admDr .grp{margin:12px 6px 4px;font-size:.75rem;font-weight:700;color:#a78bfa;letter-spacing:.2px}',
      '#admDr .it{display:flex;align-items:center;gap:12px;width:100%;text-align:start;margin:0 0 6px;padding:12px 14px;',
      'border-radius:16px;border:1px solid transparent;background:transparent;color:#ede9fe;font-size:.95rem;font-weight:700;cursor:pointer;',
      'transition:background .16s ease,transform .12s ease,border-color .16s ease}',
      '#admDr .it:active{transform:scale(.97)}',
      '#admDr .it .ic{flex:0 0 auto;width:34px;height:34px;border-radius:11px;background:rgba(255,255,255,.08);',
      'display:flex;align-items:center;justify-content:center;font-size:1.05rem}',
      '#admDr .it .lb{flex:1 1 auto}',
      '#admDr .it .bdg{flex:0 0 auto;min-width:22px;height:22px;padding:0 7px;border-radius:999px;background:#7c3aed;color:#fff;',
      'font-size:.72rem;font-weight:800;display:flex;align-items:center;justify-content:center}',
      '#admDr .it .bdg.warn{background:#dc2626}',
      '#admDr .it.on{background:linear-gradient(135deg,#8b5cf6,#7c3aed);color:#fff;box-shadow:0 4px 14px rgba(124,58,237,.4)}',
      '#admDr .it.on .ic{background:rgba(255,255,255,.18)}',
      '#admDr .it.on .bdg{background:rgba(255,255,255,.25)}',
      'html.xl #admDr{background:linear-gradient(180deg,#f5f3ff,#ede9fe)}',
      'html.xl #admDr .hd{border-color:rgba(124,58,237,.15)}',
      'html.xl #admDr .hd .tt b{color:#3b0764}',
      'html.xl #admDr .hd .tt span{color:#7c3aed}',
      'html.xl #admDr .hd .x{background:#e0d7fd;color:#4c1d95}',
      'html.xl #admDr .it{color:#3b0764}',
      'html.xl #admDr .it .ic{background:#e0d7fd}',
      'html.xl #admDr .it.on{color:#fff}',
      '@media (prefers-reduced-motion:reduce){#admDr,#admBk{transition:none!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-admin-drawer-css';
    st.textContent = css;
    document.head.appendChild(st);

    /* ترتيب وتجميع التبويبات في الدراور */
    var GROUPS = [
      ['الإحصاء', ['stats']],
      ['المحتوى', ['camps','quiz','files']],
      ['الطلاب', ['acc']],
      ['التواصل', ['notes','fb']]
    ];
    var FALLBACK_ICONS = {stats:'📊', camps:'🏕', quiz:'📚', files:'📄', notes:'🔔', fb:'💬', acc:'🔑'};
    var TITLES = {stats:'الإحصائيات', camps:'المعسكرات', quiz:'الأسئلة', files:'الملازم', notes:'الإشعارات', fb:'الآراء', acc:'الحسابات'};

    var built = false, bar = null, bk = null, dr = null, cur = null;
    var badgeCache = {t:0, acc:null, fb:null};

    function $(id){ return document.getElementById(id); }

    /* بنقرأ الاسم والأيقونة من زرار التبويب الأصلي عشان نفضل متزامنين معاه */
    function labelOf(t){
      var b = document.querySelector('#adminTabs button[data-t="'+t+'"]');
      var txt = b ? (b.textContent||'').trim() : '';
      txt = txt || TITLES[t] || t;
      return txt;
    }
    function iconOf(t){
      var b = document.querySelector('#adminTabs button[data-t="'+t+'"]');
      var txt = b ? (b.textContent||'').trim() : '';
      var first = txt.split(/\s+/)[0];
      /* لو أول جزء مش عربي يبقى ده الإيموجي */
      if(first && !/[\u0600-\u06FF]/.test(first)) return first;
      return FALLBACK_ICONS[t] || '•';
    }

    function currentTab(){
      var s = $('adminScreen');
      return s ? (s.getAttribute('data-tab')||'camps') : 'camps';
    }

    function refreshBar(){
      try{
        var t = currentTab();
        if(cur) cur.textContent = labelOf(t);
        if(dr){
          var its = dr.querySelectorAll('.it');
          for(var i=0;i<its.length;i++) its[i].classList.toggle('on', its[i].getAttribute('data-t')===t);
        }
      }catch(e){}
    }

    function open(){ try{ refreshBadges(); bk.classList.add('on'); dr.classList.add('on'); refreshBar(); }catch(e){} }
    function close(){ try{ bk.classList.remove('on'); dr.classList.remove('on'); }catch(e){} }

    function setBadge(t, val, warn){
      try{
        var el = dr && dr.querySelector('.it[data-t="'+t+'"] .bdg');
        if(!el) return;
        if(val===null || val===undefined){ el.style.display='none'; return; }
        el.style.display='flex';
        el.textContent = String(val);
        el.classList.toggle('warn', !!warn);
      }catch(e){}
    }

    function refreshBadges(){
      try{
        var now = Date.now();
        if(now - badgeCache.t < 60000){ setBadge('acc', badgeCache.acc, false); setBadge('fb', badgeCache.fb, badgeCache.fb>0); return; }
        badgeCache.t = now;
        if(typeof sb === 'undefined' || !sb) return;
        /* عدد الحسابات: بس لو نظام الحسابات متسطب */
        try{
          Promise.resolve(sb.rpc('admin_acct_list')).then(function(r){
            try{
              if(r && !r.error && r.data && typeof r.data.length === 'number'){
                badgeCache.acc = r.data.length; setBadge('acc', badgeCache.acc, false);
              }
            }catch(e){}
          }, function(){});
        }catch(e){}
        /* عدد الآراء */
        try{
          Promise.resolve(sb.from('app_feedback').select('*', {count:'exact', head:true})).then(function(r){
            try{
              if(r && !r.error && typeof r.count === 'number'){
                badgeCache.fb = r.count; setBadge('fb', badgeCache.fb, badgeCache.fb>0);
              }
            }catch(e){}
          }, function(){});
        }catch(e){}
      }catch(e){}
    }

    function build(){
      try{
        var tabs = $('adminTabs'), scr = $('adminScreen');
        if(!tabs || !scr || built) return;
        built = true;

        /* الشريط الصغير مكان التبويبات */
        bar = document.createElement('div');
        bar.id = 'admBar';
        var mb = document.createElement('button');
        mb.type = 'button'; mb.className = 'mb'; mb.setAttribute('aria-label','القائمة');
        mb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
        mb.onclick = open;
        cur = document.createElement('div'); cur.className = 'cur';
        bar.appendChild(mb); bar.appendChild(cur);
        tabs.parentNode.insertBefore(bar, tabs);

        /* الخلفية */
        bk = document.createElement('div');
        bk.id = 'admBk';
        bk.onclick = close;
        document.body.appendChild(bk);

        /* الدراور */
        dr = document.createElement('div');
        dr.id = 'admDr';
        var hd = document.createElement('div'); hd.className = 'hd';
        hd.innerHTML = '<div class="tt"><b>Together To The Top</b><span>لوحة الأدمن</span></div>' +
          '<button type="button" class="x" aria-label="إغلاق">✕</button>' +
          '<div class="av">T</div>';
        hd.querySelector('.x').onclick = close;
        dr.appendChild(hd);

        var ls = document.createElement('div'); ls.className = 'ls';
        GROUPS.forEach(function(g){
          var present = g[1].filter(function(t){ return document.querySelector('#adminTabs button[data-t="'+t+'"]'); });
          if(!present.length) return;
          var gh = document.createElement('div'); gh.className = 'grp'; gh.textContent = g[0];
          ls.appendChild(gh);
          present.forEach(function(t){
            var it = document.createElement('button');
            it.type = 'button'; it.className = 'it'; it.setAttribute('data-t', t);
            var ic = document.createElement('span'); ic.className = 'ic'; ic.textContent = iconOf(t);
            var lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = labelOf(t);
            var bd = document.createElement('span'); bd.className = 'bdg'; bd.style.display = 'none';
            it.appendChild(ic); it.appendChild(lb);
            if(t==='acc' || t==='fb') it.appendChild(bd);
            it.onclick = function(){
              try{
                var orig = document.querySelector('#adminTabs button[data-t="'+t+'"]');
                if(orig) orig.click();
              }catch(e){}
              close();
            };
            ls.appendChild(it);
          });
        });
        dr.appendChild(ls);
        document.body.appendChild(dr);

        /* تزامن اسم القسم الحالي مع data-tab */
        try{
          new MutationObserver(refreshBar).observe(scr, {attributes:true, attributeFilter:['data-tab']});
        }catch(e){}

        /* زرار Esc يقفل */
        document.addEventListener('keydown', function(ev){
          try{ if(ev.key === 'Escape') close(); }catch(e){}
        });

        refreshBar();
      }catch(e){}
    }

    /* الدراور بيتبني أول ما اللوحة والتبويبات يظهروا */
    var tries = 0;
    var iv = setInterval(function(){
      try{
        tries++;
        if($('adminTabs')){ build(); clearInterval(iv); }
        else if(tries > 120){ clearInterval(iv); }
      }catch(e){}
    }, 250);
  }catch(e){}
})();


/* ============================================================
   الجزء ٢ من الملف: الاحتفال والمستويات
   ============================================================ */

/* celebrate.js: احتفال صغير عند كل إجابة صح + نظام مستويات بالنقاط مع بوب-أب "مستوى جديد"
   ملف جديد تماماً، مفيش أي تعديل في ملفات الأسئلة أو الكويز.
   - بيراقب #quizExp من بره: لما النص يبقى "✅ صح" بيعمل احتفال خفيف (قصاصات ملونة، أقل من ثانية).
   - النقاط بنفس معادلة لوحة الشرف: ٢ لكل إجابة صح + ١ لكل ١٠ دقايق مذاكرة.
   - أول مرة يحسب النقاط بيسجل المستوى الحالي كأساس من غير بوب-أب، وبعدها أي صعود بيظهر بوب-أب.
   - مفيش صوت في النسخة دي.
   - لو حصل أي خطأ بيسكت من غير ما يأثر على الكويز.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttCelebrate) return;
    window.__tttCelebrate = 1;

    /* المستويات: [النقاط المطلوبة, الاسم, الأيقونة] */
    var LV = [
      [0,    'بداية جديدة', '🌱'],
      [50,   'نشيط',        '⭐'],
      [150,  'مجتهد',       '📚'],
      [300,  'مثابر',       '🔥'],
      [600,  'متفوق',       '🚀'],
      [1000, 'بطل',         '🏆'],
      [2000, 'أسطورة',      '👑']
    ];

    var css = [
      '.celbit{position:fixed;z-index:80;pointer-events:none;border-radius:3px;opacity:1;',
      'animation:celFly var(--d,900ms) cubic-bezier(.15,.7,.4,1) forwards}',
      '@keyframes celFly{0%{transform:translate(0,0) rotate(0);opacity:1}',
      '70%{opacity:1}100%{transform:translate(var(--tx),var(--ty)) rotate(var(--rz));opacity:0}}',
      /* شرارة نصية في النص */
      '.celspark{position:fixed;z-index:80;pointer-events:none;font-size:22px;',
      'animation:celUp 900ms ease-out forwards}',
      '@keyframes celUp{0%{transform:translateY(0) scale(.6);opacity:0}25%{opacity:1}',
      '100%{transform:translateY(-70px) scale(1.25);opacity:0}}',
      /* شريحة المستوى جنب السكور */
      '#lvlChip{display:inline-flex;align-items:center;gap:6px;margin:6px auto 0;padding:5px 14px;',
      'border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.22);',
      'font-size:.8rem;font-weight:700;color:#e9d5ff;width:fit-content}',
      'html.xl #lvlChip{background:#ede9fe;color:#4c1d95;border-color:rgba(124,58,237,.2)}',
      /* بوب-أب المستوى الجديد: بينزل من فوق وبيختفي لوحده */
      '#lvlPop{position:fixed;top:14px;left:0;right:0;z-index:85;display:flex;justify-content:center;',
      'pointer-events:none;padding:0 16px}',
      '#lvlPop .card{pointer-events:auto;display:flex;align-items:center;gap:12px;max-width:360px;width:100%;',
      'background:linear-gradient(135deg,#7c3aed,#5b21b6);color:#fff;border-radius:20px;padding:12px 16px;',
      'box-shadow:0 10px 30px rgba(124,58,237,.5);border:1px solid rgba(255,255,255,.25);',
      'animation:lvlIn .35s cubic-bezier(.2,.9,.3,1.2)}',
      '#lvlPop .card .ic{font-size:2rem;flex:0 0 auto}',
      '#lvlPop .card .tx{flex:1 1 auto;text-align:start}',
      '#lvlPop .card .tx b{display:block;font-size:.95rem}',
      '#lvlPop .card .tx span{font-size:.78rem;opacity:.9}',
      '#lvlPop .card .x{flex:0 0 auto;background:rgba(255,255,255,.18);border:0;color:#fff;width:28px;height:28px;',
      'border-radius:10px;cursor:pointer;margin:0;padding:0;font-size:.85rem}',
      '#lvlPop.bye .card{animation:lvlOut .3s ease forwards}',
      '@keyframes lvlIn{from{transform:translateY(-80px);opacity:0}to{transform:none;opacity:1}}',
      '@keyframes lvlOut{to{transform:translateY(-80px);opacity:0}}',
      '@media (prefers-reduced-motion:reduce){.celbit,.celspark,#lvlPop .card{animation-duration:.01ms!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-celebrate-css';
    st.textContent = css;
    document.head.appendChild(st);

    var COLORS = ['#fbbf24','#a78bfa','#f472b6','#34d399','#60a5fa','#f87171'];
    var SPARKS = ['✨','🎉','💜','⭐'];

    function $(id){ return document.getElementById(id); }
    function myNick(){
      try{
        if(typeof nick !== 'undefined' && nick) return nick;
        return localStorage.getItem('ttt_nick') || '';
      }catch(e){ return ''; }
    }
    function lvlOf(pts){
      var i = 0;
      for(var k = 0; k < LV.length; k++) if(pts >= LV[k][0]) i = k;
      return i;
    }

    /* ---------- الاحتفال الصغير ---------- */
    function burst(anchor){
      try{
        var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null;
        var cx = r ? (r.left + r.width/2) : window.innerWidth/2;
        var cy = r ? Math.max(60, r.top) : 120;
        var box = document.createElement('div');
        document.body.appendChild(box);
        for(var i = 0; i < 12; i++){
          var p = document.createElement('span');
          p.className = 'celbit';
          var sz = 5 + Math.random()*6;
          p.style.width = sz + 'px'; p.style.height = sz + 'px';
          p.style.left = cx + 'px'; p.style.top = cy + 'px';
          p.style.background = COLORS[i % COLORS.length];
          p.style.setProperty('--tx', (Math.random()*220-110) + 'px');
          p.style.setProperty('--ty', (Math.random()*160+40) + 'px');
          p.style.setProperty('--rz', (Math.random()*540-270) + 'deg');
          p.style.setProperty('--d', (700 + Math.random()*400) + 'ms');
          box.appendChild(p);
        }
        var sp = document.createElement('span');
        sp.className = 'celspark';
        sp.textContent = SPARKS[Math.floor(Math.random()*SPARKS.length)];
        sp.style.left = (cx - 11) + 'px'; sp.style.top = (cy - 10) + 'px';
        box.appendChild(sp);
        setTimeout(function(){ try{ box.remove(); }catch(e){} }, 1300);
      }catch(e){}
    }

    /* ---------- شريحة المستوى ---------- */
    var chip = null;
    function ensureChip(){
      try{
        if(chip && chip.isConnected) return;
        var sc = $('quizScore');
        if(!sc) return;
        chip = document.createElement('div');
        chip.id = 'lvlChip';
        chip.style.display = 'none';
        sc.parentNode.insertBefore(chip, sc.nextSibling);
      }catch(e){}
    }
    function updateChip(){
      try{
        ensureChip();
        if(!chip) return;
        if(myPts === null || !myNick()){ chip.style.display = 'none'; return; }
        var li = lvlOf(myPts), L = LV[li], next = LV[li+1];
        chip.style.display = 'inline-flex';
        chip.textContent = L[2] + ' المستوى: ' + L[1] + ' · ' + myPts + ' نقطة' +
          (next ? ' · اللي بعده عند ' + next[0] : '');
      }catch(e){}
    }

    /* ---------- بوب-أب المستوى الجديد ---------- */
    var popTimer = null;
    function showPop(li){
      try{
        var old = $('lvlPop'); if(old) old.remove();
        var L = LV[li], next = LV[li+1];
        var pop = document.createElement('div');
        pop.id = 'lvlPop';
        var c = document.createElement('div'); c.className = 'card';
        var ic = document.createElement('div'); ic.className = 'ic'; ic.textContent = L[2];
        var tx = document.createElement('div'); tx.className = 'tx';
        var b = document.createElement('b'); b.textContent = '🎉 مبروك! وصلت مستوى ' + L[1];
        var s = document.createElement('span');
        s.textContent = 'نقاطك ' + myPts + (next ? ' · فاضل ' + (next[0]-myPts) + ' لمستوى ' + next[1] : ' · ده أعلى مستوى!');
        tx.appendChild(b); tx.appendChild(s);
        var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '✕';
        x.onclick = function(){ hidePop(); };
        c.appendChild(ic); c.appendChild(tx); c.appendChild(x);
        pop.appendChild(c);
        document.body.appendChild(pop);
        burst(c);
        clearTimeout(popTimer);
        popTimer = setTimeout(hidePop, 4500);
      }catch(e){}
    }
    function hidePop(){
      try{
        var pop = $('lvlPop'); if(!pop) return;
        pop.classList.add('bye');
        setTimeout(function(){ try{ pop.remove(); }catch(e){} }, 320);
      }catch(e){}
    }

    /* ---------- حساب النقاط ---------- */
    var myPts = null;
    function storeKey(){ return 'ttt_lvl_' + myNick(); }
    function setPts(pts, isBaseline){
      try{
        myPts = pts;
        updateChip();
        var k = storeKey(), raw = null;
        try{ raw = localStorage.getItem(k); }catch(e){}
        var li = lvlOf(pts);
        if(raw === null){
          /* أول مرة: سجّل الأساس من غير بوب-أب */
          try{ localStorage.setItem(k, String(li)); }catch(e){}
          return;
        }
        var stored = parseInt(raw, 10);
        if(isNaN(stored)) stored = li;
        if(li > stored){
          try{ localStorage.setItem(k, String(li)); }catch(e){}
          showPop(li);
        }
      }catch(e){}
    }

    var fetching = false;
    function fetchPts(){
      try{
        var n = myNick();
        if(!n || fetching) return;
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        fetching = true;
        Promise.resolve(sb.from('quiz_answers').select('correct').eq('nickname', n).limit(20000)).then(function(a){
          try{
            var ok = 0;
            ((a && a.data) || []).forEach(function(r){ if(r.correct) ok++; });
            Promise.resolve(sb.from('members').select('total_minutes').eq('nickname', n).limit(1)).then(function(m){
              fetching = false;
              try{
                var min = (m && m.data && m.data[0] && m.data[0].total_minutes) || 0;
                setPts(2*ok + Math.floor(min/10), true);
              }catch(e){}
            }, function(){ fetching = false; });
          }catch(e){ fetching = false; }
        }, function(){ fetching = false; });
      }catch(e){ fetching = false; }
    }

    /* ---------- رصد الإجابة الصح من بره ---------- */
    var lastSeen = '';
    function checkExp(){
      try{
        var e = $('quizExp'); if(!e) return;
        var qs = $('quizScreen');
        if(!qs || qs.classList.contains('hidden')) return;
        var t = (e.textContent || '').trim();
        if(t.indexOf('✅ صح') !== 0) return;
        if(t === lastSeen) return;
        lastSeen = t;
        burst(e);
        if(myPts !== null) setPts(myPts + 2, false);
      }catch(e){}
    }
    function watchExp(){
      try{
        var e = $('quizExp'); if(!e || e.__cel) return;
        e.__cel = 1;
        new MutationObserver(checkExp).observe(e, {childList:true, characterData:true, subtree:true});
      }catch(e){}
    }

    /* لما شاشة الكويز تتفتح أول مرة: جهّز الشريحة وهات النقاط */
    var loadedOnce = false;
    function watchQuiz(){
      try{
        var qs = $('quizScreen'); if(!qs || qs.__celW) return;
        qs.__celW = 1;
        new MutationObserver(function(){
          try{
            if(!qs.classList.contains('hidden')){
              ensureChip(); updateChip();
              if(!loadedOnce){ loadedOnce = true; fetchPts(); }
            }
          }catch(e){}
        }).observe(qs, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }

    var iv = setInterval(function(){
      try{
        watchExp(); watchQuiz();
        if($('quizExp') && $('quizScreen')) clearInterval(iv);
      }catch(e){}
    }, 700);
  }catch(e){}
})();


/* ============================================================
   الجزء ٣ من الملف: إضافات الشات (تثبيت + منشن + متصلين)
   ============================================================ */

/* chat-plus.js: إضافات الشات — تثبيت رسالة للأدمن + تعليم المنشن + عداد المتصلين
   ملف جديد تماماً، مفيش أي تعديل في كود الشات القديم.
   - التثبيت: زرار "📌 تثبيت" بيتحقق إن الشيت بتاع الأدمن (فيه زرار مسح) قبل ما يظهر.
     محتاج ملف SQL رقم 33 يتنفذ الأول؛ لو مش متنفذ الزرار بيفشل بهدوء ومفيش حاجة بتكسر.
   - المنشن: أي رسالة فيها @اسمي بتتعلم بإطار ذهبي. شغل كله في المتصفح.
   - المتصلين: عداد 🟢 في هيدر الشات بيشتغل بس والشات مفتوح (presence خفيف، مفيش "بيكتب").
   - لو حصل أي خطأ بيسكت من غير ما يأثر على الشات.
   التراجع = امسح سطر الـscript من الاندكس (+ سطور التراجع في ملف الـSQL لو حبيت). */
(function(){
  'use strict';
  try{
    if(window.__tttChatPlus) return;
    window.__tttChatPlus = 1;

    var css = [
      /* شريط الرسالة المثبتة */
      '#xPin{display:none;align-items:center;gap:8px;padding:8px 12px;flex:none;cursor:pointer;',
      'background:rgba(251,191,36,.12);border-bottom:1px solid rgba(251,191,36,.3);',
      'color:#fde68a;font-size:.82rem;line-height:1.5}',
      '#xPin.on{display:flex}',
      '#xPin .pi{flex:0 0 auto}',
      '#xPin .pt{flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#xPin .pt b{color:#fbbf24}',
      /* تعليم رسالة فيها منشن ليا */
      '#xCM .m.ment .b{box-shadow:0 0 0 2px #fbbf24 inset, 0 2px 12px rgba(251,191,36,.25)!important;',
      'background:rgba(251,191,36,.14)!important}',
      /* عداد المتصلين */
      '#xOnl{display:none;align-items:center;gap:5px;margin-inline-start:auto;',
      'font-size:.75rem;font-weight:700;color:#86efac;background:rgba(52,211,153,.12);',
      'border:1px solid rgba(52,211,153,.3);border-radius:999px;padding:3px 10px}',
      '#xOnl.on{display:inline-flex}',
      '#xOnl .dot{width:7px;height:7px;border-radius:50%;background:#34d399}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'ttt-chat-plus-css';
    st.textContent = css;
    document.head.appendChild(st);

    function $(id){ return document.getElementById(id); }
    function myNick(){
      try{
        if(typeof nick !== 'undefined' && nick) return nick;
        return localStorage.getItem('ttt_nick') || '';
      }catch(e){ return ''; }
    }
    function esc(s){ return String(s).replace(/[<>&"]/g, function(c){ return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]; }); }

    /* ================= تثبيت رسالة ================= */
    var pinBox = null, pinnedId = null, lastTapId = null, pinPoll = null;

    function ensurePinBox(){
      try{
        if(pinBox && pinBox.isConnected) return;
        var chat = $('xChat'); if(!chat) return;
        var hd = chat.querySelector('.hd'); if(!hd) return;
        pinBox = document.createElement('div');
        pinBox.id = 'xPin';
        pinBox.innerHTML = '<span class="pi">📌</span><span class="pt"></span>';
        pinBox.onclick = function(){
          try{
            if(pinnedId === null) return;
            var t = $('xCM') && $('xCM').querySelector('[data-id="'+pinnedId+'"]');
            if(t){ t.scrollIntoView({block:'center'}); t.classList.add('fl'); setTimeout(function(){ try{t.classList.remove('fl');}catch(e){} }, 1200); }
          }catch(e){}
        };
        hd.parentNode.insertBefore(pinBox, hd.nextSibling);
      }catch(e){}
    }

    function renderPin(row){
      try{
        ensurePinBox(); if(!pinBox) return;
        if(!row){ pinnedId = null; pinBox.classList.remove('on'); return; }
        pinnedId = row.id;
        pinBox.querySelector('.pt').innerHTML = '<b>' + esc(row.nickname||'') + ':</b> ' + esc(String(row.body||'').slice(0,90));
        pinBox.classList.add('on');
      }catch(e){}
    }

    function fetchPin(){
      try{
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        Promise.resolve(sb.from('chat_messages').select('id,nickname,body,pinned').eq('pinned', true).order('created_at', {ascending:false}).limit(1)).then(function(r){
          try{
            if(r && r.error){ renderPin(null); return; }
            var rows = (r && r.data) || [];
            var row = null;
            for(var i=0;i<rows.length;i++){ if(rows[i] && rows[i].pinned){ row = rows[i]; break; } }
            renderPin(row);
          }catch(e){}
        }, function(){});
      }catch(e){}
    }

    function doPin(id, on){
      try{
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        var done = function(){ setTimeout(fetchPin, 400); };
        if(on){
          Promise.resolve(sb.from('chat_messages').update({pinned:false}).eq('pinned', true)).then(function(){
            try{
              Promise.resolve(sb.from('chat_messages').update({pinned:true}).eq('id', id)).then(done, done);
            }catch(e){}
          }, done);
        }else{
          Promise.resolve(sb.from('chat_messages').update({pinned:false}).eq('id', id)).then(done, done);
        }
      }catch(e){}
    }

    /* زرار التثبيت جوه شيت الأكشنز: بيظهر بس لو الشيت فيه زرار مسح (يعني أدمن) */
    var pinBtn = null;
    function watchSheet(){
      try{
        var f = $('xCA'); if(!f || f.__cp) return;
        f.__cp = 1;
        new MutationObserver(function(){
          try{
            if(!f.classList.contains('on')) return;
            setTimeout(function(){ try{ injectPinBtn(f); }catch(e){} }, 60);
          }catch(e){}
        }).observe(f, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }
    function injectPinBtn(f){
      try{
        if(pinBtn && pinBtn.isConnected){ pinBtn.remove(); pinBtn = null; }
        var ac = f.querySelector('.ac'); if(!ac) return;
        var isAdmin = false;
        var bs = ac.querySelectorAll('button');
        for(var i=0;i<bs.length;i++){ if((bs[i].textContent||'').indexOf('مسح') !== -1){ isAdmin = true; break; } }
        if(!isAdmin || lastTapId === null) return;
        pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.textContent = (String(lastTapId) === String(pinnedId)) ? '📌 فك التثبيت' : '📌 تثبيت الرسالة';
        pinBtn.onclick = function(){
          try{
            var on = !((String(lastTapId) === String(pinnedId)));
            var id = lastTapId;
            f.classList.remove('on');
            doPin(id, on);
          }catch(e){}
        };
        ac.appendChild(pinBtn);
      }catch(e){}
    }

    /* بنفتكر آخر رسالة اتضغط عليها */
    function watchTaps(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cp) return;
        cm.__cp = 1;
        cm.addEventListener('click', function(ev){
          try{
            var m = ev.target && ev.target.closest ? ev.target.closest('.m') : null;
            if(m && m.dataset && m.dataset.id) lastTapId = m.dataset.id;
          }catch(e){}
        }, true);
      }catch(e){}
    }

    /* ================= تعليم المنشن ================= */
    function scanMentions(){
      try{
        var cm = $('xCM'); if(!cm) return;
        var n = myNick(); if(!n) return;
        var tag = '@' + n;
        var ms = cm.querySelectorAll('.m');
        for(var i=0;i<ms.length;i++){
          var b = ms[i].querySelector('.b');
          if(!b) continue;
          var has = (b.textContent||'').indexOf(tag) !== -1;
          ms[i].classList.toggle('ment', has);
        }
      }catch(e){}
    }
    function watchMentions(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cpM) return;
        cm.__cpM = 1;
        new MutationObserver(function(){
          try{ scanMentions(); }catch(e){}
        }).observe(cm, {childList:true});
      }catch(e){}
    }

    /* ================= عداد المتصلين ================= */
    var ch = null, onlSpan = null;
    function ensureOnl(){
      try{
        if(onlSpan && onlSpan.isConnected) return;
        var hd = $('xChat') && $('xChat').querySelector('.hd'); if(!hd) return;
        onlSpan = document.createElement('span');
        onlSpan.id = 'xOnl';
        onlSpan.innerHTML = '<span class="dot"></span><span class="n">1</span>';
        hd.appendChild(onlSpan);
      }catch(e){}
    }
    function setOnline(n){
      try{
        ensureOnl(); if(!onlSpan) return;
        if(n > 0){ onlSpan.querySelector('.n').textContent = String(n); onlSpan.classList.add('on'); }
        else onlSpan.classList.remove('on');
      }catch(e){}
    }
    function joinPresence(){
      try{
        if(ch) return;
        if(typeof sb === 'undefined' || !sb || !sb.channel) return;
        var key = myNick() || ('زائر-' + Math.random().toString(36).slice(2,8));
        ch = sb.channel('ttt-online-v1', {config:{presence:{key:key}}});
        ch.on('presence', {event:'sync'}, function(){
          try{
            var stt = ch.presenceState();
            setOnline(Object.keys(stt||{}).length);
          }catch(e){}
        });
        ch.subscribe(function(status){
          try{ if(status === 'SUBSCRIBED') ch.track({at: Date.now()}); }catch(e){}
        });
      }catch(e){ ch = null; }
    }
    function leavePresence(){
      try{
        if(ch){
          try{ ch.untrack(); }catch(e){}
          try{ sb.removeChannel(ch); }catch(e){}
          ch = null;
        }
        setOnline(0);
      }catch(e){}
    }

    /* ================= مراقبة فتح/قفل الشات ================= */
    function watchChat(){
      try{
        var chat = $('xChat'); if(!chat || chat.__cp) return;
        chat.__cp = 1;
        new MutationObserver(function(){
          try{
            var open = chat.classList.contains('on');
            if(open){
              ensurePinBox(); fetchPin();
              watchTaps(); watchSheet(); watchMentions(); scanMentions();
              joinPresence();
              clearInterval(pinPoll);
              pinPoll = setInterval(function(){ try{ fetchPin(); }catch(e){} }, 12000);
            }else{
              leavePresence();
              clearInterval(pinPoll); pinPoll = null;
            }
          }catch(e){}
        }).observe(chat, {attributes:true, attributeFilter:['class']});
      }catch(e){}
    }

    var iv = setInterval(function(){
      try{
        if($('xChat')){ watchChat(); ensureOnl(); clearInterval(iv); }
      }catch(e){}
    }, 500);
  }catch(e){}
})();


/* ============================================================
   الجزء ٤ من الملف: شكل الشات العصري
   ============================================================ */

/* chat-style.js: شكل عصري للشات — فقاعات أنعم، صور رمزية بحروف الأسماء، فواصل الأيام،
   حركة دخول للرسايل الجديدة، وشريط كتابة أشيك.
   ملف جديد تماماً، مفيش أي تعديل في كود الشات القديم، ومبيأثرش على الرد/الريأكشن/التثبيت/المنشن.
   شغال بتقنية "بعد كل رندر بظبط الشكل" لأن الشات بيعيد بناء رسايله من الأول كل تحديث.
   التراجع = امسح سطر الـscript من الاندكس. */
(function(){
  'use strict';
  try{
    if(window.__tttChatStyle) return;
    window.__tttChatStyle = 1;

    var css = [
      '#xChat{background:linear-gradient(180deg,#191244,#0e0b2e)!important}',
      '#xChat .hd{background:rgba(20,15,55,.75)!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
      'border-bottom:1px solid rgba(196,181,253,.18)!important}',
      '#xCM{scrollbar-width:thin;scrollbar-color:rgba(167,139,250,.35) transparent}',
      '#xCM::-webkit-scrollbar{width:5px}',
      '#xCM::-webkit-scrollbar-thumb{background:rgba(167,139,250,.35);border-radius:99px}',
      '#xCM .b{border-radius:20px 20px 20px 6px!important;padding:9px 14px!important;',
      'box-shadow:0 2px 8px rgba(0,0,0,.22);transition:transform .12s ease}',
      '#xCM .m.me .b{background:linear-gradient(135deg,#8b5cf6,#6d28d9)!important;',
      'border-radius:20px 20px 6px 20px!important;box-shadow:0 3px 12px rgba(124,58,237,.35)}',
      '#xCM .m.ot .b{background:rgba(255,255,255,.09)!important;border:1px solid rgba(196,181,253,.14)!important;',
      'border-radius:20px 20px 20px 6px!important}',
      '#xCM .nm{letter-spacing:.1px}',
      '#xCM .q{border-right:3px solid #fbbf24!important;border-radius:10px!important;background:rgba(0,0,0,.28)!important}',
      '#xCM .rx{display:flex!important;flex:none!important;gap:4px!important;justify-content:flex-start;margin-top:4px}',
      '#xCM .m.ot .rx{flex-basis:100%;margin-inline-start:38px}',
      '#xCM .m.me .rx{justify-content:flex-end}',
      '#xCM .rx button{flex:none!important;width:auto!important;border-radius:999px!important;background:rgba(255,255,255,.1)!important;',
      'border:1px solid rgba(196,181,253,.18)!important;font-size:.8rem!important;padding:2px 9px!important}',
      '#xCM .rx button.mine{background:rgba(124,58,237,.4)!important;border-color:rgba(167,139,250,.5)!important}',
      '#xCM .m.nw{animation:csIn .28s cubic-bezier(.2,.8,.3,1.1)}',
      '@keyframes csIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
      '#xCM .m{position:relative}',
      '.csav{width:30px;height:30px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;',
      'font-size:.8rem;font-weight:900;color:#fff;margin-inline-end:6px;margin-top:auto;margin-bottom:2px;',
      'box-shadow:0 2px 6px rgba(0,0,0,.3)}',
      '#xCM .m.ot{flex-direction:row!important;flex-wrap:wrap;align-items:flex-end}',
      '#xCM .m.ot .b{max-width:calc(100% - 38px)}',
      '#xCM .m.ot .tm{flex-basis:100%}',
      '.csds{align-self:center;margin:10px 0 4px;padding:4px 14px;border-radius:999px;',
      'background:rgba(255,255,255,.08);border:1px solid rgba(196,181,253,.18);',
      'font-size:.72rem;font-weight:700;color:#c4b5fd}',
      '#xCI{background:rgba(20,15,55,.75)!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
      'border-top:1px solid rgba(196,181,253,.18)!important;padding:10px 12px calc(10px + env(safe-area-inset-bottom))!important}',
      '#xCI textarea{border-radius:24px!important;background:rgba(255,255,255,.07)!important;',
      'border:1px solid rgba(196,181,253,.22)!important;transition:border-color .18s ease,box-shadow .18s ease}',
      '#xCI textarea:focus{outline:none;border-color:rgba(167,139,250,.6)!important;box-shadow:0 0 0 3px rgba(124,58,237,.18)}',
      '#xCI button{background:linear-gradient(135deg,#a78bfa,#7c3aed)!important;box-shadow:0 4px 12px rgba(124,58,237,.4);',
      'transition:transform .12s ease}',
      '#xCI button:active{transform:scale(.9)}',
      '#xCRp{border-radius:14px 14px 0 0!important;background:rgba(124,58,237,.18)!important}',
      '@media (prefers-reduced-motion:reduce){#xCM .m.nw{animation:none!important}}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'ttt-chat-style-css';
    st.textContent = css;
    document.head.appendChild(st);

    function $(id){ return document.getElementById(id); }

    var PAL = ['#7c3aed','#db2777','#0891b2','#059669','#d97706','#dc2626','#4f46e5','#0d9488'];
    function colorOf(name){
      var h = 0;
      for(var i=0;i<name.length;i++) h = (h*31 + name.charCodeAt(i)) >>> 0;
      return PAL[h % PAL.length];
    }

    var dates = {}, fetched = false, fetching = false;
    function fetchDates(){
      try{
        if(fetching) return;
        if(typeof sb === 'undefined' || !sb || !sb.from) return;
        fetching = true;
        Promise.resolve(sb.from('chat_messages').select('id,created_at').order('created_at', {ascending:false}).limit(200)).then(function(r){
          fetching = false; fetched = true;
          try{
            ((r && r.data) || []).forEach(function(row){ if(row && row.id != null) dates[String(row.id)] = row.created_at; });
            restyle();
          }catch(e){}
        }, function(){ fetching = false; });
      }catch(e){ fetching = false; }
    }

    function dayLabel(iso){
      try{
        var d = new Date(iso);
        if(isNaN(d)) return '';
        var today = new Date(); today.setHours(0,0,0,0);
        var day = new Date(d); day.setHours(0,0,0,0);
        var diff = Math.round((today - day) / 86400000);
        if(diff === 0) return 'النهارده';
        if(diff === 1) return 'إمبارح';
        return d.toLocaleDateString('ar-EG', {weekday:'long', day:'numeric', month:'long'});
      }catch(e){ return ''; }
    }

    var seen = {}, firstPass = true, busy = false, pendingFetch = null, lastSig = '';

    function restyle(){
      if(busy) return;
      try{
        var cm = $('xCM'); if(!cm) return;
        busy = true;
        var ms = cm.querySelectorAll('.m');
        var unknown = false, i, m, id;

        /* 1) صور رمزية + تتبع الجديد (مش بتعمل تغييرات لو كل حاجة متعملة) */
        for(i=0;i<ms.length;i++){
          m = ms[i]; id = m.dataset ? m.dataset.id : null;
          if(id !== null && id !== undefined && !seen[id]){
            seen[id] = 1;
            if(!firstPass) m.classList.add('nw');
            if(!dates[id]) unknown = true;
          }
          if(m.classList.contains('ot') && !m.querySelector('.csav')){
            var nm = m.querySelector('.nm');
            var name = nm ? (nm.textContent||'').trim() : '';
            if(name && name !== 'الأدمن'){
              var av = document.createElement('span');
              av.className = 'csav';
              av.textContent = name.charAt(0);
              av.style.background = colorOf(name);
              m.insertBefore(av, m.firstChild);
            }
          }
        }
        firstPass = false;

        /* 2) فواصل الأيام: نحسب البصمة المطلوبة، ولو زي الموجود منغيرش حاجة */
        var want = [], lastDay = null;
        for(i=0;i<ms.length;i++){
          m = ms[i]; id = m.dataset ? m.dataset.id : null;
          if(id === null || id === undefined) continue;
          var lbl = dates[id] ? dayLabel(dates[id]) : (fetched ? 'النهارده' : '');
          if(lbl && lbl !== lastDay){ lastDay = lbl; want.push(id + '|' + lbl); }
        }
        var have = [];
        var olds = cm.querySelectorAll('.csds');
        for(i=0;i<olds.length;i++){
          var nx = olds[i].nextElementSibling;
          have.push((nx && nx.dataset ? nx.dataset.id : '?') + '|' + olds[i].textContent);
        }
        var wantSig = want.join('\n'), haveSig = have.join('\n');
        if(wantSig !== haveSig){
          for(i=0;i<olds.length;i++) olds[i].remove();
          lastDay = null;
          var wi = 0;
          for(i=0;i<ms.length;i++){
            m = ms[i]; id = m.dataset ? m.dataset.id : null;
            if(id === null || id === undefined) continue;
            var l2 = dates[id] ? dayLabel(dates[id]) : (fetched ? 'النهارده' : '');
            if(l2 && l2 !== lastDay){
              lastDay = l2;
              var ds = document.createElement('div');
              ds.className = 'csds';
              ds.textContent = l2;
              m.parentNode.insertBefore(ds, m);
              wi++;
            }
          }
        }
        lastSig = wantSig;

        busy = false;

        if(unknown && fetched){
          clearTimeout(pendingFetch);
          pendingFetch = setTimeout(function(){ try{ fetchDates(); }catch(e){} }, 1500);
        }else if(!fetched){
          fetchDates();
        }
      }catch(e){ busy = false; }
    }
    function watch(){
      try{
        var cm = $('xCM'); if(!cm || cm.__cs) return false;
        cm.__cs = 1;
        new MutationObserver(function(){
          try{ restyle(); }catch(e){}
        }).observe(cm, {childList:true});
        restyle();
        return true;
      }catch(e){ return false; }
    }

    var iv = setInterval(function(){
      try{
        if(watch()) clearInterval(iv);
      }catch(e){}
    }, 500);
  }catch(e){}
})();
