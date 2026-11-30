/* Student profile UI for Together To The Top.
   Requires sql/student_profiles_setup.sql to be run manually first.
   Avatar upload stays disabled until a token-verified server endpoint exists. */
(function(){
  'use strict';
  try {
    if (window.__tttStudentProfile) return;
    window.__tttStudentProfile = true;
    const css = document.createElement('style');
    css.textContent = `
      #tttProfileOverlay{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.62);display:none;align-items:center;justify-content:center;padding:16px}
      #tttProfileOverlay.on{display:flex}
      #tttProfileCard{width:min(100%,430px);max-height:88vh;overflow:auto;border:1px solid var(--line,rgba(127,127,127,.25));border-radius:22px;padding:20px;background:var(--card,#fff);color:var(--text,inherit);box-shadow:0 18px 60px #0005}
      #tttProfileCard .tttPHead{display:flex;align-items:center;justify-content:space-between;gap:10px}
      #tttProfileCard .tttPAvatar{width:88px;height:88px;border-radius:50%;object-fit:cover;background:var(--line, #ddd);display:grid;place-items:center;margin:12px auto;border:3px solid var(--gold,#c99a1c)}
      #tttProfileCard input,#tttProfileCard textarea{width:100%;box-sizing:border-box;border:1px solid var(--line,#ccc);border-radius:12px;padding:12px;background:var(--bg,transparent);color:inherit;font:inherit}
      #tttProfileCard textarea{min-height:92px;resize:vertical}
      #tttProfileCard button{border:1px solid var(--line,#ccc);border-radius:12px;padding:10px 14px;background:var(--gold,#b7791f);color:#fff;font:inherit;font-weight:700;cursor:pointer}
      #tttProfileCard button.secondary{background:transparent;color:inherit}
      #tttProfileCard .tttPNote{font-size:.82rem;opacity:.72;line-height:1.7}
    `;
    document.head.appendChild(css);
    const overlay=document.createElement('div');
    overlay.id='tttProfileOverlay';
    overlay.innerHTML='<section id="tttProfileCard" role="dialog" aria-modal="true" aria-label="ملفي الشخصي"><div class="tttPHead"><strong>👤 ملف الطالب</strong><button type="button" class="secondary" id="tttPClose">إغلاق</button></div><div id="tttPAvatar" class="tttPAvatar">👤</div><div style="text-align:center;font-weight:800" id="tttPName"></div><div class="tttPNote" style="text-align:center;margin:5px 0 16px">صورتك وبياناتك التعريفية</div><label for="tttPBio">نبذة قصيرة (حتى 160 حرفًا)</label><textarea id="tttPBio" maxlength="160" placeholder="اكتب نبذة بسيطة عنك..."></textarea><div class="tttPNote" id="tttPCount" style="text-align:left;margin-top:4px">0 / 160</div><div class="tttPNote" style="margin:12px 0">رفع الصورة الشخصية سيتاح بعد تفعيل خدمة رفع آمنة تتحقق من ملكية الحساب.</div><div style="display:flex;gap:8px;margin-top:14px"><button type="button" id="tttPSave" style="flex:1">حفظ النبذة</button><button type="button" class="secondary" id="tttPEditName">تعديل الاسم</button></div><div id="tttPStatus" class="tttPNote" aria-live="polite" style="margin-top:10px"></div></section>';
    document.body.appendChild(overlay);
    const $=id=>document.getElementById(id);
    const nickNow=()=>{try{return localStorage.getItem('ttt_nick')||''}catch(e){return ''}};
    const tokenNow=()=>{try{return localStorage.getItem('ttt_dev')||''}catch(e){return ''}};
    const close=()=>overlay.classList.remove('on');
    $('tttPClose').onclick=close;
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    $('tttPEditName').onclick=()=>{const b=$('editNameBtn');if(b)b.click();else alert('زر تعديل الاسم غير متاح دلوقتي')};
    $('tttPBio').addEventListener('input',()=>{$('tttPCount').textContent=$('tttPBio').value.length+' / 160'});
    async function openProfile(){
      const n=nickNow();
      if(!n){alert('سجّل اسمك الأول من الصفحة الرئيسية');return}
      $('tttPName').textContent=n;
      $('tttPStatus').textContent='جارٍ تحميل بياناتك...';
      $('tttPBio').value='';$('tttPCount').textContent='0 / 160';
      $('tttPAvatar').textContent='👤';$('tttPAvatar').style.backgroundImage='none';
      overlay.classList.add('on');
      try{
        const r=await sb.from('student_profiles').select('bio,avatar_path').eq('nickname',n).maybeSingle();
        if(r.error) throw r.error;
        $('tttPBio').value=(r.data&&r.data.bio)||'';
        $('tttPCount').textContent=$('tttPBio').value.length+' / 160';
        if(r.data&&r.data.avatar_path){
          const u=sb.storage.from('student-avatars').getPublicUrl(r.data.avatar_path).data.publicUrl;
          $('tttPAvatar').style.backgroundImage='url("'+u.replace(/"/g,'%22')+'")';
          $('tttPAvatar').style.backgroundSize='cover';
          $('tttPAvatar').textContent='';
        }
        $('tttPStatus').textContent='';
      }catch(e){
        $('tttPStatus').textContent='تعذر تحميل الملف الشخصي. تأكد من تشغيل SQL الخاص بالبروفايل في Supabase.';
      }
    }
    $('tttPSave').onclick=async()=>{
      const n=nickNow(),tok=tokenNow(),bio=$('tttPBio').value.trim();
      if(!n||tok.length<16){$('tttPStatus').textContent='تعذر التحقق من جهازك. افتح التطبيق من جهازك المعتاد وحاول مرة أخرى.';return}
      $('tttPSave').disabled=true;$('tttPStatus').textContent='جارٍ الحفظ...';
      try{
        const r=await sb.rpc('save_student_profile',{p_nickname:n,p_bio:bio,p_tok:tok});
        if(r.error) throw r.error;
        if(r.data==='ok') $('tttPStatus').textContent='تم حفظ النبذة بنجاح ✅';
        else if(r.data==='denied') $('tttPStatus').textContent='التحقق من ملكية الاسم لم ينجح على هذا الجهاز.';
        else $('tttPStatus').textContent='لم يتم الحفظ ('+String(r.data||'unknown')+').';
      }catch(e){$('tttPStatus').textContent='الحفظ غير متاح. تأكد من تشغيل SQL الخاص بالبروفايل.'}
      finally{$('tttPSave').disabled=false}
    };
    window.showStudentProfile=openProfile;
  } catch(e) {}
})();