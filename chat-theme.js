/* ألوان الشات بالتصميم الجديد — بيتغلب على الإنلاين و!important بتاع الشات القديم */
(function(){try{
  function paint(){
    try{
      document.querySelectorAll('#xCM .m .b').forEach(function(b){
        b.style.setProperty('color','var(--ink)','important');
        var me=b.closest('.m.me');
        if(me) b.style.setProperty('color','var(--on-accent)','important');
      });
      document.querySelectorAll('#xCM .nm').forEach(function(n){ n.style.setProperty('color','var(--ink3)','important'); });
      document.querySelectorAll('#xCM .ad').forEach(function(a){
        a.style.setProperty('background','var(--soft)','important');
        a.style.setProperty('color','var(--accent)','important');
        a.style.setProperty('border-radius','999px','important');
      });
      document.querySelectorAll('#xCM .rx button').forEach(function(r){
        r.style.setProperty('background','var(--soft)','important');
        r.style.setProperty('color','var(--accent)','important');
        r.style.setProperty('border','0','important');
      });
      document.querySelectorAll('#xCM .csav').forEach(function(a){
        a.style.setProperty('background','var(--accent)','important');
        a.style.setProperty('color','var(--on-accent)','important');
      });
      document.querySelectorAll('#xChat .cf button, #xChat .cmp button').forEach(function(b, i, all){
        var last = (i === all.length-1);
        b.style.setProperty('background', last?'var(--accent)':'var(--surface)','important');
        b.style.setProperty('color', last?'var(--on-accent)':'var(--accent)','important');
        b.style.setProperty('border','1px solid var(--line)','important');
        b.style.setProperty('border-radius','14px','important');
        b.style.setProperty('box-shadow','none','important');
      });
      var ci=document.getElementById('xCI');
      if(ci){ ci.style.setProperty('background','var(--surface)','important');
        ci.style.setProperty('border-top','1px solid var(--line)','important');
        [].forEach.call(ci.querySelectorAll('button'), function(b, i, all){
          var last = (i === all.length-1);
          b.style.setProperty('background', last?'var(--accent)':'var(--surface)','important');
          b.style.setProperty('color', last?'var(--on-accent)':'var(--accent)','important');
          b.style.setProperty('border','1px solid var(--line)','important');
          b.style.setProperty('border-radius','14px','important');
          b.style.setProperty('box-shadow','none','important');
        });
        var tx=document.getElementById('xCTx');
        if(tx){ tx.style.setProperty('background','var(--bg)','important');
          tx.style.setProperty('color','var(--ink)','important');
          tx.style.setProperty('border','1px solid var(--line)','important');
          tx.style.setProperty('border-radius','16px','important'); }
      }
    }catch(e){}
  }
  var t; function soon(){ clearTimeout(t); t=setTimeout(paint, 300); }
  document.addEventListener('DOMContentLoaded', soon);
  setInterval(soon, 2000);
  var mo=new MutationObserver(soon);
  function watch(){ var m=document.getElementById('xCM'); if(m) mo.observe(m,{childList:true,subtree:true}); else setTimeout(watch,1000); }
  watch();
}catch(e){}})();
