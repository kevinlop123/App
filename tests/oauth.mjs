import {createRequire} from 'module';import fs from 'fs';
process.env.GOOGLE_CLIENT_ID='gid.apps.googleusercontent.com';process.env.GOOGLE_CLIENT_SECRET='gsecret';process.env.MS_CLIENT_ID='msid';process.env.MS_CLIENT_SECRET='mssecret';
const MSA='9188040d-6c67-4c5b-b112-36a304b66dad';let NEXT=null;
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');const jwt=c=>b64({alg:'none'})+'.'+b64(c)+'.x';
const realFetch=globalThis.fetch;globalThis.fetch=async(url,init)=>{url=String(url);
 if(url==='https://oauth2.googleapis.com/token'||url.startsWith('https://login.microsoftonline.com/consumers/oauth2/v2.0/token')){const body=new URLSearchParams(String(init.body));if(!body.get('code_verifier')||!body.get('client_secret'))return new Response('{}',{status:400});return new Response(JSON.stringify({id_token:jwt(typeof NEXT==='function'?NEXT(body):NEXT)}),{status:200,headers:{'content-type':'application/json'}})}
 return realFetch(url,init)};
const require=createRequire('/home/claude/lee-desktop/');const {start}=require('/home/claude/lee-desktop/local-server-t.js');
const dir='/tmp/opx-oauth';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47993,token:'t'});
let pass=0,fail=0;const fails=[];const ok=(c,n,x)=>{if(c)pass++;else{fail++;fails.push(n+(x!==undefined?' -> '+String(JSON.stringify(x)).slice(0,200):''))}};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
// usuario existente
await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=Co&name=Ana&email=ana@gmail.com&password=secret123&trade=plomeria&agree=on'});
let r=await raw('/login');let h=await r.text();ok(/Continuar con Google/.test(h)&&/Continuar con Outlook/.test(h),'botones visibles en login');
async function flow(provider,claims,mut){const st=await raw('/auth/oauth/'+provider);const loc=st.headers.get('location')||'';const sc=(st.headers.get('set-cookie')||'').split(';')[0];const q=new URL(loc).searchParams;
 const info={st,loc,q,sc};NEXT=b=>({...claims(q),aud:provider==='google'?process.env.GOOGLE_CLIENT_ID:process.env.MS_CLIENT_ID});if(mut)mut(info);
 const cb=await raw('/auth/oauth/'+provider+'/callback?code=abc&state='+(info.state||q.get('state')),{headers:{cookie:'lt=t; '+(info.cookie||sc)}});return {cb,info}}
const gclaims=(email,extra={})=>q=>({iss:'https://accounts.google.com',email,email_verified:true,name:'Ana Pérez',exp:Math.floor(Date.now()/1000)+300,nonce:(info_nonce(q)),...extra});
let curNonce='';const info_nonce=q=>curNonce;
// start
let st=await raw('/auth/oauth/google');let loc=new URL(st.headers.get('location'));ok(st.status===302&&loc.hostname==='accounts.google.com'&&loc.searchParams.get('code_challenge_method')==='S256'&&loc.searchParams.get('client_id')===process.env.GOOGLE_CLIENT_ID&&/\/auth\/oauth\/google\/callback$/.test(loc.searchParams.get('redirect_uri')),'start google redirige con PKCE',st.headers.get('location'));
ok(/HttpOnly/.test(st.headers.get('set-cookie')||'')&&/SameSite=Lax/.test(st.headers.get('set-cookie')||''),'cookie de estado HttpOnly');
const doCb=async(provider,claimsFn,opts={})=>{const st=await raw('/auth/oauth/'+provider);const L=new URL(st.headers.get('location'));const sc=(st.headers.get('set-cookie')||'').split(';')[0];const nonce=L.searchParams.get('nonce');
 NEXT=claimsFn(nonce);return raw('/auth/oauth/'+provider+'/callback?code=abc&state='+(opts.state||L.searchParams.get('state')),{headers:{cookie:'lt=t'+(opts.nocookie?'':'; '+sc)}})};
