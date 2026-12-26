/* gate64-load.js — نفس الشاشات بالظبط، طلبات أقل للداتابيز في كل فتحة.
   ليه: في الذروة (١٢٧ طلب في ٦ ثواني) الـconnection pool (١٠ اتصالات) امتلأ، فحصلت أخطاء
   PGRST003 وstatement timeout وطلبات 500/504. أغلب الطلبات دي بتتكرر في كل فتحة تطبيق
   وبتسأل عن نفس الحاجة (نفس المحتوى، نفس اللوحة، نفس الحالة) — مش محتاجين نسألها كل مرة.
   إيه اللي بيعمله (من غير أي تغيير في الشكل أو في سلوك القفل/الاشتراك):
   ١) دمج الطلبات المتزامنة: نفس الطلب شغال؟ ما نبعتهوش تاني، نستنى نفس الرد.
   ٢) كاش قصير للبيانات اللي مش بتتغير كل ثانية — في الذاكرة وفي localStorage،
      فأي فتحة تانية خلال المدة بتلاقي الداتا جاهزة فورًا من غير طلب:
        محتوى الأسئلة والملازم ٥ دقايق · لوحة الشرف/ترتيب الأسئلة/الأعضاء/دقايق المعسكر ٥ دقايق
        إعدادات القفل ١٠ دقايق · حالة الحساب ٥ دقايق
        الشات ٢٠ ثانية · الإعلانات/إشعار التحديث/لوحة الأدمن/التعليقات دقيقتين · المعسكر ٦٠ ثانية
   ٣) حدود أصغر للقراءات الكبيرة اللي مش محتاجة (chat_reactions ٣٠٠٠ → ٨٠٠ ...).
   ٤) أي عملية كتابة (إرسال رسالة، إجابة، تفعيل كود، تسجيل، ربط جهاز، تعديل أدمن) بتفضّي
      اللي اتأثر بيها فورًا، فأول قراءة بعدها بتيجى من الداتابيز زي الأول.
   ٥) حالة الاشتراك (lock_status) مالهاش كاش خالص: كل مرة بتتسأل الداتابيز، فالقرار
      اللي بيفتح/يقفل المحتوى دايمًا طازة. الطلب ده رخيص (قراءة صغيرة).
   ٦) المحتوى المدفوع (الأسئلة والملازم): مفتاح الكاش مربوط بحالة القفل، يعني رد اتكاش
      وقت الحساب مقفول مش بيتقدّم لحساب مشترك أبدًا، والعكس. ولما الحالة تتحول لمشترك
      بنمسح أي محتوى متكاش من الحالة المقفولة، والمحتوى بتيجى جديد من الداتابيز.
   ملف جديد مستقل، مفيش تعديل على أي ملف قديم.
   الرجوع: امسح سطر <script src="gate64-load.js?v=2"></script> من index.html. مفيش أي أثر تاني. */
