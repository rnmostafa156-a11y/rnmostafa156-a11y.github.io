/* gate15-free-menu.js — «🎁 الأسئلة والملازم المجانية» تبقى خانة في قائمة ⋯ بتاعة لوحة الأدمن،
   ومش بتظهر غير لما تدوس عليها.
   ليه: كارت «🎁 المجاني» كان أول حاجة في لوحة الأدمن، فبيبان فوق كل قسم (المعسكرات، الإحصائيات،
   الأسئلة، الملازم، الإشعارات، الآراء) وبيزق القسم نفسه لتحت.
   إيه: الكارت بيتخفي خالص، وبيتضاف عنصر جديد في دراور ⋯ جوه «المحتوى»، ولما تدوس عليه الكارت
   بيفتح على الشاشة كلها بزرار «رجوع».
   ملف جديد، مفيش أي تعديل على أي ملف موجود. للأدمن بس: لو الكارت مش موجود (طالب عادي) الملف مبيعملش حاجة.
   الرجوع: امسح سطر <script src="gate15-free-menu.js?v=1"></script> من index.html */
(function () {
  if (window.__gate15) return;
  window.__gate15 = 1;

  var ITEM_ID = 'g15freeItem';
  var OPEN_CLS = 'g15freeOpen';

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function css() {
    if ($('g15Style')) return;
    var s = el('style');
    s.id = 'g15Style';
    s.textContent = [
      /* الكارت مخفي في كل الأقسام */
      '#freeCard{display:none!important}',
      /* ولما يتفتح من القائمة: شاشة كاملة */
      '#freeCard.' + OPEN_CLS + '{display:block!important;position:fixed!important;inset:0;z-index:120;margin:0;',
      'max-width:none;border-radius:0;border:0;overflow-y:auto;background:#1b1245!important;',
      'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;',
      'padding:14px 14px calc(24px + env(safe-area-inset-bottom))}',
      '#freeCard.' + OPEN_CLS + ' .g15back{position:sticky;top:0;z-index:2;display:block;width:100%;',
      'padding:11px;margin:0 0 10px;border:0;border-radius:13px;background:rgba(148,163,184,.22);',
      'color:#f1f5f9;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer}',
      /* عنصر القائمة */
      '#admDr .it.g15new .ic{background:rgba(251,191,36,.18)}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function closeOverlay() {
    var card = $('freeCard');
    if (card) card.classList.remove(OPEN_CLS);
    document.documentElement.style.overflow = '';
  }
  function openOverlay() {
    var card = $('freeCard');
    if (!card) return;
    card.classList.add(OPEN_CLS);
    if (!card.querySelector('.g15back')) {
      var back = el('button', 'g15back', '⬅️ رجوع للوحة');
      back.type = 'button';
      back.onclick = closeOverlay;
      card.insertBefore(back, card.firstChild);
    }
    card.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
  }

  function addItem() {
    var list = document.querySelector('#admDr .ls');
    if (!list || $('g15freeItem')) return !!$('g15freeItem');
    if (!$('freeCard')) return false;                 // admin only
    var it = el('button', 'it g15new');
    it.type = 'button';
    it.id = ITEM_ID;
    var ic = el('span', 'ic', '🎁');
    var lb = el('span', 'lb', 'الأسئلة والملازم المجانية');
    it.appendChild(ic); it.appendChild(lb);
    it.onclick = function () {
      var dr = $('admDr');
      if (dr) dr.classList.remove('on');
      var bk = $('admBk');
      if (bk) bk.classList.remove('on');
      openOverlay();
    };
    /* جوه مجموعة «المحتوى» لو لقيناها، وإلا آخر القائمة */
    var kids = list.children, put = null;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].classList.contains('grp') && /المحتوى/.test(kids[i].textContent || '')) { put = kids[i]; break; }
    }
    if (put) {
      var n = put.nextElementSibling;
      while (n && !n.classList.contains('grp')) { put = n; n = n.nextElementSibling; }
      if (put.nextSibling) list.insertBefore(it, put.nextSibling); else list.appendChild(it);
    } else {
      list.appendChild(it);
    }
    return true;
  }

  function boot() {
    css();
    var tries = 0;
    var iv = setInterval(function () {
      if (addItem() || ++tries > 400) clearInterval(iv);
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
