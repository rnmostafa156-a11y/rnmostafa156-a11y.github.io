/* معاينة التصميم الجديد — قراءة فقط من نفس قاعدة البيانات. مفيش أي كتابة ولا تعديل. */
const SB = 'https://efqvrnbetfctayswjgvq.supabase.co';
const KEY = 'sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p';
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };

const $ = (s, r) => (r || document).querySelector(s);
const app = $('#app');
const state = { data: null, sess: null, timer: null, campTimer: null };

async function api(path) {
  const r = await fetch(SB + '/rest/v1/' + path, { headers: H });
  if (!r.ok) throw new Error(path.split('?')[0] + ' ' + r.status);
  return r.json();
}

const NICK = (() => { try { return localStorage.getItem('ttt_nick') || ''; } catch (e) { return ''; } })();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => (n == null ? '0' : String(n));

function ago(iso) {
  const d = new Date(iso), s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'دلوقتي';
  if (s < 3600) return 'قبل ' + Math.floor(s / 60) + ' دقيقة';
  if (s < 86400) return 'قبل ' + Math.floor(s / 3600) + ' ساعة';
  if (s < 172800) return 'امبارح';
  return 'قبل ' + Math.floor(s / 86400) + ' يوم';
}
function fmtSize(b) {
  if (!b) return '';
  return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';
}
function clock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? h + ':' + p(m) + ':' + p(s) : p(m) + ':' + p(s);
}
const LET = i => ('أبجد'[i] || String(i + 1));
const I = {
  chev: '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M14 6l-6 6 6 6"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg>',
  play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5.5l10 6.5-10 6.5z"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cross: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  pdf: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg>',
  doc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5"/></svg>',
  flag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v16"/><path d="M6 5h9l-1.6 3.5L15 12H6"/></svg>',
  medal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14.5" r="5.5"/><path d="M9 3l3 6 3-6"/></svg>',
  sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
  moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>'
};

/* ---------- data ---------- */
async function load() {
  const [idx, subj, members, honor, camps, files, chat] = await Promise.all([
    api('quiz_questions?select=id,subject,lesson&published=eq.true&limit=5000'),
    api('quiz_subjects?select=name,icon&limit=200'),
    api('members?select=nickname,total_minutes,current_streak,best_streak&limit=2000'),
    api('honor_board?select=nickname,points,ok,minutes&order=points.desc&limit=2000'),
    api('camps?select=id,name,starts_at,duration_minutes&order=starts_at.desc&limit=12'),
    api('lecture_files?select=id,title,path,size,created_at&order=created_at.desc&limit=300'),
    api('chat_messages?select=id,nickname,body,created_at,is_admin&order=created_at.desc&limit=40')
  ]);
  const counts = {};
  idx.forEach(q => { counts[q.subject] = (counts[q.subject] || 0) + 1; });
  const icons = {};
  subj.forEach(s => { icons[s.name] = s.icon || '📘'; });
  const subjects = Object.keys(counts).map(n => ({ name: n, icon: icons[n] || '📘', n: counts[n] }))
    .sort((a, b) => b.n - a.n);
  let answers = [];
  if (NICK) { try { answers = await api('quiz_answers?select=qid,correct&nickname=eq.' + encodeURIComponent(NICK) + '&limit=20000'); } catch (e) { answers = []; } }
  const subjOf = {}; idx.forEach(q => { subjOf[q.id] = q.subject; });
  const answeredBy = {}; const seenQ = {};
  answers.forEach(a => {
    if (seenQ[a.qid]) return; seenQ[a.qid] = 1;
    const sn = subjOf[a.qid]; if (sn) answeredBy[sn] = (answeredBy[sn] || 0) + 1;
  });
  const meHonor = honor.find(h => h.nickname === NICK) || null;
  const meMember = members.find(m => m.nickname === NICK) || null;
  const myRank = meHonor ? honor.indexOf(meHonor) + 1 : null;
  state.data = { idx, subjects, members, honor, camps, files, chat, meHonor, meMember, myRank, answeredBy, total: idx.length };
}

/* ---------- shared bits ---------- */
function topBar(title, back) {
  return '<div class="top"><div class="row g10">' +
    (back ? '<a href="' + back + '" class="tap" style="color:var(--ink3)">' + I.back + '</a>' : '') +
    '<div class="h2">' + esc(title) + '</div></div></div>';
}
function statCards(d) {
  const pts = d.meHonor ? d.meHonor.points : 0;
  const rank = d.myRank || '—';
  return '<div class="row g12 mt14">' +
    '<div class="card" style="flex:1;padding:16px"><div class="micro">نقاطك</div>' +
    '<div class="num" style="font-size:24px;font-weight:700;margin-top:4px">' + num(pts) + '</div></div>' +
    '<div class="card" style="flex:1;padding:16px"><div class="micro">مركزك</div>' +
    '<div class="num" style="font-size:24px;font-weight:700;margin-top:4px">' + num(rank) + '</div></div></div>';
}

