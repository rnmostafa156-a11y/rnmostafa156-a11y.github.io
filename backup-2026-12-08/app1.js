
// ============ الإعدادات ============
const SUPABASE_URL = "https://efqvrnbetfctayswjgvq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_2J4LghMDsFriTXfM2hIq2g_V7us-m0p";
// ===================================
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let nick = localStorage.getItem('ttt_nick') || '';
let camp = null;
let campEnd = null;
let joined = false;
let wakeLock = null;
let isAdmin = false;

const MOTIVATION = [
  ['💪', 'ركز دلوقتي.. المستقبل بيتعمل هنا'],
  ['🔥', 'كل دقيقة مذاكرة بتقربك من القمة'],
  ['📚', 'اللي بيذاكر دلوقتي، بيرتاح بكرة'],
  ['⛰️', 'القمة مستنياك.. كمّل'],
  ['🌙', 'سهر الليلة.. راحة سنين'],
  ['🎯', 'هدفك قريب.. متسيبش التركيز'],
  ['☕', 'نفس عميق.. وارجع اكمل'],
  ['🏆', 'انت مش لوحدك.. كلنا هنا بنذاكر']
];
let motIndex = 0;

function $(id){ return document.getElementById(id); }
function esc(s){ const d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }
function hideAll(){
  ['nameScreen','campScreen','emptyScreen','loginScreen','adminScreen','quizScreen','honorScreen'].forEach(i => $(i).classList.add('hidden'));
  const q = $('navQuiz'), h = $('navHome'), o = $('navHonor');
  if(o) o.classList.remove('on');
  if(q && h){ q.classList.remove('on'); h.classList.add('on'); }
}

function saveNick(){
  const v = $('nickInput').value.trim();
  if(!v) return;
  nick = v;
  localStorage.setItem('ttt_nick', v);
  showMain();
}

function showMain(){
  hideAll();
  if(!nick){ $('nameScreen').classList.remove('hidden'); return; }
  boot();
}

async function boot(){
  const { data, error } = await sb.from('camps').select('*').order('created_at', { ascending: false }).limit(1);
  if(error || !data || data.length === 0){ $('emptyScreen').classList.remove('hidden'); try{ checkLatestAnnouncement(); }catch(e){} return; }
  camp = data[0];
  campEnd = new Date(new Date(camp.starts_at).getTime() + camp.duration_minutes * 60000);
  if(new Date() > campEnd){ $('emptyScreen').classList.remove('hidden'); try{ checkLatestAnnouncement(); }catch(e){} return; }

  $('campScreen').classList.remove('hidden');
  $('campName').textContent = camp.name;
  tick();

  const stillOpen = await closeStaleMine();
  setJoined(!!stillOpen);
  heartbeat();

  await refreshList();
  await refreshBoard();
  await refreshStreak();
  checkLatestAnnouncement();
}

// عداد تنازلي
setInterval(() => { if(camp && !$('campScreen').classList.contains('hidden')) tick(); }, 1000);

let myJoinedAt = null, myBase = 0, myStreakN = 0;
function liveMine(){
  const el = $('myStreak');
  if(!el) return;
  const cur = myJoinedAt ? Math.max(0, Math.floor((Date.now() - myJoinedAt)/60000)) : 0;
  el.textContent = '🔥 ستريك ' + myStreakN + ' يوم · مجموعك ' + (myBase + cur) + ' دقيقة' + (myJoinedAt ? ' (الجلسة دلوقتي ' + cur + ' د)' : '');
}
function tick(){
  liveMine();
  const now = new Date();
  const start = new Date(camp.starts_at);
  if(now < start){
    $('campState').textContent = 'المعسكر يبدأ بعد:';
    $('countdown').textContent = fmt(start - now);
    return;
  }
  const left = campEnd - now;
  if(left <= 0){ $('campState').textContent = 'المعسكر خلص.. برافو عليكم 👏'; $('countdown').textContent = '00:00:00'; return; }
  $('campState').textContent = 'فاضل على نهاية المعسكر:';
  $('countdown').textContent = fmt(left);
}

function fmt(ms){
  const s = Math.max(0, Math.floor(ms/1000));
  const h = String(Math.floor(s/3600)).padStart(2,'0');
  const m = String(Math.floor(s%3600/60)).padStart(2,'0');
  const ss = String(s%60).padStart(2,'0');
  return h + ':' + m + ':' + ss;
}

