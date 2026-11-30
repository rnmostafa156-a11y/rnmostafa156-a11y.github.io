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
    overlay.innerHTML='<section id="tttProfileCard" role="dialog" aria-modal="true" aria-label="ملفي الشخصي"><div class="tttPHead"><strong>👤 ملف الطالب</strong><button type="button" class="secondary" id="tttPClose">إغلاق</button></div><div id="tttPAvatar" class="tttPAvatar">👤</div><div style="text-align:center;font-weight:800" id="tttPName"></div><div style="text-align:center;margin:8px 0"><button type="button" class="secondary" id="tttPChoose">تغيير الصورة</button><input id="tttPFile" type="file" accept="image/jpeg,image/png,image/webp" hidden></div><div class="tttPNote" style="text-align:center;margin:5px 0 16px">صورتك وبياناتك التعريفية</div><label for="tttPBio">نبذة قصيرة (حتى 160 حرفًا)</label><textarea id="tttPBio" maxlength="160" placeholder="اكتب نبذة بسيطة عنك..."></textarea><div class="tttPNote" id="tttPCount" style="text-align:left;margin-top:4px">0 / 160</div><div class="tttPNote" style="margin:12px 0">رفع الصورة الشخصية سيتاح بعد تفعيل خدمة رفع آمنة تتحقق من ملكية الحساب.</div><div style="display:flex;gap:8px;margin-top:14px"><button type="button" id="tttPSave" style="flex:1">حفظ النبذة</button><button type="button" class="secondary" id="tttPEditName">تعديل الاسم</button></div><div id="tttPStatus" class="tttPNote" aria-live="polite" style="margin-top:10px"></div></section>';
    document.body.appendChild(overlay);
    const $=id=>document.getElementById(id);
    const nickNow=()=>{try{return localStorage.getItem('ttt_nick')||''}catch(e){return ''}};
    const tokenNow=()=>{try{return localStorage.getItem('ttt_dev')||''}catch(e){return ''}};
    const close=()=>overlay.classList.remove('on');
    $('tttPClose').onclick=close;
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    $('tttPChoose').onclick=()=>$('tttPFile').click();\n    $('tttPFile').onchange=async()=>{const file=$('tttPFile').files&&$('tttPFile').files[0];if(!file)return;if(!/^image\\/(jpeg|png|webp)$/.test(file.type)||file.size>8*1024*1024){$('tttPStatus').textContent='اختار صورة JPG أو PNG أو WEBP وحجمها أقل من 8 ميجا.';return}try{$('tttPStatus').textContent='بجهّز الصورة...';const data=await compressImage(file);const tok=tokenNow(),n=nickNow();if(tok.length<16)throw Error('device');const r=await sb.functions.invoke('student-avatar',{body:{nickname:n,token:tok,contentType:data.type,imageBase64:data.data}});if(r.error||!r.data||!r.data.ok)throw Error(r.data&&r.data.error||'upload');$('tttPAvatar').style.backgroundImage='url("'+r.data.avatar_url.replace(/"/g,'%22')+'")';$('tttPAvatar').style.backgroundSize='cover';$('tttPAvatar').textContent='';$('tttPStatus').textContent='تم تحديث صورتك الشخصية ✅';$('tttPFile').value='';try{window.dispatchEvent(new Event('ttt-profile-updated'))}catch(e){}}catch(e){$('tttPStatus').textContent='رفع الصورة لم يكتمل. تأكد من نشر وظيفة student-avatar في Supabase.'}};\n    $('tttPEditName').onclick=()=>{const b=$('editNameBtn');if(b)b.click();else alert('زر تعديل الاسم غير متاح دلوقتي')};
    $('tttPBio').addEventListener('input',()=>{$('tttPCount').textContent=$('tttPBio').value.length+' / 160'});
    async function compressImage(file){const img=await new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);resolve(i)};i.onerror=reject;i.src=u});const max=480,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.82));const chosen=blob||await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));const type=chosen.type||'image/jpeg';const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(chosen)});return {type,data};}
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
    async function decorateRows(selector){try{const nodes=Array.from(document.querySelectorAll(selector));const names=[...new Set(nodes.map(n=>n.textContent.trim().replace(/^[🥇🥈🥉\\d.\\s]+/, '').replace(/\\s*\\(أنت\\)$/, '')).filter(Boolean))];if(!names.length)return;const r=await sb.from('student_profiles').select('nickname,avatar_path,bio').in('nickname',names);if(r.error||!r.data)return;const by={};r.data.forEach(x=>by[x.nickname]=x);nodes.forEach(node=>{const name=node.textContent.trim().replace(/^[🥇🥈🥉\\d.\\s]+/, '').replace(/\\s*\\(أنت\\)$/, '');const p=by[name];if(!p)return;node.title=p.bio||name;if(p.avatar_path&&!node.querySelector('.tttMiniAvatar')){const u=sb.storage.from('student-avatars').getPublicUrl(p.avatar_path).data.publicUrl;const im=document.createElement('img');im.className='tttMiniAvatar';im.src=u;im.alt='';im.loading='lazy';im.style.cssText='width:25px;height:25px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-inline:5px;border:1px solid var(--gold,#c99a1c)';node.prepend(im)}})}catch(e){}}
    try{const oldList=window.refreshList;if(typeof oldList==='function')window.refreshList=async function(){const r=await oldList.apply(this,arguments);await decorateRows('#plist li span:first-child');return r}}catch(e){}
    try{const oldBoard=window.refreshBoard;if(typeof oldBoard==='function')window.refreshBoard=async function(){const r=await oldBoard.apply(this,arguments);await decorateRows('#board .row span:first-child');return r}}catch(e){}
    window.addEventListener('ttt-profile-updated',()=>{try{if(typeof refreshBoard==='function')refreshBoard();if(typeof refreshList==='function'&&typeof camp!=='undefined'&&camp)refreshList()}catch(e){}});
  } catch(e) {}
})();