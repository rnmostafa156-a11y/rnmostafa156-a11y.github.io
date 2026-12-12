/* gate37-subfix.js — يخلي كل مداخل الاشتراك تفتح شيت التفعيل فعليًا.
   المشكلة: gate35 كان بيدوس على عنصر مخفي جوه #navFiles، ولو العنصر مش جوه حاجة من قايمة
   الأقسام المقفولة (cfg.gated) اعتراض lock-gate مش بيشتغل، فمفيش حاجة بتفتح.
   الحل: نقرأ قايمة gated من window.__lockDbg() وندوس على أول عنصر حقيقي فيها،
   فاعتراض lock-gate يشتغل بالظبط زي دوسة الطالب.
   ملف مستقل، مفيش تعديل على أي ملف قديم. الرجوع: امسح سطر السكريبت من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate37) return;
    window.__gate37 = 1;

    function dbg() { try { return window.__lockDbg ? window.__lockDbg() : null; } catch (e) { return null; } }

    function openSheet() {
      var d = dbg();
      if (!d || !d.locked) return false;
      var gated = (d.cfg && Array.isArray(d.cfg.gated)) ? d.cfg.gated : [];
      for (var i = 0; i < gated.length; i++) {
        var el = null;
        try { el = document.querySelector(gated[i]); } catch (e) { continue; }
        if (!el) continue;
        try {
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
          var after = dbg();
          if (after && after.sheet) return true;
        } catch (e) {}
      }
      return false;
    }
    window.__g37open = openSheet;

    var TEXTS = ['تفعيل الاشتراك', 'مؤقت المذاكرة', 'سؤال اليوم'];

    function wire() {
      var d = dbg();
      if (!d) return;
      var pill = document.getElementById('notSubPill');
      if (pill && !pill.__g37) {
        pill.__g37 = 1;
        pill.addEventListener('click', function (e) {
          if (openSheet()) { e.preventDefault(); e.stopPropagation(); }
        }, true);
      }
      var nodes = document.querySelectorAll('#xMP button, #xMP a, #xMP div');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.__g37) continue;
        var t = (n.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 60) continue;
        for (var j = 0; j < TEXTS.length; j++) {
          if (t.indexOf(TEXTS[j]) !== -1) {
            n.__g37 = 1;
            n.addEventListener('click', function (e) {
              if (openSheet()) { e.preventDefault(); e.stopPropagation(); }
            }, true);
            break;
          }
        }
      }
    }

    function boot() { wire(); setInterval(wire, 1200); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (e) { window.__gate37err = String((e && e.message) || e); }
})();
