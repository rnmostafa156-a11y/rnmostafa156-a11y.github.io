/* more-auth.js — زرار «تسجيل خروج» / «تسجيل دخول» في قائمة المزيد.
   ملف جديد مستقل. لإلغاء: امسح سطر <script src="more-auth.js"></script> من index.html */
(function () {
  'use strict';
  if (window.__moreAuth) return; window.__moreAuth = 1;
  var LS = window.localStorage;
  var KEYS = ['ttt_nick', 'ttt_bound', 'ttt_tracked', 'ttt_acct', 'ttt_epoch'];

  function loggedIn() { return !!(LS.getItem('ttt_acct') || LS.getItem('ttt_nick')); }
  function closeMenu() { var p = document.getElementById('xMP'); if (p) p.classList.remove('on'); }
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var IC_OUT = '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>';
  var IC_IN = '<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>';

  function logout() {
    if (!confirm('تطلع من حسابك؟ هتحتاج تكتب الباسورد تاني لما تدخل.')) return;
    for (var i = 0; i < KEYS.length; i++) { try { LS.removeItem(KEYS[i]); } catch (e) {} }
    try { if (typeof sb !== 'undefined' && sb && sb.auth) sb.auth.signOut(); } catch (e) {}
    try { window.sessionStorage.clear(); } catch (e) {}
    location.reload();
  }

  function login() {
    closeMenu();
    ['campScreen', 'quizScreen', 'honorScreen', 'filesScreen', 'emptyScreen', 'adminScreen', 'loginScreen'].forEach(function (id) {
      var e = document.getElementById(id); if (e) e.classList.add('hidden');
    });
    var n = document.getElementById('nameScreen');
    if (n) n.classList.remove('hidden');
    window.scrollTo(0, 0);
  }

  function add() {
    var list = document.getElementById('xML');
    if (!list || list.querySelector('#pvAuthBtn')) return;
    var li = loggedIn();
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'pvAuthBtn';
    b.innerHTML = svg(li ? IC_OUT : IC_IN);
    var s = document.createElement('span');
    s.textContent = li ? 'تسجيل خروج' : 'تسجيل دخول';
    b.appendChild(s);
    b.onclick = li ? logout : login;
    list.appendChild(b);
  }

  function watch() {
    var list = document.getElementById('xML');
    if (!list) { setTimeout(watch, 600); return; }
    try { new MutationObserver(add).observe(list, { childList: true }); } catch (e) {}
    add();
    setInterval(add, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
