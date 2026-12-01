// Input JSON through hidden stdin: {url, token, password}. Never logs credentials.
if(process.stdin.isTTY)process.stdin.setRawMode(true);
process.stdin.resume();let input='';
process.stdin.on('data',async chunk=>{
 input+=chunk.toString();if(!/[\r\n]/.test(input))return;process.stdin.pause();
 try{
  const {url,token,password}=JSON.parse(input.trim());
  const headers={'OAI-Sites-Authorization':'Bearer '+token};
  const page=await fetch(url,{headers});if(page.status!==200||!(await page.text()).includes('accounts.js'))throw new Error('Updated login page unavailable');
  const unauth=await fetch(url+'/api/me',{headers});if(unauth.status!==401)throw new Error('Unauthenticated API must be protected: '+unauth.status);
  const login=await fetch(url+'/api/login',{method:'POST',headers:{...headers,Origin:url,'Content-Type':'application/json'},body:JSON.stringify({username:'admin',password})});
  const data=await login.json();if(login.status!==200||data.user?.role!=='admin')throw new Error('Admin login failed: '+login.status+' '+(data.error||''));
  const cookie=login.headers.getSetCookie().find(c=>c.startsWith('taman_session='))?.split(';')[0];if(!cookie)throw new Error('Session cookie missing');
  const dashboard=await fetch(url+'/api/admin/groups',{headers:{...headers,Cookie:cookie}});const groups=await dashboard.json();
  if(dashboard.status!==200||!Array.isArray(groups.groups))throw new Error('Dashboard database unavailable: '+dashboard.status);
  const logout=await fetch(url+'/api/logout',{method:'POST',headers:{...headers,Cookie:cookie,Origin:url,'Content-Type':'application/json'},body:'{}'});if(logout.status!==200)throw new Error('Logout failed');
  console.log(JSON.stringify({page:200,anonymousApi:401,adminLogin:200,adminDashboard:200,groups:groups.groups.length,logout:200}));process.exit(0);
 }catch(error){console.error(error.message);process.exit(1);}
});
