/* gate40-nick-taken-notice.js — «الاسم ده مستخدم على جهاز تاني» تبقى رسالة في الصفحة، مش صندوق حوار بيوقف الشاشة.
   ليه: schedule.js بينادي alert() وبعدها بيمسح الاسم ويعمل reload، فالصفحة بتقف على صندوق حوار
   والطالب مش فاهم يعمل ايه. الرسالة هنا بتظهر جوه الصفحة، والطالب يكمّل عادي ويختار اسم تاني.
   اللي بيعمله: بيلفّ window.alert — لو الرسالة عن اسم مستخدم، بيسجّل علم في المتصفح ويعرض تنبيه في الصفحة
   بدل صندوق الحوار، وأي alert تاني بيفضل زي ما هو. وبيقرأ العلم بعد الـreload ويعرض التنبيه تاني.
   مفيش أي كتابة على السيرفر، ومفيش أي تعديل على أي ملف موجود.
   للرجوع: امسح سطر <script src="gate40-nick-taken-notice.js..."> من index.html. */
(function () {
  if (window.__g40nick) return;
  window.__g40nick = 1;

  var FLAG = 'ttt_nick_taken';
  var TAKEN = /الاسم ده مستخدم/;

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) { localStorage.removeItem(k); return null; } localStorage.setItem(k, v); } catch (e) { return null; } }

  function css() {
    if (document.getElementById('g39css')) return;
    var s = document.createElement('style');
    s.id = 'g39css';
    s.textContent =
      '#g39n{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99990;width:calc(100% - 24px);max-width:420px;' +
      'background:linear-gradient(160deg,#1e293b,#0f172a);border:1.5px solid #fbbf24;border-radius:16px;padding:12px 14px;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.45);direction:rtl;font-family:system-ui,sans-serif;display:flex;gap:10px;align-items:flex-start}' +
      '#g39n .ic{font-size:1.4rem;line-height:1.2;flex:none}' +
      '#g39n .tx{flex:1;min-width:0}' +
      '#g39n .tt{color:#fde68a;font-weight:800;font-size:.92rem;line-height:1.5}' +
      '#g39n .ss{color:#e2e8f0;font-size:.8rem;line-height:1.7;margin-top:3px}' +
      '#g39n .x{flex:none;width:28px;height:28px;border:0;border-radius:9px;background:rgba(148,163,184,.2);color:#e2e8f0;' +
      'font-size:1rem;line-height:1;padding:0;margin:0;cursor:pointer}' +
      '#g39n .go{display:inline-block;margin-top:8px;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#0f172a;' +
      'border:0;border-radius:10px;padding:8px 14px;font-weight:800;font-size:.8rem;font-family:inherit;cursor:pointer}';
    (document.head || document.documentElement).appendChild(s);
  }

  function show() {
    css();
    var old = document.getElementById('g39n');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'g39n';
    d.innerHTML = '<div class="ic">⚠️</div><div class="tx">' +
      '<div class="tt">الاسم ده مستخدم على جهاز تاني</div>' +
      '<div class="ss">اختار اسم تاني من الشاشة دي، أو سجّل دخول لو الاسم بتاعك.</div>' +
      '<button class="go" id="g39go" type="button">أختار اسم تاني</button>' +
      '</div><button class="x" id="g39x" type="button">✕</button>';
    document.body.appendChild(d);
    var x = document.getElementById('g39x');
    if (x) x.onclick = function () { d.remove(); };
    var go = document.getElementById('g39go');
    if (go) go.onclick = function () {
      d.remove();
      var inp = document.getElementById('nickInput');
      if (inp) { try { inp.focus(); inp.select(); inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
    };
    var inp = document.getElementById('nickInput');
    if (inp) { try { inp.focus(); } catch (e) {} }
    setTimeout(function () { var e = document.getElementById('g39n'); if (e) e.remove(); }, 20000);
    /* لو الصفحة اتعملها reload بعد شوية، العلم بيتقرأ هناك ويعرض التنبيه. لو مفيش reload، بيتشال لوحده. */
    setTimeout(function () { ls(FLAG, null); }, 6000);
  }

  var real = window.alert;
  window.alert = function (msg) {
    try {
      if (TAKEN.test(String(msg))) { ls(FLAG, '1'); show(); return; }
    } catch (e) {}
    try { return real.apply(window, arguments); } catch (e) {}
  };

  function boot() {
    if (ls(FLAG) === '1') { ls(FLAG, null); show(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 600);
})();
