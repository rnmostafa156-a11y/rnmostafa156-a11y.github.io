// ================== صانع الأسئلة (زي البوت) ==================
const GEM_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'];
const GEM_BATCH = 15, GEM_MAX_CHARS = 60000;
let geminiKey = null, genQs = [], genBusy = false;
let srcParts = [], srcText = '', srcFileText = '';

function tfPrompt(text, instr, n, previous){
  const prev = previous.length ? 'Already written, do NOT repeat or rephrase these:\n- ' + previous.slice(-80).join('\n- ') + '\n\n' : '';
  return 'You are a nursing exam question writer. Create exactly ' + n + ' TRUE/FALSE statements from the material below, in ENGLISH. ' +
    'Each is ONE clear factual statement (a short sentence, no question mark) that is either true or false according to the material. ' +
    'Make about half true and half false. False ones must be plausible but wrong, never silly.\n' +
    'EXTRA INSTRUCTIONS: ' + (instr || 'none') + '\n\n' + prev +
    'Return ONLY a JSON array like: [{"question": "statement", "answer": true, "explanation": "..."}]\n' +
    'Rules: statement under 250 characters, answer is true or false (JSON boolean), explanation under 200 characters. Use only the material. Cover different parts of it.\n\nTEXT:\n' + text;
}
function mcqPrompt(text, instr, n, previous){
  const prev = previous.length ? 'Already written, do NOT repeat or rephrase these:\n- ' + previous.slice(-80).join('\n- ') + '\n\n' : '';
  return 'You are a nursing exam question writer. Create exactly ' + n + ' multiple choice questions from the material below, in ENGLISH. ' +
    'Each has one clear question with exactly 4 options and exactly one correct answer. Wrong options must be plausible.\n' +
    'EXTRA INSTRUCTIONS: ' + (instr || 'none') + '\n\n' + prev +
    'Return ONLY a JSON array like: [{"question": "...", "options": ["A", "B", "C", "D"], "answer": 0, "explanation": "..."}]\n' +
    'Rules: question under 250 characters, answer = 0-based index of the correct option, explanation under 200 characters. Use only the material. Cover different parts of it.\n\nTEXT:\n' + text;
}

function parseQuestions(raw){
  let s = String(raw || '').trim().replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '').trim();
  let data;
  try { data = JSON.parse(s); }
  catch(e){
    const a = s.indexOf('['), b = s.lastIndexOf(']');
    if(a < 0 || b <= a) return [];
    try { data = JSON.parse(s.slice(a, b + 1)); } catch(e2){ return []; }
  }
  if(data && !Array.isArray(data)) data = data.questions || [];
  return Array.isArray(data) ? data : [];
}

function normalizeQ(q, kind){
  try{
    if(!q || !q.question) return null;
    const question = String(q.question).trim();
    const explanation = String(q.explanation || '').trim().slice(0, 200);
    if(kind === 'tf'){
      let a = q.answer;
      if(typeof a === 'string') a = ['true','t','yes','1'].includes(a.trim().toLowerCase());
      return { kind: 'tf', question: question, options: ['True', 'False'], answer: a ? 0 : 1, explanation: explanation };
    }
    const opts = (q.options || []).map(o => String(o)).slice(0, 10);
    if(opts.length < 2) return null;
    let idx = q.answer;
    if(typeof idx === 'string'){
      const u = idx.trim().toUpperCase();
      idx = u ? 'ABCD'.indexOf(u[0]) : -1;
      if(idx < 0 || u.length > 1){
        idx = opts.findIndex(o => o.trim().toUpperCase() === u);
      }
    }
    if(!Number.isInteger(idx) || idx < 0 || idx >= opts.length) return null;
    return { kind: 'mcq', question: question, options: opts, answer: idx, explanation: explanation };
  }catch(e){ return null; }
}

async function callGemini(parts){
  const key = String(await getKey() || '').replace(/\s+/g, '');
  if(!key) throw new Error('مفيش مفتاح Gemini. احفظه الأول.');
  const errs = [];
  for(const m of GEM_MODELS){
    try{
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=' + encodeURIComponent(key), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.7 } })
      });
      if(!r.ok){
        let msg = '';
        try{ const ej = await r.json(); msg = (ej.error && ej.error.message) || ''; }catch(e){}
        errs.push(m + ' [' + r.status + '] ' + msg.slice(0, 160));
        continue;
      }
      const j = await r.json();
      const cand = j.candidates && j.candidates[0];
      const txt = cand && cand.content && cand.content.parts ? cand.content.parts.map(p => p.text || '').join('') : '';
      if(txt) return txt;
      errs.push(m + ' empty answer');
    }catch(e){ errs.push(m + ' ' + (e.message || e)); }
  }
  throw new Error('Gemini مردش: ' + errs.join(' || '));
}

