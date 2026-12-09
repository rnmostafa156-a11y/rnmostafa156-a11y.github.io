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
    var price = h('input', { cls: 's', type: 'number', value: String((cfg && cfg.price_egp) || 30), placeholder: 'سعر الاشتراك بالجنيه' });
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