/* ---------- views ---------- */
function vHome() {
  const d = state.data;
  let last = null;
  try { last = localStorage.getItem('pv_last_subject'); } catch (e) { }
  const by = d.answeredBy || {};
  let sub = null;
  d.subjects.forEach(x => { const a = by[x.name] || 0; if (a && (!sub || a > (by[sub.name] || 0))) sub = x; });
  sub = sub || d.subjects.find(s => s.name === last) || d.subjects[0];
  const done = sub ? (by[sub.name] || 0) : 0;
  const pct = sub ? Math.round(done / sub.n * 100) : 0;
  const hello = new Date().getHours() < 12 ? 'صباح الخير' : (new Date().getHours() < 17 ? 'مساء الخير' : 'مساء الخير');
  const streak = d.meMember ? d.meMember.current_streak : 0;
  const html = '<div class="wrap">' +
    '<div class="top"><div><div class="h1">' + hello + (NICK ? '، ' + esc(NICK) : '') + '</div>' +
    '<div class="sub mt8">' + d.total + ' سؤال في ' + d.subjects.length + ' مواد</div></div>' +
    (streak ? '<div class="chip">' + streak + ' يوم متواصل</div>' : '<div class="chip on">معاينة</div>') + '</div>' +
    (sub ? '<div class="hero mt18"><div class="micro">كمّل من حيث ما وقفت</div>' +
      '<div class="row between mt10"><div class="h2">' + esc(sub.name) + '</div>' +
      '<div class="micro" style="opacity:.75">' + sub.n + ' سؤال</div></div>' +
      (done ? '<div class="prog mt14"><i style="width:' + pct + '%"></i></div>' +
      '<div class="row between mt8" style="font-size:12px;opacity:.75"><span class="num">' + done + ' من ' + sub.n + ' سؤال</span><span>' + pct + '%</span></div>' : '') +
      '<a class="btn hero-btn mt18" href="#/session/' + encodeURIComponent(sub.name) + '">' + I.play + ' ابدأ 10 أسئلة</a></div>' : '') +
    statCards(d) +
    '<div class="h2 mt24" style="font-size:16px">المواد</div>' +
    '<div class="card mt10" style="padding:2px 18px">' +
    d.subjects.map((s, i) => '<a class="srow' + (i ? ' divline' : '') + '" href="#/subject/' + encodeURIComponent(s.name) + '">' +
      '<span class="sico">' + esc((s.name || '?').trim().charAt(0)) + '</span>' +
      '<span style="flex:1"><span class="sname">' + esc(s.name) + '</span><span class="smeta" style="display:block">' + s.n + ' سؤال</span></span>' +
      I.chev + '</a>').join('') +
    '</div>' +
    '<div class="row g12 mt14">' +
    '<a class="card tap" style="flex:1;padding:16px;display:flex;align-items:center;gap:10px" href="#/materials">' +
    '<span class="sico" style="width:36px;height:36px;border-radius:12px">' + I.pdf + '</span>' +
    '<span style="flex:1"><span class="sname" style="font-size:14px">الملازم</span>' +
    '<span class="smeta" style="display:block">' + d.files.length + ' ملف</span></span></a>' +
    '<a class="card tap" style="flex:1;padding:16px;display:flex;align-items:center;gap:10px" href="#/honor">' +
    '<span class="sico" style="width:36px;height:36px;border-radius:12px">' + I.medal + '</span>' +
    '<span style="flex:1"><span class="sname" style="font-size:14px">لوحة الشرف</span>' +
    '<span class="smeta" style="display:block">' + d.honor.length + ' طالب</span></span></a></div>' +
    '<div class="note">دي معاينة للتصميم الجديد. التطبيق الأصلي شغال زي ما هو، والأرقام بتتقرأ من نفس قاعدة البيانات.</div>' +
    '</div>';
  render(html, 'home');
}

function fileGroups() {
  const d = state.data, groups = {};
  d.files.forEach(f => {
    const t = String(f.title || '');
    const i = t.indexOf(' - ');
    const g = i > 0 ? t.slice(0, i).trim() : 'ملفات تانية';
    (groups[g] = groups[g] || []).push(f);
  });
  return groups;
}

function fileRow(f, g) {
  const isLink = String(f.path || '').indexOf('link:') === 0;
  const href = isLink ? f.path.slice(5) : SB + '/storage/v1/object/public/lectures/' + encodeURI(f.path) +
    '?download=' + encodeURIComponent((f.title || 'file') + '.pdf');
  return '<a class="lrow" href="' + esc(href) + '" target="_blank" rel="noopener">' +
    '<span class="row g12" style="flex:1"><span class="sico" style="width:38px;height:38px;border-radius:12px">' +
    (isLink ? I.play : I.pdf) + '</span><span style="min-width:0"><span class="sname" style="font-size:14px">' +
    esc(String(f.title || '').replace(g + ' - ', '')) + '</span>' +
    '<span class="smeta" style="display:block">' + (isLink ? 'شرح فيديو' : fmtSize(f.size)) + '</span></span></span>' +
    '<span class="micro">' + ago(f.created_at) + '</span></a>';
}

function vMaterials() {
  const groups = fileGroups();
  const keys = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
  const cards = keys.map((k, i) =>
    '<a class="srow' + (i ? ' divline' : '') + '" href="#/files/' + encodeURIComponent(k) + '">' +
    '<span class="sico">' + esc(k.trim().charAt(0)) + '</span>' +
    '<span style="flex:1"><span class="sname">' + esc(k) + '</span>' +
    '<span class="smeta" style="display:block">' + groups[k].length + ' ملزمة</span></span>' + I.chev + '</a>').join('');
  render('<div class="wrap">' + topBar('الملازم', '#/home') +
    '<div class="card mt14" style="padding:2px 18px">' +
    (cards || '<div class="sub" style="padding:14px 0">مفيش ملفات</div>') + '</div>' +
    '<div class="note">الملازم متقسمة بالمادة زي الأسئلة: تدوس على المادة تفتح ملازمها. مفيش رفع أو تعديل من المعاينة.</div></div>', '');
}