function setJoined(v){
  joined = v;
  $('joinBtn').classList.toggle('hidden', v);
  $('leaveBtn').classList.toggle('hidden', !v);
  if(v) keepScreenOn();
}

async function joinCamp(){
  await sb.from('members').upsert({ nickname: nick }, { onConflict: 'nickname', ignoreDuplicates: true });
  const { error } = await sb.from('participants').insert({ camp_id: camp.id, nickname: nick, last_seen: new Date().toISOString() });
  if(error && error.code !== '23505'){ alert('حصلت مشكلة: ' + error.message); return; }
  setJoined(true);
}

async function leaveCamp(){
  const { data: mine } = await sb.from('participants').select('*')
    .eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null).limit(1);
  if(mine && mine.length > 0){
    const row = mine[0];
    const mins = Math.max(1, Math.round((Date.now() - new Date(row.joined_at).getTime())/60000));
    await sb.from('participants').update({ left_at: new Date().toISOString() }).eq('id', row.id);
    await addStats(mins);
  }
  setJoined(false);
  releaseScreen();
}

async function addStats(mins){
  const { data: m } = await sb.from('members').select('*').eq('nickname', nick).limit(1);
  if(!m || m.length === 0) return;
  const row = m[0];
  const today = new Date().toISOString().slice(0,10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0,10);
  let streak = row.current_streak;
  if(row.last_study_date === today){ }
  else if(row.last_study_date === yesterday){ streak += 1; }
  else { streak = 1; }
  const best = Math.max(streak, row.best_streak);
  await sb.from('members').update({
    total_minutes: row.total_minutes + mins,
    current_streak: streak,
    best_streak: best,
    last_study_date: today
  }).eq('nickname', nick);
  await refreshStreak();
}

async function refreshList(){
  if(!camp) return;
  const { data: all } = await sb.from('participants').select('id, nickname, joined_at, last_seen')
    .eq('camp_id', camp.id).is('left_at', null).order('joined_at');
  const data = (all || []).filter(p => Date.now() - new Date(p.last_seen || p.joined_at).getTime() < STALE_MS);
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
}

async function refreshBoard(){
  const { data } = await sb.from('members').select('nickname, total_minutes, current_streak')
    .order('total_minutes', { ascending: false }).limit(20);
  const b = $('board');
  b.innerHTML = '';
  (data || []).forEach((m, i) => {
    const d = document.createElement('div');
    d.className = 'row';
    const medal = i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i+1) + '. ';
    d.innerHTML = '<span class="' + (i < 3 ? 'gold' : '') + '">' + medal + esc(m.nickname) + '</span>' +
                  '<span>' + m.total_minutes + ' دقيقة · 🔥' + m.current_streak + '</span>';
    b.appendChild(d);
  });
}

async function refreshStreak(){
  const { data } = await sb.from('members').select('current_streak, total_minutes').eq('nickname', nick).limit(1);
  if(data && data.length > 0){
    myBase = data[0].total_minutes; myStreakN = data[0].current_streak; liveMine();
  }
}

function showTab(t){
  const campTab = t === 'camp';
  $('paneCamp').classList.toggle('hidden', !campTab);
  $('paneTop').classList.toggle('hidden', campTab);
  $('tabCamp').classList.toggle('active', campTab);
  $('tabTop').classList.toggle('active', !campTab);
  if(!campTab) refreshBoard();
}

// الصور التحفيزية
setInterval(() => {
  motIndex = (motIndex + 1) % MOTIVATION.length;
  $('motEmoji').textContent = MOTIVATION[motIndex][0];
  $('motPhrase').textContent = MOTIVATION[motIndex][1];
}, 20000);

// قفل الشاشة
async function keepScreenOn(){
  try { if('wakeLock' in navigator){ wakeLock = await navigator.wakeLock.request('screen'); } } catch(e) {}
}
function releaseScreen(){ try { if(wakeLock) wakeLock.release(); wakeLock = null; } catch(e) {} }
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState === 'visible' && joined) keepScreenOn();
});

// ================== الإعلانات ==================
function showAnnouncement(t){
  if(!t || !String(t).trim()) return;
  $('annText').textContent = t;
  $('annOverlay').classList.remove('hidden');
}
function dismissAnn(){
  $('annOverlay').classList.add('hidden');
  localStorage.setItem('ttt_last_ann', String(lastAnnId || ''));
}
let lastAnnId = null;
async function checkLatestAnnouncement(){
  const { data } = await sb.from('announcements').select('id, body, created_at').order('created_at', { ascending: false }).limit(1);
  if(data && data.length > 0){
    const a = data[0];
    lastAnnId = a.id;
    const fresh = Date.now() - new Date(a.created_at).getTime() < 7 * 24 * 3600000;
    if(fresh && localStorage.getItem('ttt_last_ann') !== String(a.id)) showAnnouncement(a.body);
  }
}

