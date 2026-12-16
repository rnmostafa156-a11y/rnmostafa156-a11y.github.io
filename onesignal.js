// إشعارات خارج التطبيق (OneSignal). لو الـApp ID لسه مش متحط الملف مبيعملش حاجة.
(function(){
try{
var APP_ID='d4900855-0b92-449c-af43-2822d39dd9a0';
if(!APP_ID||APP_ID.indexOf('PUT_')===0||window.__tttOS)return;window.__tttOS=1;
var D=document,OS=null,ready=false;
var isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
window.OneSignalDeferred=window.OneSignalDeferred||[];
OneSignalDeferred.push(function(O){
try{Promise.resolve(O.init({appId:APP_ID,notifyButton:{enable:false},serviceWorkerPath:'OneSignalSDKWorker.js'})).then(function(){OS=O;ready=true;paint();
try{O.Notifications.addEventListener('permissionChange',paint)}catch(e){}}).catch(function(){})}catch(e){}});
var sdkLoaded=false;
function loadSdk(){if(sdkLoaded)return;sdkLoaded=true;try{var s=D.createElement('script');s.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';s.defer=true;D.head.appendChild(s)}catch(e){}}
/* المكتبة بتتحمّل بس لو الإشعارات مفعّلة فعلًا (أو لما الطالب يدوس «فعّل الإشعارات»). */
try{if(('Notification' in window)&&Notification.permission==='granted')setTimeout(loadSdk,2500);}catch(e){}
function state(){
if(!('Notification' in window))return isIOS&&!standalone?'ios':'no';
if(Notification.permission==='denied')return 'denied';
if(Notification.permission==='granted')return 'on';
return isIOS&&!standalone?'ios':'off'}
function label(){var s=state();return s==='on'?'الإشعارات شغّالة ✓':s==='denied'?'الإشعارات مقفولة (من إعدادات المتصفح)':s==='ios'?'فعّل الإشعارات (ضيف التطبيق للشاشة الرئيسية)':s==='no'?'الإشعارات مش مدعومة هنا':'فعّل الإشعارات'}
function paint(){try{var b=D.getElementById('xOS');if(b){var sp=b.querySelector('span');if(sp)sp.textContent=label()}}catch(e){}}
function tap(){
var s=state();
if(s==='ios'){alert('على الآيفون: افتح الموقع في Safari، اضغط زر المشاركة، اختار "إضافة إلى الشاشة الرئيسية"، افتح التطبيق من الأيقونة، وبعدين اضغط فعّل الإشعارات.');return}
if(s==='denied'){alert('الإشعارات مقفولة. افتح إعدادات المتصفح أو التطبيق وسمح بالإشعارات للموقع.');return}
if(s==='on'||s==='no'){paint();return}
loadSdk();var n=0;var iv=setInterval(function(){n++;
if(ready&&OS){clearInterval(iv);try{OS.Notifications.requestPermission().then(paint).catch(paint)}catch(e){}return}
if(n>20){clearInterval(iv);alert('استنى ثواني وجرّب تاني.')}},300);}
function add(){var L=D.getElementById('xML');if(!L||D.getElementById('xOS'))return;
var b=D.createElement('button');b.type='button';b.id='xOS';
b.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';
var s=D.createElement('span');s.textContent=label();b.appendChild(s);b.onclick=tap;
var ref=D.getElementById('xFP');L.insertBefore(b,ref?ref.nextSibling:(L.children[1]||null))}
function watch(){var L=D.getElementById('xML');if(!L||L.__os)return;L.__os=1;new MutationObserver(function(){try{add()}catch(e){}}).observe(L,{childList:true});add()}
setInterval(function(){try{watch()}catch(e){}},1000);
}catch(e){}
})();
