// Isolated password-gated *sample* portal. Requires a real Supabase Auth project,
// read-only membership RLS, and an edge login limiter. No account or provider
// secrets in source; every protected document and asset goes through this gate.
const COOKIE='__Host-agyan-property-session';
const AUTH_PATH='/auth/v1';
const TABLE='property_portal_members';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const html=(s,status=200,extra={})=>new Response(s,{status,headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'same-origin','x-frame-options':'DENY','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",...extra}});
const redirect=(to,extra={})=>new Response(null,{status:303,headers:{location:to,'cache-control':'private, no-store',...extra}});
const cookie=(token,maxAge)=>`${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;
const clear=()=>cookie('',0);
const loginPage=(bad=false,status=200)=>html(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Agyan360 · Private Property Demo</title><style>body{font-family:system-ui;background:#f4f6f8;color:#14284b;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px;box-sizing:border-box}main{max-width:390px;width:100%;background:white;border:1px solid #ddd;border-radius:18px;padding:24px;box-sizing:border-box}label{display:block;margin:1rem 0 .35rem}input,button{width:100%;font:inherit;padding:11px;border-radius:8px;box-sizing:border-box;border:1px solid #b8c0cc}button{margin-top:18px;background:#14284b;color:white;border:0;cursor:pointer}p{line-height:1.45}.error{color:#a11}</style><main><h1>Agyan360</h1><h2>Property Comparison · Private demo</h2><p>Invite-only access. Sign in with your individual approved account. Sample data only.</p>${bad?'<p class="error" role="alert">Sign-in unavailable. Check your credentials or contact the owner.</p>':''}<form method="post" action="/login"><label for="e">Email</label><input id="e" type="email" name="email" required autocomplete="username" maxlength="254"><label for="p">Password</label><input id="p" type="password" name="password" required autocomplete="current-password" maxlength="1024"><button>Sign in</button></form></main></html>`,status);
const validConfig=env=>typeof env.SUPABASE_URL==='string'&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(env.SUPABASE_URL)&&typeof env.SUPABASE_PUBLISHABLE_KEY==='string'&&env.SUPABASE_PUBLISHABLE_KEY.length>10&&typeof env.SESSION_SIGNING_KEY==='string'&&/^[0-9a-f]{64}$/i.test(env.SESSION_SIGNING_KEY)&&typeof env.LOGIN_LIMITER?.limit==='function'&&typeof env.ASSETS?.fetch==='function';
const hexBytes=h=>Uint8Array.from(h.match(/.{2}/g)||[],x=>parseInt(x,16));
async function macKey(env){return crypto.subtle.importKey('raw',hexBytes(env.SESSION_SIGNING_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
async function wrapToken(env,t,seconds){const value=String(Math.floor(Date.now()/1000)+seconds)+':'+t;const sig=await crypto.subtle.sign('HMAC',await macKey(env),new TextEncoder().encode(value));return value+':'+[...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function accessToken(req,env){try{const cookies=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(cookies.length!==1)return null;const value=cookies[0].slice(COOKIE.length+1);if(value.length>3800)return null;const [exp,t,sig,...rest]=value.split(':');if(rest.length||!/^\d{10,12}$/.test(exp)||Number(exp)<=Date.now()/1000||Number(exp)>Date.now()/1000+900||!TOKEN.test(t||'')||!/^[0-9a-f]{64}$/.test(sig||''))return null;const ok=await crypto.subtle.verify('HMAC',await macKey(env),hexBytes(sig),new TextEncoder().encode(exp+':'+t));return ok?t:null}catch{return null}}
async function digest(text){const v=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(v)].map(b=>b.toString(16).padStart(2,'0')).join('')}
function authHeaders(env,token){return {apikey:env.SUPABASE_PUBLISHABLE_KEY,...(token?{Authorization:'Bearer '+token}:{})};}
async function guardedFetch(fetcher,url,init){return fetcher(url,{...init,redirect:'error',signal:AbortSignal.timeout(8000),cache:'no-store'})}
async function membership(env,token,fetcher){if(!token)return null;try{const user=await guardedFetch(fetcher,env.SUPABASE_URL+AUTH_PATH+'/user',{headers:authHeaders(env,token)});if(!user.ok)return null;const u=await user.json();if(!UUID.test(u.id||'')||!u.email_confirmed_at||u.is_anonymous===true)return null;const uri=new URL(env.SUPABASE_URL+'/rest/v1/'+TABLE);uri.searchParams.set('select','user_id,active,expires_at');uri.searchParams.set('user_id','eq.'+u.id);const res=await guardedFetch(fetcher,uri.toString(),{headers:authHeaders(env,token)});if(!res.ok)return null;const rows=await res.json();if(!Array.isArray(rows)||rows.length!==1)return null;const m=rows[0];if(m.user_id!==u.id||m.active!==true||!Number.isFinite(Date.parse(m.expires_at))||Date.parse(m.expires_at)<=Date.now())return null;return u.id}catch{return null}}
async function readLogin(req){if(req.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded')return null;const length=req.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>4096))return null;if(!req.body)return null;const reader=req.body.getReader(),decoder=new TextDecoder();let raw='',bytes=0;try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>4096){await reader.cancel();return null}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{reader.releaseLock()}const form=new URLSearchParams(raw);if(form.getAll('email').length!==1||form.getAll('password').length!==1)return null;const email=form.get('email')?.trim().toLowerCase()||'',password=form.get('password')||'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length===0||password.length>1024)return null;return {email,password}}
export async function handle(request,env,fetcher=fetch){
 const u=new URL(request.url),path=u.pathname;if(u.protocol!=='https:'||!validConfig(env))return html('<h1>Private portal unavailable</h1>',503);
 if(path==='/login'&&request.method==='GET')return loginPage();
 if(path==='/login'&&request.method==='POST'){
  if(request.headers.get('origin')!==u.origin)return html('<h1>Request rejected</h1>',403);
  try{const body=await readLogin(request);if(!body)return loginPage(true,400);
   // Edge limits global attempts and the individual account; provider also has its own limits.
   const account=await digest(body.email);const ip=await digest(request.headers.get('cf-connecting-ip')||'unknown');
   const [a,b]=await Promise.all([env.LOGIN_LIMITER.limit({key:'account:'+account}),env.LOGIN_LIMITER.limit({key:'ip:'+ip})]);if(!a.success||!b.success)return loginPage(true,429);
   const r=await guardedFetch(fetcher,env.SUPABASE_URL+AUTH_PATH+'/token?grant_type=password',{method:'POST',headers:{...authHeaders(env),'content-type':'application/json'},body:JSON.stringify(body)});
   if(!r.ok)return loginPage(true,r.status===429?429:401);
   const j=await r.json(),token=j.access_token;if(typeof token!=='string'||token.length>3600||!TOKEN.test(token)||!Number.isFinite(j.expires_in)||j.expires_in<=0)return loginPage(true,401);
   if(!await membership(env,token,fetcher))return loginPage(true,401);
   const seconds=Math.min(900,Math.floor(j.expires_in));if(seconds<1)return loginPage(true,401);
   return redirect('/',{'set-cookie':cookie(await wrapToken(env,token,seconds),seconds)});
  }catch{return loginPage(true,503)}
 }
 if(path==='/logout'&&request.method==='POST'){
  if(request.headers.get('origin')!==u.origin)return html('<h1>Request rejected</h1>',403);
  return redirect('/login',{'set-cookie':clear()});
 }
 if(request.method!=='GET'&&request.method!=='HEAD')return html('<h1>Request rejected</h1>',405);
 const userId=await membership(env,await accessToken(request,env),fetcher);
 if(!userId)return path==='/'||path==='/index.html'?redirect('/login',{'set-cookie':clear()}):html('<h1>Sign in required</h1>',401);
 // Only the verified sample build, never arbitrary API or source routes.
 if(!['/','/index.html','/favicon.svg','/og.png'].includes(path)&&!/^\/assets\/[A-Za-z0-9_.-]+\.(js|css|svg|png)$/.test(path))return html('<h1>Not found</h1>',404);
 try{const assetUrl=new URL(path==='/'?'/index.html':path,u.origin);const res=await env.ASSETS.fetch(new Request(assetUrl,{method:request.method}));
  const headers=new Headers(res.headers);headers.set('cache-control','private, no-store');headers.set('x-content-type-options','nosniff');headers.set('referrer-policy','same-origin');headers.set('x-frame-options','DENY');headers.delete('set-cookie');headers.delete('etag');headers.delete('last-modified');
  if((path==='/'||path==='/index.html')&&request.method==='GET'&&res.ok){const scope=await digest('agyan-property-portal-v1:'+userId);const body=await res.text();if(!body.includes('</body>')||!body.includes('</head>'))return html('<h1>Private portal unavailable</h1>',503);const rewritten=body.replace('</head>',`<meta name="agyan-portal-scope" content="${scope}"></head>`).replace('</body>','<form method="post" action="/logout" style="position:fixed;bottom:10px;right:10px;z-index:9999"><button type="submit" style="background:#14284b;color:white;border:0;border-radius:8px;padding:10px 12px;font:inherit">Sign out</button></form></body>');headers.delete('content-length');headers.set('content-security-policy',"default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'");return new Response(rewritten,{status:res.status,headers})}
  return new Response(res.body,{status:res.status,headers});
 }catch{return html('<h1>Private portal unavailable</h1>',503)}
}
export default {fetch:(req,env)=>handle(req,env)};
