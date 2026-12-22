/* gate41-badge-fix.js — مكان بادج «مش مشترك» وترتيب زرار «غيّر اسمي».
   ليه: البادج كان قاعد فوق الشاشة وبيغطي عناوين (شاشة اللعب، الشات، وكارت لوحة الشرف)،
   وزرار «غيّر اسمي» في «تقدّمي» كان لازق في إطار الشاشة.
   اللي بيعمله:
     ١) بيصغّر البادج شوية ويحطّه في المساحة الفاضية جنب زرار «...» فوق شمال، بعيد عن اللوجو والكلام.
     ٢) لما شات الطلاب يبقى مفتوح، بينقله فوق يمين (مكانه الفاضي) عشان ما يغطيش عنوان الشات.
     ٣) بيوسّط صف الاسم في «تقدّمي» ويدّي الزرار مسافة من الإطار زي باقي الكروت.
   مفيش أي كتابة على السيرفر، ومفيش أي تعديل على أي ملف موجود، ومفيش أي تغيير في نص أو وظيفة البادج.
   للرجوع: امسح سطر <script src="gate41-badge-fix.js..."> من index.html. */
(function () {
  if (window.__g41badge) return;
  window.__g41badge = 1;

  var CSS = [
    '#notSubPill{font:800 .52rem/1.5 system-ui,sans-serif!important;padding:4px 8px!important;',
    'height:auto!important;max-width:122px!important;overflow:hidden!important;text-overflow:ellipsis!important;',
    'white-space:nowrap!important;z-index:9992!important;box-shadow:0 2px 8px rgba(0,0,0,.35)!important}',
    '#xPBd .nmr{margin:0 4px 10px!important;padding:10px 12px!important;box-sizing:border-box!important;width:auto!important}',
    '#xPBd .nmr b{min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}',
    '#xPBd .nmr #xPN{flex:0 0 auto!important;white-space:nowrap!important}'
  ].join('');

  function css() {
    if (document.getElementById('g41css')) return;
    var s = document.createElement('style');
    s.id = 'g41css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function chatOpen() {
    var c = document.getElementById('xChat');
    return !!(c && (c.classList.contains('on') || getComputedStyle(c).display !== 'none'));
  }

  function place() {
    var p = document.getElementById('notSubPill');
    if (!p) return;
    if (chatOpen()) {
      p.style.setProperty('top', '6px', 'important');
      p.style.setProperty('left', '56px', 'important');
      p.style.setProperty('right', 'auto', 'important');
      p.style.setProperty('max-width', '108px', 'important');
    } else {
      p.style.setProperty('top', '8px', 'important');
      p.style.setProperty('left', '44px', 'important');
      p.style.setProperty('right', 'auto', 'important');
      p.style.setProperty('max-width', '122px', 'important');
    }
  }

  function boot() { css(); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(function () { try { css(); place(); } catch (e) {} }, 500);
})();
