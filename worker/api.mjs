const ANSWERS=[0,0,1,2,1,1];
const COOKIE='taman_session';
const encoder=new TextEncoder();
const now=()=>Math.floor(Date.now()/1000);
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const unhex=text=>Uint8Array.from(text.match(/../g)||[],x=>parseInt(x,16));
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const digest=async text=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(text)));
class ApiError extends Error { constructor(status,message){super(message);this.status=status;} }
function json(data,status=200,extra={}){
 return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
}
async function body(request){
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw new ApiError(415,'Gunakan format JSON.');
 const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'Data belum lengkap.');
 const chunks=[];let length=0;
 for(;;){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>8192){await reader.cancel();throw new ApiError(413,'Data terlalu panjang.');}chunks.push(value);}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 try{const value=JSON.parse(new TextDecoder().decode(bytes));if(!value||Array.isArray(value)||typeof value!=='object')throw Error();return value;}catch{throw new ApiError(400,'Data tidak valid.');}
}
export async function hashPassword(password){
 const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const hash=await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(salt),iterations:100000,hash:'SHA-256'},key,256);
 return `pbkdf2$100000$${salt}$${hex(hash)}`;
}
async function verifyPassword(password,stored){
 const [kind,rounds,salt,expected]=String(stored).split('$');
 if(kind!=='pbkdf2'||rounds!=='100000'||!/^\w{32}$/.test(salt)||!/^\w{64}$/.test(expected))return false;
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const result=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(salt),iterations:100000,hash:'SHA-256'},key,256));
 let different=0;const target=unhex(expected);for(let i=0;i<result.length;i++)different|=result[i]^target[i];return different===0;
}
function password(value){if(typeof value!=='string'||value.length<8||value.length>128)throw new ApiError(400,'Kata sandi harus 8–128 karakter.');return value;}
function username(value){if(typeof value!=='string'||!/^[a-z0-9][a-z0-9_-]{2,31}$/.test(value.toLowerCase().trim()))throw new ApiError(400,'ID akun: 3–32 huruf kecil, angka, tanda hubung, atau garis bawah.');return value.toLowerCase().trim();}
const accountView=a=>({id:a.id,username:a.username,name:a.display_name,role:a.role});
async function progress(db,id){return (await db.prepare('SELECT level, completed_at FROM progress WHERE account_id = ? ORDER BY level').bind(id).all()).results;}
async function authenticate(request,db){
 const raw=request.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
 if(!raw||!/^[a-f0-9]{64}$/.test(raw))throw new ApiError(401,'Silakan masuk ke akun kelompok.');
 const hash=await digest(raw);
 const a=await db.prepare('SELECT a.*, s.token_hash AS session_hash FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_at > ?').bind(hash,now()).first();
 if(!a)throw new ApiError(401,'Sesi berakhir. Silakan masuk lagi.');return a;
}
function cookie(request,value,age){return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(request.url).protocol==='https:'?'; Secure':''}`;}
async function limit(db,key,max,seconds){
 const t=now();const row=await db.prepare('INSERT INTO login_limits (key, attempts, expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN login_limits.expires_at <= ? THEN 1 ELSE login_limits.attempts + 1 END, expires_at = CASE WHEN login_limits.expires_at <= ? THEN excluded.expires_at ELSE login_limits.expires_at END RETURNING attempts').bind(key,t+seconds,t,t).first();
 if(row.attempts>max)throw new ApiError(429,'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.');
}
export async function handleApi(request,env){
 try{
  if(!env.DB)throw new ApiError(503,'Penyimpanan sedang disiapkan. Coba lagi sebentar.');
  const url=new URL(request.url),db=env.DB,path=url.pathname;
  if(!['GET','POST'].includes(request.method))throw new ApiError(405,'Metode tidak diizinkan.');
  if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)throw new ApiError(403,'Permintaan harus berasal dari halaman permainan.');
  if(path==='/api/login'&&request.method==='POST'){
   const input=await body(request),name=username(input.username),pass=password(input.password);
   const ip=request.headers.get('CF-Connecting-IP')||'local';
   await limit(db,'login:'+await digest(ip+':'+name),10,900);
   await limit(db,'ip:'+await digest(ip),100,900);
   let a=await db.prepare('SELECT * FROM accounts WHERE username = ?').bind(name).first();
   if(!a&&name==='admin'&&env.ADMIN_BOOTSTRAP_HASH&&await verifyPassword(pass,env.ADMIN_BOOTSTRAP_HASH)){
    const t=now();await db.prepare('INSERT OR IGNORE INTO accounts (id,username,display_name,password_hash,role,created_at,last_seen) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'admin','Admin Pendamping',env.ADMIN_BOOTSTRAP_HASH,'admin',t,t).run();
    a=await db.prepare('SELECT * FROM accounts WHERE username = ?').bind(name).first();
   }
   if(!a||!await verifyPassword(pass,a.password_hash))throw new ApiError(401,'ID akun atau kata sandi belum tepat.');
   const raw=token(),hash=await digest(raw),t=now();
   await db.batch([
    db.prepare('INSERT INTO sessions (token_hash,account_id,expires_at) VALUES (?,?,?)').bind(hash,a.id,t+604800),
    db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?').bind(t,a.id),
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(t),
    db.prepare('DELETE FROM challenges WHERE expires_at <= ?').bind(t),
    db.prepare('DELETE FROM login_limits WHERE expires_at <= ?').bind(t)
   ]);
   return json({user:accountView(a),progress:await progress(db,a.id)},200,{'Set-Cookie':cookie(request,raw,604800)});
  }
  const a=await authenticate(request,db);
  if(path==='/api/me'&&request.method==='GET')return json({user:accountView(a),progress:await progress(db,a.id)});
  if(path==='/api/logout'&&request.method==='POST'){
   await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(a.session_hash).run();
   return json({ok:true},200,{'Set-Cookie':cookie(request,'',0)});
  }
  if(path==='/api/password'&&request.method==='POST'){
   const input=await body(request);const next=password(input.newPassword);
   if(typeof input.currentPassword!=='string'||!await verifyPassword(input.currentPassword,a.password_hash))throw new ApiError(400,'Kata sandi saat ini belum tepat.');
   await db.batch([
    db.prepare('UPDATE accounts SET password_hash = ? WHERE id = ?').bind(await hashPassword(next),a.id),
    db.prepare('DELETE FROM sessions WHERE account_id = ? AND token_hash <> ?').bind(a.id,a.session_hash)
   ]);return json({ok:true});
  }
  if(path.startsWith('/api/admin/')){
   if(a.role!=='admin')throw new ApiError(403,'Halaman ini hanya untuk admin.');
   if(path==='/api/admin/groups'&&request.method==='GET'){
    const groups=(await db.prepare("SELECT id,username,display_name,created_at,last_seen FROM accounts WHERE role = 'group' ORDER BY created_at DESC").all()).results;
    const results=(await db.prepare('SELECT p.account_id,p.level,p.completed_at,COALESCE(a.wrong_answers,0) AS wrong_answers FROM progress p LEFT JOIN attempts a ON a.account_id=p.account_id AND a.level=p.level').all()).results;
    const attempts=(await db.prepare('SELECT account_id,level,wrong_answers FROM attempts').all()).results;
    return json({groups:groups.map(g=>({...accountView({...g,role:'group'}),createdAt:g.created_at,lastSeen:g.last_seen,progress:results.filter(p=>p.account_id===g.id).map(({account_id,...p})=>p),attempts:attempts.filter(p=>p.account_id===g.id).map(({account_id,...p})=>p)}))});
   }
   if(path==='/api/admin/groups'&&request.method==='POST'){
    const input=await body(request),name=username(input.username),pass=password(input.password);
    if(name==='admin')throw new ApiError(400,'ID admin tidak bisa dipakai kelompok.');
    const display=typeof input.name==='string'?input.name.trim():'';
    if(display.length<2||display.length>60)throw new ApiError(400,'Nama kelompok harus 2–60 karakter.');
    if(await db.prepare('SELECT id FROM accounts WHERE username = ?').bind(name).first())throw new ApiError(409,'ID kelompok sudah dipakai. Pilih ID lain.');
    const id=crypto.randomUUID(),t=now();
    try{await db.prepare('INSERT INTO accounts (id,username,display_name,password_hash,role,created_at,last_seen) VALUES (?,?,?,?,?,?,?)').bind(id,name,display,await hashPassword(pass),'group',t,0).run();}catch(error){if(String(error).includes('UNIQUE'))throw new ApiError(409,'ID kelompok sudah dipakai.');throw error;}
    return json({user:{id,username:name,name:display,role:'group'}},201);
   }
  }
  if(path.startsWith('/api/puzzle/')){
   if(a.role!=='group')throw new ApiError(403,'Gunakan akun kelompok untuk bermain.');
   if(request.method!=='POST')throw new ApiError(405,'Gunakan POST.');
   const input=await body(request),level=input.level;
   if(!Number.isInteger(level)||level<1||level>6)throw new ApiError(400,'Level tidak valid.');
   if(level>1&&!await db.prepare('SELECT level FROM progress WHERE account_id = ? AND level = ?').bind(a.id,level-1).first())throw new ApiError(403,'Selesaikan level sebelumnya dahulu.');
   if(path==='/api/puzzle/start'){
    const raw=token();await db.prepare('INSERT INTO challenges (token_hash,session_hash,level,expires_at) VALUES (?,?,?,?)').bind(await digest(raw),a.session_hash,level,now()+7200).run();
    await db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?').bind(now(),a.id).run();
    return json({challenge:raw,pieces:level<=2?4:9,progress:await progress(db,a.id)});
   }
   if(path==='/api/puzzle/answer'){
    if(typeof input.challenge!=='string'||!/^[a-f0-9]{64}$/.test(input.challenge)||!Number.isInteger(input.answer)||input.answer<0||input.answer>2)throw new ApiError(400,'Pilihan jawaban tidak valid.');
    const hash=await digest(input.challenge);
    if(!await db.prepare('SELECT level FROM challenges WHERE token_hash = ? AND session_hash = ? AND level = ? AND expires_at > ?').bind(hash,a.session_hash,level,now()).first())throw new ApiError(409,'Tantangan berakhir. Silakan ulangi puzzle.');
    if(input.answer!==ANSWERS[level-1]){
     await db.prepare('INSERT INTO attempts (account_id,level,wrong_answers) VALUES (?,?,1) ON CONFLICT(account_id,level) DO UPDATE SET wrong_answers=attempts.wrong_answers+1').bind(a.id,level).run();
     return json({correct:false});
    }
    const t=now();await db.batch([
     db.prepare('INSERT INTO progress (account_id,level,completed_at) VALUES (?,?,?) ON CONFLICT(account_id,level) DO NOTHING').bind(a.id,level,t),
     db.prepare('UPDATE accounts SET last_seen = ? WHERE id = ?').bind(t,a.id),
     db.prepare('DELETE FROM challenges WHERE token_hash = ?').bind(hash)
    ]);
    return json({correct:true,progress:await progress(db,a.id)});
   }
  }
  throw new ApiError(404,'Halaman tidak ditemukan.');
 }catch(error){
  if(error instanceof ApiError)return json({error:error.message},error.status);
  console.error('API failure',error.name,error.message);return json({error:'Server belum bisa memproses. Coba lagi sebentar.'},500);
 }
}
