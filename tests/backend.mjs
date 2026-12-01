import assert from 'node:assert/strict';
import fs from 'node:fs';
import {handleApi,hashPassword} from '../worker/api.mjs';
import {createDatabase} from '../scripts/local-db.mjs';
const DB=createDatabase();DB.sql.exec(fs.readFileSync('drizzle/0000_groups.sql','utf8'));
const env={DB,ADMIN_BOOTSTRAP_HASH:await hashPassword('Admin-test-Secret-91')};
async function send(path,{method='GET',body,cookie,origin='https://puzzle.test',headers={}}={}){
 const response=await handleApi(new Request('https://puzzle.test'+path,{method,headers:{Origin:origin,...(body!==undefined?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env);
 return{status:response.status,data:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0],headers:response.headers};
}
const login=(username,password)=>send('/api/login',{method:'POST',body:{username,password}});
assert.equal((await send('/api/me')).status,401);
assert.equal((await login('admin','invalid-pass')).status,401);
const admin=await login('admin','Admin-test-Secret-91');assert.equal(admin.status,200);assert.equal(admin.data.user.role,'admin');
assert.match(admin.headers.get('Set-Cookie'),/HttpOnly/);assert.match(admin.headers.get('Set-Cookie'),/Secure/);assert.match(admin.headers.get('Set-Cookie'),/SameSite=Lax/);
assert.equal('password_hash' in admin.data.user,false);
for(const [name,username] of [['Kelompok Matahari','matahari'],['Kelompok Bintang','bintang']]){
 const result=await send('/api/admin/groups',{method:'POST',cookie:admin.cookie,body:{name,username,password:'Kelompok-123'}});assert.equal(result.status,201);
}
assert.equal((await send('/api/admin/groups',{method:'POST',cookie:admin.cookie,body:{name:'Duplikat',username:'matahari',password:'Kelompok-123'}})).status,409);
assert.equal((await send('/api/admin/groups',{method:'POST',cookie:admin.cookie,body:{name:'Salah',username:'admin',password:'Kelompok-123'}})).status,400);
const group=await login('matahari','Kelompok-123'),device=await login('matahari','Kelompok-123'),other=await login('bintang','Kelompok-123');
assert.equal(group.status,200);assert.equal(device.data.user.id,group.data.user.id);assert.notEqual(other.data.user.id,group.data.user.id);
assert.equal((await send('/api/admin/groups',{cookie:group.cookie})).status,403);
assert.equal((await send('/api/puzzle/start',{method:'POST',cookie:admin.cookie,body:{level:1}})).status,403);
assert.equal((await send('/api/puzzle/start',{method:'POST',cookie:group.cookie,body:{level:2}})).status,403);
const correct=[0,0,1,2,1,1];
for(let level=1;level<=6;level++){
 const start=await send('/api/puzzle/start',{method:'POST',cookie:group.cookie,body:{level}});assert.equal(start.status,200);assert.equal(start.data.pieces,level<=2?4:9);
 const challenge=start.data.challenge;
 assert.equal((await send('/api/puzzle/answer',{method:'POST',cookie:other.cookie,body:{level,challenge,answer:correct[level-1]}})).status,level===1?409:403);
 assert.equal((await send('/api/puzzle/answer',{method:'POST',cookie:device.cookie,body:{level,challenge,answer:correct[level-1]}})).status,409,'Challenge belongs to its device session');
 const wrong=await send('/api/puzzle/answer',{method:'POST',cookie:group.cookie,body:{level,challenge,answer:(correct[level-1]+1)%3}});assert.equal(wrong.data.correct,false);
 assert.equal((await send('/api/me',{cookie:group.cookie})).data.progress.length,level-1);
 const solved=await send('/api/puzzle/answer',{method:'POST',cookie:group.cookie,body:{level,challenge,answer:correct[level-1]}});assert.equal(solved.data.correct,true);assert.equal(solved.data.progress.length,level);
 assert.equal((await send('/api/puzzle/answer',{method:'POST',cookie:group.cookie,body:{level,challenge,answer:correct[level-1]}})).status,409,'No replay of consumed challenge');
 assert.equal((await send('/api/me',{cookie:device.cookie})).data.progress.length,level,'Same-group devices share progress');
 assert.equal((await send('/api/me',{cookie:other.cookie})).data.progress.length,0,'Separate groups stay isolated');
}
// Replaying a completed level does not award duplicate stars.
const replay=await send('/api/puzzle/start',{method:'POST',cookie:device.cookie,body:{level:1}});
assert.equal((await send('/api/puzzle/answer',{method:'POST',cookie:device.cookie,body:{level:1,challenge:replay.data.challenge,answer:0}})).data.progress.length,6);
const dashboard=await send('/api/admin/groups',{cookie:admin.cookie});assert.equal(dashboard.status,200);assert.equal(dashboard.data.groups.length,2);
assert.equal(dashboard.data.groups.find(g=>g.username==='matahari').progress.length*3,18);assert.equal(dashboard.data.groups.find(g=>g.username==='bintang').progress.length,0);
assert.equal(dashboard.data.groups.find(g=>g.username==='matahari').attempts.reduce((sum,p)=>sum+p.wrong_answers,0),6);
assert.equal(JSON.stringify(dashboard.data).includes('password_hash'),false);
assert.equal((await send('/api/puzzle/start',{method:'POST',cookie:group.cookie,body:{level:1},origin:'https://evil.test'})).status,403);
assert.equal((await send('/api/puzzle/start',{method:'POST',cookie:group.cookie,body:{level:7}})).status,400);
assert.equal((await send('/api/password',{method:'POST',cookie:group.cookie,body:{currentPassword:'wrong-pass',newPassword:'New-group-123'}})).status,400);
assert.equal((await send('/api/password',{method:'POST',cookie:group.cookie,body:{currentPassword:'Kelompok-123',newPassword:'New-group-123'}})).status,200);
assert.equal((await send('/api/me',{cookie:device.cookie})).status,401,'Password change revokes other sessions');
assert.equal((await login('matahari','Kelompok-123')).status,401);assert.equal((await login('matahari','New-group-123')).status,200);
assert.equal((await send('/api/logout',{method:'POST',cookie:group.cookie,body:{}})).status,200);assert.equal((await send('/api/me',{cookie:group.cookie})).status,401);
assert.equal((await send('/api/password',{method:'POST',cookie:admin.cookie,body:{currentPassword:'Admin-test-Secret-91',newPassword:'Admin-new-pass-66'}})).status,200);
assert.equal((await login('admin','Admin-test-Secret-91')).status,401,'Bootstrap password must not bypass a changed admin password');
assert.equal((await login('admin','Admin-new-pass-66')).status,200);
for(let i=0;i<10;i++)await login('bintang','incorrect-pass');
assert.equal((await login('bintang','incorrect-pass')).status,429,'Login attempts are rate limited');
DB.close();console.log('PASS: login, admin bootstrap, group creation, six levels, fixed 4/9 pieces, shared progress, group isolation, role checks, quiz verification, retries, replay protection, password change, logout, CSRF and login rate limits.');
