const Accounts=(()=>{
 let user=null,polling=false,loggingOut=false;
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function api(path,options={}){
  const requestUser=user;
  const response=await fetch(path,{method:options.method||'GET',credentials:'same-origin',headers:options.body?{'Content-Type':'application/json'}:{},body:options.body?JSON.stringify(options.body):undefined});
  let data;try{data=await response.json();}catch{throw new Error('Server belum merespons. Coba lagi sebentar.');}
  if(!response.ok){const error=new Error(data.error||'Permintaan belum berhasil.');error.status=response.status;
   if(response.status===401&&path!=='/api/login'&&user&&user===requestUser){user=null;completed=[];quizPending=false;closeModal();window.gameMusic?.stop();renderLogin('Sesi berakhir. Silakan masuk lagi.');}
   throw error;
  }return data;
 }
 function updateProgress(rows){completed=[...new Set((rows||[]).map(row=>row.level-1).filter(i=>Number.isInteger(i)&&i>=0&&i<heroes.length))].sort((a,b)=>a-b);}
 function bar(){return user?`<div class="account-bar"><div><span class="account-avatar">${user.role==='admin'?'✿':'☀'}</span><span><b>${esc(user.name)}</b><small>${user.role==='admin'?'Admin pendamping':'Progres kelompok tersimpan di server'}</small></span></div><button class="account-out" data-account-logout>Logout</button></div>`:'';}
 function bind(){document.querySelectorAll('[data-account-logout]').forEach(b=>b.onclick=logout);}
 async function logout(){
  if(loggingOut)return;loggingOut=true;
  document.querySelectorAll('[data-account-logout]').forEach(button=>button.disabled=true);
  try{
   await api('/api/logout',{method:'POST',body:{}});
   user=null;completed=[];quizPending=false;challenge=null;startRequest++;
   clearTimeout(finishTimer);clearTimeout(successTimer);closeModal();
   window.gameMusic?.stop();renderLogin();
  }catch(error){toast(error.message);}
  finally{loggingOut=false;document.querySelectorAll('[data-account-logout]').forEach(button=>button.disabled=false);}
 }
 function renderLogin(message=''){
  clearTimeout(finishTimer);clearTimeout(successTimer);view='login';document.body.classList.remove('playing');document.body.classList.add('auth-screen');
  main.innerHTML=`<section class="login-card"><div class="login-flower">✿</div><div class="eyebrow">BELAJAR HEBAT, BERMAIN BERSAMA</div><h1>Halo, kelompok<br><em>penjelajah!</em></h1><p>Masuk untuk melanjutkan petualangan kelompokmu.</p><form id="login-form"><label>ID akun<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Contoh: kelompok-matahari" required minlength="3" maxlength="32"></label><label>Kata sandi<input name="password" type="password" autocomplete="current-password" placeholder="Kata sandi dari pendamping" required minlength="8" maxlength="128"></label><p class="form-status" id="login-status" role="status">${esc(message)}</p><button class="button wide" type="submit">Masuk dan bermain</button></form><p class="login-note">Akun kelompok dibuat oleh admin pendamping.<br>Pakai akun yang sama untuk berbagi progres.</p></section>`;
  $('#login-form').onsubmit=async event=>{
   event.preventDefault();window.gameMusic?.startIfEnabled();const form=event.currentTarget,submit=form.querySelector('button[type="submit"]');submit.disabled=true;$('#login-status').textContent='Sedang masuk…';
   try{const data=await api('/api/login',{method:'POST',body:{username:form.elements.username.value,password:form.elements.password.value}});user=data.user;updateProgress(data.progress);document.body.classList.remove('auth-screen');if(user.role==='admin')await renderAdmin();else renderHome();}
   catch(error){if($('#login-status'))$('#login-status').textContent=error.message;submit.disabled=false;}
  };
 }
 function passwordForm(){
  openModal(`<h2>Ganti kata sandi</h2><form id="password-form"><label>Kata sandi saat ini<input name="current" type="password" autocomplete="current-password" required maxlength="128"></label><label>Kata sandi baru<input name="next" type="password" autocomplete="new-password" required minlength="8" maxlength="128"></label><p id="password-status" class="form-status" role="status"></p><button class="button wide">Simpan kata sandi</button></form>`);
  $('#password-form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;try{await api('/api/password',{method:'POST',body:{currentPassword:form.elements.current.value,newPassword:form.elements.next.value}});closeModal();toast('Kata sandi berhasil diganti.');}catch(error){$('#password-status').textContent=error.message;button.disabled=false;}};
 }
 const date=t=>t?new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(t*1000)):'Belum bermain';
 async function renderAdmin(){
  if(!user||user.role!=='admin')return;
  setNav('admin');document.body.classList.remove('auth-screen');main.innerHTML=`${bar()}<div class="admin-heading"><div><div class="eyebrow">RUANG PENDAMPING</div><h1>Petualangan kelompok</h1><p>Pantau langkah kecil dan rayakan usahanya.</p></div></div><p role="status">Memuat progres kelompok…</p>`;bind();
  try{const data=await api('/api/admin/groups');if(!user||view!=='admin')return;drawAdmin(data.groups);}catch(error){if(user&&view==='admin'){main.innerHTML+=`<p class="form-status" role="status">${esc(error.message)}</p><button id="retry-admin" class="button">Coba lagi</button>`;$('#retry-admin').onclick=renderAdmin;}}
 }
 function drawAdmin(groups){
  const stars=groups.reduce((sum,g)=>sum+g.progress.length*3,0),finished=groups.filter(g=>g.progress.length===6).length;
  main.innerHTML=`${bar()}<div class="admin-heading"><div><div class="eyebrow">RUANG PENDAMPING</div><h1>Petualangan kelompok</h1><p>Progres tersimpan dan dibagikan antarperangkat.</p></div><div class="admin-actions"><button id="new-group" class="button">+ Buat kelompok</button><button id="refresh-admin" class="button secondary">Segarkan</button><button id="admin-password" class="button secondary">Ganti kata sandi</button></div></div><section class="admin-stats"><div><b>${groups.length}</b><span>Kelompok</span></div><div><b>${stars}</b><span>Bintang terkumpul</span></div><div><b>${finished}</b><span>Kelompok tamat</span></div></section><section class="admin-groups">${groups.length?groups.map(g=>`<article class="group-progress"><div class="group-heading"><div><h2>${esc(g.name)}</h2><span>ID: ${esc(g.username)}</span></div><b class="group-stars">★ ${g.progress.length*3}/18</b></div><div class="group-levels">${heroes.map((h,i)=>{const p=g.progress.find(p=>p.level===i+1);return `<div class="group-level ${p?'done':''}" title="${esc(h.name)}${p?' · '+esc(date(p.completed_at)):''}"><b>${p?'✓':i+1}</b><span>Level ${i+1}</span><small>${i<2?'4':'9'} keping</small></div>`;}).join('')}</div><div class="track"><div style="width:${g.progress.length/6*100}%"></div></div><p>${g.progress.length}/6 tokoh dikenal · ${g.attempts.reduce((sum,a)=>sum+a.wrong_answers,0)} kali mencoba jawaban lain</p><small>Aktivitas terakhir: ${esc(date(g.lastSeen))} WIB</small></article>`).join(''):`<div class="empty-groups"><span>🌱</span><h2>Mulai kelompok pertama</h2><p>Buat akun lalu bagikan ID dan kata sandinya kepada pendamping kelompok.</p></div>`}</section><p class="admin-updated">Diperbarui ${esc(date(Date.now()/1000))} WIB · Otomatis setiap 15 detik.</p>`;
  bind();$('#new-group').onclick=newGroup;$('#refresh-admin').onclick=renderAdmin;$('#admin-password').onclick=passwordForm;
 }
 function newGroup(){
  openModal(`<h2>Buat akun kelompok</h2><p>Gunakan nama kelompok, tanpa nama lengkap anak.</p><form id="group-form"><label>Nama kelompok<input name="name" placeholder="Kelompok Matahari" required minlength="2" maxlength="60"></label><label>ID untuk masuk<input name="username" placeholder="kelompok-matahari" autocomplete="off" autocapitalize="none" pattern="[a-z0-9][a-z0-9_-]{2,31}" required maxlength="32"></label><label>Kata sandi kelompok<input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128"></label><p id="group-status" class="form-status" role="status"></p><button class="button wide" type="submit">Buat akun kelompok</button></form>`);
  $('#group-form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;try{const username=form.elements.username.value;await api('/api/admin/groups',{method:'POST',body:{name:form.elements.name.value,username,password:form.elements.password.value}});openModal(`<div class="modal-emoji">☀</div><h2>Akun kelompok siap!</h2><p>ID masuk: <b>${esc(username)}</b></p><p>Bagikan ID dan kata sandi yang baru Anda buat kepada pendamping kelompok. Semua perangkat yang memakai akun ini berbagi progres yang sama.</p><button id="group-created" class="button wide">Lihat daftar kelompok</button>`);$('#group-created').onclick=()=>{closeModal();renderAdmin();};}catch(error){$('#group-status').textContent=error.message;button.disabled=false;}};
 }
 async function init(){
  document.body.classList.add('auth-screen');main.innerHTML='<div class="loading-session" role="status">✿ Menyiapkan taman belajar…</div>';
  try{const data=await api('/api/me');user=data.user;updateProgress(data.progress);document.body.classList.remove('auth-screen');if(user.role==='admin')await renderAdmin();else renderHome();}
  catch(error){renderLogin(error.status===401?'':error.message);}
 }
 setInterval(async()=>{
  if(!user||polling||document.hidden||modal.open)return;polling=true;const accountId=user.id;
  try{if(user.role==='admin'&&view==='admin'){const data=await api('/api/admin/groups');if(view==='admin'&&user?.id===accountId)drawAdmin(data.groups);}else if(user.role==='group'){const data=await api('/api/me');if(user?.id!==accountId)return;const previous=completed.join(',');updateProgress(data.progress);if(previous!==completed.join(',')){if(view==='explore')renderHome();else if(view==='collection')renderCollection();}}}catch{}finally{polling=false;}
 },15000);
 return{api,init,bar,bind,updateProgress,passwordForm,renderLogin,renderAdmin,get user(){return user;}};
})();
