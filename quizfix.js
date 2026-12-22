// إصلاح الأسئلة: لون الإجابة (أخضر للصح، أحمر للغلط) + علامة ✕ جنب الغلط و✓ جنب الصح + لو مفيش تفسير للسؤال يتكتب نص الإجابة الصح.
(function(){try{
if(window.__tttQF)return;window.__tttQF=1;
var D=document,s=D.createElement('style');
s.textContent='#quizOpts button[style*="34, 197, 94"],#quizOpts button[style*="239, 68, 68"]{display:flex!important;align-items:center;justify-content:space-between;gap:10px}'+
'#quizOpts button[style*="34, 197, 94"]{background:#22c55e!important;color:#052e16!important}'+
'#quizOpts button[style*="239, 68, 68"]{background:#ef4444!important;color:#fff!important}'+
'#quizOpts button[style*="34, 197, 94"]::after{content:"\\2713";font-weight:900;font-size:1.2em;flex:none}'+
'#quizOpts button[style*="239, 68, 68"]::after{content:"\\2715";font-weight:900;font-size:1.2em;flex:none}'+
'#quizExp{white-space:pre-line}';
D.head.appendChild(s);
var busy=false;
function fix(){
if(busy)return;var e=D.getElementById('quizExp');if(!e)return;
var t=(e.textContent||'').trim();
if(t!=='✅ صح.'&&t!=='❌ غلط.')return;
try{var q=quizList[quizIdx];if(!q||!Array.isArray(q.options))return;var a=q.options[q.answer];if(a==null)return;
busy=true;e.textContent=t+'\nالإجابة الصح: '+a;
}catch(x){}
setTimeout(function(){busy=false},0)}
function watch(){var e=D.getElementById('quizExp');if(!e||e.__qf)return;e.__qf=1;new MutationObserver(fix).observe(e,{childList:true,characterData:true,subtree:true})}
setInterval(function(){try{watch()}catch(e){}},1000);watch();
}catch(e){}})();