function vFiles(subject) {
  const groups = fileGroups();
  const list = groups[subject] || [];
  const rows = list.map(f => fileRow(f, subject)).join('');
  render('<div class="wrap">' + topBar(subject, '#/materials') +
    '<div class="card mt14" style="padding:16px"><div class="row between"><div>' +
    '<div class="micro">المادة</div><div class="h3 mt8">' + esc(subject) + '</div></div>' +
    '<div style="text-align:left"><div class="num" style="font-size:22px;font-weight:700">' + list.length + '</div>' +
    '<div class="micro">ملزمة</div></div></div></div>' +
    '<div class="card mt14 divide" style="padding:2px 18px">' +
    (rows || '<div class="sub" style="padding:14px 0">مفيش ملفات</div>') + '</div>' +
    '<div class="note">الملفات بتتفتح من نفس مكانها، مفيش أي رفع أو تعديل من المعاينة.</div></div>', '');
}

function vHonor() {
  const d = state.data;
  const all = d.honor;
  const STEP = 30;
  let shown = Math.min(STEP, all.length);
  const rowHtml = (h, i) =>
    '<div class="rank' + (h.nickname === NICK ? ' me' : '') + '"><span class="no">' + (i + 1) + '</span>' +
    '<span class="nm" dir="auto">' + esc(h.nickname) + '</span><span class="pt num">' + num(h.points) + '</span></div>';
  render('<div class="wrap">' + topBar('لوحة الشرف', '#/home') +
    (d.meHonor ? '<div class="card mt14" style="background:var(--hero);border:0;color:var(--on-hero)">' +
      '<div class="micro">مركزك من ' + all.length + '</div><div class="row between mt10">' +
      '<div class="num" style="font-size:34px;font-weight:700">' + d.myRank + '</div>' +
      '<div style="text-align:left"><div class="num" style="font-size:18px;font-weight:700">' + num(d.meHonor.points) + '</div>' +
      '<div class="micro">نقطة</div></div></div>' +
      '<div class="prog mt14"><i style="width:' + Math.min(100, Math.round(d.meHonor.points / (all[0] ? all[0].points : 1) * 100)) + '%"></i></div>' +
      '</div>' : '') +
    '<div class="row between mt24"><div class="h2" style="font-size:16px">كل الطلبة</div>' +
    '<div class="micro">' + all.length + ' على اللوحة</div></div>' +
    '<div class="card mt10" id="hCard" style="padding:6px 18px">' + all.slice(0, shown).map(rowHtml).join('') + '</div>' +
    (all.length > shown ? '<button class="btn ghost mt14" id="moreBtn">شوف الباقي (' + (all.length - shown) + ')</button>' : '') +
    '<div class="note">الترتيب بالنقاط، والنقاط بتتحسب من الإجابات الصح. اللوحة مفتوحة للطلبة كلهم. المعاينة بتقرأ بس.</div></div>', '');
  const btn = $('#moreBtn');
  if (btn) btn.onclick = () => {
    const card = $('#hCard');
    const from = shown;
    shown = Math.min(shown + STEP, all.length);
    card.insertAdjacentHTML('beforeend', all.slice(from, shown).map((h, k) => rowHtml(h, from + k)).join(''));
    if (shown >= all.length) btn.remove();
    else btn.textContent = 'شوف الباقي (' + (all.length - shown) + ')';
  };
}

function campNow() {
  const d = state.data, now = Date.now();
  let live = null, next = null;
  d.camps.forEach(c => {
    const st = new Date(c.starts_at).getTime(), en = st + (c.duration_minutes || 0) * 60000;
    if (now >= st && now < en) live = { c, st, en };
    else if (now < st && (!next || st < next.st)) next = { c, st, en };
  });
  return { live, next };
}

