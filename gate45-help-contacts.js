/* gate45-help-contacts.js — محتوى تاب «المساعدة»: أرقام التفعيل + تحويل الكاش.
   إيه: بيحط كارت واحد جوه شاشة المساعدة (#helpScreen) فيه:
        - عنوان «للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية»
        - واتساب 01507444627 (زرار بيفتح wa.me)
        - تليجرام @togethertothetop12 (زرار بيفتح t.me)
        - محفظة الكاش 01507444627 (زرار نسخ)
        - سطر طريقة التفعيل، وسطر تحذير إن مفيش رد على أرقام تانية، وسطر التوقيع.
   بيخفي كارت gate26 القديم (الأرقام القديمة) من غير ما يمسحه، فكل حاجة ترجع بمسح السطر.
   مفيش أي قراءة أو كتابة في Supabase، ولا أي تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate45-help-contacts.js?v=1"></script> من index.html. */
(function () {
  'use strict';
  try {
    if (window.__gate45) return;
    window.__gate45 = 1;

    var TITLE  = 'للتفعيل الاشتراكات برجاء التواصل مع الأرقام الآتية';
    var WA_NUM = '01507444627';
    var WA_URL = 'https://wa.me/201507444627';
    var TG_USER = '@togethertothetop12';
    var TG_URL = 'https://t.me/togethertothetop12';
    var CASH   = '01507444627';
    var LINE1  = 'ابعت سكرين التحويل على واتس أو تليجرام، وتستلم كود التفعيل';
    var WARN   = 'لن يتم الرد على أي رسائل تُرسَل على أرقام أخرى. التواصل والتفعيل على الأرقام المذكورة أعلاه فقط.';
    var FOOT   = 'كل اللي بينزل على التطبيق صنع بواسطة مصطفى ياسر.';

    var CARD = 'g45Card';
    var SUBCARD = 'g45Sub';
    var HELP = 'helpScreen';

    function $(id) { return document.getElementById(id); }

    function css() {
      if ($('g45Style')) return;
      var s = document.createElement('style');
      s.id = 'g45Style';
      s.textContent = [
        /* كارت gate26 القديم بيتخبى (الأرقام القديمة) من غير ما يتمسح */
        '#' + HELP + '>.card:not(#' + CARD + '):not(#' + SUBCARD + '){display:none!important}',
        '#' + HELP + '{width:100%;max-width:480px;padding-bottom:96px}',
        '#' + CARD + '{margin-top:2px}',
        '#' + CARD + ' h3{margin:0 0 12px!important;font-size:1.05rem!important;line-height:1.8;text-align:center}',
        '#' + CARD + ' .g45row{display:flex;align-items:center;justify-content:space-between;gap:8px;',
        'flex-wrap:wrap;padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(255,255,255,.07);',
        'border:1px solid rgba(196,181,253,.22)}',
        '#' + CARD + ' .g45txt{flex:1 1 auto;min-width:0}',
        '#' + CARD + ' .g45lab{font-size:.78rem;color:#c4b5fd;margin-bottom:2px}',
        '#' + CARD + ' .g45val{font-weight:800;font-size:1.02rem;direction:ltr;text-align:left;',
        'unicode-bidi:plaintext;letter-spacing:.3px;overflow-wrap:anywhere;word-break:break-word}',
        '#' + CARD + ' .g45btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;',
        'flex:0 0 auto;width:auto!important;min-width:86px;padding:11px 12px;border:0;border-radius:14px;font-family:inherit;font-weight:800;',
        'font-size:.92rem;text-decoration:none;color:#fff;background:linear-gradient(135deg,#8b5cf6,#6d28d9);',
        'box-shadow:0 6px 18px rgba(109,40,217,.45);cursor:pointer;margin:0}',
        '#' + CARD + ' .g45btn.tg{background:linear-gradient(135deg,#38bdf8,#0284c7);box-shadow:0 6px 18px rgba(2,132,199,.45)}',
        '#' + CARD + ' .g45btn.cash{background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;box-shadow:0 6px 18px rgba(245,158,11,.4)}',
        '#' + CARD + ' .g45line{margin:0 0 10px;font-size:.95rem;line-height:1.9;color:#f5f3ff}',
        '#' + CARD + ' .g45warn{background:rgba(244,63,94,.14);border:1px solid rgba(244,63,94,.55);',
        'border-radius:14px;padding:11px 13px;margin:0 0 12px;font-size:.92rem;font-weight:800;',
        'line-height:1.9;color:#fecdd3}',
        '#' + CARD + ' .g45foot{margin:0;padding-top:10px;border-top:1px solid rgba(196,181,253,.22);',
        'font-size:.82rem;line-height:1.8;text-align:center;color:#c4b5fd}',
        'html.xl ' + '#' + CARD + ' .g45row{background:#fff!important;border-color:#ddd6fe!important}',
        'html.xl ' + '#' + CARD + ' .g45lab{color:#5b21b6!important}',
        'html.xl ' + '#' + CARD + ' .g45val{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45line{color:#1e1b4b!important}',
        'html.xl ' + '#' + CARD + ' .g45warn{background:#fff1f2!important;border-color:#fda4af!important;color:#9f1239!important}',
        'html.xl ' + '#' + CARD + ' .g45foot{color:#5b21b6!important;border-color:#ddd6fe!important}',
        '#' + SUBCARD + '{margin-top:2px;margin-bottom:12px}',
        '#' + SUBCARD + ' .g45subhead{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 0 10px}',
        '#' + SUBCARD + ' .g45ico{width:26px;height:26px;border-radius:9px;display:inline-flex;align-items:center;',
        'justify-content:center;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e1b4b;font-size:.95rem;',
        'font-weight:900;line-height:1;box-shadow:0 4px 12px rgba(245,158,11,.35)}',
        '#' + SUBCARD + ' .g45subhead h3{margin:0!important;font-size:1.05rem!important;text-align:center}',
        '#' + SUBCARD + ' .g45price{text-align:center;margin:0 0 12px;line-height:1.15;color:#fde68a}',
        '#' + SUBCARD + ' .g45amt{font-size:2.1rem;font-weight:900;letter-spacing:.5px;direction:ltr;unicode-bidi:isolate}',
        '#' + SUBCARD + ' .g45cur{font-size:1rem;font-weight:800;margin:0 7px;opacity:.9}',
        '#' + SUBCARD + ' .g45chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 14px}',
        '#' + SUBCARD + ' .g45chip{display:inline-block;padding:6px 13px;border-radius:999px;font-size:.85rem;',
        'font-weight:800;color:#fde68a;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45)}',
        '#' + SUBCARD + ' .g45steps{margin:0 0 14px;padding:0 18px 0 0;list-style:none;counter-reset:g45s}',
        '#' + SUBCARD + ' .g45steps li{counter-increment:g45s;position:relative;padding:0 34px 10px 0;font-size:.95rem;line-height:1.8}',
        '#' + SUBCARD + ' .g45steps li:before{content:counter(g45s);position:absolute;right:0;top:2px;width:24px;height:24px;',
        'border-radius:50%;background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#fff;font-size:.8rem;font-weight:800;',
        'display:flex;align-items:center;justify-content:center}',
        '#' + SUBCARD + ' .g45pay{display:block;width:100%!important;margin:0;padding:14px;border:0;border-radius:14px;',
        'font-family:inherit;font-weight:800;font-size:1rem;color:#1e1b4b;cursor:pointer;',
        'background:linear-gradient(135deg,#fbbf24,#f59e0b);box-shadow:0 6px 18px rgba(245,158,11,.4)}',
        'html.xl ' + '#' + SUBCARD + ' .g45price{color:#92400e!important}',
        'html.xl ' + '#' + SUBCARD + ' .g45chip{background:#fffbeb!important;border-color:#fcd34d!important;color:#92400e!important}',
        '@media (max-width:400px){',
        '#' + CARD + ' .g45val{font-size:.9rem}',
        '#' + CARD + ' .g45btn{min-width:78px;padding:10px 10px;font-size:.86rem}',
        '#' + CARD + ' .g45row{padding:10px 12px;gap:6px}',
        '}'
      ].join('');
      document.head.appendChild(s);
    }

    function el(tag, cls, text) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    }

    function row(label, value, btnText, btnCls, href) {
      var r = el('div', 'g45row');
      var left = el('div', 'g45txt');
      left.appendChild(el('div', 'g45lab', label));
      left.appendChild(el('div', 'g45val', value));
      r.appendChild(left);
      if (href) {
        var a = el('a', 'g45btn ' + (btnCls || ''), btnText);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        r.appendChild(a);
      } else {
        var b = el('button', 'g45btn ' + (btnCls || ''), btnText);
        b.type = 'button';
        r.appendChild(b);
        r.__copyBtn = b;
      }
      return r;
    }

    function copyText(txt, btn) {
      var done = function () {
        if (!btn) return;
        var old = btn.textContent;
        btn.textContent = 'اتنسخ ✅';
        setTimeout(function () { btn.textContent = old; }, 1800);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done, function () { fallback(); });
          return;
        }
      } catch (e) {}
      fallback();
      function fallback() {
        try {
          var t = document.createElement('textarea');
          t.value = txt;
          t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;top:-1000px;opacity:0';
          document.body.appendChild(t);
          t.select();
          document.execCommand('copy');
          document.body.removeChild(t);
          done();
        } catch (e) {
          if (btn) { btn.textContent = txt; }
        }
      }
    }

    function build() {
      var hs = $(HELP);
      if (!hs) return false;
      if ($(CARD)) return true;

      var card = el('div', 'card');
      card.id = CARD;

      var h = el('h3', 'sec', TITLE);
      card.appendChild(h);

      var rWa = row('واتس', WA_NUM, 'واتساب', '', WA_URL);
      card.appendChild(rWa);

      var rTg = row('تليجرام', TG_USER, 'تليجرام', 'tg', TG_URL);
      card.appendChild(rTg);

      var rCash = row('محفظة الكاش', CASH, 'نسخ', 'cash', null);
      card.appendChild(rCash);
      if (rCash.__copyBtn) {
        rCash.__copyBtn.addEventListener('click', function () { copyText(CASH, rCash.__copyBtn); });
      }

      card.appendChild(el('p', 'g45line', LINE1));
      card.appendChild(el('div', 'g45warn', WARN));
      card.appendChild(el('p', 'g45foot', FOOT));

      hs.appendChild(card);
      buildSub(hs);
      return true;
    }

    /* ===== بلوك الاشتراك: السعر والمدة والأرقام من lock_config وقت العرض ===== */
    var subBuilt = false, subTries = 0;

    function fillSub(cfg) {
      if (!cfg) return;
      var amt = $('g45Amt'), cur = $('g45Cur'), chips = $('g45Chips');
      var hasPrice = !!cfg.price_egp;
      if (amt) { amt.textContent = hasPrice ? String(cfg.price_egp) : ''; amt.style.display = hasPrice ? '' : 'none'; }
      if (cur) cur.style.display = hasPrice ? '' : 'none';
      if (chips) {
        chips.textContent = '';
        if (cfg.days) chips.appendChild(el('span', 'g45chip', cfg.days + ' يوم'));
        chips.appendChild(el('span', 'g45chip', 'كل المواد والأسئلة'));
      }
    }

    function loadSub() {
      if (subBuilt || subTries >= 5) return;
      var c = null;
      try { if (typeof sb !== 'undefined' && sb && sb.rpc) c = sb; } catch (e) {}
      if (!c) return;
      subTries++;
      try {
        Promise.resolve(c.rpc('lock_config', {})).then(function (r) {
          var cfg = r && r.data;
          if (cfg && (cfg.price_egp || cfg.days)) { subBuilt = true; fillSub(cfg); }
        }, function () {});
      } catch (e) {}
    }

    function openLock() {
      try {
        if (typeof window.__lockOpen === 'function') { window.__lockOpen(); return; }
      } catch (e) {}
      var msg = $('g45SubMsg');
      if (msg) { msg.style.display = ''; msg.textContent = 'افتح التطبيق من نفس الجهاز وجرّب تاني.'; }
    }

    function buildSub(hs) {
      if ($(SUBCARD)) return;
      var card = el('div', 'card');
      card.id = SUBCARD;

      var head = el('div', 'g45subhead');
      head.appendChild(el('span', 'g45ico', '\u2605'));
      head.appendChild(el('h3', 'sec', 'الاشتراك'));
      card.appendChild(head);

      var price = el('div', 'g45price');
      var amt = el('span', 'g45amt', '');
      amt.id = 'g45Amt';
      var cur = el('span', 'g45cur', 'جنيه');
      cur.id = 'g45Cur';
      amt.style.display = 'none';
      cur.style.display = 'none';
      price.appendChild(amt);
      price.appendChild(cur);
      card.appendChild(price);

      var chips = el('div', 'g45chips');
      chips.id = 'g45Chips';
      card.appendChild(chips);

      var ol = el('ol', 'g45steps');
      ol.appendChild(el('li', null, 'حوّل على محفظة الكاش (الرقم تحت)'));
      ol.appendChild(el('li', null, 'ابعت سكرين التحويل على واتس أو تليجرام'));
      ol.appendChild(el('li', null, 'تستلم كود التفعيل'));
      card.appendChild(ol);

      var btn = el('button', 'g45pay', 'فعّل رمزك');
      btn.type = 'button';
      btn.id = 'g45Pay';
      btn.addEventListener('click', openLock);
      card.appendChild(btn);

      var msg = el('div', 'g45line');
      msg.id = 'g45SubMsg';
      msg.style.display = 'none';
      msg.style.marginTop = '8px';
      msg.style.textAlign = 'center';
      card.appendChild(msg);

      var contact = $(CARD);
      if (contact && contact.parentNode === hs) hs.insertBefore(card, contact);
      else hs.appendChild(card);
      loadSub();
    }

    function tick() {
      try { css(); build(); loadSub(); } catch (e) {}
    }

    tick();
    setInterval(tick, 1200);
  } catch (e) {}
})();
