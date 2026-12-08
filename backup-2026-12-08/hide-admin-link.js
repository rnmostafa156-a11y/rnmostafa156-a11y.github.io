/* hide-admin-link.js — يخفي زر «دخول الأدمن ⚙️» اللي بيظهر تحت في شاشة المعسكر
   ملف جديد مستقل، لا يعدّل أي ملف موجود.
   - الزر الأصلي (#adminLink) بيتخبى نهائي، فمش بيظهر تحت في الشاشة ولا بعد ما تدخل بحساب الأدمن.
   - مدخل الأدمن بيفضل موجود في قائمة «المزيد» (النقط اللي فوق شمال) زي ما هو.
   - شاشة الدخول نفسها شغالة عادي، مفيش أي تغيير في تسجيل الدخول.
   الرجوع: امسح سطر السكريبت بتاع الملف ده من index.html */
(function () {
  try {
    if (window.__hideAdminLink) return;
    window.__hideAdminLink = 1;
    var st = document.createElement('style');
    st.id = 'hideAdminLinkCss';
    st.textContent = '#adminLink,.adminLink{display:none!important}';
    document.head.appendChild(st);
  } catch (e) {}
})();
