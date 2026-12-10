/* gate20-quiz-image.js — صورة اختيارية مع السؤال في شاشة الأسئلة.
   ليه: بعض الأسئلة محتاجة شكل أو رسمة من الكتاب (زي صورة ساق وارمة).
   إيه: بيلفّ renderQuiz الأصلي (نفس طريقة quiznav.js) وبعد ما الشاشة ترسم، لو السؤال الحالي
   عنده image_url بيحط الصورة فوق نص السؤال بارتفاع محدود، والدوس عليها بيفتحها بالكامل.
   لو السؤال مالوش صورة: مفيش أي عنصر بيظهر ومفيش أي فراغ — الشاشة زي ما هي بالحرف.
   ملف جديد، مفيش أي تعديل على أي ملف موجود.
   الرجوع: امسح سطر <script src="gate20-quiz-image.js?v=1"></script> من index.html */
(function () {
  if (window.__gate20) return;
  window.__gate20 = 1;

  var WRAP = 'g20img', PIC = 'g20pic', ZOOM = 'g20zoom';

  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  function css() {
    if ($('g20Style')) return;
    var s = el('style'); s.id = 'g20Style';
    s.textContent = [
      '#' + WRAP + '{display:none;margin:0 0 10px;text-align:center;line-height:0}',
      '#' + WRAP + ' img{max-width:100%;max-height:36vh;width:auto;height:auto;border-radius:12px;',
      'border:1px solid rgba(196,181,253,.32);cursor:zoom-in;display:inline-block}',
      '#' + ZOOM + '{display:none;position:fixed;inset:0;z-index:200;background:rgba(3,2,12,.95);',
      'align-items:center;justify-content:center;padding:10px}',
      '#' + ZOOM + '.on{display:flex}',
      '#' + ZOOM + ' img{max-width:100%;max-height:88vh;width:auto;height:auto;object-fit:contain;border-radius:8px}',
      '#' + ZOOM + ' .x{position:absolute;top:10px;left:12px;background:rgba(148,163,184,.34);color:#fff;',
      'border:0;border-radius:12px;padding:9px 16px;width:auto;font-family:inherit;font-weight:800;font-size:.9rem;cursor:pointer}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function zoom(src) {
    var z = $(ZOOM);
    if (!z) {
      z = el('div'); z.id = ZOOM;
      var im = el('img'); im.id = 'g20zoompic'; z.appendChild(im);
      var x = el('button', 'x', 'إغلاق ✕'); x.type = 'button';
      x.onclick = close; z.appendChild(x);
      z.addEventListener('click', function (e) { if (e.target === z || e.target === im) close(); });
      document.body.appendChild(z);
    }
    $('g20zoompic').src = src;
    z.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
  }
  function close() {
    var z = $(ZOOM);
    if (z) z.classList.remove('on');
    document.documentElement.style.overflow = '';
  }

  /* الصندوق بيتحط مرة واحدة فوق نص السؤال، ومش بيتشال تاني */
  function holder() {
    var box = $(WRAP);
    if (box) return box;
    var p = $('quizQ');
    if (!p || !p.parentNode) return null;
    box = el('div'); box.id = WRAP;
    var im = el('img'); im.id = PIC; im.alt = '';
    im.onclick = function () { var s = im.getAttribute('src'); if (s) zoom(s); };
    im.onerror = function () { box.style.display = 'none'; };
    box.appendChild(im);
    p.parentNode.insertBefore(box, p);
    return box;
  }

  function current() {
    try {
      if (typeof quizIdx === 'number' && typeof quizList !== 'undefined' && quizList && quizIdx >= 0 && quizIdx < quizList.length) return quizList[quizIdx];
    } catch (e) {}
    return null;
  }

  function sync() {
    var box = holder();
    if (!box) return;
    var im = $(PIC);
    var q = current();
    var u = (q && q.image_url) ? String(q.image_url).trim() : '';
    if (!u) {
      if (im && im.getAttribute('src')) im.removeAttribute('src');
      box.style.display = 'none';
      return;
    }
    if (im && im.getAttribute('src') !== u) im.setAttribute('src', u);
    box.style.display = 'block';
  }

  function wrap() {
    if (typeof window.renderQuiz !== 'function') return false;
    if (window.renderQuiz.__g20) return true;
    var orig = window.renderQuiz;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { sync(); } catch (e) {}
      return r;
    };
    fn.__g20 = 1;
    window.renderQuiz = fn;
    return true;
  }

  css();
  if (!wrap()) {
    var tries = 0;
    var iv = setInterval(function () { if (wrap() || ++tries > 200) clearInterval(iv); }, 200);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