function vCamp() {
  const d = state.data;
  const st = campNow();
  const demo = state.demoCamp;
  const live = demo ? { c: { name: demo.name }, st: demo.st, en: demo.en } : st.live;
  const next = st.next;
  const cl = state.campLocal || (state.campLocal = { joined: false, started: 0, acc: 0, locked: false });
  const secs = Math.floor(cl.acc + (cl.started ? (Date.now() - cl.started) / 1000 : 0));
  let body;
  if (live) {
    const total = live.en - live.st, left = live.en - Date.now();
    const pct = Math.max(0, Math.min(1, left / total));
    const C = 2 * Math.PI * 52;
    body = '<div class="card mt14 center" style="padding:26px">' +
      '<div class="micro">' + (demo ? 'معسكر تجريبي (مش حقيقي)' : 'شغال دلوقتي') + '</div>' +
      '<div class="h2 mt8">' + esc(live.c.name) + '</div>' +
      '<div style="position:relative;width:132px;height:132px;margin:18px auto 0">' +
      '<svg class="ring" width="132" height="132" viewBox="0 0 132 132">' +
      '<circle cx="66" cy="66" r="52" fill="none" stroke="var(--line)" stroke-width="9"/>' +
      '<circle id="ringA" cx="66" cy="66" r="52" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" ' +
      'stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct)).toFixed(1) + '"/></svg>' +
      '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
      '<div class="num" id="cd" style="font-size:26px;font-weight:700">' + clock(left) + '</div>' +
      '<div class="micro">فاضل</div></div></div>' +
      '<button class="btn mt18" id="joinBtn">' + (cl.joined ? 'أنت داخل ✓ (معاينة)' : (cl.locked ? 'الدخول مقفول' : 'سجّل في المعسكر')) + '</button>' +
      '<div class="row g10 mt10"><button class="btn ghost sm" id="tmrBtn" style="flex:1">' + (cl.started ? 'وقّف العدّاد' : 'ابدأ العدّاد') + '</button>' +
      '<button class="btn ghost sm" id="lockBtn" style="flex:1">' + (cl.locked ? 'افتح الدخول' : 'اقفل الدخول') + '</button></div>' +
      '<div class="num mt14" id="mine" style="font-size:20px;font-weight:700">' + clock(secs * 1000) + '</div>' +
      '<div class="micro">دقايقك في المعسكر</div>' +
      '<div class="note">كل ده في المعاينة بس: مش بيتسجل حضور ولا دقايق في الداتابيز.</div></div>';
  } else if (next) {
    body = '<div class="card mt14 center" style="padding:26px"><div class="micro">المعسكر الجاي</div>' +
      '<div class="h2 mt8">' + esc(next.c.name) + '</div>' +
      '<div class="num mt14" id="cd" style="font-size:26px;font-weight:700">' + clock(next.st - Date.now()) + '</div>' +
      '<div class="micro">ويبدأ</div></div>' +
      '<button class="btn ghost mt14" id="demoBtn">جرّب معسكر تجريبي</button>';
  } else {
    body = '<div class="card mt14"><div class="h3">مفيش معسكر شغال دلوقتي</div>' +
      '<div class="sub mt8">أقرب معسكر هيظهر هنا أول ما يتحجز.</div></div>' +
      '<button class="btn mt14" id="demoBtn">جرّب معسكر تجريبي</button>';
  }
  const mins = d.meMember ? d.meMember.total_minutes : 0;
  render('<div class="wrap"><div class="top"><div class="h1" style="font-size:22px">المعسكر</div>' +
    '<div class="chip">دقايقك ' + num(mins) + '</div></div>' + body +
    '<div class="row g12 mt14"><div class="card" style="flex:1;padding:16px"><div class="micro">أفضل سلسلة</div>' +
    '<div class="num" style="font-size:22px;font-weight:700;margin-top:4px">' + num(d.meMember ? d.meMember.best_streak : 0) + '</div></div>' +
    '<div class="card" style="flex:1;padding:16px"><div class="micro">السلسلة الحالية</div>' +
    '<div class="num" style="font-size:22px;font-weight:700;margin-top:4px">' + num(d.meMember ? d.meMember.current_streak : 0) + '</div></div></div></div>', 'camp');
  const dj = $('#demoBtn');
  if (dj) dj.onclick = () => { state.demoCamp = { name: 'معسكر تجريبي', st: Date.now(), en: Date.now() + 25 * 60000 }; state.campLocal = { joined: false, started: 0, acc: 0, locked: false }; route(); };
  const jb = $('#joinBtn');
  if (jb) jb.onclick = () => { if (cl.locked && !cl.joined) return; cl.joined = !cl.joined; route(); };
  const tb = $('#tmrBtn');
  if (tb) tb.onclick = () => {
    if (cl.started) { cl.acc += (Date.now() - cl.started) / 1000; cl.started = 0; }
    else cl.started = Date.now();
    route();
  };
  const lb = $('#lockBtn');
  if (lb) lb.onclick = () => { cl.locked = !cl.locked; route(); };
  startClock();
}

function startClock() {
  clearInterval(state.campTimer);
  const el = $('#cd');
  if (!el) return;
  const { live, next } = campNow();
  const end = live ? live.en : (next ? next.st : 0);
  state.campTimer = setInterval(() => {
    const e = $('#cd');
    if (!e) { clearInterval(state.campTimer); return; }
    const left = end - Date.now();
    e.textContent = clock(left);
    if (left <= 0) { clearInterval(state.campTimer); route(); }
  }, 1000);
}

function vChat() {
  const d = state.data;
  const local = state.chatLocal || (state.chatLocal = []);
  const bubble = (m, mine) =>
    '<div class="msg' + (m.is_admin ? ' admin' : '') + '"' + (mine ? ' style="align-self:flex-end"' : '') + '>' +
    '<span class="who">' + esc(m.nickname || '؟') + ' · ' + (mine ? 'معاينة، مش مبعوتة' : ago(m.created_at)) + '</span>' +
    '<span class="bub" dir="auto">' + esc(m.body) + '</span></div>';
  const list = d.chat.slice().reverse().map(m => bubble(m, false)).join('') +
    local.map(m => bubble(m, true)).join('');
  render('<div class="wrap">' + topBar('الشات', '#/home') +
    '<div id="chatList" style="display:flex;flex-direction:column">' + (list || '<div class="sub mt14">مفيش رسايل</div>') + '</div>' +
    '<div class="note">معاينة: اللي بتكتبه هنا مش بيتبعت لحد، وبيتمسح أول ما تقفل الصفحة.</div>' +
    '<div class="card mt10" style="padding:10px">' +
    '<div class="row g8"><input id="chatIn" placeholder="اكتب رسالة..." style="flex:1;height:42px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px">' +
    '<button class="chip on" id="chatSend" style="height:42px">إرسال</button></div>' +
    '<div class="row g8 mt8"><button class="chip" id="chatImg">صورة</button><button class="chip" id="chatPdf">PDF</button>' +
    '<span class="micro" id="attached"></span></div></div></div>', '');
  const send = () => {
    const inp = $('#chatIn');
    const v = (inp.value || '').trim();
    if (!v) return;
    state.chatLocal.push({ nickname: 'أنت', body: v, is_admin: false, created_at: new Date().toISOString() });
    route();
  };
  $('#chatSend').onclick = send;
  $('#chatIn').onkeydown = e => { if (e.key === 'Enter') send(); };
  $('#chatImg').onclick = () => {
    state.chatLocal.push({ nickname: 'أنت', body: '[صورة] معاينة، الملف مش اترفع', is_admin: false, created_at: new Date().toISOString() });
    route();
  };
  $('#chatPdf').onclick = () => {
    state.chatLocal.push({ nickname: 'أنت', body: '[PDF] معاينة، الملف مش اترفع', is_admin: false, created_at: new Date().toISOString() });
    route();
  };
}

function pvGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function pvSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

