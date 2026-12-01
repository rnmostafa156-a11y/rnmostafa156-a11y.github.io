/* account-entry.js: زر دائم «أنشئ يوزر وكلمة سر» فوق شاشة المعسكر لأي طالب لسه ماعملش حساب.
   بيشتغل بس لو نظام الحسابات شغال (account.js + الـSQL). مفيش تعديل في أي ملف قديم.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function(){
try{
  if(window.__tttAcctEntry) return; window.__tttAcctEntry = 1;
  var LS = localStorage;
  function $(id){ return document.getElementById(id); }
  var CSS = '#acctEntry{width:100%;margin:0 0 10px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#7c3aed,#6d28d9);color:#fff;border:2px solid #fbbf24;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:right;font-family:inherit;box-shadow:0 4px 14px rgba(124,58,237,.35);box-sizing:border-box}'
    + '#acctEntry .ic{font-size:22px;flex:none}'
    + '#acctEntry .tx{flex:1}'
    + '#acctEntry .t1{font-weight:800;font-size:15px}'
    + '#acctEntry .t2{font-size:12px;opacity:.92;margin-top:2px}'
    + '#acctEntry:active{transform:scale(.98)}';
  function addCss(){ var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function devTok(){
    var k = LS.getItem('ttt_dev');
    if(!k || k.length < 16){
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      k = Array.prototype.map.call(a, function(x){ return ('0' + x.toString(16)).slice(-2); }).join('');
      LS.setItem('ttt_dev', k);
    }
    return k;
  }
  function makeBtn(){
    var b = document.createElement('button'); b.id = 'acctEntry'; b.type = 'button';
    b.innerHTML = '<span class="ic">&#128272;</span><span class="tx"><div class="t1">أنشئ يوزر وكلمة سر</div><div class="t2">أمّن حسابك عشان تدخل من أي موبايل وبياناتك ترجعلك</div></span>';
    b.onclick = function(){ if(window.tttAcct && window.tttAcct.open) window.tttAcct.open(); };
    return b;
  }
  var bound = false, hasAcct = false;
  function place(){
    var cs = $('campScreen'); if(!cs) return;
    var show = !!(bound && !hasAcct && LS.getItem('ttt_nick'));
    var b = $('acctEntry');
    if(show && !b){ b = makeBtn(); cs.insertBefore(b, cs.firstChild); }
    else if(!show && b){ b.remove(); }
  }
  async function refresh(){
    var n = LS.getItem('ttt_nick');
    if(!n){ bound = false; hasAcct = false; place(); return; }
    try{
      var r = await sb.rpc('acct_status', { nick: n, tok: devTok() });
      var d = r && r.data;
      if(r.error || !d) return;
      bound = !!d.bound; hasAcct = !!d.has;
      place();
    }catch(e){}
  }
  var tries = 0;
  function start(){
    if(!window.__tttAcctOn){ if(++tries < 20) setTimeout(start, 1000); return; } // نظام الحسابات مش شغال: الزر مش هيظهر ومفيش أي تغيير
    addCss();
    refresh();
    setInterval(refresh, 60000);
    var hadOv = false;
    new MutationObserver(function(){
      var o = !!$('acctOv');
      if(hadOv && !o){ hadOv = false; setTimeout(refresh, 800); } // اتقفل الكارت: حدّث الحالة (لو عمل حساب الزر يختفي)
      else hadOv = o;
    }).observe(document.body, { childList: true });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}catch(e){}
})();