async function genOne(kind, n, instr){
  const out = [];
  const seen = new Set();
  let fails = 0;
  const base = srcText.slice(0, GEM_MAX_CHARS);
  while(out.length < n && fails < 3){
    const batch = Math.min(GEM_BATCH, n - out.length);
    const prompt = (kind === 'tf' ? tfPrompt : mcqPrompt)(base || '(see attached files)', instr, batch, out.map(x => x.question));
    const raw = await callGemini(srcParts.concat([{ text: prompt }]));
    let added = 0;
    for(const q of parseQuestions(raw)){
      const z = normalizeQ(q, kind);
      if(!z) continue;
      const k = z.question.toLowerCase();
      if(seen.has(k)) continue;
      seen.add(k); out.push(z); added++;
      if(out.length >= n) break;
    }
    if(added === 0) fails++;
  }
  return out;
}

async function getKey(){
  if(geminiKey) return geminiKey;
  const { data } = await sb.from('app_secrets').select('value').eq('key', 'gemini').limit(1);
  if(data && data.length) geminiKey = data[0].value;
  return geminiKey;
}

// ---------- واجهة الأدمن للأسئلة ----------
function qSetting(k, d){ const v = localStorage.getItem('ttt_q_' + k); return v == null ? d : v; }
function loadQSettings(){
  $('qMode').value = qSetting('mode', 'mcq');
  $('qCount').value = qSetting('count', '10');
  $('qMcq').value = qSetting('mcq', '10');
  $('qTf').value = qSetting('tf', '10');
  $('qInstr').value = qSetting('instr', '');
  $('qSubject').value = qSetting('subject', '');
  $('qLesson').value = qSetting('lesson', '');
  $('qIcon').value = qSetting('icon', '');
  buildIconPick();
  qModeChanged();
  loadSubjList();
}
function saveQSettings(){
  localStorage.setItem('ttt_q_mode', $('qMode').value);
  localStorage.setItem('ttt_q_count', $('qCount').value);
  localStorage.setItem('ttt_q_mcq', $('qMcq').value);
  localStorage.setItem('ttt_q_tf', $('qTf').value);
  localStorage.setItem('ttt_q_instr', $('qInstr').value);
  localStorage.setItem('ttt_q_subject', $('qSubject').value);
  localStorage.setItem('ttt_q_lesson', $('qLesson').value);
  localStorage.setItem('ttt_q_icon', $('qIcon').value);
}
function qModeChanged(){
  const mix = $('qMode').value === 'mix';
  $('qMixBox').classList.toggle('hidden', !mix);
  $('qCountBox').classList.toggle('hidden', mix);
  saveQSettings();
  qStatusLine();
}
const ICONS = ['🫀','🧠','💊','🩺','🧬','🦴','🩸','🥗','🍎','👶','🤰','🧪','🔬','🏥','💉','📖','🧠','🫁','🦷','🧑‍⚕️'];
function buildIconPick(){
  const box = $('iconPick');
  if(box.childNodes.length) return;
  ICONS.forEach(e => {
    const b = document.createElement('button');
    b.className = 'ghost mini';
    b.style.fontSize = '1.3rem'; b.style.padding = '6px 10px';
    b.textContent = e;
    b.onclick = () => { $('qIcon').value = e; saveQSettings(); };
    box.appendChild(b);
  });
}
async function setSubjectIcon(){
  const names = await loadSubjList();
  const n = prompt('اسم المادة اللي عايز تغيّر أيقونتها:\n' + names.join(' / '));
  if(!n || !n.trim()) return;
  const ic = prompt('الأيقونة الجديدة (إيموجي واحد):');
  if(!ic || !ic.trim()) return;
  const { error } = await sb.from('quiz_questions').update({ icon: ic.trim().slice(0, 4) }).eq('subject', n.trim());
  if(error){ alert('مشكلة: ' + error.message); return; }
  alert('اتغيرت ✅');
}
async function loadSubjList(){
  const { data } = await sb.from('quiz_questions').select('subject, lesson').limit(3000);
  const names = Array.from(new Set((data || []).map(r => r.subject || 'عام')));
  const sj = $('qSubject').value.trim();
  const ll = Array.from(new Set((data || []).filter(r => (r.subject || 'عام') === sj).map(r => r.lesson || 'عام')));
  const dl2 = $('qLessList'); dl2.innerHTML = '';
  ll.forEach(n => { const o = document.createElement('option'); o.value = n; dl2.appendChild(o); });
  const dl = $('qSubjList');
  dl.innerHTML = '';
  names.forEach(n => { const o = document.createElement('option'); o.value = n; dl.appendChild(o); });
  return names;
}
async function deleteLesson(){
  const sj = $('qSubject').value.trim();
  if(!sj){ alert('اكتب اسم المادة في خانة المادة الأول'); return; }
  const n = prompt('اكتب اسم الدرس اللي عايز تمسحه من مادة "' + sj + '":');
  if(!n || !n.trim()) return;
  if(!confirm('تمسح درس "' + n.trim() + '" بأسئلته؟')) return;
  const { error } = await sb.from('quiz_questions').delete().eq('subject', sj).eq('lesson', n.trim());
  if(error){ alert('مشكلة: ' + error.message); return; }
  alert('اتمسح ✅'); loadSubjList(); qStatusLine(); loadQuizStats();
}
async function renameSubject(){
  const names = await loadSubjList();
  const from = prompt('اسم المادة الحالي:\n' + names.join(' / '));
  if(!from) return;
  const to = prompt('الاسم الجديد:');
  if(!to || !to.trim()) return;
  const { error } = await sb.from('quiz_questions').update({ subject: to.trim().slice(0, 40) }).eq('subject', from.trim());
  if(error){ alert('مشكلة: ' + error.message); return; }
  alert('اتغير ✅'); loadSubjList(); qStatusLine();
}
async function deleteSubject(){
  const names = await loadSubjList();
  const n = prompt('اكتب اسم المادة اللي عايز تمسحها بكل أسئلتها:\n' + names.join(' / '));
  if(!n || !n.trim()) return;
  if(!confirm('تمسح مادة "' + n.trim() + '" بكل أسئلتها ونتايجها؟')) return;
  const { error } = await sb.from('quiz_questions').delete().eq('subject', n.trim());
  if(error){ alert('مشكلة: ' + error.message); return; }
  alert('اتمسحت ✅'); loadSubjList(); qStatusLine(); loadQuizStats();
}
function qResetInstr(){ $('qInstr').value = ''; saveQSettings(); qStatusLine(); }
async function qStatusLine(){
  const mode = { mcq: 'اختيارات فقط', tf: 'صح/غلط فقط', mix: 'مخلوط' }[$('qMode').value];
  const n = $('qMode').value === 'mix' ? ($('qMcq').value + ' اختيارات + ' + $('qTf').value + ' صح/غلط') : ($('qCount').value + ' سؤال');
  const { count } = await sb.from('quiz_questions').select('id', { count: 'exact', head: true });
  $('qStatus').textContent = 'النمط: ' + mode + ' | العدد: ' + n + ' | منشور: ' + (count || 0);
}
async function loadKeyStatus(){
  const { data } = await sb.from('app_secrets').select('key').eq('key', 'gemini').limit(1);
  $('keyStatus').textContent = (data && data.length) ? 'المفتاح محفوظ ✅' : 'مفيش مفتاح لسه';
}
async function saveKey(){
  const v = $('keyIn').value.replace(/\s+/g, '');
  if(!v){ alert('الصق المفتاح الأول'); return; }
  if(!/^[A-Za-z0-9_\-]{30,60}$/.test(v)){ alert('المفتاح شكله غلط (لازم حروف وأرقام إنجليزي بس، حوالي 39 حرف، من غير مسافات). انسخه تاني.'); return; }
  const { error } = await sb.from('app_secrets').upsert({ key: 'gemini', value: v });
  if(error){ alert('مشكلة: ' + error.message); return; }
  geminiKey = v;
  $('keyIn').value = '';
  loadKeyStatus();
  alert('المفتاح اتحفظ ✅');
}
async function testKey(){
  $('keyStatus').textContent = 'بجرب المفتاح...';
  try{
    srcParts = srcParts || [];
    const key = String(await getKey() || '').replace(/\s+/g, '');
    if(!key){ $('keyStatus').textContent = 'مفيش مفتاح محفوظ'; return; }
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=' + encodeURIComponent(key), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Say OK' }] }] })
    });
    let msg = '';
    try{ const j = await r.json(); msg = r.ok ? 'شغال ✅' : ((j.error && j.error.message) || ''); }catch(e){}
    $('keyStatus').textContent = 'نتيجة التجربة [' + r.status + ']: ' + String(msg).slice(0, 200);
  }catch(e){ $('keyStatus').textContent = 'مشكلة اتصال: ' + (e.message || e); }
}
function readB64(file){
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = () => rej(new Error('مقدرتش أقرأ الملف'));
    r.readAsDataURL(file);
  });
}
function readTxt(file){
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error('مقدرتش أقرأ الملف'));
    r.readAsText(file);
  });
}
async function srcFilesChanged(){
  srcParts = []; srcFileText = '';
  const files = $('srcFile').files;
  let names = [];
  for(const f of files){
    if(f.size > 15 * 1024 * 1024){ alert('الملف ' + f.name + ' كبير (أكتر من 15MB)'); continue; }
    names.push(f.name);
    if(/\.txt$/i.test(f.name) || f.type === 'text/plain'){ srcFileText += '\n' + await readTxt(f); }
    else {
      const mt = f.type || (/\.pdf$/i.test(f.name) ? 'application/pdf' : 'image/jpeg');
      srcParts.push({ inline_data: { mime_type: mt, data: await readB64(f) } });
    }
  }
  $('srcInfo').textContent = names.length ? ('الملفات: ' + names.join('، ')) : '';
}
async function makeQuestions(){
  if(genBusy) return;
  const subject = $('qSubject').value.trim();
  if(!subject){ alert('اكتب اسم المادة الأول (مثلا: تغذية)'); return; }
  const lessonName = $('qLesson').value.trim();
  const pasted = $('srcText').value.trim();
  const fullText = (srcFileText + '\n' + pasted).trim();
  srcText = fullText;
  if(!fullText && srcParts.length === 0){ alert('الصق نص أو اختار ملف (PDF / صورة / txt) الأول'); return; }
  saveQSettings();
  const instr = $('qInstr').value.trim();
  const mode = $('qMode').value;
  genBusy = true;
  const frames = ['▱▱▱▱▱','▰▱▱▱▱','▰▰▱▱▱','▰▰▰▱▱','▰▰▰▰▱','▰▰▰▰▰'];
  let fi = 0;
  const st = $('genState');
  const timer = setInterval(() => { st.textContent = '⏳ بعمل الأسئلة... ' + frames[fi++ % frames.length]; }, 700);
  try{
    let out = [];
    if(mode === 'mix'){
      const a = Math.max(0, parseInt($('qMcq').value, 10) || 0), b = Math.max(0, parseInt($('qTf').value, 10) || 0);
      if(a + b < 1) throw new Error('اكتب عدد الأسئلة');
      const m = a ? await genOne('mcq', a, instr) : [];
      const t = b ? await genOne('tf', b, instr) : [];
      let i = 0, j = 0;
      while(i < m.length || j < t.length){ if(i < m.length) out.push(m[i++]); if(j < t.length) out.push(t[j++]); }
    } else {
      const n = Math.max(1, parseInt($('qCount').value, 10) || 10);
      out = await genOne(mode, n, instr);
    }
    const iconName = $('qIcon').value.trim();
    out.forEach(x => { x.icon = iconName; x.subject = subject.slice(0, 40); x.lesson = (lessonName || 'عام').slice(0, 40); });
    genQs = out;
    st.textContent = out.length ? ('تمام: ' + out.length + ' سؤال جاهزين للمراجعة. لسه مفيش حاجة اتنشرت.') : 'معرفتش أطلع أسئلة. جرب نص أوضح.';
    renderGen();
  }catch(e){
    st.textContent = 'مشكلة: ' + (e.message || e);
  }finally{
    clearInterval(timer);
    genBusy = false;
  }
}
function renderGen(){
  const box = $('genList');
  box.innerHTML = '';
  genQs.forEach((q, i) => {
    const d = document.createElement('div');
    d.className = 'campItem';
    const t = document.createElement('div');
    t.className = 'nm';
    t.textContent = (i + 1) + '. ' + q.question;
    d.appendChild(t);
    q.options.forEach((o, k) => {
      const m = document.createElement('div');
      m.className = 'meta';
      m.style.direction = 'ltr'; m.style.textAlign = 'left';
      m.textContent = (k === q.answer ? '✅ ' : '• ') + o;
      d.appendChild(m);
    });
    const rm = document.createElement('button');
    rm.className = 'ghost mini';
    rm.style.marginTop = '8px';
    rm.textContent = 'شيل السؤال ده';
    rm.onclick = () => { genQs.splice(i, 1); renderGen(); };
    d.appendChild(rm);
    box.appendChild(d);
  });
  $('genActions').classList.toggle('hidden', genQs.length === 0);
}
async function publishQs(){
  if(!genQs.length) return;
  const rows = genQs.map(q => ({ subject: q.subject || 'عام', lesson: q.lesson || 'عام', icon: q.icon || '', kind: q.kind, question: q.question, options: q.options, answer: q.answer, explanation: q.explanation, published: true }));
  const { error } = await sb.from('quiz_questions').insert(rows);
  if(error){ alert('مشكلة: ' + error.message); return; }
  alert('اتنشر ' + rows.length + ' سؤال ✅ الأعضاء هيلاقوهم في زرار الأسئلة.');
  genQs = []; renderGen(); $('genState').textContent = '';
  qStatusLine(); loadQuizStats(); loadSubjList();
}
function cancelQs(){ genQs = []; renderGen(); $('genState').textContent = 'اتلغت. مفيش حاجة اتنشرت.'; }
async function clearQuiz(){
  if(!confirm('تمسح كل الأسئلة المنشورة ونتايج الأعضاء فيها؟')) return;
  const { error } = await sb.from('quiz_questions').delete().not('id', 'is', null);
  if(error){ alert('مشكلة: ' + error.message); return; }
  qStatusLine(); loadQuizStats();
}
async function loadQuizStats(){
  const { data: qs } = await sb.from('quiz_questions').select('id, question').order('created_at', { ascending: false }).limit(15);
  const box = $('qStats');
  box.innerHTML = '';
  if(!qs || !qs.length){ box.textContent = 'مفيش أسئلة منشورة.'; return; }
  const { data: ans } = await sb.from('quiz_answers').select('qid, correct').in('qid', qs.map(q => q.id));
  qs.forEach(q => {
    const a = (ans || []).filter(x => x.qid === q.id);
    const ok = a.filter(x => x.correct).length;
    const d = document.createElement('div');
    d.className = 'row';
    const l = document.createElement('span'); l.textContent = q.question.slice(0, 45); l.style.fontSize = '.9rem';
    const r = document.createElement('span'); r.textContent = ok + '/' + a.length; r.className = 'gold';
    d.appendChild(l); d.appendChild(r); box.appendChild(d);
  });
}