// ================== الأدمن ==================
function showLogin(){
  if(isAdmin){ showAdmin(); return; }
  hideAll();
  $('loginScreen').classList.remove('hidden');
}

async function adminLogin(){
  const email = $('admEmail').value.trim();
  const pass = $('admPass').value;
  if(!email || !pass){ alert('اكتب الإيميل والباسورد'); return; }
  const { error } = await sb.auth.signInWithPassword({ email: email, password: pass });
  if(error){
    const msg = (error.message || '').toLowerCase();
    if(msg.indexOf('not confirmed') !== -1){
      alert('لازم تأكد الإيميل الأول: افتح Gmail ودوس على اللينك اللي وصلك من Supabase، وبعدها ارجع ادخل هنا تاني.');
      return;
    }
    if(confirm('مفيش حساب متحقق منه بالإيميل ده، أو الباسورد غلط.\nلو دي أول مرة ليك كأدمن: دوس OK عشان نعملك حساب جديد بنفس الإيميل والباسورد.')){
      const r = await sb.auth.signUp({ email: email, password: pass });
      if(r.error){
        const em = (r.error.message || '').toLowerCase();
        if(em.indexOf('already registered') !== -1){
          alert('الإيميل ده متسجل بس لسه مش متأكد، أو الباسورد غلط. دوّر في Gmail على إيميل التأكيد ودوس اللينك، أو جرب باسورد تاني.');
        } else {
          alert('مشكلة: ' + r.error.message);
        }
        return;
      }
      if(!r.data.session){
        alert('اتبعتلك إيميل تأكيد ✅\nافتح Gmail دلوقتي ودوس على اللينك اللي فيه. (مش لاقيه؟ بص في Spam)\nبعد ما تدوس اللينك ارجع هنا وادخل بنفس الإيميل والباسورد.');
        return;
      }
    } else { return; }
  }
}

function showAdmin(){
  hideAll();
  $('adminScreen').classList.remove('hidden');
  loadAdminData();
  loadQSettings(); loadKeyStatus(); qStatusLine(); loadQuizStats();
}

async function adminLogout(){
  await sb.auth.signOut();
  $('adminLink').classList.add('hidden');
  showMain();
}

sb.auth.onAuthStateChange((event, session) => {
  isAdmin = !!session;
  if(session) $('adminLink').classList.remove('hidden');
  if(session && !$('loginScreen').classList.contains('hidden')) showAdmin();
});

// زر الأدمن المخفي: دوس على اسم التطبيق 5 مرات بسرعة عشان يظهر
let brandTaps = 0, brandTimer = null;
function brandTap(){
  brandTaps++;
  clearTimeout(brandTimer);
  brandTimer = setTimeout(() => { brandTaps = 0; }, 3000);
  if(brandTaps >= 5){
    brandTaps = 0;
    $('adminLink').classList.remove('hidden');
  }
}

async function saveCamp(){
  const name = $('campNameIn').value.trim();
  const dur = parseInt($('campDurIn').value, 10);
  const editId = $('editCampId').value;
  if(!name || !dur){ alert('اكتب اسم المعسكر والمدة'); return; }
  if(editId){
    const { error } = await sb.from('camps').update({ name: name, duration_minutes: dur }).eq('id', editId);
    if(error){ alert('مشكلة: ' + error.message); return; }
  } else {
    const { error } = await sb.from('camps').insert({ name: name, duration_minutes: dur, starts_at: new Date().toISOString() });
    if(error){ alert('مشكلة: ' + error.message); return; }
  }
  $('campNameIn').value = ''; $('campDurIn').value = ''; $('editCampId').value = '';
  $('saveCampBtn').textContent = 'ابدأ المعسكر دلوقتي';
  loadAdminData();
}

function editCamp(id, name, dur){
  $('editCampId').value = id;
  $('campNameIn').value = name;
  $('campDurIn').value = dur;
  $('saveCampBtn').textContent = 'احفظ التعديل';
  window.scrollTo(0, 0);
}