(function () {
  'use strict';
  try {
    if (window.__gate64) return;
    window.__gate64 = 1;

    var HOST = 'efqvrnbetfctayswjgvq.supabase.co';
    var PFX = 'ttt_g64_';
    var MIN = 60 * 1000;

    /* نداءات قراءة بس: مدة الكاش */
    var RPC_TTL = {
      lock_config: 10 * MIN,          /* السعر والمدة وأرقام التواصل */
      /* content_quiz_v1 و content_files_v1 اتشالوا من الكاش (٢٥ ديسمبر):
         الفهرس وقايمة الملازم بيتجيبوا من السيرفر كل مرة — عشان أي جديد يظهر فورًا. */
      free_catalog_v1: 5 * MIN,       /* كتالوج المجاني */
      free_samples_v1: 10 * MIN,      /* نماذج المجاني */
      acct_check_username: 5 * MIN,   /* هل اليوزر متاح */
      acct_status: 5 * MIN            /* نبضة الحساب (كانت كل فتحة) */
      /* lock_status مش هنا عن قصد: مالهاش كاش خالص (شوف lockFetch تحت) */
    };

    /* جداول بتتقرأ بس (GET) */
    var TABLE_TTL = {
      honor_board: 5 * MIN,
      quiz_board: 5 * MIN,
      members: 5 * MIN,
      member_minutes: 5 * MIN,
      quiz_subjects: 10 * MIN,
      quiz_answers: 60 * 1000,        /* إجابات الطالب: أي إجابة جديدة بتفضّي الكاش */
      announcements: 2 * MIN,
      app_notice: 2 * MIN,
      app_board: 2 * MIN,
      app_feedback: 2 * MIN,
      camps: 60 * 1000,
      chat_messages: 20 * 1000,
      chat_reactions: 20 * 1000
    };

    /* أقصى limit مقبول للجداول اللي بتتقرأ كاملة (كلها أقل من ده بكتير دلوقتي) */
    var CLAMP = {
      chat_reactions: 800,   /* ١٠٨ صف حالياً — كان ٣٠٠٠ */
      honor_board: 800,      /* ١٢٣ */
      quiz_board: 800,       /* ١٠٢ */
      members: 800,          /* ٩٦ */
      member_minutes: 800    /* ٩٦ */
    };

    var MAX_ENTRY = 300 * 1024;      /* الطلب الأكبر من كده يفضل في الذاكرة بس */
    var MAX_TOTAL = 2500 * 1024;
    var MAX_ENTRIES = 40;

    /* ---------- القفل ---------- */
    var LOCK_RPC = 'lock_status';    /* حالة الاشتراك: بدون كاش */
    var PAID = { content_quiz_v1: 1, content_files_v1: 1 };   /* المحتوى المدفوع: مفتاحه مربوط بحالة القفل */
    var lockClass = 'unk';           /* sub = مشترك · free = مقفول · unk = لسه ما عرفناش في الفتحة دي */

    var mem = {};        /* key -> {t: ms, s: status, b: text} */
    var inflight = {};   /* key -> promise */

    /* ---------- تخزين ---------- */
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
    function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

    function g64Keys() {
      var out = [];
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PFX) === 0) out.push(k);
        }
      } catch (e) {}
      return out;
    }

    function readPersisted(key) {
      var raw = lsGet(PFX + key);
      if (!raw) return null;
      try {
        var o = JSON.parse(raw);
        if (!o || typeof o.t !== 'number' || typeof o.b !== 'string') return null;
        return { t: o.t, s: o.s || 200, b: o.b, p: o.p || 0 };
      } catch (e) { return null; }
    }

    function persist(key, ent) {
      if (ent.b.length > MAX_ENTRY) return;
      var payload = JSON.stringify({ t: ent.t, s: ent.s, b: ent.b, p: ent.p || 0 });
      if (!lsSet(PFX + key, payload)) {
        /* المساحة اتملت؟ نفضّي كاشنا واحنا نحاول تاني مرة واحدة */
        clearAll();
        lsSet(PFX + key, payload);
        return;
      }
      /* تقليم: الأقدم بيتشال */
      var keys = g64Keys(), total = 0, list = [];
      for (var i = 0; i < keys.length; i++) {
        var raw = lsGet(keys[i]) || '';
        var t = 0;
        try { t = JSON.parse(raw).t || 0; } catch (e) { t = 0; }
        list.push({ k: keys[i], t: t, n: raw.length });
      }
      list.sort(function (a, b) { return b.t - a.t; });
      for (var j = 0; j < list.length; j++) {
        if (j >= MAX_ENTRIES || (total + list[j].n) > MAX_TOTAL) { lsDel(list[j].k); continue; }
        total += list[j].n;
      }
    }

    function clearAll() {
      mem = {};
      var keys = g64Keys();
      for (var i = 0; i < keys.length; i++) lsDel(keys[i]);
    }

    function fresh(ent, ttl) { return !!ent && (Date.now() - ent.t) < ttl; }

    function mkResp(text, status) {
      status = status || 200;
      try {
        if (typeof Response === 'function') {
          return new Response(text, { status: status, headers: { 'content-type': 'application/json' } });
        }
      } catch (e) {}
      return {
        ok: status < 400,
        status: status,
        statusText: 'OK',
        headers: { get: function () { return null; }, forEach: function () {}, entries: function () { return []; } },
        text: function () { return Promise.resolve(text); },
        json: function () { try { return Promise.resolve(JSON.parse(text)); } catch (e) { return Promise.reject(e); } },
        clone: function () { return mkResp(text, status); }
      };
    }

    /* ---------- تحليل الطلب ---------- */
    function parse(input, init) {
      var url = '', method = 'GET', body = '';
      try {
        if (typeof input === 'string') url = input;
        else if (input && input.url) { url = input.url; method = (input.method || 'GET').toUpperCase(); }
        if (init && init.method) method = String(init.method).toUpperCase();
        if (init && typeof init.body === 'string') body = init.body;
      } catch (e) { return null; }
      if (!url || url.indexOf(HOST) < 0 || url.indexOf('/rest/v1/') < 0) return null;
      return { url: url, method: method, body: body };
    }

    function target(url) {
      var m = url.match(/\/rest\/v1\/rpc\/([A-Za-z0-9_]+)/);
      if (m) return { kind: 'rpc', name: m[1] };
      m = url.match(/\/rest\/v1\/([A-Za-z0-9_]+)/);
      if (m) return { kind: 'table', name: m[1] };
      return null;
    }

    function clampLimit(url, t) {
      var cap = t && t.kind === 'table' ? CLAMP[t.name] : 0;
      if (!cap) return url;
      return url.replace(/([?&])limit=(\d+)/g, function (all, sep, n) {
        return Number(n) > cap ? sep + 'limit=' + cap : all;
      });
    }

    function ttlFor(t, method) {
      if (!t) return 0;
      if (t.kind === 'rpc') return method === 'POST' ? (RPC_TTL[t.name] || 0) : 0;
      return (method === 'GET' || method === 'HEAD') ? (TABLE_TTL[t.name] || 0) : 0;
    }

    /* مفتاح الكاش: المحتوى المدفوع بيزيد عليه حالة القفل */
    function cacheKey(method, url, body, t) {
      var k = method + '|' + url + '|' + (body || '');
      if (t && t.kind === 'rpc' && PAID[t.name]) k += '|lk=' + lockClass;
      return k;
    }

    function isPaidKey(k) {
      return !!k && (k.indexOf('content_quiz_v1') > -1 || k.indexOf('content_files_v1') > -1);
    }

    /* مسح المحتوى المدفوع المتكاش اللي مفتاحه فيه الوسم ده (lk=free / lk=unk) */
    function dropPaidWith(tag) {
      var k;
      for (k in mem) {
        if (!mem.hasOwnProperty(k)) continue;
        if (isPaidKey(k) && k.indexOf(tag) > -1) delete mem[k];
      }
      var keys = g64Keys();
      for (var i = 0; i < keys.length; i++) {
        if (isPaidKey(keys[i]) && keys[i].indexOf(tag) > -1) lsDel(keys[i]);
      }
    }

    /* حالة الاشتراك اتغيّرت؟
       → لمشترك: أي محتوى متكاش وقت القفل (lk=free) بيتشال، والمحتوى تيجي جديدة.
       → لمقفول: أي محتوى اتكاش واحنا لسه مش عارفين الحالة (lk=unk) بيتشال احتياطًا،
         عشان مايتقدّمش لحساب بقى مقفول. */
    function noteLock(txt) {
      var d = null;
      try { d = JSON.parse(txt); } catch (e) { return; }
      if (!d || typeof d !== 'object') return;
      var isLocked = (d.locked === true || d.is_locked === true);
      var isOpen = (d.locked === false || d.is_locked === false);
      if (!isLocked && !isOpen) return;           /* شكل مش معروف: منغيّرش الحالة */
      var cls = isOpen ? 'sub' : 'free';
      if (cls === lockClass) return;
      lockClass = cls;
      dropPaidWith(cls === 'sub' ? '|lk=free' : '|lk=unk');
    }

    /* ---------- الهوك على fetch ---------- */
    var orig = window.fetch;
    if (typeof orig !== 'function') return;

    function cloneResp(r) {
      try { return (r && r.clone) ? r.clone() : r; } catch (e) { return r; }
    }

    /* حالة القفل: من غير كاش — الرد بيتقرأ ويتحدّث بيه الوضع، وبيتسلّم للتطبيق زي ما هو */
    function lockFetch(input, init, req) {
      var key = 'LOCK|' + (req.body || '');
      if (inflight[key]) return inflight[key].then(cloneResp);
      var pr = orig.call(window, input, init).then(function (r) {
        delete inflight[key];
        try {
          if (r && r.ok && r.clone) {
            var c = r.clone();
            if (c && c.text) {
              c.text().then(function (txt) { try { noteLock(txt); } catch (e) {} }, function () {});
            }
          }
        } catch (e) {}
        return r;
      }, function (e) { delete inflight[key]; throw e; });
      inflight[key] = pr;
      return pr.then(cloneResp);
    }

    window.fetch = function (input, init) {
      var req = null;
      try { req = parse(input, init); } catch (e) { req = null; }
      if (!req) return orig.apply(window, arguments);

      var t = target(req.url);

      /* ٥) حالة الاشتراك: مفيش كاش خالص */
      if (t && t.kind === 'rpc' && t.name === LOCK_RPC) return lockFetch(input, init, req);

      var ttl = ttlFor(t, req.method);

      if (!ttl) {
        /* كتابة؟ نفضّي اللي اتأثر بيها الأول (قبل ما الطلب يروح) */
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          try { onWrite(t); } catch (e) {}
        }
        return orig.apply(window, arguments);
      }

      var url = clampLimit(req.url, t);
      if (url !== req.url && typeof input === 'string') input = url;
      var key = cacheKey(req.method, url, req.body, t);

      var hit = mem[key];
      if (!hit) {
        var p = readPersisted(key);
        if (p) { mem[key] = p; hit = p; }
      }
      /* شبكة أمان: رد مقفول مايتقدّمش لحساب مشترك مهما كان المفتاح */
      if (hit && t.kind === 'rpc' && PAID[t.name] && hit.p && lockClass === 'sub') hit = null;
      if (fresh(hit, ttl)) return Promise.resolve(mkResp(hit.b, hit.s));

      if (inflight[key]) return inflight[key];

      var pr = orig.call(window, input, init).then(function (r) {
        delete inflight[key];
        try {
          if (r && r.ok && r.clone) {
            var c = r.clone();
            if (c && c.text) {
              c.text().then(function (txt) {
                var ent = { t: Date.now(), s: r.status || 200, b: txt, p: 0 };
                /* تفعيل ناجح: الحالة بقت مشترك على طول، فالمحتوى الجاي بيتكاش تحت lk=sub */
                if (t.kind === 'rpc' && t.name === 'lock_activate') {
                  var a = null;
                  try { a = JSON.parse(txt); } catch (e) { a = null; }
                  if (a && a.r === 'ok' && lockClass !== 'sub') { lockClass = 'sub'; dropPaidWith('|lk=free'); }
                }
                if (t.kind === 'rpc' && PAID[t.name]) {
                  var d = null;
                  try { d = JSON.parse(txt); } catch (e) { d = null; }
                  if (d && d.locked === true) {
                    /* رد مقفول واحنا لسه مش عارفين الحالة: مايتكاشش أصلًا */
                    if (lockClass === 'unk') { try { afterRead(t, txt); } catch (e) {} return; }
                    ent.p = 1;
                  }
                }
                mem[key] = ent;
                /* مفتاح lk=unk معناه إننا لسه ما عرفناش الحالة: يفضل في الذاكرة بس
                   (مايتخزنش على الجهاز) عشان مايتقدّمش لفتحة تانية بحالة اتغيرت */
                if (!(t.kind === 'rpc' && PAID[t.name] && lockClass === 'unk')) persist(key, ent);
                try { afterRead(t, txt); } catch (e) {}
              }, function () {});
            }
          }
        } catch (e) {}
        return r;
      }, function (e) { delete inflight[key]; throw e; });
      inflight[key] = pr;
      return pr;
    };

    /* ---------- الكتابة: اللي اتأثر بس ---------- */
    /* مش كل كتابة معناها إن كل حاجة قديمة: ربط الجهاز وزيارة التطبيق مش بيغيّروا محتوى. */
    var WRITE_DROP = {
      bind_device: ['lock_status'],
      acct_login: ['acct_status', 'acct_check_username'],
      acct_signup: ['acct_status', 'acct_check_username'],
      acct_set: ['acct_status', 'acct_check_username'],
      acct_change_pass: ['acct_status'],
      lock_activate: null,   /* تفعيل الاشتراك: بنفضّي كل حاجة (شوف onWrite) */
      lock_admin_new: ['lock_status', 'lock_config'],
      lock_admin_revoke: ['lock_status', 'lock_config'],
      lock_admin_extend: ['lock_status'],
      lock_admin_reset_devices: ['lock_status'],
      lock_admin_set_config: ['lock_config'],
      pay_set: ['lock_status'],
      rename_member: ['members', 'honor_board', 'quiz_board', 'member_minutes', 'chat_messages'],
      join_camp: ['member_minutes', 'members'],
      leave_camp: ['member_minutes', 'members'],
      save_student_profile: ['members']
    };
    /* كتابات مش محتاجة تفضّي حاجة */
    var WRITE_QUIET = { app_visitors: 1, app_ping: 1, presence_ping: 1, device_note: 1 };
    /* نداءات قراءة مش متكاشة، بس مش كتابة: ما تفضّيش الكاش */
    var READ_ONLY = {
      admin_acct_list: 1, lock_admin_list: 1, free_admin_list: 1, admin_devices_list: 1,
      visitor_stats: 1, tanafus_list: 1, tanafus_my: 1, tanafus_explain: 1,
      /* نداءات قراءة بحتة: كانت بتفضّي الكاش كله كل مرة (٢٦ ديسمبر) */
      quiz_stamp: 1, content_quiz_v1: 1, content_files_v1: 1,
      qa_mine_v1: 1, qa_board_v1: 1, qa_by_qid_v1: 1,
      admin_rescue_info: 1, admin_rescue_log: 1, lock_admin_undo_info: 1
    };
    /* جداول بتعتمد على جداول تانية */
    var TABLE_DEPS = {
      chat_messages: ['chat_reactions'],
      chat_reactions: ['chat_messages'],
      quiz_answers: ['honor_board', 'quiz_board', 'members', 'member_minutes'],
      members: ['honor_board', 'quiz_board', 'member_minutes'],
      member_minutes: ['honor_board'],
      camps: ['camps'],
      announcements: ['announcements'],
      quiz_subjects: ['quiz_subjects']
    };

    function dropKeys(names) {
      var i, k;
      for (k in mem) {
        if (!mem.hasOwnProperty(k)) continue;
        for (i = 0; i < names.length; i++) if (k.indexOf(names[i]) > -1) { delete mem[k]; break; }
      }
      var keys = g64Keys();
      for (i = 0; i < keys.length; i++) {
        for (var j = 0; j < names.length; j++) {
          if (keys[i].indexOf(names[j]) > -1) { lsDel(keys[i]); break; }
        }
      }
    }

    function onWrite(t) {
      if (!t) return;
      if (t.kind === 'rpc') {
        if (RPC_TTL[t.name] || READ_ONLY[t.name]) return;
        if (WRITE_QUIET[t.name]) return;
        if (t.name === 'lock_activate') { clearAll(); return; }   /* التفعيل: كل حاجة تتقرا من جديد */
        if (WRITE_DROP[t.name]) { dropKeys(WRITE_DROP[t.name]); return; }
        clearAll();
        return;
      }
      if (WRITE_QUIET[t.name]) return;
      dropKeys([t.name].concat(TABLE_DEPS[t.name] || []));
    }

    /* ---------- بعد أي قراءة ---------- */
    function afterRead(t, txt) {
      /* المحتوى المدفوع: لو الداتابيز ردت «مقفول» واحنا فاكرين إنه مشترك،
         الحالة اتغيرت — نسجّلها عشان الرد المقفول مايتقدّمش تاني لحساب مشترك. */
      if (t && t.kind === 'rpc' && PAID[t.name]) {
        var d = null;
        try { d = JSON.parse(txt); } catch (e) { d = null; }
        if (d && d.locked === true && lockClass === 'sub') {
          lockClass = 'free';
          dropPaidWith('|lk=free');
        }
      }
    }

    /* كاش قديم من نسخة gate64 الأولى (مفاتيح محتوى من غير lk): مايتخدمش أبدًا */
    (function dropLegacyPaid() {
      var keys = g64Keys();
      for (var i = 0; i < keys.length; i++) {
        if (isPaidKey(keys[i]) && keys[i].indexOf('|lk=') < 0) lsDel(keys[i]);
      }
    })();

    window.__gate64 = {
      clear: clearAll,
      lockClass: function () { return lockClass; },
      stats: function () {
        var o = {};
        for (var k in mem) if (mem.hasOwnProperty(k)) o[k.slice(0, 110)] = { age_ms: Date.now() - mem[k].t, bytes: mem[k].b.length };
        return o;
      }
    };
  } catch (e) {}
})();
