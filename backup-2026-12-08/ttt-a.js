/* ttt-a.js — الجزء الأول: الحسابات (تسجيل الدخول والباسورد) + لوحة أدمن الحسابات
   ملف واحد مجمّع من ملفين مختبرين، كل جزء محمي لوحده: لو جزء حصله خطأ التاني يكمل عادي. */
/* account.js: يوزر وكلمة سر للطلاب (ملف جديد، مفيش تعديل في الملفات القديمة)
   الرجوع: امسح سطر <script src="account.js..."> من index.html */
(function(){
try{
  if(window.__tttAcct) return; window.__tttAcct = 1;
  var LS = localStorage;
  function $(id){ return document.getElementById(id); }
  function devTok(){
    var k = LS.getItem('ttt_dev');
    if(!k || k.length < 16){
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      LS.setItem('ttt_dev', k);
    }
    return k;
  }
  var MSG = {
    bad_nick: 'الاسم لازم يكون من 2 لـ 30 حرف',
    bad_user: 'اليوزر: حروف إنجليزي وأرقام و _ و . بس، من 3 لـ 20',
    bad_pass: 'كلمة السر لازم 6 حروف أو أرقام على الأقل',
    user_taken: 'اليوزر ده مستخدم، جرّب غيره',
    nick_has_account: 'الاسم ده له حساب بالفعل، سجّل دخول',
    taken: 'الاسم ده مستخدم من جهاز تاني. لو ده اسمك سجّل دخول، ولو معندكش حساب كلّم مصطفى',
    limit: 'جهازك حجز أسماء كتير، كلّم مصطفى',
    blocked: 'الحساب ده موقوف دلوقتي، كلّم مصطفى',
    denied: 'الجهاز ده مش مربوط بالاسم ده، سجّل دخول',
    has_account: 'الاسم ده له حساب بالفعل',
    bad: 'اليوزر أو كلمة السر غلط',
    err: 'حصلت مشكلة في الاتصال، جرّب تاني'
  };
  var css = [
    '.acb{text-align:right}',
    '.acb .tabs2{display:flex;gap:6px;margin-bottom:12px;background:rgba(255,255,255,.07);border-radius:14px;padding:4px}',
    '.acb .tabs2 button{flex:1;margin:0;padding:10px 4px;font-size:1rem;border-radius:11px;background:transparent;color:#c4b5fd;box-shadow:none}',
    '.acb .tabs2 button.on{background:#fff;color:#3b1d8f}',
    '.acb label{display:block;font-size:.85rem;color:#c4b5fd;margin:8px 4px 4px}',
    '.acb input{margin:0;text-align:right;padding:12px;font-size:1rem}',
    '.acb input.ltr{direction:ltr;text-align:left}',
    '.acb .pw{position:relative}',
    '.acb .pw button{position:absolute;left:6px;top:50%;transform:translateY(-50%);width:auto;margin:0;padding:6px 10px;font-size:.8rem;background:rgba(255,255,255,.12);color:#e9e5ff;border-radius:9px}',
    '.acb .pw input{padding-left:64px}',
    '.acb .hint{font-size:.78rem;color:#a99bd8;margin:4px 4px 0}',
    '.acb .err{color:#fca5a5;font-size:.9rem;text-align:center;min-height:20px;margin-top:8px}',
    '.acb .go{margin-top:10px}',
    '#acctOv{position:fixed;inset:0;z-index:99990;background:rgba(8,4,28,.72);display:flex;align-items:center;justify-content:center;padding:14px}',
    '#acctOv .bx{width:100%;max-width:420px;max-height:92vh;overflow:auto;background:linear-gradient(#2c1a78,#1a0f4a);border:1px solid rgba(255,255,255,.18);border-radius:20px;padding:18px}',
    '#acctOv h3{color:#fbbf24;margin-bottom:6px;text-align:center}',
    '#acctOv p{font-size:.92rem;color:#ddd6fe;text-align:center;margin-bottom:6px}',
    '#acctBlk{position:fixed;inset:0;z-index:99999;background:#150d38;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center}',
    '#acctBlk .bx{max-width:360px}#acctBlk h2{color:#fca5a5;margin-bottom:10px}#acctBlk p{color:#ddd6fe;margin-bottom:8px}'
  ].join('\n');
  function addCss(){ if($('acctCss')) return; var st = document.createElement('style'); st.id = 'acctCss'; st.textContent = css; document.head.appendChild(st); }

  function pwField(id, label, auto){
    return '<label>' + label + '</label><div class="pw"><input id="' + id + '" type="password" maxlength="64" autocomplete="' + auto + '" autocapitalize="none"><button type="button" data-eye="' + id + '">إظهار</button></div>';
  }
  function wireEyes(root){
    [].forEach.call(root.querySelectorAll('[data-eye]'), function(b){
      b.onclick = function(){ var i = $(b.getAttribute('data-eye')); var s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? 'إخفاء' : 'إظهار'; };
    });
  }
  function rpc(n, a){ return sb.rpc(n, a).then(function(r){ return r; }, function(e){ return { error: e }; }); }
  function val(id){ var e = $(id); return e ? e.value : ''; }
  function setErr(msg){ var e = $('acErr'); if(e) e.textContent = msg || ''; }

  // ===== شاشة الاسم: حساب جديد / تسجيل دخول =====
  var tab = 'new';
  function render(){
    var box = $('acctBox'); if(!box) return;
    var h = '<div class="tabs2"><button type="button" data-t="new" class="' + (tab === 'new' ? 'on' : '') + '">حساب جديد</button><button type="button" data-t="in" class="' + (tab === 'in' ? 'on' : '') + '">تسجيل دخول</button></div>';
    if(tab === 'new'){
      h += '<label>اسمك اللي هيظهر لزمايلك</label><input id="acNick" maxlength="20" placeholder="مثال: أحمد" autocomplete="nickname">'
        + '<label>اليوزر (إنجليزي)</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
        + '<div class="hint">حروف إنجليزي وأرقام و _ و . بس (3 لـ 20)</div>'
        + pwField('acPass', 'كلمة السر', 'new-password')
        + pwField('acPass2', 'اكتب كلمة السر تاني', 'new-password')
        + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">يلا بينا</button>';
    } else {
      h += '<label>اليوزر</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
        + pwField('acPass', 'كلمة السر', 'current-password')
        + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">دخول</button>'
        + '<div class="hint" style="text-align:center;margin-top:8px">نسيت كلمة السر؟ كلّم مصطفى وهيديك واحدة مؤقتة</div>';
    }
    box.innerHTML = h;
    [].forEach.call(box.querySelectorAll('.tabs2 button'), function(b){ b.onclick = function(){ tab = b.getAttribute('data-t'); render(); }; });
    wireEyes(box);
    $('acGo').onclick = tab === 'new' ? doSignup : doLogin;
    var last = tab === 'new' ? 'acPass2' : 'acPass';
    $(last).onkeydown = function(e){ if(e.key === 'Enter') $('acGo').click(); };
  }
  var busy = false;
  async function doSignup(){
    if(busy) return;
    var nk = val('acNick').trim(), u = val('acUser').trim().toLowerCase(), p = val('acPass'), p2 = val('acPass2');
    if(nk.length < 2) return setErr(MSG.bad_nick);
    if(!/^[a-z0-9_.]{3,20}$/.test(u)) return setErr(MSG.bad_user);
    if(p.length < 6) return setErr(MSG.bad_pass);
    if(p !== p2) return setErr('كلمتين السر مش زي بعض');
    busy = true; setErr(''); $('acGo').disabled = true;
    var r = await rpc('acct_signup', { nick: nk, uname: u, pass: p, tok: devTok() });
    busy = false; $('acGo').disabled = false;
    if(r.error || typeof r.data !== 'string') return setErr(MSG.err);
    if(r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
    LS.setItem('ttt_acct', u); LS.setItem('ttt_epoch', '0'); LS.setItem('ttt_acct_done', '1');
    $('nickInput').value = nk;
    window.saveNick();
  }
  async function doLogin(){
    if(busy) return;
    var u = val('acUser').trim().toLowerCase(), p = val('acPass');
    if(!u || !p) return setErr('اكتب اليوزر وكلمة السر');
    busy = true; setErr(''); $('acGo').disabled = true;
    var r = await rpc('acct_login', { uname: u, pass: p, tok: devTok() });
    busy = false; $('acGo').disabled = false;
    var d = r && r.data;
    if(r.error || !d || typeof d !== 'object') return setErr(MSG.err);
    if(d.r === 'ok'){
      LS.setItem('ttt_nick', d.nick); LS.setItem('ttt_bound', d.nick); LS.setItem('ttt_acct', d.user); LS.setItem('ttt_epoch', String(d.epoch || 0)); LS.setItem('ttt_acct_done', '1');
      location.reload(); return;
    }
    if(d.r === 'locked') return setErr('محاولات غلط كتير، استنى ' + (d.wait_min || 10) + ' دقيقة وجرّب');
    if(d.r === 'must_change') return mustChange(u, p);
    setErr(MSG[d.r] || MSG.err);
  }
  function mustChange(u, oldp){
    var box = $('acctBox');
    box.innerHTML = '<p style="text-align:center;margin-bottom:6px">كلمة السر دي مؤقتة، اختار كلمة سر جديدة</p>'
      + pwField('acN1', 'كلمة السر الجديدة', 'new-password') + pwField('acN2', 'اكتبها تاني', 'new-password')
      + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">احفظ وادخل</button>';
    wireEyes(box);
    $('acGo').onclick = async function(){
      var a = val('acN1'), b = val('acN2');
      if(a.length < 6) return setErr(MSG.bad_pass);
      if(a !== b) return setErr('كلمتين السر مش زي بعض');
      $('acGo').disabled = true;
      var r = await rpc('acct_change_pass', { uname: u, old_pass: oldp, new_pass: a });
      $('acGo').disabled = false;
      if(r.error || r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
      tab = 'in'; render(); $('acUser').value = u; $('acPass').value = a; $('acGo').click();
    };
  }
  function installEntry(){
    var ns = $('nameScreen'); if(!ns || $('acctBox')) return;
    [].forEach.call(ns.children, function(c){ c.style.display = 'none'; });
    var box = document.createElement('div'); box.id = 'acctBox'; box.className = 'acb'; ns.appendChild(box);
    render();
  }

  // ===== كارت للطالب القديم: اختار يوزر وكلمة سر =====
  function closeOv(){ var o = $('acctOv'); if(o) o.remove(); }
  function openSetCard(){
    if($('acctOv')) return;
    var o = document.createElement('div'); o.id = 'acctOv';
    o.innerHTML = '<div class="bx acb" id="acctBox2"><h3>أمّن حسابك</h3><p>اختار يوزر وكلمة سر، وكده تقدر تدخل من أي موبايل وبياناتك ترجعلك.</p>'
      + '<label>اليوزر (إنجليزي)</label><input id="acUser" class="ltr" maxlength="20" placeholder="ahmed_1" autocapitalize="none" autocorrect="off" autocomplete="username">'
      + '<div class="hint">حروف إنجليزي وأرقام و _ و . بس (3 لـ 20)</div>'
      + pwField('acPass', 'كلمة السر (6 على الأقل)', 'new-password') + pwField('acPass2', 'اكتبها تاني', 'new-password')
      + '<div class="err" id="acErr"></div><button class="join go" id="acGo" type="button">احفظ</button>'
      + '<button class="ghost" id="acLater" type="button" style="margin-top:8px">بعدين</button></div>';
    document.body.appendChild(o);
    wireEyes(o);
    $('acLater').onclick = function(){ LS.setItem('ttt_acct_snz', String(Date.now() + 2 * 86400000)); closeOv(); };
    $('acGo').onclick = async function(){
      var u = val('acUser').trim().toLowerCase(), p = val('acPass'), p2 = val('acPass2');
      if(!/^[a-z0-9_.]{3,20}$/.test(u)) return setErr(MSG.bad_user);
      if(p.length < 6) return setErr(MSG.bad_pass);
      if(p !== p2) return setErr('كلمتين السر مش زي بعض');
      $('acGo').disabled = true;
      var r = await rpc('acct_set', { nick: LS.getItem('ttt_nick') || '', uname: u, pass: p, tok: devTok() });
      $('acGo').disabled = false;
      if(r.error || typeof r.data !== 'string') return setErr(MSG.err);
      if(r.data !== 'ok') return setErr(MSG[r.data] || MSG.err);
      LS.setItem('ttt_acct', u); LS.setItem('ttt_epoch', '0'); LS.setItem('ttt_acct_done', '1');
      o.querySelector('.bx').innerHTML = '<h3>تم ✅</h3><p>اليوزر بتاعك: <b dir="ltr">' + u + '</b><br>احفظه وكلمة السر كويس.</p><button class="join go" type="button" id="acOk">تمام</button>';
      $('acOk').onclick = closeOv;
    };
  }
  window.tttAcct = { open: openSetCard };

  // ===== الموقوف + الخروج الإجباري + آخر ظهور =====
  var blockedNow = false;
  function showBlocked(d){
    blockedNow = true;
    var o = $('acctBlk');
    var until = d.until ? ('لحد ' + new Date(d.until).toLocaleString('ar-EG')) : 'لحد ما مصطفى يفتحه';
    var html = '<div class="bx"><h2>الحساب موقوف</h2><p>' + until + '</p>' + (d.reason ? '<p>' + String(d.reason).replace(/[<>&]/g, '') + '</p>' : '') + '<button class="join" type="button" id="acRe">تحديث</button></div>';
    if(!o){ o = document.createElement('div'); o.id = 'acctBlk'; document.body.appendChild(o); }
    o.innerHTML = html;
    $('acRe').onclick = function(){ checkStatus(); };
  }
  function hideBlocked(){ blockedNow = false; var o = $('acctBlk'); if(o) o.remove(); }
  function clearLocal(){
    ['ttt_nick','ttt_bound','ttt_tracked','ttt_acct','ttt_epoch'].forEach(function(k){ LS.removeItem(k); });
  }
  var checking = false, cardShown = false;
  async function checkStatus(){
    if(checking) return; var n = LS.getItem('ttt_nick'); if(!n) return;
    checking = true;
    try{
      var r = await rpc('acct_status', { nick: n, tok: devTok() });
      var d = r && r.data; if(r.error || !d || !d.bound) return;
      if(d.blocked) showBlocked(d); else if(blockedNow) hideBlocked();
      if(d.has){
        var le = LS.getItem('ttt_epoch');
        if(le !== null && String(d.epoch) !== le){ clearLocal(); location.reload(); return; }
        if(le === null){ LS.setItem('ttt_epoch', String(d.epoch)); LS.setItem('ttt_acct', d.user || ''); }
      } else if(!cardShown && !d.blocked){
        var snz = parseInt(LS.getItem('ttt_acct_snz') || '0', 10);
        if(Date.now() > snz && $('nameScreen') && $('nameScreen').classList.contains('hidden')){ cardShown = true; openSetCard(); }
      }
    } catch(e) {} finally { checking = false; }
  }
  // منع الدخول/الإجابة وهو موقوف (واجهة بس، السيرفر بيمنع كمان)
  try{
    var _jc = window.joinCamp;
    if(typeof _jc === 'function') window.joinCamp = joinCamp = async function(){ if(blockedNow) return; return _jc.apply(this, arguments); };
  }catch(e){}
  try{
    var _pa = window.pickAns;
    if(typeof _pa === 'function') window.pickAns = pickAns = async function(){ if(blockedNow) return; return _pa.apply(this, arguments); };
  }catch(e){}

  // ===== التشغيل: بس لو دوال السيرفر موجودة (لو الـSQL لسه ما اتنفذش، التطبيق يفضل زي ما هو) =====
  async function start(){
    var p = await rpc('acct_check_username', { u: 'abc' });
    if(p.error || typeof p.data !== 'string') return;   // الدوال مش موجودة: مفيش أي تغيير
    window.__tttAcctOn = 1; addCss();
    // الشاشة الأولى
    var tryInstall = function(){ var ns = $('nameScreen'); if(ns && !ns.classList.contains('hidden')) installEntry(); };
    tryInstall();
    new MutationObserver(tryInstall).observe($('nameScreen'), { attributes: true, attributeFilter: ['class'] });
    setTimeout(checkStatus, 4000);
    setInterval(function(){ if(!document.hidden) checkStatus(); }, 90000);
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) setTimeout(checkStatus, 500); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}catch(e){}
})();


/* ============================================================
   الجزء ٢ من الملف: لوحة أدمن الحسابات
   ============================================================ */

/* admin-accounts.js: تبويب "الحسابات" في لوحة الأدمن (ملف جديد، مفيش تعديل في اللوحة القديمة)
   الرجوع: امسح سطر <script src="admin-accounts.js..."> من index.html */
(function(){
try{
  if(window.__tttAdmAcc) return; window.__tttAdmAcc = 1;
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
  var css = [
    '#adminScreen[data-tab="acc"]>.card[data-grp]:not([data-grp="acc"]){display:none!important}',
    '#adminScreen[data-tab="acc"]>.card:not([data-grp]),#adminScreen[data-tab="acc"]>button{display:none!important}',
    '#accCard{padding:12px!important}',
    '#accCard .cnt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}',
    '#accCard .cnt div{background:rgba(255,255,255,.08);border-radius:12px;padding:8px 2px;text-align:center;font-size:.72rem;color:#c4b5fd}',
    '#accCard .cnt b{display:block;font-size:1.25rem;color:#fff}',
    '#accCard input.s{margin:0 0 8px;padding:10px;font-size:.95rem;text-align:right}',
    '#accCard .chips{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px;padding-bottom:2px}',
    'button.accb{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:auto;margin:0;padding:9px 14px;font-size:.84rem;font-weight:700;line-height:1.2;border-radius:13px;white-space:nowrap;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);cursor:pointer;transition:transform .12s ease,box-shadow .2s ease,background .2s ease,filter .2s ease;-webkit-tap-highlight-color:transparent;box-shadow:0 2px 6px rgba(0,0,0,.18)}',
    '.accb svg{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.accb:active{transform:scale(.95);filter:brightness(.92)}',
    '@media (hover:hover){.accb:hover{transform:translateY(-1px);filter:brightness(1.12);box-shadow:0 6px 14px rgba(0,0,0,.28)}}',
    'button.accb.pri{background:linear-gradient(180deg,#fcd34d,#f59e0b);color:#2a1773;border-color:transparent}',
    'button.accb.ok{background:rgba(34,197,94,.2);border-color:rgba(34,197,94,.5);color:#bbf7d0}',
    'button.accb.dng{background:rgba(239,68,68,.18);border-color:rgba(239,68,68,.5);color:#fecaca}',
    'button.accb.dng.solid{background:linear-gradient(180deg,#f87171,#dc2626);color:#fff;border-color:transparent}',
    '.accb:disabled{opacity:.5}',
    '#accCard .chips .accb{padding:7px 13px;box-shadow:none;border-radius:20px}',
    '#accCard .chips .accb.on{background:#fff;color:#3b1d8f;border-color:#fff}',
    '#accCard .bar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
    '#accCard .grp{display:flex;gap:8px;flex-wrap:wrap;padding:10px;border-radius:15px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}',
    '#accCard .grp .accb{flex:1 1 140px}',
    '#accCard .grp.danger{border-color:rgba(239,68,68,.35);background:rgba(239,68,68,.07)}',
    '#accDlg{position:fixed;inset:0;z-index:99995;background:rgba(8,4,28,.7);display:flex;align-items:center;justify-content:center;padding:18px;animation:accFade .15s ease}',
    '#accDlg .bx{width:100%;max-width:340px;background:linear-gradient(#2c1a78,#1a0f4a);border:1px solid rgba(255,255,255,.2);border-radius:20px;padding:18px;text-align:center;animation:accPop .18s ease}',
    '#accDlg .ic{width:46px;height:46px;border-radius:50%;margin:0 auto 10px;display:flex;align-items:center;justify-content:center;background:rgba(251,191,36,.18);color:#fbbf24}',
    '#accDlg .ic.dng{background:rgba(239,68,68,.2);color:#fca5a5}#accDlg .ic svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '#accDlg p{font-size:.95rem;color:#f1f0ff;margin-bottom:14px;line-height:1.7}',
    '#accDlg .row2{display:flex;gap:8px}#accDlg .row2 .accb{flex:1}',
    '@keyframes accFade{from{opacity:0}to{opacity:1}}@keyframes accPop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}',
    '#accList{max-height:44vh;overflow:auto;-webkit-overflow-scrolling:touch}',
    '#accList .it{display:flex;align-items:center;gap:8px;padding:8px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}',
    '#accList .it input{width:20px;height:20px;margin:0;flex:none}',
    '#accList .av{width:34px;height:34px;flex:none;border-radius:50%;background:linear-gradient(135deg,#8b6df0,#4a2aa8);display:flex;align-items:center;justify-content:center;font-weight:800}',
    '#accList .nm{flex:1;min-width:0;cursor:pointer}#accList .nm b{display:block;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#accList .nm small{color:#b9acea;font-size:.74rem}#accList .nm small.u{direction:ltr;display:inline-block}',
    '.accTag{font-size:.7rem;padding:2px 8px;border-radius:9px;font-weight:700;white-space:nowrap}',
    '.accTag.ok{background:rgba(34,197,94,.2);color:#86efac}.accTag.no{background:rgba(148,163,184,.22);color:#cbd5e1}.accTag.bl{background:rgba(239,68,68,.22);color:#fca5a5}.accTag.lk{background:rgba(251,191,36,.2);color:#fde68a}',
    '#accProf .top{display:flex;align-items:center;gap:10px;margin-bottom:10px}',
    '#accProf .av2{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#8b6df0,#4a2aa8);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.3rem;flex:none}',
    '#accProf .top h3{margin:0;font-size:1.1rem}#accProf .top .u{direction:ltr;display:inline-block;color:#c4b5fd;font-size:.85rem}',
    '#accProf .grid2{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}',
    '#accProf .grid2 div{background:rgba(255,255,255,.08);border-radius:11px;padding:7px 2px;text-align:center;font-size:.68rem;color:#c4b5fd}',
    '#accProf .grid2 b{display:block;font-size:1.05rem;color:#fff}',
    '#accProf .sec2{font-size:.8rem;color:#fbbf24;font-weight:800;margin:12px 2px 6px}',

    '#accProf .sub2{display:flex;align-items:center;gap:8px;font-size:.78rem;margin-bottom:5px;color:#ddd6fe}',
    '#accProf .sub2 .bar2{flex:1;height:7px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden}#accProf .sub2 .bar2 i{display:block;height:100%;background:#fbbf24}',
    '#accProf .info{font-size:.8rem;color:#ddd6fe;line-height:1.9}',
    '#accProf select,#accProf input.s{margin:0;padding:9px;font-size:.85rem;width:auto;flex:1;min-width:0;border-radius:12px}',
    '#accTemp{margin-top:8px;padding:10px;border-radius:12px;background:rgba(251,191,36,.14);border:1px dashed #fbbf24;text-align:center;font-size:.85rem}',
    '#accTemp b{display:block;direction:ltr;font-size:1.5rem;letter-spacing:2px;color:#fff;margin:4px 0}'
  ].join('\n');

  var IC = {
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    ok: '<path d="M5 13l4 4L19 7"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    ref: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
    list: '<path d="M4 6l2 2 3-3M4 14l2 2 3-3M13 7h7M13 15h7"/>',
    back: '<path d="M9 5l7 7-7 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    all: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'
  };
  function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
  // زر عصري: نص + أيقونة + نوع (pri / ok / dng / solid)
  function btn(text, icon, kind, fn){
    var b = h('button', { type: 'button', cls: 'accb' + (kind ? ' ' + kind : '') });
    b.innerHTML = (icon ? svg(icon) : '') + '<span></span>'; b.lastChild.textContent = text;
    if(fn) b.onclick = fn;
    return b;
  }
  // نافذة تأكيد (بدل confirm العادي)
  function ask(msg, okText, danger){
    return new Promise(function(res){
      var o = h('div', { id: 'accDlg' });
      var ic = h('div', { cls: 'ic' + (danger ? ' dng' : '') }); ic.innerHTML = svg(danger ? 'warn' : 'ok');
      var yes = btn(okText || 'تمام', danger ? 'trash' : 'ok', danger ? 'dng solid' : 'pri', function(){ o.remove(); res(true); });
      var no = btn('إلغاء', 'x', '', function(){ o.remove(); res(false); });
      o.appendChild(h('div', { cls: 'bx' }, [ic, h('p', { text: msg }), h('div', { cls: 'row2' }, [no, yes])]));
      o.onclick = function(e){ if(e.target === o){ o.remove(); res(false); } };
      document.body.appendChild(o);
    });
  }
  function askIn(msg, def, okText, ltr){
    return new Promise(function(res){
      var o = h('div', { id: 'accDlg' });
      var inp = h('input', { cls: 's', value: def || '' }); inp.style.cssText = 'margin:0 0 12px;text-align:' + (ltr ? 'left;direction:ltr' : 'right');
      var yes = btn(okText || 'تمام', 'ok', 'pri', function(){ o.remove(); res(inp.value); });
      var no = btn('إلغاء', 'x', '', function(){ o.remove(); res(null); });
      o.appendChild(h('div', { cls: 'bx' }, [h('p', { text: msg }), inp, h('div', { cls: 'row2' }, [no, yes])]));
      o.onclick = function(e){ if(e.target === o){ o.remove(); res(null); } };
      inp.onkeydown = function(e){ if(e.key === 'Enter') yes.click(); };
      document.body.appendChild(o); setTimeout(function(){ try{ inp.focus(); }catch(e){} }, 50);
    });
  }
  var rows = [], filt = 'all', q = '', sel = {}, selMode = false, loaded = false, loading = false;
  var KEY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-inline-start:4px"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/></svg>';

  function ago(t){
    if(!t) return 'لسه ما ظهرش';
    var m = Math.floor((Date.now() - new Date(t).getTime()) / 60000);
    if(m < 2) return 'دلوقتي';
    if(m < 60) return 'من ' + m + ' د';
    if(m < 1440) return 'من ' + Math.floor(m / 60) + ' س';
    return 'من ' + Math.floor(m / 1440) + ' يوم';
  }
  function dt(t){ return t ? new Date(t).toLocaleDateString('ar-EG') : '—'; }
  function online(r){ return r.seen && (Date.now() - new Date(r.seen).getTime()) < 5 * 60000; }
  function tagFor(r){
    if(r.blocked) return h('span', { cls: 'accTag bl', text: 'موقوف' });
    if(r.locked) return h('span', { cls: 'accTag lk', text: 'مقفول مؤقتاً' });
    if(r.user) return h('span', { cls: 'accTag ok', text: 'له حساب' });
    return h('span', { cls: 'accTag no', text: 'من غير حساب' });
  }
  async function call(n, a){
    var r = await sb.rpc(n, a || {});
    if(r.error) throw new Error(r.error.message || 'error');
    return r.data;
  }
  function note(msg){
    try{
      var t = $('accToast'); if(t) t.remove();
      t = h('div', { id: 'accToast', text: msg });
      t.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:99996;max-width:86vw;background:#fff;color:#2a1773;padding:11px 18px;border-radius:14px;font-weight:700;font-size:.9rem;box-shadow:0 8px 24px rgba(0,0,0,.4);animation:accPop .18s ease';
      document.body.appendChild(t); setTimeout(function(){ if(t.parentNode) t.remove(); }, 2800);
    }catch(e){ alert(msg); }
  }

  // ===== الصفحة الرئيسية للقسم =====
  function build(){
    var s = $('adminScreen'); if(!s || $('accCard')) return;
    var st = h('style'); st.textContent = css; document.head.appendChild(st);
    var card = h('div', { cls: 'card', id: 'accCard', 'data-grp': 'acc' });
    card.appendChild(h('h3', { cls: 'sec', text: 'الحسابات' }));
    card.appendChild(h('div', { id: 'accMain' }));
    card.appendChild(h('div', { id: 'accProf', style: 'display:none' }));
    var tabs = $('adminTabs');
    s.insertBefore(card, tabs ? tabs.nextSibling : s.firstChild);
  }
  function addTab(){
    var tabs = $('adminTabs'); if(!tabs || tabs.querySelector('[data-t="acc"]')) return;
    var b = h('button', { 'data-t': 'acc' });
    b.innerHTML = KEY + ' الحسابات';
    b.onclick = function(){
      $('adminScreen').setAttribute('data-tab', 'acc');
      [].forEach.call(tabs.children, function(x){ x.classList.toggle('on', x === b); });
      open();
    };
    tabs.appendChild(b);
  }
  async function open(){
    build();
    if(loading) return; loading = true;
    try{
      var d = await call('admin_acct_list');
      if(d && d.denied){ $('accMain').textContent = 'الصفحة دي للأدمن بس'; return; }
      rows = d || []; loaded = true; showList();
    } catch(e){
      $('accMain').textContent = 'مش قادر أحمّل الحسابات. اتأكد إنك نفّذت ملف الـSQL رقم 32 وإنك داخل بحساب الأدمن.';
    } finally { loading = false; }
  }
  function counts(){
    var c = { all: rows.length, acc: 0, no: 0, bl: 0, on: 0 };
    rows.forEach(function(r){ if(r.user) c.acc++; else c.no++; if(r.blocked) c.bl++; if(online(r)) c.on++; });
    return c;
  }
  function visible(){
    return rows.filter(function(r){
      if(filt === 'acc' && !r.user) return false;
      if(filt === 'no' && r.user) return false;
      if(filt === 'bl' && !r.blocked) return false;
      if(filt === 'on' && !online(r)) return false;
      if(q){ var t = (r.nick + ' ' + (r.user || '')).toLowerCase(); if(t.indexOf(q) < 0) return false; }
      return true;
    });
  }
  function showList(){
    $('accProf').style.display = 'none'; var m = $('accMain'); m.style.display = ''; m.textContent = '';
    var c = counts();
    m.appendChild(h('div', { cls: 'cnt' }, [
      h('div', null, [h('b', { text: String(c.all) }), 'الكل']),
      h('div', null, [h('b', { text: String(c.acc) }), 'له حساب']),
      h('div', null, [h('b', { text: String(c.no) }), 'من غير']),
      h('div', null, [h('b', { text: String(c.on) }), 'أونلاين'])
    ]));
    var inp = h('input', { cls: 's', placeholder: 'ابحث بالاسم أو اليوزر', value: q });
    inp.oninput = function(){ q = inp.value.trim().toLowerCase(); drawList(); };
    m.appendChild(inp);
    var chips = h('div', { cls: 'chips' });
    [['all', 'الكل'], ['acc', 'له حساب'], ['no', 'من غير حساب'], ['bl', 'موقوف'], ['on', 'أونلاين']].forEach(function(f){
      var b = btn(f[1], null, filt === f[0] ? 'on' : '');
      b.onclick = function(){ filt = f[0]; [].forEach.call(chips.children, function(x){ x.classList.remove('on'); }); b.classList.add('on'); drawList(); };
      chips.appendChild(b);
    });
    m.appendChild(chips);
    var bar = h('div', { cls: 'bar', id: 'accBar' });
    m.appendChild(bar);
    m.appendChild(h('div', { id: 'accList' }));
    drawBar(); drawList();
  }
  function selected(){ return Object.keys(sel).filter(function(k){ return sel[k]; }); }
  function drawBar(){
    var bar = $('accBar'); if(!bar) return; bar.textContent = '';
    var mk = function(t, ic, cls, fn){ bar.appendChild(btn(t, ic, cls, fn)); };
    if(!selMode){
      mk('تحديد', 'list', '', function(){ selMode = true; sel = {}; drawBar(); drawList(); });
      mk('تصدير CSV', 'dl', '', exportCsv);
      mk('تحديث', 'ref', '', function(){ open(); });
    } else {
      mk('الكل', 'all', '', function(){ visible().forEach(function(r){ sel[r.nick] = true; }); drawBar(); drawList(); });
      mk('إلغاء', 'x', '', function(){ selMode = false; sel = {}; drawBar(); drawList(); });
      var n = selected().length;
      bar.appendChild(h('span', { text: n + ' متحدد', style: 'align-self:center;font-size:.8rem;color:#fde68a' }));
      mk('إيقاف', 'ban', 'dng', function(){ bulk('block'); });
      mk('فتح الإيقاف', 'ok', 'ok', function(){ bulk('unblock'); });
      mk('خروج إجباري', 'out', '', function(){ bulk('logout'); });
      mk('فك الربط', 'link', '', function(){ bulk('unbind'); });
      mk('فتح القفل', 'unlock', '', function(){ bulk('unlock'); });
    }
  }
  function drawList(){
    var L = $('accList'); if(!L) return; L.textContent = '';
    var v = visible();
    if(!v.length){ L.appendChild(h('div', { cls: 'sub', text: 'مفيش نتايج', style: 'text-align:center;padding:10px' })); return; }
    v.forEach(function(r){
      var it = h('div', { cls: 'it' });
      if(selMode){
        var cb = h('input', { type: 'checkbox' }); cb.checked = !!sel[r.nick];
        cb.onchange = function(){ sel[r.nick] = cb.checked; drawBar(); };
        it.appendChild(cb);
      }
      it.appendChild(h('div', { cls: 'av', text: (r.nick || '?').trim().charAt(0) }));
      var nm = h('div', { cls: 'nm' }, [
        h('b', { text: r.nick }),
        h('small', { cls: 'u', text: r.user ? '@' + r.user : '—' }), ' ',
        h('small', { text: '· ' + (online(r) ? 'أونلاين' : ago(r.seen)) })
      ]);
      nm.onclick = function(){ if(selMode){ sel[r.nick] = !sel[r.nick]; drawBar(); drawList(); } else openProfile(r.nick); };
      it.appendChild(nm); it.appendChild(tagFor(r));
      L.appendChild(it);
    });
  }
  async function bulk(act){
    var ns = selected(); if(!ns.length) return note('حدد طلاب الأول');
    var hours = null, why = null;
    var names = { block: 'إيقاف', unblock: 'فتح الإيقاف عن', logout: 'خروج إجباري لـ', unbind: 'فك ربط', unlock: 'فتح قفل' };
    if(act === 'block'){
      var hh = await askIn('مدة الإيقاف بالساعات (سيبها فاضية = لحد ما تفتحه):', '24', 'كمّل', true); if(hh === null) return;
      hours = parseInt(hh, 10); if(!(hours > 0)) hours = null;
      why = (await askIn('السبب (بيظهر للطالب، اختياري):', '', 'تمام')) || null;
    }
    if(!(await ask(names[act] + ' ' + ns.length + ' طالب؟', 'تأكيد', act === 'block'))) return;
    try{
      var n = await call('admin_acct_bulk', { act: act, nicks: ns, hours: hours, why: why });
      note(n < 0 ? 'مش مسموح' : 'تم ✅ (' + n + ')');
      selMode = false; sel = {}; await open();
    } catch(e){ note('حصلت مشكلة: ' + e.message); }
  }
  function exportCsv(){
    var v = visible();
    var esc = function(x){ x = x == null ? '' : String(x); return '"' + x.replace(/"/g, '""') + '"'; };
    var lines = [['الاسم', 'اليوزر', 'الحالة', 'تاريخ الإنشاء', 'آخر ظهور', 'الإجابات', 'الدقائق'].map(esc).join(',')];
    v.forEach(function(r){
      lines.push([r.nick, r.user || '', r.blocked ? 'موقوف' : (r.user ? 'له حساب' : 'من غير حساب'), r.created || '', r.seen || '', r.answers || 0, r.minutes == null ? '' : r.minutes].map(esc).join(','));
    });
    var csv = '\ufeff' + lines.join('\n');
    try{
      var a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'accounts.csv' });
      document.body.appendChild(a); a.click(); a.remove();
    } catch(e){}
    try{ if(navigator.clipboard) navigator.clipboard.writeText(csv).then(function(){ note('اتحمّل ملف accounts.csv واتنسخت القايمة كمان ✅'); }, function(){}); }catch(e){}
  }

  // ===== ملف الطالب =====
  async function openProfile(nick){
    var P = $('accProf'); $('accMain').style.display = 'none'; P.style.display = ''; P.textContent = 'بحمّل...';
    try{
      var d = await call('admin_acct_profile', { n: nick });
      if(!d || d.denied || !d.exists){ P.textContent = 'مش لاقي الطالب'; return; }
      drawProfile(d);
    } catch(e){ P.textContent = 'حصلت مشكلة: ' + e.message; }
  }
  function drawProfile(d){
    var P = $('accProf'); P.textContent = '';
    var back = btn('رجوع للقايمة', 'back', '', function(){ open(); }); back.style.marginBottom = '10px';
    P.appendChild(back);
    var tags = h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:4px' }, [tagFor(d)]);
    if(d.must_change) tags.appendChild(h('span', { cls: 'accTag lk', text: 'لسه هيغيّر الباسورد المؤقت' }));
    tags.appendChild(h('span', { cls: 'accTag ' + (d.bound ? 'ok' : 'no'), text: d.bound ? 'مربوط بجهاز' : 'غير مربوط' }));
    P.appendChild(h('div', { cls: 'top' }, [
      h('div', { cls: 'av2', text: d.nick.trim().charAt(0) }),
      h('div', null, [h('h3', { text: d.nick }), h('span', { cls: 'u', text: d.user ? '@' + d.user : 'من غير يوزر' }), tags])
    ]));
    if(d.blocked) P.appendChild(h('div', { cls: 'info', style: 'color:#fca5a5', text: 'موقوف ' + (d.b_until ? 'لحد ' + new Date(d.b_until).toLocaleString('ar-EG') : 'لحد ما تفتحه') + (d.b_reason ? ' | ' + d.b_reason : '') }));
    var pct = d.answers ? Math.round(100 * d.correct / d.answers) : 0;
    var cell = function(v, l){ return h('div', null, [h('b', { text: v == null ? '—' : String(v) }), l]); };
    P.appendChild(h('div', { cls: 'grid2' }, [
      cell(d.points, 'نقاط'), cell(d.minutes, 'دقايق مذاكرة'), cell(d.camps, 'معسكرات'),
      cell(d.streak, 'ستريك حالي'), cell(d.best, 'أحسن ستريك'), cell(d.answers, 'إجابات'),
      cell(d.correct, 'صح'), cell(d.answers ? pct + '%' : '—', 'نسبة الصح'), cell(online(d) ? 'دلوقتي' : ago(d.seen), 'آخر ظهور')
    ]));
    P.appendChild(h('div', { cls: 'info', text: 'تاريخ الحساب: ' + dt(d.created) + ' | آخر دخول بالباسورد: ' + dt(d.login) + ' | آخر مذاكرة: ' + (d.last_study || '—') }));
    if(d.subjects && d.subjects.length){
      P.appendChild(h('div', { cls: 'sec2', text: 'الأسئلة حسب المادة' }));
      d.subjects.slice(0, 8).forEach(function(s){
        var p = s.n ? Math.round(100 * s.ok / s.n) : 0;
        P.appendChild(h('div', { cls: 'sub2' }, [h('span', { text: s.s + ' (' + s.ok + '/' + s.n + ')', style: 'min-width:120px' }), h('div', { cls: 'bar2' }, [h('i', { style: 'width:' + p + '%' })]), h('span', { text: p + '%' })]));
      });
    }
    var act = function(title, btns, dng){ P.appendChild(h('div', { cls: 'sec2', text: title })); var r = h('div', { cls: 'grp' + (dng ? ' danger' : '') }); btns.forEach(function(b){ r.appendChild(b); }); P.appendChild(r); };
    var B = function(t, fn, kind, icon){ return btn(t, icon, kind, fn); };
    var done = function(msg){ if(msg) note(msg); return openProfile(d.nick); };
    var fail = function(e){ note('حصلت مشكلة: ' + (e && e.message ? e.message : e)); };
    var simple = function(actName, okMsg){ return async function(){ try{ await call('admin_acct_bulk', { act: actName, nicks: [d.nick] }); done(okMsg || 'تم ✅'); }catch(e){ fail(e); } }; };
    act('الاسم واليوزر', [
      B('تغيير الاسم الظاهر', async function(){
        var nn = ((await askIn('الاسم الظاهر الجديد (البيانات بتتنقل معاه):', d.nick, 'غيّر')) || '').trim(); if(!nn || nn === d.nick) return;
        try{ var r = await call('admin_acct_rename', { old_nick: d.nick, new_nick: nn });
          if(r === 'ok'){ rows = []; d.nick = nn; return done('تم تغيير الاسم ✅'); }
          note(r === 'exists' ? 'الاسم ده مستخدم' : r === 'bad' ? 'الاسم لازم من 2 لـ 30 حرف' : 'ما اتغيّرش: ' + r);
        } catch(e){ fail(e); }
      }, '', 'edit'),
      d.user ? B('تغيير اليوزر', async function(){
        var u = ((await askIn('اليوزر الجديد (إنجليزي، 3 لـ 20):', d.user, 'غيّر', true)) || '').trim().toLowerCase(); if(!u || u === d.user) return;
        try{ var r = await call('admin_acct_set_username', { n: d.nick, u: u });
          if(r === 'ok') return done('تم ✅'); note(r === 'user_taken' ? 'اليوزر ده مستخدم' : r === 'bad_user' ? 'اليوزر: حروف إنجليزي وأرقام و _ و . بس' : 'ما اتغيّرش: ' + r);
        } catch(e){ fail(e); }
      }, '', 'user') : null
    ].filter(Boolean));
    if(d.user){
      act('كلمة السر', [
        B('باسورد مؤقت جديد', async function(){
          if(!(await ask('تعمل باسورد مؤقت لـ "' + d.nick + '"؟ الباسورد القديم هيبطل.', 'اعمله', true))) return;
          try{ var r = await call('admin_acct_reset', { n: d.nick });
            if(r && r.indexOf('ok:') === 0){
              var t = r.slice(3), box = $('accTemp') || h('div', { id: 'accTemp' });
              box.textContent = ''; box.appendChild(h('span', { text: 'الباسورد المؤقت (بيظهر مرة واحدة، ابعته للطالب):' })); box.appendChild(h('b', { text: t }));
              var cp = btn('نسخ', 'copy', 'pri', function(){ try{ navigator.clipboard.writeText(t); cp.lastChild.textContent = 'اتنسخ'; }catch(e){} }); cp.style.margin = '0 auto';
              box.appendChild(cp); P.insertBefore(box, P.children[2]);
            } else note('ما اتعملش: ' + r);
          } catch(e){ fail(e); }
        }, 'pri', 'key'),
        d.locked ? B('فتح القفل', simple('unlock'), 'ok', 'unlock') : null
      ].filter(Boolean));
    }
    act('الجهاز', [
      B('فك الربط (لو غيّر موبايله)', async function(){ if(!(await ask('تفك ربط "' + d.nick + '" بجهازه؟', 'فك الربط', false))) return; simple('unbind')(); }, '', 'link'),
      d.user ? B('خروج إجباري من كل الأجهزة', async function(){ if(!(await ask('تطلّع "' + d.nick + '" من جهازه؟ هيدخل تاني بالباسورد.', 'اطلّعه', true))) return; simple('logout')(); }, '', 'out') : null
    ].filter(Boolean));
    if(d.blocked){
      act('الإيقاف', [B('فتح الإيقاف', simple('unblock'), 'ok', 'ok')]);
    } else {
      P.appendChild(h('div', { cls: 'sec2', text: 'إيقاف الطالب' }));
      var sel2 = h('select'); [['1', 'ساعة'], ['24', 'يوم'], ['168', 'أسبوع'], ['0', 'لحد ما أفتحه']].forEach(function(o){ sel2.appendChild(h('option', { value: o[0], text: o[1] })); });
      sel2.value = '24';
      var why = h('input', { cls: 's', placeholder: 'السبب (بيظهر له)' });
      var bb = btn('إيقاف', 'ban', 'dng', async function(){
        if(!(await ask('توقف "' + d.nick + '"؟ مش هيقدر يجاوب ولا يبعت ولا يدخل معسكر.', 'أوقفه', true))) return;
        try{ await call('admin_acct_bulk', { act: 'block', nicks: [d.nick], hours: parseInt(sel2.value, 10) || null, why: why.value || null }); done('تم الإيقاف ✅'); } catch(e){ fail(e); }
      });
      sel2.style.flex = '1 1 90px'; why.style.flex = '2 1 140px'; bb.style.flex = '1 1 100%'; P.appendChild(h('div', { cls: 'grp', style: 'align-items:center' }, [sel2, why, bb]));
    }
    var danger = [];
    if(d.user) danger.push(B('حذف الحساب بس', async function(){ if(!(await ask('تمسح يوزر وباسورد "' + d.nick + '" بس؟ بياناته وتقدمه بيفضلوا.', 'امسح الحساب', true))) return; try{ await call('admin_acct_delete', { n: d.nick }); done('تم ✅'); }catch(e){ fail(e); } }, 'dng', 'trash'));
    danger.push(B('حذف الطالب نهائياً', async function(){
      if(!(await ask('تحذف "' + d.nick + '" نهائياً بكل بياناته؟ مفيش رجوع.', 'احذف نهائياً', true))) return;
      try{ var r = await call('admin_remove_member', { nick_to_remove: d.nick }); if(r === 'ok'){ note('اتحذف'); open(); } else note('ما اتحذفش: ' + r); } catch(e){ fail(e); }
    }, 'dng solid', 'trash'));
    act('خطر', danger, true);
  }

  // التشغيل: التبويب يتضاف أول ما شريط الأدمن يظهر
  function tick(){ try{ if($('adminTabs')){ build(); addTab(); } }catch(e){} }
  new MutationObserver(tick).observe(document.body, { childList: true, subtree: true });
  tick();
}catch(e){}
})();