function vMe() {
  const d = state.data;
  const mode = document.documentElement.getAttribute('data-mode');
  const muted = pvGet('pv_mute') === '1';
  const name = pvGet('pv_nick') || NICK;
  const pts = d.meHonor ? d.meHonor.points : 0;
  const rank = d.myRank || '—';
  const mins = d.meMember ? d.meMember.total_minutes : 0;
  const notif = (typeof Notification === 'undefined') ? 'unsupported' : Notification.permission;
  const notifTxt = notif === 'granted' ? 'مفعّلة' : (notif === 'denied' ? 'مقفولة من المتصفح' : (notif === 'unsupported' ? 'المتصفح مش بيدعمها' : 'مقفولة'));
  render('<div class="wrap"><div class="center" style="padding-top:10px">' +
    '<div style="width:64px;height:64px;border-radius:22px;background:var(--hero);color:var(--on-hero);' +
    'display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;margin:0 auto">' +
    esc((name || 'ز').trim().charAt(0)) + '</div>' +
    '<div class="h2 mt14" dir="auto">' + (name ? esc(name) : 'زائر') + '</div>' +
    '<div class="sub mt8">' + (NICK ? 'طالب' : 'مش مسجل في التطبيق الأصلي') + '</div></div>' +
    '<div class="row g12 mt18">' +
    '<div class="card" style="flex:1;padding:13px"><div class="micro">النقاط</div><div class="num" style="font-size:19px;font-weight:700;margin-top:2px">' + num(pts) + '</div></div>' +
    '<div class="card" style="flex:1;padding:13px"><div class="micro">المركز</div><div class="num" style="font-size:19px;font-weight:700;margin-top:2px">' + num(rank) + '</div></div>' +
    '<div class="card" style="flex:1;padding:13px"><div class="micro">دقايق المعسكر</div><div class="num" style="font-size:19px;font-weight:700;margin-top:2px">' + num(mins) + '</div></div></div>' +
    '<div class="h2 mt24" style="font-size:16px">الإعدادات</div>' +
    '<div class="card mt10 divide" style="padding:2px 16px">' +
      '<div class="lrow"><div class="row g12">' + (mode === 'dark' ? I.moon : I.sun) + '<span style="font-size:15px;font-weight:600">المظهر</span></div>' +
        '<div class="pill" style="width:146px"><button data-set-mode="light" class="' + (mode === 'light' ? 'on' : '') + '">فاتح</button>' +
        '<button data-set-mode="dark" class="' + (mode === 'dark' ? 'on' : '') + '">غامق</button></div></div>' +
      '<div class="lrow"><div class="row g12"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg><span style="font-size:15px;font-weight:600">الصوت</span></div>' +
        '<div class="pill" style="width:146px"><button data-set-mute="0" class="' + (muted ? '' : 'on') + '">مفتوح</button>' +
        '<button data-set-mute="1" class="' + (muted ? 'on' : '') + '">مكتوم</button></div></div>' +
      '<div class="lrow" id="nameRow"><div class="row g12"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5S18.3 16.4 19.5 20"/></svg><span style="font-size:15px;font-weight:600">الاسم الظاهر</span></div>' +
        '<div class="row g8"><span class="sub" dir="auto">' + esc(name || '—') + '</span><button class="chip on" id="nameEdit">تغيير</button></div></div>' +
      '<div class="lrow"><div class="row g12"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span style="font-size:15px;font-weight:600">اليوزر وكلمة السر</span></div>' +
        '<div class="row g8"><span class="sub" dir="ltr">' + (pvGet('pv_user') || 'مش متسجل') + '</span><button class="chip on" id="userEdit">تغيير</button></div></div>' +
      '<div class="lrow"><div class="row g12"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 18.5a2 2 0 0 0 4 0"/></svg><span style="font-size:15px;font-weight:600">الإشعارات</span></div>' +
        '<div class="row g8"><span class="sub">' + notifTxt + '</span>' + (notif === 'default' ? '<button class="chip on" id="notifOn">فعّل</button>' : '') + '</div></div>' +
    '</div>' +
    '<div class="card mt14 divide" style="padding:2px 18px">' +
    '<a class="lrow" href="#/honor"><span class="row g12">' + I.medal + '<span class="sname" style="font-size:15px">لوحة الشرف</span></span>' + I.chev + '</a>' +
    '<a class="lrow" href="#/materials"><span class="row g12">' + I.pdf + '<span class="sname" style="font-size:15px">الملازم</span></span>' + I.chev + '</a>' +
    '<a class="lrow" href="#/camp"><span class="row g12">' + I.flag + '<span class="sname" style="font-size:15px">المعسكر</span></span>' + I.chev + '</a></div>' +
    '<div class="note">المظهر والصوت بيتحفظوا على الجهاز. تغيير الاسم والإشعارات هنا للمعاينة بس، مش بيعدّلوا حسابك الحقيقي.</div>' +
    '<a class="lrow mt10" href="#/adminlogin" style="justify-content:center"><span class="micro">دخول الأدمن</span></a></div>', 'me');
  document.querySelectorAll('[data-set-mode]').forEach(b => { b.onclick = () => setMode(b.getAttribute('data-set-mode')); });
  document.querySelectorAll('[data-set-mute]').forEach(b => { b.onclick = () => { pvSet('pv_mute', b.getAttribute('data-set-mute')); route(); }; });
  const ne = $('#nameEdit');
  if (ne) ne.onclick = () => {
    const row = $('#nameRow');
    row.innerHTML = '<div class="row g8" style="flex:1"><input id="nameIn" value="' + esc(name || '') + '" maxlength="24" ' +
      'style="flex:1;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:right">' +
      '<button class="chip on" id="nameSave">حفظ</button></div>';
    const inp = $('#nameIn'); if (inp) inp.focus();
    $('#nameSave').onclick = () => { const v = ($('#nameIn').value || '').trim(); if (v) pvSet('pv_nick', v); route(); };
  };
  const ue = $('#userEdit');
  if (ue) ue.onclick = () => {
    const row = ue.closest('.lrow');
    row.innerHTML = '<div style="flex:1;padding:6px 0"><div class="micro" style="margin-bottom:6px">اليوزر</div>' +
      '<input id="userIn" dir="ltr" maxlength="20" style="width:100%;height:40px;border-radius:12px;border:1px solid var(--line);' +
      'background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:left">' +
      '<div class="micro" style="margin:10px 0 6px">كلمة السر</div>' +
      '<input id="passIn" type="password" dir="ltr" maxlength="40" style="width:100%;height:40px;border-radius:12px;border:1px solid var(--line);' +
      'background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:left">' +
      '<div class="row g8 mt10"><button class="chip on" id="userSave">حفظ</button>' +
      '<span class="micro">بيتحفظ على الجهاز في المعاينة بس، مش في حسابك</span></div></div>';
    const ui = $('#userIn'); if (ui) ui.focus();
    $('#userSave').onclick = () => { const v = ($('#userIn').value || '').trim(); pvSet('pv_user', v); route(); };
  };
  const no = $('#notifOn');
  if (no) no.onclick = async () => {
    try { await Notification.requestPermission(); } catch (e) { }
    route();
  };
}

