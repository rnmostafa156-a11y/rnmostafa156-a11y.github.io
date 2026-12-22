/* gate39-pillfix.js — يخلي البادج «مش مشترك (اضغط للاشتراك)» يفتح شيت الاشتراك.
   السبب الحقيقي: gate35 مسجّل ليستنر على document في phase capture، ولما الدوسة تبقى على
   البادج بينادي stopPropagation — فالحدث عمره ما بيوصل لأي ليستنر على البادج نفسه،
   ولا لليستنر gate37 اللي متسجل على البادج. وكمان openSub بتاع gate35 بيرجع false من غير شيت.
   الحل: ليستنر على document برضه في capture، بيتسجل بعد gate35 فبيتنفذ بعد ما هو يمنع
   الانتشار (هو بيمنع الانتشار مش بيمنع باقي ليستنرات نفس العنصر)، ويفتح الشيت بنفس دالة gate37.
   ملف مستقل: مفيش أي تعديل على أي ملف قديم، ومفيش أي كتابة في الداتابيز.
   الرجوع: امسح سطر <script src="gate39-pillfix.js..."> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate39) return;
    window.__gate39 = 1;

    function sheetOpen() { return !!document.getElementById('lockSheet'); }

    /* نفس دالة gate37 اللي بتفتح شيت lock-gate (بتقرأ قايمة المقفولات من الإعدادات). */
    function openViaG37() {
      if (sheetOpen()) return true;
      try { if (window.__g37open && window.__g37open()) return true; } catch (e) {}
      return false;
    }

    function handle(ev) {
      var t = ev && ev.target;
      if (!t || !t.closest) return false;
      if (!t.closest('#notSubPill')) return false;
      if (sheetOpen()) return true;              /* مفتوح خلاص: منعملش حاجة */
      if (!openViaG37()) return false;           /* القفل مش مسلّح أو الحالة مش معروفة: منلمسش حاجة */
      if (ev.preventDefault) ev.preventDefault();
      if (ev.stopPropagation) ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      return true;
    }

    /* الليستنر الفعّال: على document في capture، متسجل بعد gate35 */
    document.addEventListener('click', handle, true);

    /* ليستنر احتياطي على البادج نفسه (بيشتغل لو gate35 اتشال يوم من الأيام) */
    function wirePill() {
      var p = document.getElementById('notSubPill');
      if (!p || p.__g39) return;
      p.__g39 = 1;
      p.addEventListener('click', function (ev) { handle(ev); }, true);
    }
    setInterval(wirePill, 1000);

    /* نفس الحكاية للكيبورد (Enter / مسافة) */
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var t = ev.target;
      if (!t || t.id !== 'notSubPill') return;
      if (sheetOpen()) return;
      if (openViaG37()) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);

    window.__g39open = openViaG37;
    if (document.readyState !== 'loading') wirePill();
    else document.addEventListener('DOMContentLoaded', wirePill);
  } catch (e) {
    window.__gate39err = String((e && e.message) || e);
  }
})();