// ---------- شاشة الأسئلة للأعضاء (مواد) ----------
let quizList = [], quizIdx = 0, quizAnswered = false, quizSubject = '';
let quizAll = [], quizMine = {};
async function showQuiz(){
  if(!nick){ showMain(); return; }
  hideAll();
  $('quizScreen').classList.remove('hidden');
  $('navQuiz').classList.add('on'); $('navHome').classList.remove('on');
  $('quizPlay').classList.add('hidden');
  $('quizLessons').classList.add('hidden');
  $('quizSubjects').classList.remove('hidden');
  $('subjList').textContent = 'بحمّل...';
  /* gate57: فهرس خفيف بدل البنك كله. لو أي حاجة فشلت، بنرجع للطريقة القديمة بالكامل. */
  const lightP = (window.__quizLight ? window.__quizLight() : Promise.resolve(null))
    .then(x => x || sb.from('quiz_questions').select('*').eq('published', true).order('created_at', { ascending: true }).limit(1000))
    .catch(() => sb.from('quiz_questions').select('*').eq('published', true).order('created_at', { ascending: true }).limit(1000));
  const [r1, r2] = await Promise.all([
    lightP,
    sb.from('quiz_answers').select('qid, correct').eq('nickname', nick).limit(5000)
  ]);
  quizAll = r1.data || [];
  quizMine = {};
  (r2.data || []).forEach(a => { quizMine[a.qid] = a.correct; });
  renderSubjects();
  loadQuizBoard();
}
function renderSubjects(){
  $('quizPlay').classList.add('hidden');
  $('quizLessons').classList.add('hidden');
  $('quizSubjects').classList.remove('hidden');
  const subs = {};
  quizAll.forEach(q => {
    const k = q.subject || 'عام';
    const o = subs[k] || (subs[k] = { total: 0, done: 0, ok: 0, icon: '' });
    if(q.icon) o.icon = q.icon;
    o.total++;
    if(q.id in quizMine){ o.done++; if(quizMine[q.id]) o.ok++; }
  });
  const names = Object.keys(subs);
  const tot = Object.keys(quizMine).length, ok = Object.values(quizMine).filter(Boolean).length;
  $('quizOverall').textContent = tot ? ('نتيجتك الكلية: ' + ok + ' / ' + tot) : '';
  const box = $('subjList');
  box.innerHTML = '';
  if(!names.length){ box.textContent = 'مفيش أسئلة لسه.'; return; }
  names.forEach(n => {
    const o = subs[n];
    const b = document.createElement('button');
    b.className = 'subj';
    const t = document.createElement('div'); t.className = 't'; t.textContent = (o.icon || '📘') + ' ' + n;
    const m = document.createElement('div'); m.className = 'm';
    m.textContent = o.total + ' سؤال · خلصت ' + o.done + ' · صح ' + o.ok + (o.done < o.total ? ' · فاضل ' + (o.total - o.done) : ' · ✅ خلصت');
    const bar = document.createElement('div'); bar.className = 'bar';
    const i = document.createElement('i'); i.style.width = Math.round(100 * o.done / o.total) + '%';
    bar.appendChild(i);
    b.appendChild(t); b.appendChild(m); b.appendChild(bar);
    b.onclick = () => startSubject(n);
    box.appendChild(b);
  });
}
async function startSubject(name){
  /* gate57: نجيب أسئلة المادة كاملة قبل ما نعرض دروسها. لو فشل، بنكمل بالفهرس اللي معانا. */
  try {
    if(window.__quizHydrate){
      const rows = await window.__quizHydrate(name);
      if(rows && rows.length){
        const byId = {};
        rows.forEach(q => { byId[q.id] = q; });
        quizAll = quizAll.map(q => byId[q.id] || q);
      }
    }
  } catch(e){}
  renderLessons(name);
}
function subjIcon(name){
  const r = quizAll.filter(q => (q.subject || 'عام') === name && q.icon).pop();
  return r ? r.icon : '📘';
}
function renderLessons(name){
  quizSubject = name;
  $('quizSubjects').classList.add('hidden');
  $('quizPlay').classList.add('hidden');
  $('quizLessons').classList.remove('hidden');
  $('lessSubjTitle').textContent = subjIcon(name) + ' ' + name;
  const les = {};
  quizAll.filter(q => (q.subject || 'عام') === name).forEach(q => {
    const k = q.lesson || 'عام';
    const o = les[k] || (les[k] = { total: 0, done: 0, ok: 0 });
    o.total++;
    if(q.id in quizMine){ o.done++; if(quizMine[q.id]) o.ok++; }
  });
  const names = Object.keys(les).sort((x, y) => x.localeCompare(y, 'ar', { numeric: true }));
  const box = $('lessList');
  box.innerHTML = '';
  const add = (label, key, o) => {
    const b = document.createElement('button');
    b.className = 'subj';
    const t = document.createElement('div'); t.className = 't'; t.textContent = label;
    const m = document.createElement('div'); m.className = 'm';
    m.textContent = o.total + ' سؤال · خلصت ' + o.done + ' · صح ' + o.ok + (o.done < o.total ? ' · فاضل ' + (o.total - o.done) : ' · ✅ خلصت');
    const bar = document.createElement('div'); bar.className = 'bar';
    const i = document.createElement('i'); i.style.width = Math.round(100 * o.done / Math.max(1, o.total)) + '%';
    bar.appendChild(i);
    b.appendChild(t); b.appendChild(m); b.appendChild(bar);
    b.onclick = () => startLesson(key, false);
    const wrap = document.createElement('div');
    wrap.appendChild(b);
    const rb = document.createElement('button');
    rb.className = 'ghost mini';
    rb.style.cssText = 'width:100%;margin-top:6px;padding:8px';
    const best = localStorage.getItem(bestKey(quizSubject, key));
    rb.textContent = '🔁 إعادة الحل من الأول' + (best != null ? ' (أفضل نتيجة ' + best + '%)' : '');
    rb.onclick = () => startLesson(key, true);
    wrap.appendChild(rb);
    box.appendChild(wrap);
  };
  if(names.length > 1){
    const all = { total: 0, done: 0, ok: 0 };
    names.forEach(n => { all.total += les[n].total; all.done += les[n].done; all.ok += les[n].ok; });
    add('🎯 كل الدروس', null, all);
  }
  names.forEach(n => add('📄 ' + n, n, les[n]));
}
let quizRetry = false, quizLessonKey = null, sessOk = 0, sessN = 0;
function bestKey(sub, les){ return 'ttt_best_' + sub + '|' + (les === null ? '*' : les); }
function startLesson(lesson, retry){
  quizRetry = !!retry; quizLessonKey = lesson; sessOk = 0; sessN = 0;
  const scope = quizAll.filter(q => (q.subject || 'عام') === quizSubject && (lesson === null || (q.lesson || 'عام') === lesson));
  quizList = retry ? scope.slice() : scope.filter(q => !(q.id in quizMine));
  if(!retry && quizList.length === 0){ quizRetry = true; quizList = scope.slice(); }
  if(quizRetry){ for(let i = quizList.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [quizList[i], quizList[j]] = [quizList[j], quizList[i]]; } }
  quizIdx = 0;
  $('quizLessons').classList.add('hidden');
  $('quizPlay').classList.remove('hidden');
  $('quizSubjTitle').textContent = subjIcon(quizSubject) + ' ' + quizSubject + (lesson === null ? '' : ' › ' + lesson) + (quizRetry ? ' 🔁' : '');
  renderQuiz();
}
function subjScore(){
  if(quizRetry) return 'المحاولة دي: ' + sessOk + ' / ' + sessN;
  const ids = quizAll.filter(q => (q.subject || 'عام') === quizSubject).map(q => q.id);
  const done = ids.filter(id => id in quizMine);
  return 'نتيجتك في المادة: ' + done.filter(id => quizMine[id]).length + ' / ' + done.length;
}
function renderQuiz(){
  $('quizScore').textContent = subjScore();
  $('quizOpts').innerHTML = '';
  $('quizExp').textContent = '';
  $('quizNext').classList.add('hidden');
  quizAnswered = false;
  if(quizIdx >= quizList.length){
    const pct = sessN ? Math.round(100 * sessOk / sessN) : null;
    let extra = '';
    if(quizRetry && pct !== null){
      const k = bestKey(quizSubject, quizLessonKey);
      const old = localStorage.getItem(k);
      if(old == null || pct > Number(old)) localStorage.setItem(k, String(pct));
      extra = ' نتيجتك ' + sessOk + '/' + sessN + ' (' + pct + '%). أفضل نتيجة ليك: ' + localStorage.getItem(k) + '%.';
    }
    $('quizQ').textContent = 'خلصت 🎉' + extra;
    const again = document.createElement('button');
    again.className = 'amber';
    again.textContent = '🔁 أعيد الحل من الأول';
    again.onclick = () => startLesson(quizLessonKey, true);
    $('quizOpts').appendChild(again);
    return;
  }
  const q = quizList[quizIdx];
  $('quizQ').textContent = '(' + (quizIdx + 1) + '/' + quizList.length + ') ' + q.question;
  const opts = Array.isArray(q.options) ? q.options : [];
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'ghost';
    b.style.direction = 'ltr'; b.style.textAlign = 'left';
    b.textContent = o;
    b.onclick = () => pickAns(i, b);
    $('quizOpts').appendChild(b);
  });
}
async function pickAns(i, btn){
  if(quizAnswered) return;
  quizAnswered = true;
  const q = quizList[quizIdx];
  const ok = i === q.answer;
  const btns = $('quizOpts').querySelectorAll('button');
  btns.forEach((b, k) => { if(k === q.answer){ b.style.background = '#22c55e'; b.style.color = '#052e16'; } });
  if(!ok){ btn.style.background = '#ef4444'; btn.style.color = '#fff'; }
  $('quizExp').textContent = (ok ? '✅ صح. ' : '❌ غلط. ') + (q.explanation || '');
  quizMine[q.id] = ok;
  sessN++; if(ok) sessOk++;
  $('quizScore').textContent = subjScore();
  $('quizNext').classList.remove('hidden');
  await sb.from('quiz_answers').upsert({ qid: q.id, nickname: nick, correct: ok }, { onConflict: 'qid,nickname' });
  loadQuizBoard();
}
function nextQ(){ quizIdx++; renderQuiz(); }
async function loadQuizBoard(){
  const { data } = await sb.from('quiz_answers').select('nickname, correct').limit(10000);
  const agg = {};
  (data || []).forEach(a => { const o = agg[a.nickname] || (agg[a.nickname] = { ok: 0, n: 0 }); o.n++; if(a.correct) o.ok++; });
  const rows = Object.keys(agg).map(k => ({ n: k, ok: agg[k].ok, t: agg[k].n })).sort((a, b) => b.ok - a.ok || a.t - b.t).slice(0, 10);
  const box = $('quizBoard');
  box.innerHTML = '';
  rows.forEach((r, i) => {
    const d = document.createElement('div'); d.className = 'row';
    const l = document.createElement('span'); l.textContent = (i + 1) + '. ' + r.n;
    const v = document.createElement('span'); v.className = 'gold'; v.textContent = r.ok + ' / ' + r.t;
    d.appendChild(l); d.appendChild(v); box.appendChild(d);
  });
}