async function stopCamp(id){
  if(!confirm('متأكد إنك عايز تمسح المعسكر ده؟ كل الموجودين فيه هيتشالوا.')) return;
  const { error } = await sb.from('camps').delete().eq('id', id);
  if(error){ alert('مشكلة: ' + error.message); return; }
  loadAdminData();
}

async function sendAnnouncement(){
  const body = $('annIn').value.trim();
  if(!body){ alert('اكتب الإعلان الأول'); return; }
  const { error } = await sb.from('announcements').insert({ body: body });
  if(error){ alert('مشكلة: ' + error.message); return; }
  $('annIn').value = '';
  alert('الإعلان اتبعت ✅');
}

async function kickParticipant(id){
  const { error } = await sb.from('participants').update({ left_at: new Date().toISOString() }).eq('id', id);
  if(error){ alert('مشكلة: ' + error.message); return; }
  refreshList();
}

async function loadAdminData(){
  const { data: camps } = await sb.from('camps').select('*').order('created_at', { ascending: false }).limit(10);
  const ac = $('adminCamps');
  ac.innerHTML = '';
  (camps || []).forEach(c => {
    const end = new Date(new Date(c.starts_at).getTime() + c.duration_minutes * 60000);
    const live = new Date() < end;
    const d = document.createElement('div');
    d.className = 'campItem';
    d.innerHTML = '<div class="nm">' + esc(c.name) + (live ? ' 🟢' : ' ⚫') + '</div>' +
      '<div class="meta">' + c.duration_minutes + ' دقيقة · بدأ ' + new Date(c.starts_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + '</div>' +
      '<div class="ops"><button class="ghost" onclick="editCamp(\'' + c.id + '\', \'' + esc(c.name).replace(/'/g, '') + '\', ' + c.duration_minutes + ')">تعديل</button>' +
      '<button class="leave" onclick="stopCamp(\'' + c.id + '\')">إنهاء ومسح</button></div>';
    ac.appendChild(d);
  });

  const { data: members } = await sb.from('members').select('*').order('total_minutes', { ascending: false });
  const am = $('adminMembers');
  am.innerHTML = '';
  (members || []).forEach(m => {
    const d = document.createElement('div');
    d.className = 'row';
    d.innerHTML = '<span>' + esc(m.nickname) + '</span><span>' + m.total_minutes + ' د · 🔥' + m.current_streak + '</span>';
    am.appendChild(d);
  });
}

function renderAdminParts(list){
  const ap = $('adminParts');
  if(!ap) return;
  ap.innerHTML = '';
  list.forEach(p => {
    const li = document.createElement('li');
    const t = new Date(p.joined_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    li.innerHTML = '<span>' + esc(p.nickname) + ' <span class="in">' + t + '</span></span>' +
      '<button class="leave mini" onclick="kickParticipant(\'' + p.id + '\')">اخراج</button>';
    ap.appendChild(li);
  });
}

// ================== التحديث اللحظي ==================
sb.channel('live-everything')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'participants' }, async () => { await refreshList(); })
  .on('postgres_changes', { event: '*', schema: 'public', table: 'camps' }, () => { if(nick && $('adminScreen').classList.contains('hidden')) showMain(); })
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' }, (payload) => {
      lastAnnId = payload.new.id;
      showAnnouncement(payload.new.body);
  })
  .subscribe();

// ================== لوحة الشرف ==================
let honorTimer = null;
async function showHonor(){
  if(!nick){ showMain(); return; }
  hideAll();
  $('honorScreen').classList.remove('hidden');
  $('navHonor').classList.add('on'); $('navHome').classList.remove('on');
  await loadHonor();
}
async function loadHonor(){
  const [r1, r2] = await Promise.all([
    sb.from('quiz_answers').select('nickname, correct').limit(20000),
    sb.from('members').select('nickname, total_minutes').limit(2000)
  ]);
  const pts = {};
  const get = k => pts[k] || (pts[k] = { ok: 0, min: 0 });
  (r1.data || []).forEach(a => { if(a.correct) get(a.nickname).ok++; });
  (r2.data || []).forEach(m => { get(m.nickname).min = m.total_minutes || 0; });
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
}
function honorSoon(){
  if($('honorScreen').classList.contains('hidden')) return;
  clearTimeout(honorTimer); honorTimer = setTimeout(loadHonor, 800);
}
sb.channel('live-honor')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_answers' }, honorSoon)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, honorSoon)
  .subscribe();