/* ---------- question session ---------- */
async function vSession(subject, lesson) {
  render('<div class="wrap"><div class="skeleton"><span></span><span></span><span></span></div></div>', '');
  const d = state.data;
  const pool = d.idx.filter(q => q.subject === subject && (!lesson || (q.lesson || 'بدون درس') === lesson));
  if (!pool.length) { render('<div class="wrap"><div class="err">مفيش أسئلة في المادة دي</div></div>', ''); return; }
  const pick = pool.slice().sort(() => Math.random() - 0.5).slice(0, 10);
  const ids = pick.map(q => q.id).join(',');
  const rows = await api('quiz_questions?select=id,subject,lesson,question,options,answer,explanation&id=in.(' + ids + ')');
  const byId = {}; rows.forEach(r => { byId[r.id] = r; });
  const qs = pick.map(p => byId[p.id]).filter(Boolean);
  try { localStorage.setItem('pv_last_subject', subject); } catch (e) { }
  startSess(qs, subject, lesson || '');
}

function startSess(qs, subject, lesson) {
  state.sess = { qs, i: 0, res: new Array(qs.length).fill(null), subject, lesson: lesson || '', t: null };
  drawQuestion();
}

function drawQuestion() {
  const s = state.sess, q = s.qs[s.i];
  if (!q) return drawResult();
  const chosen = s.res[s.i];
  const answered = chosen != null;
  const right = q.answer;
  const opts = (q.options || []).map((o, i) => {
    let cls = 'opt', mark = LET(i), icon = '';
    if (answered) {
      if (i === right) { cls = 'opt ok'; icon = I.check; mark = ''; }
      else if (i === chosen) { cls = 'opt bad'; icon = I.cross; mark = ''; }
      else cls = 'opt dim';
    }
    return '<button class="' + cls + '" data-i="' + i + '"' + (answered ? ' disabled' : '') + '>' +
      '<span class="ltr">' + (mark || icon) + '</span><span class="txt">' + esc(o) + '</span>' +
      '</button>';
  }).join('');
  const fb = answered ?
    '<div class="fb' + (chosen === right ? '' : ' bad') + '"><b>' + (chosen === right ? 'صح، +2 نقطة' : 'غلط') + '</b>' +
    '<span>' + esc(q.explanation || ('الإجابة الصح: ' + LET(right))) + '</span></div>' : '';
  const pct = Math.round((s.i / s.qs.length) * 100);
  render('<div class="wrap">' +
    '<div class="row between" style="padding-top:10px">' +
    '<a href="#/home" style="color:var(--ink3)">' + I.cross + '</a>' +
    '<span class="num" dir="ltr" style="font-size:13px;font-weight:600;color:var(--ink3)">' + (s.i + 1) + ' / ' + s.qs.length + '</span></div>' +
    '<div class="prog mt10"><i style="width:' + pct + '%"></i></div>' +
    '<div class="micro mt18" style="color:var(--accent)">' + esc(q.subject) + (q.lesson ? '، ' + esc(q.lesson) : '') + '</div>' +
    '<div style="font-size:20px;font-weight:600;line-height:1.7;margin-top:8px">' + esc(q.question) + '</div>' +
    '<div id="opts" class="mt14">' + opts + '</div>' + fb +
    '<div class="row between mt18" style="gap:10px">' +
    '<button class="btn ghost sm" id="prev"' + (s.i === 0 ? ' disabled style="opacity:.4"' : '') + '>رجوع</button>' +
    '<span id="hint" style="flex:1;text-align:center">' + (answered ? '<button class="chip on" id="undo">تراجع (3)</button>' : '<span class="micro">دوس على الإجابة وهتتحسب فورًا</span>') + '</span>' +
    '<button class="btn sm" id="next"' + (s.i === s.qs.length - 1 && !answered ? ' disabled style="opacity:.4"' : '') + '>' + (s.i === s.qs.length - 1 ? 'خلاص' : 'التالي') + '</button>' +
    '</div></div>', '');
  document.querySelectorAll('#opts .opt').forEach(btn => {
    btn.onclick = () => answer(parseInt(btn.getAttribute('data-i'), 10));
  });
  const prev = $('#prev');
  if (prev) prev.onclick = () => { clearInterval(s.t); s.t = null; if (s.i > 0) { s.i--; drawQuestion(); } };
  const next = $('#next');
  if (next) next.onclick = () => { clearInterval(s.t); s.t = null; goNext(); };
  const undo = $('#undo');
  if (undo) undo.onclick = () => { clearInterval(s.t); s.t = null; s.res[s.i] = null; drawQuestion(); };
  if (answered && !s.t && s.i < s.qs.length - 1) startAuto();
}