// ---------- نبضة الحضور + احتساب الدقايق لو التطبيق اتقفل ----------
const STALE_MS = 4 * 60000;
async function heartbeat(){
  if(!camp || !joined) return;
  await sb.from('participants').update({ last_seen: new Date().toISOString() })
    .eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null);
}
async function closeStaleMine(){
  const { data: mine } = await sb.from('participants').select('*')
    .eq('camp_id', camp.id).eq('nickname', nick).is('left_at', null);
  let open = false;
  for(const row of (mine || [])){
    const seen = new Date(row.last_seen || row.joined_at).getTime();
    if(Date.now() - seen > STALE_MS){
      const mins = Math.round((seen - new Date(row.joined_at).getTime()) / 60000);
      await sb.from('participants').update({ left_at: new Date(seen).toISOString() }).eq('id', row.id);
      if(mins >= 1) await addStats(mins);
    } else open = true;
  }
  return open;
}
setInterval(() => { heartbeat(); if(camp && !$('campScreen').classList.contains('hidden')) refreshList(); }, 60000);
document.addEventListener('visibilitychange', () => { if(!document.hidden){ heartbeat(); if(camp && !$('campScreen').classList.contains('hidden')) refreshList(); } });


// ====== إضافات آمنة: تسجيل أول دخول + إشعار التحديث + إحصائيات الأدمن ======
const APP_VER = '11';
(function(){
  // 1) تسجيل الاسم أول ما يدخل (مرة واحدة لكل جهاز) - أي فشل يتجاهل بصمت
  try {
    const _boot = boot;
    boot = function(){
      try {
        if(nick && localStorage.getItem('ttt_tracked') !== nick){
          sb.from('app_visitors').insert({ nickname: nick })
            .then(r => { if(r && (!r.error || r.error.code === '23505')) localStorage.setItem('ttt_tracked', nick); }, () => {});
        }
      } catch(e) {}
      return _boot.apply(this, arguments);
    };
  } catch(e) {}

  // 2) إشعار "تم عمل تحديث جديد" مرة واحدة بعد كل تحديث
  try {
    const old = localStorage.getItem('ttt_ver');
    if(old !== APP_VER){
      localStorage.setItem('ttt_ver', APP_VER);
      if(old !== null || localStorage.getItem('ttt_nick')){
        const d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:12px;left:12px;right:12px;max-width:440px;margin:0 auto;z-index:70;background:#1e293b;border:2px solid #fbbf24;border-radius:16px;padding:14px 16px;text-align:center;color:#f1f5f9;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:1rem;line-height:1.8';
        d.textContent = '✨ تم عمل تحديث جديد للتطبيق ✨ (دوس للإغلاق)';
        d.onclick = () => d.remove();
        document.body.appendChild(d);
        setTimeout(() => { try { d.remove(); } catch(e) {} }, 9000);
      }
    }
  } catch(e) {}

  // 3) إحصائيات الأدمن: كارت صغير يتضاف فوق شاشة الأدمن
  try {
    const _sa = showAdmin;
    showAdmin = function(){
      const r = _sa.apply(this, arguments);
      try { visitorStats(); } catch(e) {}
      return r;
    };
  } catch(e) {}
})();
async function visitorStats(){
  try {
    const scr = $('adminScreen');
    if(!scr) return;
    let c = $('visStats');
    if(!c){
      c = document.createElement('div');
      c.className = 'card'; c.id = 'visStats';
      scr.insertBefore(c, scr.firstChild);
    }
    const { data, error } = await sb.rpc('visitor_stats');
    if(error || !data){ c.classList.add('hidden'); return; }
    c.classList.remove('hidden');
    c.innerHTML = '<h3 class="sec">👥 اللي دخلوا التطبيق</h3>' +
      '<div class="row"><span>إجمالي اللي دخلوا</span><span class="gold">' + data.entered + '</span></div>' +
      '<div class="row"><span>دخلوا النهاردة</span><span class="gold">' + data.today + '</span></div>' +
      '<div class="row"><span>نشيطين (جاوبوا أو ذاكروا)</span><span class="gold">' + data.active + '</span></div>' +
      '<div class="row"><span>غير نشيطين (دخلوا بس)</span><span class="gold">' + data.inactive + '</span></div>';
  } catch(e) {}
}

// البداية
showMain();
