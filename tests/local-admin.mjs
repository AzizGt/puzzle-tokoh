import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createDatabase} from '../scripts/local-db.mjs';
import {handleApi} from '../worker/api.mjs';
import {fileURLToPath} from 'node:url';
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'taman-admin-'));
const script=fileURLToPath(new URL('../scripts/local-admin.mjs',import.meta.url));
function setup(password){const result=spawnSync(process.execPath,[script],{cwd:directory,input:password+'\r\n',encoding:'utf8'});assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.includes(password),false);}
function login(DB,password){return handleApi(new Request('http://127.0.0.1:4174/api/login',{method:'POST',headers:{Origin:'http://127.0.0.1:4174','Content-Type':'application/json'},body:JSON.stringify({username:'admin',password})}),{DB});}
setup('First-local-123!');
// Keep the connection open: a running server must observe the new credential.
const DB=createDatabase(path.join(directory,'.local/taman.db'));
const first=await login(DB,'First-local-123!');assert.equal(first.status,200,'Login works without loading bootstrap environment');
const originalId=DB.sql.prepare("SELECT id FROM accounts WHERE username='admin'").get().id;
DB.sql.prepare("INSERT INTO accounts VALUES (?,?,?,?,?,?,?)").run('group-test','group-test','Kelompok Uji','not-used','group',1,1);
DB.sql.prepare('INSERT INTO progress VALUES (?,?,?)').run('group-test',1,1);
setup('Second-local-123!');
assert.equal((await login(DB,'First-local-123!')).status,401);
assert.equal((await login(DB,'Second-local-123!')).status,200,'Password update visible to existing DB connection');
assert.equal(DB.sql.prepare("SELECT id FROM accounts WHERE username='admin'").get().id,originalId);
assert.equal(DB.sql.prepare("SELECT COUNT(*) AS n FROM progress WHERE account_id='group-test'").get().n,1);
assert.equal(DB.sql.prepare("SELECT COUNT(*) AS n FROM accounts WHERE username='group-test'").get().n,1);
DB.close();
for(const name of ['.dev-vars.json','.local/taman.db','.local/taman.db-shm','.local/taman.db-wal']){const file=path.join(directory,name);if(fs.existsSync(file))fs.unlinkSync(file);}
fs.rmdirSync(path.join(directory,'.local'));fs.rmdirSync(directory);
console.log('PASS: local admin first setup, immediate login without server restart, password update, stable account ID, and preserved group progress.');