function startAuto() {
  const s = state.sess;
  clearInterval(s.t);
  let n = 3;
  const upd = () => { const e = $('#undo'); if (e) e.textContent = 'تراجع (' + n + ')'; };
  upd();
  s.t = setInterval(() => {
    n--; upd();
    if (n <= 0) { clearInterval(s.t); s.t = null; goNext(); }
  }, 1000);
}

function goNext() {
  const s = state.sess;
  clearInterval(s.t); s.t = null;
  if (s.i >= s.qs.length - 1) return drawResult();
  s.i++; drawQuestion();
}

function answer(i) {
  const s = state.sess;
  if (s.res[s.i] != null) return;
  s.res[s.i] = i;
  drawQuestion();
}

function drawResult() {
  const s = state.sess;
  const total = s.qs.length;
  const score = s.qs.filter((q, i) => s.res[i] != null && s.res[i] === q.answer).length;
  const wrong = s.qs.filter((q, i) => s.res[i] != null && s.res[i] !== q.answer);
  const pct = Math.round(score / total * 100);
  render('<div class="wrap center" style="padding-top:36px">' +
    '<div class="num" style="font-size:56px;font-weight:700;line-height:1">' + score +
    '<span style="font-size:24px;color:var(--ink3);font-weight:600"> / ' + total + '</span></div>' +
    '<div class="chip on" style="margin:14px auto 0">' + pct + '%</div>' +
    '<div class="sub mt14">في المعاينة مفيش حفظ للنقاط، فالأرقام الحقيقية زي ما هي.</div>' +
    (wrong.length ? '<button class="btn mt24" id="improve">حسّن درجتك (' + wrong.length + ' غلط)</button>' : '') +
    '<div style="margin-top:' + (wrong.length ? '10px' : '24px') + '">' +
    '<a class="btn ' + (wrong.length ? 'ghost' : '') + '" href="#/session/' + encodeURIComponent(s.subject) +
    (s.lesson ? '/' + encodeURIComponent(s.lesson) : '') + '">جلسة تانية</a>' +
    '<a class="btn ghost mt10" href="#/home">رجوع للرئيسية</a></div></div>', '');
  const im = $('#improve');
  if (im) im.onclick = () => startSess(wrong.slice(), s.subject, s.lesson);
}

/* ---------- admin (preview only, read-only) ---------- */
function vAdminLogin() {
  render('<div class="wrap">' + topBar('دخول الأدمن', '#/me') +
    '<div class="card mt14">' +
    '<div class="micro">الإيميل</div>' +
    '<input id="admEmail" dir="ltr" autocomplete="off" style="width:100%;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:left;margin-top:6px">' +
    '<div class="micro" style="margin-top:12px">الباسورد</div>' +
    '<input id="admPass" type="password" dir="ltr" autocomplete="off" style="width:100%;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:left;margin-top:6px">' +
    '<button class="btn mt14" id="admGo">دخول</button>' +
    '<div class="note">في التطبيق الحقيقي ده إيميل وباسورد حساب الأدمن على Supabase. في المعاينة مفيش تسجيل دخول حقيقي، الزرار بيفتح شاشات الأدمن للعرض بس.</div>' +
    '</div></div>', 'me');
  $('#admGo').onclick = () => { state.admin = true; location.hash = '#/admin/home'; };
}

