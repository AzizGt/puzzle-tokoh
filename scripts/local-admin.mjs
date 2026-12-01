import fs from 'node:fs';
import {hashPassword} from '../worker/api.mjs';
const raw=fs.readFileSync(0,'utf8').trim();
if(raw.length<8||raw.length>128)throw new Error('Masukkan kata sandi 8–128 karakter melalui stdin.');
fs.writeFileSync('.dev-vars.json',JSON.stringify({ADMIN_BOOTSTRAP_HASH:await hashPassword(raw)})+'\n',{mode:0o600});
console.log('Admin lokal dikonfigurasi. ID: admin. Jalankan npm start.');