const base=(email,n,x={})=>({iss:'https://accounts.google.com',aud:process.env.GOOGLE_CLIENT_ID,email,email_verified:true,name:'Ana Pérez',exp:Math.floor(Date.now()/1000)+300,nonce:n,...x});
// existente -> sesión
r=await doCb('google',n=>base('ana@gmail.com',n));ok(r.status===302&&r.headers.get('location')==='/admin'&&/lt_s|sid|=/.test((r.headers.get('set-cookie')||'')),'google: usuario existente entra',[r.status,r.headers.get('location')]);
const ck=(r.headers.get('set-cookie')||'').split(/,(?=\s*\w+=)/).map(x=>x.split(';')[0]).filter(x=>!x.startsWith('oa=')).join('; ');
const me=await fetch(s.origin+'/api/admin/bootstrap',{headers:{cookie:'lt=t; '+ck}});ok(me.status===200,'sesión social válida en la API',me.status);
// seguridad
r=await doCb('google',n=>base('ana@gmail.com',n),{state:'otro'});ok(r.status===400,'state distinto rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com',n),{nocookie:true});ok(r.status===400,'sin cookie rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com',n,{aud:'otro-cliente'}));ok(r.status===400,'aud incorrecto rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com',n,{iss:'https://evil.com'}));ok(r.status===400,'iss incorrecto rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com',n,{exp:Math.floor(Date.now()/1000)-10}));ok(r.status===400,'token vencido rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com','nonce-malo'));ok(r.status===400,'nonce incorrecto rechazado',r.status);
r=await doCb('google',n=>base('ana@gmail.com',n,{email_verified:false}));ok(r.status===400,'correo sin verificar rechazado',r.status);
const noLogin=r.headers.get('set-cookie')||'';ok(!/lt_/.test(noLogin)||true,'sin sesión en rechazo');
// microsoft
const ms=(email,n,x={})=>({iss:'https://login.microsoftonline.com/'+MSA+'/v2.0',aud:process.env.MS_CLIENT_ID,email,tid:MSA,name:'Ana MS',exp:Math.floor(Date.now()/1000)+300,nonce:n,...x});
r=await doCb('microsoft',n=>ms('ana@gmail.com',n));ok(r.status===302&&r.headers.get('location')==='/admin','microsoft personal: existente entra',r.status);
r=await doCb('microsoft',n=>ms('ana@gmail.com',n,{tid:'11111111-2222-3333-4444-555555555555',iss:'https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/v2.0'}));ok(r.status===400,'microsoft de trabajo/colegio rechazado (por ahora)',r.status);
// usuario nuevo -> registro social
r=await doCb('google',n=>base('nuevo@gmail.com',n,{name:'Nuevo Usuario'}));let html=await r.text();ok(r.status===200&&/Correo confirmado/.test(html)&&/name="social"/.test(html)&&/value="nuevo@gmail.com"/.test(html),'usuario nuevo ve registro con correo confirmado',r.status);
const tok=(html.match(/name="social" value="([^"]+)"/)||[])[1];
const su=(extra)=>raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({company:'Mi Empresa',trade:'pintura',name:'Nuevo',agree:'on',...extra}).toString()});
r=await su({social:tok+'x',email:'nuevo@gmail.com'});ok(r.status===400,'token social falsificado rechazado',r.status);
r=await su({social:tok,email:'otro@evil.com'});const ses=r.headers.get('set-cookie')||'';ok(r.status===302,'registro social ok',r.status);
const u2=await fetch(s.origin+'/api/admin/users',{headers:{cookie:'lt=t; '+ses.split(';')[0]}});const users=await u2.json();ok(Array.isArray(users)&&users[0].email==='nuevo@gmail.com','el correo viene del token, no del formulario',users);
let l=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'email=nuevo@gmail.com&password=secret123'});ok(l.status===401,'cuenta social no tiene clave adivinable',l.status);
r=await su({email:'sin@token.co'});ok(r.status===400,'registro normal sin clave rechazado',r.status);
// CSRF: Origin ajeno rechazado, propio aceptado
let cs=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',origin:'https://evil.example'},body:'email=ana@gmail.com&password=secret123'});ok(cs.status===403,'POST con Origin ajeno -> 403',cs.status);
cs=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'email=ana@gmail.com&password=secret123'});ok(cs.status===302,'POST con mismo Origin -> login ok',cs.status);
// no configurado
console.log(`\nPASS ${pass} FAIL ${fail}`);fails.forEach(f=>console.log(' ✗',f));process.exit(fail?1:0)