function vAdmin(tab) {
  if (!state.admin) return vAdminLogin();
  const d = state.data;
  tab = tab || 'home';
  const T = [['home', 'نظرة'], ['q', 'أسئلة'], ['a', 'حسابات'], ['c', 'معسكرات']];
  const strip = '<div class="pill" style="width:100%;margin-top:12px">' +
    T.map(t => '<button data-adm="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>';
  let body = '';
  if (tab === 'home') {
    const st = campNow();
    const live = st.live, next = st.next;
    body = '<div class="card mt14"><div class="micro">شغال دلوقتي</div>' +
      '<div class="h3 mt8">' + (live ? esc(live.c.name) : 'مفيش معسكر شغال') + '</div>' +
      '<div class="sub mt8">' + (live ? ('فاضل ' + clock(live.en - Date.now()) + ' · قافل الدخول؟ لا') : (next ? ('الجاي: ' + esc(next.c.name)) : 'مفيش معسكر جاي')) + '</div></div>' +
      '<div class="row g12 mt14">' +
      '<div class="card" style="flex:1;padding:14px"><div class="micro">منشور</div><div class="num" style="font-size:22px;font-weight:700;margin-top:4px">' + d.total + '</div></div>' +
      '<div class="card" style="flex:1;padding:14px"><div class="micro">حسابات</div><div class="num" style="font-size:22px;font-weight:700;margin-top:4px">' + d.members.length + '</div></div>' +
      '<div class="card" style="flex:1;padding:14px"><div class="micro">ملازم</div><div class="num" style="font-size:22px;font-weight:700;margin-top:4px">' + d.files.length + '</div></div></div>' +
      '<div class="card mt14"><div class="h3">محتاج منك</div>' +
      '<div class="sub mt8">· ' + d.members.length + ' حساب موجود، راجع الجديد منهم</div>' +
      '<div class="sub">· ' + d.files.length + ' ملزمة مرفوعة</div></div>';
  } else if (tab === 'q') {
    body = '<div class="card mt14"><div class="micro">الصق الأسئلة</div>' +
      '<textarea id="paste" rows="4" style="width:100%;margin-top:8px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:12px;font-family:inherit;font-size:13px;line-height:1.7" placeholder="1) السؤال&#10;أ) ...&#10;ب) ...&#10;الإجابة: ب"></textarea>' +
      '<button class="btn mt10" id="pvBtn">راجع المعاينة</button>' +
      '<div id="pvOut"></div></div>' +
      '<div class="note">النشر الحقيقي مش موجود في المعاينة. في النسخة الجديدة المسار: الصق، شوف المعاينة، وبعدين زرار انشر صريح.</div>';
  } else if (tab === 'a') {
    const rows = d.members.slice(0, 14).map(m =>
      '<div class="lrow"><span class="row g12"><span class="sico" style="width:34px;height:34px;border-radius:11px;font-size:13px">' + esc((m.nickname || '?').trim().charAt(0)) + '</span>' +
      '<span class="sname" style="font-size:14px" dir="auto">' + esc(m.nickname) + '</span></span>' +
      '<span class="chip">' + m.total_minutes + ' د</span></div>').join('');
    body = '<div class="card mt14"><input id="mSearch" placeholder="دوّر على عضو..." style="width:100%;height:42px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:right">' +
      '<div id="mList" class="divide" style="margin-top:6px">' + rows + '</div></div>' +
      '<div class="note">' + d.members.length + ' حساب. العرض للقراءة بس في المعاينة.</div>';
  } else {
    body = '<div class="card mt14"><div class="micro">معسكر جديد</div>' +
      '<input placeholder="اسم المعسكر" style="width:100%;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:right;margin-top:8px">' +
      '<input placeholder="المدة بالدقايق" style="width:100%;height:44px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 12px;font-family:inherit;font-size:14px;text-align:right;margin-top:8px">' +
      '<button class="btn mt14" id="newCamp">أنشئ المعسكر</button></div>' +
      '<div class="note">الإنشاء والقفل والعدّاد مش شغالين في المعاينة.</div>';
  }
  render('<div class="wrap">' + topBar('لوحة الأدمن', '#/me') + strip + body +
    '<div class="note">دي معاينة للشاشات بس. مفيش أي نشر أو تعديل بيحصل.</div></div>', 'me');
  document.querySelectorAll('[data-adm]').forEach(b => { b.onclick = () => { location.hash = '#/admin/' + b.getAttribute('data-adm'); }; });
  const pvBtn = $('#pvBtn');
  if (pvBtn) pvBtn.onclick = () => {
    const t = ($('#paste').value || '').trim();
    const n = t ? t.split(/\n\s*\n/).filter(Boolean).length : 0;
    $('#pvOut').innerHTML = '<div class="card mt14" style="background:var(--soft);border-color:var(--soft)">' +
      '<div class="micro" style="color:var(--accent)">المعاينة</div>' +
      '<div class="h3 mt8">' + (n || 0) + ' سؤال جاهز</div>' +
      '<div class="sub mt8">ده شكل المعاينة قبل النشر: المادة والدرس وعدد الأسئلة، والسؤال الناقص بيتعلم لوحده.</div></div>';
  };
  const ms = $('#mSearch');
  if (ms) ms.oninput = () => {
    const q = ms.value.trim();
    document.querySelectorAll('#mList .lrow').forEach(r => {
      r.style.display = !q || r.textContent.indexOf(q) > -1 ? '' : 'none';
    });
  };
  const nc = $('#newCamp');
  if (nc) nc.onclick = () => { nc.textContent = 'مش شغال في المعاينة'; };
}

/* ---------- router ---------- */
function render(html, tab) {
  clearInterval(state.timer);
  app.innerHTML = html;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('data-tab') === tab));
  window.scrollTo(0, 0);
}

function route() {
  clearInterval(state.campTimer);
  const h = location.hash || '#/home';
  const parts = h.replace(/^#\/?/, '').split('/');
  const view = parts[0];
  const arg = decodeURIComponent(parts[1] || '');
  const arg2 = decodeURIComponent(parts[2] || '');
  try {
    if (view === 'materials') return vMaterials();
    if (view === 'honor') return vHonor();
    if (view === 'camp') return vCamp();
    if (view === 'chat') return vChat();
    if (view === 'me') return vMe();
    if (view === 'session') return vSession(arg, arg2);
    if (view === 'subject') return vSubject(arg);
    if (view === 'files') return vFiles(arg);
    if (view === 'admin') return vAdmin(arg);
    if (view === 'adminlogin') return vAdminLogin();
    return vHome();
  } catch (e) {
    render('<div class="wrap"><div class="err">حصلت مشكلة في العرض: ' + esc(e.message) + '</div></div>', '');
  }
}

function setMode(m) {
  const d = document.documentElement;
  d.setAttribute('data-mode', m);
  d.style.background = m === 'dark' ? '#121118' : '#F8F1E7';
  d.style.colorScheme = m;
  const t = document.querySelector('meta[name=theme-color]');
  if (t) t.setAttribute('content', m === 'dark' ? '#121118' : '#F8F1E7');
  try { localStorage.setItem('pv_mode', m); } catch (e) { }
  route();
}

$('#fab').onclick = () => { location.hash = '#/chat'; };
window.addEventListener('hashchange', route);

(async function boot() {
  try {
    await load();
    route();
  } catch (e) {
    render('<div class="wrap"><div class="err">مش قادر أقرأ البيانات: ' + esc(e.message) +
      '<br>جرّب تحديث الصفحة.</div></div>', '');
  }
})();
