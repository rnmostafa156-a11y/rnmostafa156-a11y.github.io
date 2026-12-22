(function(){
function campEndMs(){ return new Date(camp.starts_at).getTime() + camp.duration_minutes * 60000; }
try {
const _rl = refreshList;
refreshList = async function(){
try {
if(!camp) return;
const { data } = await sb.from('participants').select('id, nickname, joined_at, last_seen')
.eq('camp_id', camp.id).is('left_at', null).order('joined_at');
const list = $('plist');
list.innerHTML = '';
myJoinedAt = null;
(data || []).forEach(p => {
if(p.nickname === nick) myJoinedAt = new Date(p.joined_at).getTime();
const li = document.createElement('li');
const t = new Date(p.joined_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
li.innerHTML = '<span>' + esc(p.nickname) + '</span><span class="in">دخل ' + t + '</span>';
list.appendChild(li);
});
$('pcount').textContent = (data || []).length;
renderAdminParts(data || []);
} catch(e) { return _rl.apply(this, arguments); }
};
} catch(e) {}
try {
const _cs = closeStaleMine;
closeStaleMine = async function(){
try {
const { data: mine } = await sb.from('participants').select('*')
.eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null);
let open = false;
const end = campEndMs();
for(const row of (mine || [])){
if(Date.now() >= end){
const mins = Math.max(0, Math.round((end - Math.max(new Date(row.joined_at).getTime(), new Date(camp.starts_at).getTime())) / 60000));
await sb.from('participants').update({ left_at: new Date(end).toISOString() }).eq('id', row.id);
if(mins >= 1) await addStats(mins);
} else open = true;
}
return open;
} catch(e) { return _cs.apply(this, arguments); }
};
} catch(e) {}
try {
const _lc = leaveCamp;
leaveCamp = async function(){
try {
const { data: mine } = await sb.from('participants').select('*')
.eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null).limit(1);
if(mine && mine.length > 0){
const row = mine[0];
const to = Math.min(Date.now(), campEndMs());
const from = Math.max(new Date(row.joined_at).getTime(), new Date(camp.starts_at).getTime());
const mins = Math.max(1, Math.round((to - from) / 60000));
await sb.from('participants').update({ left_at: new Date(to).toISOString() }).eq('id', row.id);
await addStats(mins);
}
setJoined(false);
releaseScreen();
} catch(e) { return _lc.apply(this, arguments); }
};
} catch(e) {}
try {
const _lm = liveMine;
liveMine = function(){
try {
const el = $('myStreak');
if(!el) return;
const to = camp ? Math.min(Date.now(), campEndMs()) : Date.now();
const cur = myJoinedAt ? Math.max(0, Math.floor((to - myJoinedAt) / 60000)) : 0;
el.textContent = '🔥 ستريك ' + myStreakN + ' يوم · مجموعك ' + (myBase + cur) + ' دقيقة' + (myJoinedAt ? ' (الجلسة دلوقتي ' + cur + ' د)' : '');
} catch(e) { return _lm.apply(this, arguments); }
};
} catch(e) {}
try {
const _rb = refreshBoard;
refreshBoard = async function(){
try {
const [a, b] = await Promise.all([
sb.from('member_minutes').select('nickname, minutes').limit(2000),
sb.from('members').select('nickname, current_streak').limit(2000)
]);
if(a.error || !a.data) return _rb.apply(this, arguments);
const st = {}; (b.data || []).forEach(m => { st[m.nickname] = m.current_streak; });
const rows = a.data.slice().sort((x, y) => y.minutes - x.minutes).slice(0, 20);
const bx = $('board'); bx.innerHTML = '';
rows.forEach((m, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(m.nickname) + '</span>' +
'<span>' + m.minutes + ' دقيقة · 🔥' + (st[m.nickname] || 0) + '</span>';
bx.appendChild(d);
});
} catch(e) { return _rb.apply(this, arguments); }
};
} catch(e) {}
try {
const _lh = loadHonor;
loadHonor = async function(){
try {
const [r1, r2] = await Promise.all([
sb.from('quiz_answers').select('nickname, correct').limit(20000),
sb.from('member_minutes').select('nickname, minutes').limit(2000)
]);
if(r2.error || !r2.data) return _lh.apply(this, arguments);
const pts = {};
const get = k => pts[k] || (pts[k] = { ok: 0, min: 0 });
(r1.data || []).forEach(a => { if(a.correct) get(a.nickname).ok++; });
r2.data.forEach(m => { get(m.nickname).min = m.minutes || 0; });
const rows = Object.keys(pts).map(k => ({ n: k, ok: pts[k].ok, min: pts[k].min, p: pts[k].ok * 2 + Math.floor(pts[k].min / 10) }))
.filter(r => r.p > 0).sort((a, b) => b.p - a.p || b.ok - a.ok).slice(0, 50);
const box = $('honorList');
box.innerHTML = '';
if(!rows.length){ box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
rows.forEach((r, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
const l = document.createElement('span'); l.className = i < 3 ? 'gold' : '';
l.textContent = medal + r.n + (r.n === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold';
v.textContent = r.p + ' نقطة';
v.title = r.ok + ' إجابة صح · ' + r.min + ' دقيقة';
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { return _lh.apply(this, arguments); }
};
} catch(e) {}
try {
setInterval(() => {
try {
if(!$('honorScreen').classList.contains('hidden')) loadHonor();
if(camp && !$('campScreen').classList.contains('hidden')){ refreshBoard(); refreshList(); }
} catch(e) {}
}, 60000);
} catch(e) {}
})();
(function(){
try { heartbeat = async function(){}; } catch(e) {}
try {
const prevList = refreshList;
let lastRun = 0, timer = null;
let seq = 0;
async function doList(){
lastRun = Date.now();
const my = ++seq;
try {
if(!camp) return;
const adm = (typeof isAdmin !== 'undefined') && isAdmin;
let q = sb.from('participants').select('id, nickname, joined_at', { count: 'exact' })
.eq('camp_id', camp.id).is('left_at', null).order('joined_at', { ascending: adm });
if(!adm) q = q.limit(50);
const r = await q;
if(my !== seq) return;
if(r.error) return prevList.apply(this, arguments);
const rows = r.data || [];
const total = adm ? rows.length : (typeof r.count === 'number' ? r.count : rows.length);
const list = $('plist');
list.innerHTML = '';
rows.forEach(p => {
if(p.nickname === nick) myJoinedAt = new Date(p.joined_at).getTime();
const li = document.createElement('li');
const t = new Date(p.joined_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
li.innerHTML = '<span>' + esc(p.nickname) + '</span><span class="in">دخل ' + t + '</span>';
list.appendChild(li);
});
if(total > rows.length){
const li = document.createElement('li');
li.innerHTML = '<span>و ' + (total - rows.length) + ' كمان ✨</span>';
list.appendChild(li);
}
$('pcount').textContent = total;
if(adm) renderAdminParts(rows);
if(!rows.some(p => p.nickname === nick) && typeof joined !== 'undefined' && joined){
const m = await sb.from('participants').select('joined_at').eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null).limit(1);
if(m.data && m.data[0]) myJoinedAt = new Date(m.data[0].joined_at).getTime();
}
} catch(e) { try { return prevList.apply(this, arguments); } catch(e2) {} }
}
refreshList = function(){
const now = Date.now();
if(window.__tttForce || now - lastRun > 45000){ window.__tttForce = false; return doList(); }
if(!timer){ timer = setTimeout(() => { timer = null; doList(); }, Math.max(1000, 45000 - (now - lastRun)) + Math.random() * 15000); }
return Promise.resolve();
};
const _jc = joinCamp;
joinCamp = async function(){ window.__tttForce = true; const r = await _jc.apply(this, arguments); window.__tttForce = true; try { refreshList(); } catch(e) {} return r; };
const _lc = leaveCamp;
leaveCamp = async function(){ window.__tttForce = true; const r = await _lc.apply(this, arguments); window.__tttForce = true; try { refreshList(); } catch(e) {} return r; };
} catch(e) {}
try {
const prevQ = loadQuizBoard;
loadQuizBoard = async function(){
try {
const r = await sb.from('quiz_board').select('nickname, ok, n').order('ok', { ascending: false }).order('n', { ascending: true }).limit(20);
if(r.error || !r.data) return prevQ.apply(this, arguments);
const box = document.getElementById('quizBoard'); if(!box) return;
box.innerHTML = '';
r.data.forEach((x, i) => {
const d = document.createElement('div'); d.className = 'row';
const l = document.createElement('span'); l.textContent = (i + 1) + '. ' + x.nickname + (x.nickname === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold'; v.textContent = x.ok + ' / ' + x.n;
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { try { return prevQ.apply(this, arguments); } catch(e2) {} }
};
const prevB = refreshBoard;
refreshBoard = async function(){
try {
const a = await sb.from('member_minutes').select('nickname, minutes').order('minutes', { ascending: false }).limit(20);
if(a.error || !a.data) return prevB.apply(this, arguments);
const names = a.data.map(x => x.nickname);
const b = names.length ? await sb.from('members').select('nickname, current_streak').in('nickname', names) : { data: [] };
const st = {}; ((b && b.data) || []).forEach(m => { st[m.nickname] = m.current_streak; });
const bx = $('board'); bx.innerHTML = '';
a.data.forEach((m, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(m.nickname) + '</span>' +
'<span>' + m.minutes + ' دقيقة · 🔥' + (st[m.nickname] || 0) + '</span>';
bx.appendChild(d);
});
} catch(e) { try { return prevB.apply(this, arguments); } catch(e2) {} }
};
const prevH = loadHonor;
let hLast = 0, hTimer = null;
async function doHonor(){
hLast = Date.now();
try {
const r = await sb.from('honor_board').select('nickname, ok, minutes, points').gt('points', 0).order('points', { ascending: false }).order('ok', { ascending: false }).limit(50);
if(r.error || !r.data) return prevH.apply(this, arguments);
const box = $('honorList'); box.innerHTML = '';
if(!r.data.length){ box.textContent = 'لسه مفيش نقاط.. كن أول واحد 💪'; return; }
r.data.forEach((x, i) => {
const d = document.createElement('div'); d.className = 'row';
const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ';
const l = document.createElement('span'); l.className = i < 3 ? 'gold' : '';
l.textContent = medal + x.nickname + (x.nickname === nick ? ' (أنت)' : '');
const v = document.createElement('span'); v.className = 'gold';
v.textContent = x.points + ' نقطة';
v.title = x.ok + ' إجابة صح · ' + x.minutes + ' دقيقة';
d.appendChild(l); d.appendChild(v); box.appendChild(d);
});
} catch(e) { try { return prevH.apply(this, arguments); } catch(e2) {} }
}
loadHonor = function(){
const now = Date.now();
if(now - hLast > 10000){ return doHonor(); }
if(!hTimer){ hTimer = setTimeout(() => { hTimer = null; doHonor(); }, 10000 - (now - hLast) + Math.random() * 3000); }
return Promise.resolve();
};
} catch(e) {}
try {
setInterval(async () => {
try {
const ch = (sb.getChannels && sb.getChannels()) || [];
if(ch.some(c => c.state === 'joined')) return;
if(!nick || (typeof isAdmin !== 'undefined' && isAdmin)) return;
if(document.hidden) return;
const c = window.__pickCamp ? await window.__pickCamp() : null;
if(c && (!camp || String(c.id) !== String(camp.id) || c.starts_at !== camp.starts_at || c.duration_minutes !== camp.duration_minutes)) showMain();
} catch(e) {}
}, 60000 + Math.floor(Math.random() * 15000));
} catch(e) {}
})();
try {
(function(){
const SEP = '\n\n===\n\n';
let last = null;
const parse = b => String(b || '').split('===').map(x => x.trim()).filter(Boolean);
const brand = document.getElementById('brandTitle');
const box = document.createElement('div');
box.id = 'boardBox';
box.style.cssText = 'display:none;width:100%;max-width:480px;margin:6px auto 10px;background:rgba(30,41,59,.9);border:1px solid #fbbf24;border-radius:14px;padding:10px 12px;font-size:.85rem;line-height:1.7;text-align:right';
const h = document.createElement('div');
h.textContent = '🔔 الإشعارات';
h.style.cssText = 'font-weight:700;color:#fbbf24;margin-bottom:4px';
const t = document.createElement('div');
t.style.cssText = 'max-height:14em;overflow:auto';
box.appendChild(h); box.appendChild(t);
if(brand && brand.parentNode) brand.parentNode.insertBefore(box, brand.nextSibling); else document.body.appendChild(box);
let adminRender = null;
function show(txt){
last = txt;
const items = parse(txt);
t.textContent = '';
items.forEach((x, i) => {
const d = document.createElement('div');
d.style.cssText = 'white-space:pre-wrap;word-break:break-word;background:rgba(15,23,42,.7);border-radius:10px;padding:7px 10px;' + (i ? 'margin-top:6px' : '');
d.textContent = x;
t.appendChild(d);
});
box.style.display = items.length ? '' : 'none';
if(adminRender) adminRender(items);
}
async function load(){
try {
const r = await sb.from('app_board').select('body').eq('id', 1).limit(1);
if(r && !r.error && r.data && r.data[0]) { const b = String(r.data[0].body || ''); if(b !== last) show(b); }
} catch(e) {}
}
load(); setInterval(() => { if(!document.hidden) load(); }, 60000);
document.addEventListener('visibilitychange', () => { if(!document.hidden) load(); });
const as = document.getElementById('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card'; c.id = 'boardCard';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '🔔 صندوق الإشعارات (ثابت للكل)';
const list = document.createElement('div'); list.id = 'boardList'; list.style.marginBottom = '8px';
const ta = document.createElement('textarea'); ta.id = 'boardIn'; ta.rows = 3; ta.maxLength = 400; ta.placeholder = 'اكتب إشعار جديد (كل إشعار بيظهر في كارت لوحده)';
ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.9rem';
const sv = document.createElement('button'); sv.textContent = 'أضف الإشعار'; sv.style.marginTop = '6px';
const st = document.createElement('div'); st.style.cssText = 'font-size:.8rem;margin-top:4px';
async function save(items){
const body = items.join(SEP);
const r = await sb.from('app_board').upsert({ id: 1, body: body, updated_at: new Date().toISOString() });
if(r && r.error) { st.textContent = 'ما اتحفظش: ' + r.error.message; return false; }
show(body); return true;
}
adminRender = function(items){
list.textContent = '';
if(!items.length){ list.textContent = 'مفيش إشعارات دلوقتي'; list.style.opacity = '.7'; return; }
list.style.opacity = '';
items.forEach((x, i) => {
const d = document.createElement('div');
d.style.cssText = 'display:flex;gap:8px;align-items:flex-start;border-top:1px solid rgba(255,255,255,.12);padding:6px 0;text-align:right';
const tx = document.createElement('div'); tx.style.cssText = 'flex:1;white-space:pre-wrap;word-break:break-word;font-size:.85rem'; tx.textContent = x;
const del = document.createElement('button'); del.textContent = 'مسح'; del.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0';
del.onclick = async () => { try { del.disabled = true; const n = parse(last); n.splice(i, 1); st.textContent = '...'; if(await save(n)) st.textContent = 'اتمسح ✅'; } catch(e) { st.textContent = 'ما اتمسحش'; } del.disabled = false; };
d.appendChild(tx); d.appendChild(del); list.appendChild(d);
});
};
sv.onclick = async () => {
try {
const v = ta.value.replace(/===/g, '= = =').trim();
if(!v){ st.textContent = 'اكتب الإشعار الأول'; return; }
const n = parse(last);
if(n.length >= 8){ st.textContent = 'أقصى 8 إشعارات، امسح واحد الأول'; return; }
sv.disabled = true; st.textContent = '...';
n.push(v);
if(await save(n)){ st.textContent = 'اتنشر ✅'; ta.value = ''; }
} catch(e) { st.textContent = 'ما اتحفظش'; }
sv.disabled = false;
};
c.appendChild(hh); c.appendChild(list); c.appendChild(ta); c.appendChild(sv); c.appendChild(st);
as.insertBefore(c, as.firstChild);
adminRender(parse(last));
}
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
function dev(){ try { return localStorage.getItem('ttt_dev') || ''; } catch(e) { return ''; } }
const nav = $$('bottomNav');
if(nav && !$$('navFb')){
const b = document.createElement('button');
b.id = 'navFb'; b.textContent = '💬 رأيك';
b.style.cssText = 'padding:8px 2px;font-size:.74rem;flex:1 1 0;min-width:0;white-space:nowrap;line-height:1.3';
b.onclick = () => window.showFb();
nav.appendChild(b);
}
if(!$$('fbScreen')){
const s = document.createElement('div');
s.id = 'fbScreen'; s.className = 'hidden'; s.style.cssText = 'width:100%;max-width:480px;padding-bottom:90px';
const c = document.createElement('div'); c.className = 'card'; c.style.textAlign = 'center';
const h = document.createElement('h2'); h.style.margin = '6px 0'; h.textContent = '💬 رأيك يهمنا';
const p = document.createElement('div'); p.style.cssText = 'opacity:.8;font-size:.9rem;margin-bottom:8px';
p.textContent = 'اكتب اقتراح أو مشكلة قابلتك في التطبيق (500 حرف بالكتير). رأيك هيظهر لباقي الطلاب باسمك، فخليه محترم 🤍';
const ta = document.createElement('textarea'); ta.id = 'fbIn'; ta.rows = 5; ta.maxLength = 500;
ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.95rem';
const cnt = document.createElement('div'); cnt.style.cssText = 'font-size:.75rem;opacity:.6;text-align:left';
cnt.textContent = '0 / 500';
ta.oninput = () => { cnt.textContent = ta.value.length + ' / 500'; };
const sv = document.createElement('button'); sv.textContent = 'إرسال'; sv.id = 'fbSend';
const st = document.createElement('div'); st.id = 'fbSt'; st.style.cssText = 'margin-top:8px;font-size:.9rem';
sv.onclick = async () => {
try {
const v = ta.value.trim();
if(v.length < 3){ st.textContent = 'اكتب كلمتين على الأقل'; return; }
sv.disabled = true; st.textContent = '...';
const r = await sb.from('app_feedback').insert({ nickname: (typeof nick !== 'undefined' ? nick : '') || '', body: v.slice(0, 500), dev: dev() });
if(r && r.error){
const m = String(r.error.message || '');
st.textContent = m.indexOf('rate_') !== -1 ? 'بعتّ كتير في وقت قصير، جرّب بعد شوية ⏳' : 'ما اتبعتش، جرّب تاني';
} else { st.textContent = 'وصلت وبقت ظاهرة للكل، شكرًا ليك 🤍'; ta.value = ''; cnt.textContent = '0 / 500'; try { window.__fbWallLoad(); } catch(e) {} }
} catch(e) { st.textContent = 'ما اتبعتش، جرّب تاني'; }
sv.disabled = false;
};
c.appendChild(h); c.appendChild(p); c.appendChild(ta); c.appendChild(cnt); c.appendChild(sv); c.appendChild(st);
s.appendChild(c);
const wc = document.createElement('div'); wc.className = 'card'; wc.style.textAlign = 'right';
const wh = document.createElement('h3'); wh.className = 'sec'; wh.textContent = '🗣️ آراء الطلاب';
const wl = document.createElement('div'); wl.id = 'fbWall';
wc.appendChild(wh); wc.appendChild(wl); s.appendChild(wc);
window.__fbWallLoad = async function(){
try {
let r = await sb.from('app_feedback').select('id,nickname,body,created_at,reply').order('created_at', { ascending: false }).limit(50);
if(r && r.error) r = await sb.from('app_feedback').select('id,nickname,body,created_at').order('created_at', { ascending: false }).limit(50);
if(!r || r.error || !r.data){ if(!wl.childNodes.length) wl.textContent = 'مش قادر أحمّل الآراء دلوقتي'; return; }
wl.textContent = '';
if(!r.data.length){ wl.textContent = 'لسه مفيش آراء، كن أول واحد 🤍'; return; }
r.data.forEach(f => {
const d = document.createElement('div');
d.style.cssText = 'border-top:1px solid rgba(255,255,255,.12);padding:8px 0';
const a = document.createElement('div'); a.style.cssText = 'font-size:.75rem;opacity:.7';
let when = ''; try { when = new Date(f.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch(e) {}
a.textContent = (f.nickname || 'طالب') + ' · ' + when;
const t = document.createElement('div'); t.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin-top:2px'; t.textContent = f.body;
d.appendChild(a); d.appendChild(t);
if(f.reply){ const rp = document.createElement('div'); rp.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:6px 0 0;padding:6px 10px;border-right:3px solid #fbbf24;background:rgba(251,191,36,.08);border-radius:6px;font-size:.9rem'; rp.textContent = '↩️ رد الأدمن: ' + f.reply; d.appendChild(rp); }
wl.appendChild(d);
});
} catch(e) {}
};
setInterval(() => { try { if(!document.hidden && !s.classList.contains('hidden')) window.__fbWallLoad(); } catch(e) {} }, 60000);
document.body.insertBefore(s, nav);
}
const _ha = hideAll;
hideAll = function(){
const r = _ha.apply(this, arguments);
try { const s = $$('fbScreen'); if(s) s.classList.add('hidden'); const n = $$('navFb'); if(n) n.classList.remove('on'); } catch(e) {}
return r;
};
window.showFb = function(){
try {
if(typeof nick === 'undefined' || !nick){ showMain(); return; }
hideAll();
$$('fbScreen').classList.remove('hidden');
$$('navFb').classList.add('on');
try { window.__fbWallLoad(); } catch(e) {}
$$('navHome').classList.remove('on');
} catch(e) {}
};
const as = $$('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '💬 آراء الطلاب';
const rf = document.createElement('button'); rf.textContent = 'تحديث';
const list = document.createElement('div'); list.id = 'fbList'; list.style.marginTop = '8px';
async function loadFb(){
try {
list.textContent = '...';
let r = await sb.from('app_feedback').select('id,nickname,body,created_at,reply').order('created_at', { ascending: false }).limit(100);
if(r && r.error) r = await sb.from('app_feedback').select('id,nickname,body,created_at').order('created_at', { ascending: false }).limit(100);
list.textContent = '';
if(!r || r.error){ list.textContent = 'ما قدرتش أجيبها'; return; }
if(!r.data.length){ list.textContent = 'مفيش آراء لسه'; return; }
r.data.forEach(f => {
const d = document.createElement('div');
d.style.cssText = 'border-top:1px solid rgba(255,255,255,.12);padding:8px 0;text-align:right';
const a = document.createElement('div'); a.style.cssText = 'font-size:.75rem;opacity:.7';
let when = ''; try { when = new Date(f.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch(e) {}
a.textContent = (f.nickname || 'بدون اسم') + ' · ' + when;
const t = document.createElement('div'); t.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:3px 0'; t.textContent = f.body;
const x = document.createElement('button'); x.textContent = 'حذف'; x.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0';
x.onclick = async () => { try { const q = await sb.from('app_feedback').delete().eq('id', f.id); if(!q.error) d.remove(); } catch(e) {} };
const rv = document.createElement('div'); rv.style.cssText = 'white-space:pre-wrap;word-break:break-word;margin:4px 0;font-size:.85rem;color:#fbbf24'; rv.textContent = f.reply ? ('↩️ ' + f.reply) : '';
const rb = document.createElement('button'); rb.textContent = f.reply ? 'عدّل الرد' : 'رد'; rb.style.cssText = 'width:auto;padding:4px 12px;font-size:.8rem;margin:0 0 0 6px';
rb.onclick = async () => { try { const v0 = prompt('اكتب الرد (500 حرف بالكتير، سيبه فاضي لمسح الرد):', f.reply || ''); if(v0 === null) return; const v = v0.trim().slice(0, 500); const q = await sb.from('app_feedback').update({ reply: v || null, reply_at: v ? new Date().toISOString() : null }).eq('id', f.id); if(q.error){ alert('الرد ما اتحفظش. اتأكد إنك شغلت خطوة الـSQL الأول.'); return; } f.reply = v; rv.textContent = v ? ('↩️ ' + v) : ''; rb.textContent = v ? 'عدّل الرد' : 'رد'; } catch(e) { alert('الرد ما اتحفظش'); } };
d.appendChild(a); d.appendChild(t); d.appendChild(rv); d.appendChild(rb); d.appendChild(x); list.appendChild(d);
});
} catch(e) {}
}
rf.onclick = loadFb;
c.appendChild(hh); c.appendChild(rf); c.appendChild(list);
as.insertBefore(c, as.firstChild);
try { const _sa = showAdmin; showAdmin = function(){ const r = _sa.apply(this, arguments); loadFb(); return r; }; } catch(e) {}
}
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
const endOf = c => new Date(c.starts_at).getTime() + c.duration_minutes * 60000;
let upcoming = [], todayN = 0;
async function pick(){
const r = await sb.from('camps').select('*').order('starts_at', { ascending: false }).limit(30);
if(!r || r.error || !r.data) return undefined;
const t0 = new Date(); t0.setHours(0, 0, 0, 0); const t1 = t0.getTime() + 86400000;
todayN = r.data.filter(c => { const s = new Date(c.starts_at).getTime(); return s >= t0.getTime() && s < t1; }).length;
upcoming = r.data.filter(c => endOf(c) > Date.now()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
return upcoming[0] || null;
}
window.__pickCamp = pick;
function tm(d){ try { return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); } catch(e) { return ''; } }
function dayLbl(d){
const t = new Date(); t.setHours(0, 0, 0, 0);
const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - t) / 86400000);
if(diff === 0) return ''; if(diff === 1) return 'بكرة '; try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' '; } catch(e) { return ''; }
}
function card(id){
let c = $$(id);
if(!c){ c = document.createElement('div'); c.id = id; c.className = 'card'; c.style.cssText = 'text-align:right;font-size:.9rem'; }
return c;
}
function render(){
try {
const list = upcoming;
['todayCardA', 'todayCardB'].forEach(id => {
const c = card(id);
const host = id === 'todayCardA' ? $$('campScreen') : $$('emptyScreen');
if(!host) return;
if(!c.parentNode){ if(id === 'todayCardA') host.insertBefore(c, $$('motivation')); else host.appendChild(c); }
c.textContent = '';
if(list.length < (id === 'todayCardA' ? 2 : 1)){ c.style.display = 'none'; return; }
c.style.display = '';
const h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#fbbf24;margin-bottom:6px'; h.textContent = todayN >= 1 ? ('🗓️ النهارده فيه ' + (todayN === 1 ? 'معسكر واحد' : todayN === 2 ? 'معسكرين' : todayN + (todayN <= 10 ? ' معسكرات' : ' معسكر'))) : '🗓️ جدول المعسكرات';
c.appendChild(h);
list.slice(0, 8).forEach(x => {
const s = new Date(x.starts_at), live = s <= new Date();
const d = document.createElement('div'); d.style.cssText = 'padding:4px 0;border-top:1px solid rgba(255,255,255,.1)';
d.textContent = (live ? '🟢 ' : '⏳ ') + dayLbl(s) + tm(s) + ' · ' + x.name + ' (' + x.duration_minutes + ' د)' + (live ? ' · شغال دلوقتي' : '');
c.appendChild(d);
});
});
} catch(e) {}
}
boot = async function(){
window.__tttForce = true;
let c;
for(let i = 0; i < 3; i++){ try { const x = await pick(); if(x !== undefined){ c = x; break; } } catch(e) {} await new Promise(r => setTimeout(r, 700 * (i + 1))); }
if(c === undefined){
if(camp && Date.now() < endOf(camp)){ $$('campScreen').classList.remove('hidden'); try { tick(); } catch(e) {} return; }
$$('emptyScreen').classList.remove('hidden');
setTimeout(() => { try { if(!$$('emptyScreen').classList.contains('hidden') && $$('campScreen').classList.contains('hidden')) showMain(); } catch(e) {} }, 8000);
return;
}
if(!c){ render(); $$('emptyScreen').classList.remove('hidden'); try { checkLatestAnnouncement(); } catch(e) {} return; }
camp = c;
campEnd = new Date(endOf(c));
$$('campScreen').classList.remove('hidden');
$$('campName').textContent = camp.name;
try { tick(); } catch(e) {}
try { render(); } catch(e) {}
try { const stillOpen = await closeStaleMine(); setJoined(!!stillOpen); } catch(e) {}
try { heartbeat(); } catch(e) {}
try { await refreshList(); } catch(e) {}
try { await refreshBoard(); } catch(e) {}
try { await refreshStreak(); } catch(e) {}
try { checkLatestAnnouncement(); } catch(e) {}
[4000, 10000].forEach(ms => setTimeout(() => { try { window.__tttForce = true; refreshList(); } catch(e) {} }, ms));
};
async function fixLoad(){
try {
if(!nick) return;
if(!$$('adminScreen').classList.contains('hidden') || !$$('loginScreen').classList.contains('hidden') || !$$('nameScreen').classList.contains('hidden')) return;
if($$('campScreen').classList.contains('hidden') && $$('emptyScreen').classList.contains('hidden')) return;
const c = await pick();
if(c && (!camp || String(c.id) !== String(camp.id))) showMain();
} catch(e) {}
}
[1000, 2500, 4000, 6000, 9000, 13000, 20000, 30000, 45000].forEach(ms => setTimeout(fixLoad, ms));
setInterval(() => {
try {
if(!nick || !camp) return;
if(typeof isAdmin !== 'undefined' && isAdmin) return;
if(!$$('adminScreen').classList.contains('hidden') || !$$('loginScreen').classList.contains('hidden')) return;
if(Date.now() > endOf(camp) + 3000 && !$$('campScreen').classList.contains('hidden')) showMain();
} catch(e) {}
}, 10000);
const as = $$('adminScreen');
if(as){
const c = document.createElement('div'); c.className = 'card';
const hh = document.createElement('h3'); hh.className = 'sec'; hh.textContent = '🗓️ جدولة عدة معسكرات';
const ex = document.createElement('div'); ex.style.cssText = 'font-size:.8rem;opacity:.8;margin:4px 0';
ex.textContent = 'كل سطر معسكر: الساعة (24 ساعة) ثم المدة بالدقايق ثم الاسم. مثال:\n17:30 90 الأول\n19:30 90 التاني';
ex.style.whiteSpace = 'pre-wrap';
const dt = document.createElement('input'); dt.type = 'date'; dt.id = 'multiDate'; dt.style.marginBottom = '6px';
const ta = document.createElement('textarea'); ta.id = 'multiIn'; ta.rows = 6; ta.style.cssText = 'width:100%;padding:8px;border-radius:10px;font-size:.9rem;direction:ltr;text-align:left';
const bt = document.createElement('button'); bt.textContent = 'جدولة الكل'; bt.style.marginTop = '6px';
const st = document.createElement('div'); st.style.cssText = 'font-size:.85rem;margin-top:4px;white-space:pre-wrap';
function two(n){ return (n < 10 ? '0' : '') + n; }
try { const n = new Date(); dt.value = n.getFullYear() + '-' + two(n.getMonth() + 1) + '-' + two(n.getDate()); } catch(e) {}
bt.onclick = async () => {
try {
st.textContent = '';
const ar = '٠١٢٣٤٥٦٧٨٩';
const txt = ta.value.replace(/[٠-٩]/g, d => String(ar.indexOf(d)));
const dp = (dt.value || '').split('-').map(Number);
if(dp.length !== 3 || !dp[0]){ st.textContent = 'اختار اليوم'; return; }
const rows = [], bad = [];
txt.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
const m = l.match(/^(\d{1,2})[:.](\d{2})\s+(\d{1,4})\s+(.+)$/);
if(!m){ bad.push(l); return; }
const h = +m[1], mi = +m[2], du = +m[3], nm = m[4].trim().slice(0, 80);
if(h > 23 || mi > 59 || du < 5 || du > 720){ bad.push(l); return; }
rows.push({ name: nm, duration_minutes: du, starts_at: new Date(dp[0], dp[1] - 1, dp[2], h, mi, 0, 0) });
});
if(bad.length){ st.textContent = 'سطور مش مفهومة (اكتبها: 17:30 90 الاسم):\n' + bad.join('\n'); return; }
if(!rows.length){ st.textContent = 'اكتب معسكر واحد على الأقل'; return; }
if(rows.length > 12){ st.textContent = 'أقصى 12 معسكر مرة واحدة'; return; }
rows.sort((a, b) => a.starts_at - b.starts_at);
const past = rows.filter(r => r.starts_at.getTime() + r.duration_minutes * 60000 < Date.now());
if(past.length){ st.textContent = 'فيه معسكرات وقتها فات بالفعل:\n' + past.map(r => r.name).join('\n'); return; }
let ov = '';
for(let i = 1; i < rows.length; i++) if(rows[i].starts_at < rows[i - 1].starts_at.getTime() + rows[i - 1].duration_minutes * 60000) ov = '\n⚠️ فيه معسكرات متداخلة في الوقت';
const sum = rows.map(r => tm(r.starts_at) + ' · ' + r.name + ' (' + r.duration_minutes + ' د)').join('\n');
if(!confirm('هتتجدول ' + rows.length + ' معسكر:\n' + sum + ov + '\n\nتأكيد؟')) return;
bt.disabled = true;
const r = await sb.from('camps').insert(rows.map(x => ({ name: x.name, duration_minutes: x.duration_minutes, starts_at: x.starts_at.toISOString() })));
if(r && r.error) st.textContent = 'مشكلة: ' + r.error.message;
else { st.textContent = 'اتجدولوا ✅'; ta.value = ''; try { loadAdminData(); } catch(e) {} }
} catch(e) { st.textContent = 'مشكلة، جرّب تاني'; }
bt.disabled = false;
};
c.appendChild(hh); c.appendChild(ex); c.appendChild(dt); c.appendChild(ta); c.appendChild(bt); c.appendChild(st);
as.insertBefore(c, as.firstChild);
}
})();
} catch(e) {}
try {
(function(){
const ADMIN = 'mostfayasserali@gmail.com';
const $$ = id => document.getElementById(id);
(async () => {
try {
const r = await sb.auth.getSession();
const em = r && r.data && r.data.session && r.data.session.user && r.data.session.user.email;
if(em !== ADMIN) await sb.removeAllChannels();
} catch(e) { try { await sb.removeAllChannels(); } catch(e2) {} }
})();
const jit = (a, b) => a + Math.floor(Math.random() * b);
(function annLoop(){
setTimeout(() => {
try { if(!document.hidden && nick && !(typeof isAdmin !== 'undefined' && isAdmin)) checkLatestAnnouncement(); } catch(e) {}
annLoop();
}, jit(30000, 12000));
})();
(function honorLoop(){
setTimeout(() => {
try { const h = $$('honorScreen'); if(!document.hidden && h && !h.classList.contains('hidden')) loadHonor(); } catch(e) {}
honorLoop();
}, jit(28000, 8000));
})();
setInterval(() => {
try {
if(typeof isAdmin !== 'undefined' && isAdmin && !document.hidden && !$$('adminScreen').classList.contains('hidden')) loadAdminData();
} catch(e) {}
}, 45000);
})();
} catch(e) {}
try {
(function(){
const $$ = id => document.getElementById(id);
const as = $$('adminScreen');
if(!as) return;
const cardOf = id => { const e = $$(id); return e ? e.closest('.card') : null; };
try {
const order = ['campNameIn', 'multiIn', 'boardIn', 'annIn', 'fbList', 'fFile', 'keyStatus', 'adminCamps', 'adminParts', 'adminMembers'];
const doOrder = () => {
const ref = Array.prototype.find.call(as.children, x => x.tagName === 'BUTTON');
order.forEach(id => { const c = cardOf(id); if(c) as.insertBefore(c, ref || null); });
const v = Array.prototype.find.call(as.querySelectorAll('.card'), x => (x.textContent || '').indexOf('اللي دخلوا التطبيق') !== -1 && x.querySelector('h3'));
if(v) as.insertBefore(v, ref || null);
};
doOrder();
try { const _sa2 = showAdmin; showAdmin = function(){ const r = _sa2.apply(this, arguments); setTimeout(doOrder, 1200); setTimeout(doOrder, 3500); return r; }; } catch(e) {}
['fbList', 'adminMembers', 'adminParts', 'adminCamps'].forEach((id, k) => {
const c = cardOf(id); if(!c) return;
const hd = c.querySelector('h3.sec'); if(!hd) return;
const kids = Array.prototype.filter.call(c.children, x => x !== hd);
const wrap = document.createElement('div'); kids.forEach(x => wrap.appendChild(x)); c.appendChild(wrap);
const hide = id === 'adminMembers' || id === 'adminCamps' ? true : false;
wrap.style.display = hide ? 'none' : '';
hd.style.cursor = 'pointer';
const base = hd.textContent;
hd.textContent = (hide ? '▸ ' : '▾ ') + base;
hd.onclick = () => { const o = wrap.style.display === 'none'; wrap.style.display = o ? '' : 'none'; hd.textContent = (o ? '▾ ' : '▸ ') + base; };
});
} catch(e) {}
try {
const qc = cardOf('keyStatus'); if(!qc) return;
const byClick = s => Array.prototype.find.call(qc.querySelectorAll('button'), b => (b.getAttribute('onclick') || '').indexOf(s) !== -1);
const need = ['keyStatus','keyIn','qSubject','qSubjList','iconPick','qIcon','qLesson','qLessList','qMode','qCountBox','qMixBox','qInstr','srcText','srcFile','srcInfo','genState','genList','genActions','qStatus','qStats'];
if(need.some(i => !$$(i))) return;
const b = { saveKey: byClick('saveKey'), testKey: byClick('testKey'), reset: byClick('qResetInstr'), make: byClick('makeQuestions'), ren: byClick('renameSubject'), setIc: byClick('setSubjectIcon'), dl: byClick('deleteLesson'), ds: byClick('deleteSubject'), clr: byClick('clearQuiz') };
if(Object.keys(b).some(k => !b[k])) return;
const title = qc.querySelector('h3.sec');
const resH = Array.prototype.find.call(qc.querySelectorAll('h3.sec'), x => x !== title);
const mk = (txt, open) => { const d = document.createElement('details'); if(open) d.open = true; d.style.cssText = 'margin-top:10px;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:6px 10px'; const s = document.createElement('summary'); s.textContent = txt; s.style.cssText = 'cursor:pointer;font-weight:700;padding:6px 0'; d.appendChild(s); return d; };
const lab = txt => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = 'margin-top:12px;font-weight:700;color:#fbbf24;text-align:right'; return d; };
const frag = document.createDocumentFragment();
const d1 = mk('🔑 مفتاح Gemini');
[$$('keyStatus'), $$('keyIn'), b.saveKey, b.testKey].forEach(x => d1.appendChild(x));
frag.appendChild(d1);
frag.appendChild(lab('1) المادة والدرس ونوع الأسئلة'));
[$$('qSubject'), $$('qSubjList'), $$('qLesson'), $$('qLessList'), $$('qMode'), $$('qCountBox'), $$('qMixBox')].forEach(x => frag.appendChild(x));
const d2 = mk('⚙️ إضافات (أيقونة المادة وتعليمات)');
[$$('iconPick'), $$('qIcon'), $$('qInstr'), b.reset].forEach(x => d2.appendChild(x));
frag.appendChild(d2);
frag.appendChild(lab('2) المادة العلمية وإنشاء الأسئلة'));
[$$('srcText'), $$('srcFile'), $$('srcInfo'), b.make, $$('genState'), $$('genList'), $$('genActions'), $$('qStatus')].forEach(x => frag.appendChild(x));
const d3 = mk('📊 نتايج الأسئلة وإدارة المواد');
if(resH) d3.appendChild(resH);
d3.appendChild($$('qStats'));
[b.ren, b.setIc, b.dl, b.ds, b.clr].forEach(x => d3.appendChild(x));
frag.appendChild(d3);
qc.appendChild(frag);
} catch(e) {}
})();
} catch(e) {}
try {
const _rs = renderSubjects;
let phSeq = 0, phCache = null, phAt = 0;
async function applyPh(force){
const my = ++phSeq;
try {
const box = document.getElementById('subjList');
if(!box) return;
let rows;
if(!force && phCache && Date.now() - phAt < 20000) rows = phCache;
else {
const q = await sb.from('quiz_subjects').select('name,icon').order('created_at', { ascending: true }).limit(100);
rows = (q && !q.error && q.data) ? q.data : [];
phCache = rows; phAt = Date.now();
}
if(my !== phSeq) return;
const adm = (typeof isAdmin !== 'undefined') && isAdmin;
box.querySelectorAll('.phSubj').forEach(e => e.remove());
const have = {};
((typeof quizAll !== 'undefined' && quizAll) || []).forEach(x => { have[x.subject || 'عام'] = 1; });
const ph = rows.filter(x => x && x.name && !have[x.name]);
const real = box.querySelectorAll('button.subj').length;
if(!real) box.textContent = '';
ph.forEach(x => {
const b = document.createElement('button'); b.className = 'subj phSubj'; b.style.opacity = '.7';
const t = document.createElement('div'); t.className = 't'; t.textContent = (x.icon || '📘') + ' ' + x.name;
const m = document.createElement('div'); m.className = 'm'; m.textContent = adm ? 'قريبًا ⏳ (دوس عشان تمسح المادة)' : 'قريبًا ⏳ الأسئلة جاية';
b.appendChild(t); b.appendChild(m);
b.onclick = async () => {
if(!adm){ m.textContent = 'الأسئلة جاية قريب إن شاء الله 🤍'; return; }
try { if(!confirm('تمسح المادة "' + x.name + '" من القايمة؟')) return; const d = await sb.from('quiz_subjects').delete().eq('name', x.name); if(d.error){ alert('ما اتمسحتش'); return; } applyPh(true); } catch(e) {}
};
box.appendChild(b);
});
if(!box.children.length){
box.textContent = '';
const d = document.createElement('div'); d.className = 'phSubj'; d.style.cssText = 'text-align:center;padding:18px 8px;line-height:2';
const e = document.createElement('div'); e.style.fontSize = '3rem'; e.textContent = '📚';
const t = document.createElement('div'); t.style.cssText = 'font-weight:800;font-size:1.2rem;color:#fbbf24'; t.textContent = 'الأسئلة جاية قريب ⏳';
const m = document.createElement('div'); m.style.cssText = 'opacity:.85'; m.textContent = 'بنجهّز لكم أسئلة المواد، وهتظهر هنا أول ما تتنشر إن شاء الله 🤍';
d.appendChild(e); d.appendChild(t); d.appendChild(m); box.appendChild(d);
}
let ab = document.getElementById('phAdd');
if(!ab){
ab = document.createElement('button'); ab.id = 'phAdd'; ab.textContent = '➕ إضافة مادة'; ab.className = 'ghost';
ab.onclick = async () => {
try {
const n = (prompt('اسم المادة:') || '').trim().slice(0, 40); if(!n) return;
const ic = (prompt('أيقونة المادة (إيموجي) أو سيبها فاضية:') || '').trim().slice(0, 4);
const q = await sb.from('quiz_subjects').insert({ name: n, icon: ic });
if(q && q.error){ alert(q.error.code === '23505' ? 'المادة دي موجودة' : 'ما اتحفظتش. اتأكد إنك شغلت خطوة الـSQL الأول.'); return; }
applyPh(true);
} catch(e) { alert('ما اتحفظتش'); }
};
box.parentNode.insertBefore(ab, box);
}
ab.style.display = adm ? '' : 'none';
} catch(e) {}
}
renderSubjects = function(){
const r = _rs.apply(this, arguments);
try { applyPh(false); } catch(e) {}
return r;
};
} catch(e) {}
