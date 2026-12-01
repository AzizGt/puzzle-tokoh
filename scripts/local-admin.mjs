import fs from 'node:fs';
import {hashPassword} from '../worker/api.mjs';
import {createDatabase} from './local-db.mjs';
const raw=fs.readFileSync(0,'utf8').trim();
if(raw.length<8||raw.length>128)throw new Error('Masukkan kata sandi 8–128 karakter melalui stdin.');
const hash=await hashPassword(raw);
const config=fs.existsSync('.dev-vars.json')?JSON.parse(fs.readFileSync('.dev-vars.json','utf8')):{};
fs.writeFileSync('.dev-vars.json',JSON.stringify({...config,ADMIN_BOOTSTRAP_HASH:hash})+'\n',{mode:0o600});
fs.mkdirSync('.local',{recursive:true});
const db=createDatabase('.local/taman.db');
try{
 if(!db.sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='accounts'").get())db.sql.exec(fs.readFileSync(new URL('../drizzle/0000_groups.sql',import.meta.url),'utf8'));
 const t=Math.floor(Date.now()/1000);
 // Provision the account itself so a running local server immediately sees it.
 db.sql.prepare("INSERT INTO accounts (id,username,display_name,password_hash,role,created_at,last_seen) VALUES (?,?,?,?,?,?,?) ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash,role='admin'").run(crypto.randomUUID(),'admin','Admin Pendamping',hash,'admin',t,0);
 db.sql.prepare("DELETE FROM sessions WHERE account_id IN (SELECT id FROM accounts WHERE username = 'admin')").run();
 const bytes=new TextEncoder().encode('local:admin');
 const key='login:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 db.sql.prepare('DELETE FROM login_limits WHERE key = ?').run(key);
}finally{db.close();}
console.log('Admin lokal siap. ID: admin. Kata sandi sesuai input. Server yang sedang berjalan bisa langsung digunakan.');
