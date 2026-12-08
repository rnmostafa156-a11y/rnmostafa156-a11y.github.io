/* push-ar.js — برومبت الإشعارات بالعربي بتصميمنا، وقفل برومبت OneSignal الإنجليزي.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="push-ar.js?v=1"></script> من index.html */
(function () {
  'use strict';
  if (window.__pushAr) return; window.__pushAr = 1;
  var D = document;

  // 1) اقفل البرومبت الإنجليزي بتاع OneSignal
  function killEn() {
    var sel = '.onesignal-slidedown-container,#onesignal-slidedown-container,.onesignal-slidedown-dialog,[class*="onesignal-slidedown"]';
    var els = D.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) els[i].style.setProperty('display', 'none', 'important');
  }

  // 2) برومبت عربي بتصميمنا
  function build() {
    if (D.getElementById('pushAr')) return;
    var box = D.createElement('div'); box.id = 'pushAr';
    box.innerHTML = '<div class="pa-h">🔔 خلّينا ننبّهك</div>' +
      '<div class="pa-t">فعّل الإشعارات عشان تعرف ميعاد المعسكر وأي حاجة جديدة أول ما تنزل.</div>' +
      '<div class="pa-b"><button id="paYes">فعّل الإشعارات</button><button id="paNo">مش دلوقتي</button></div>';
    D.body.appendChild(box);
    D.getElementById('paNo').onclick = function () { box.remove(); };
    D.getElementById('paYes').onclick = function () {
      try {
        var O = window.OneSignal;
        if (O && O.Notifications && O.Notifications.requestPermission) O.Notifications.requestPermission();
        else if (O && O.Slidedown && O.Slidedown.promptPush) O.Slidedown.promptPush();
      } catch (e) {}
      box.remove();
    };
    var st = D.createElement('style');
    st.textContent = [
      '#pushAr{position:fixed;left:10px;right:10px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:80;padding:14px;border-radius:18px;background:#211d4d;border:1px solid rgba(160,160,255,.35);box-shadow:0 10px 30px rgba(0,0,0,.45);color:#f2f0ff;font-family:inherit;direction:rtl;text-align:right}',
      '#pushAr .pa-h{font-weight:800;font-size:.95rem;margin-bottom:4px;color:#b9b4ff}',
      '#pushAr .pa-t{font-size:.82rem;line-height:1.6;color:#cfcbf0}',
      '#pushAr .pa-b{display:flex;gap:8px;margin-top:10px}',
      '#pushAr button{flex:1;margin:0;padding:10px;border-radius:14px;border:0;font-size:.88rem;font-weight:700;font-family:inherit}',
      '#pushAr #paYes{background:#6c6cff;color:#fff}',
      '#pushAr #paNo{background:rgba(255,255,255,.1);color:#cfcbf0}',
      'html[data-mode="light"] #pushAr{background:#fff;border-color:#dcd8ff;box-shadow:0 10px 30px rgba(60,50,140,.18);color:#221d4d}',
      'html[data-mode="light"] #pushAr .pa-h{color:#4b45c8}',
      'html[data-mode="light"] #pushAr .pa-t{color:#57536e}',
      'html[data-mode="light"] #pushAr #paNo{background:#eeeaff;color:#4b45c8}'
    ].join('\n');
    D.head.appendChild(st);
  }

  function start() {
    killEn();
    try { setInterval(killEn, 800); } catch (e) {}
    var perm = 'default';
    try { perm = Notification.permission; } catch (e) {}
    if (perm === 'granted') return;
    setTimeout(build, 3500);
  }
  if (D.readyState === 'complete' || D.readyState === 'interactive') setTimeout(start, 1500);
  else D.addEventListener('DOMContentLoaded', function () { setTimeout(start, 1500); });
})();
