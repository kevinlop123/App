// OPERIX – plataforma de gestión para negocios de servicios (Cloudflare Worker + D1, multiempresa)
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib';
const ADMIN_HTML=__ADMIN_HTML__;
const STAFF_HTML=__STAFF_HTML__;
const LANDING_HTML=__LANDING_HTML__;
const SW_JS=__SW_JS__;
const ICON_B64=__ICON_B64__;
const BRAND='OPERIX';
const isStaff=(env,me)=>{const l=String(env.STAFF_EMAILS||'kevin_lopez_mora@hotmail.com,kevinlopezkevin71@icloud.com').toLowerCase().split(/[\s,;]+/).filter(Boolean);return !!(me&&me.email&&l.includes(String(me.email).toLowerCase()))};
const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});
const HT=(h,s=200,x={})=>new Response(h,{status:s,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex',...x}});
const uid=()=>crypto.randomUUID().replace(/-/g,'').slice(0,12);
const now=()=>new Date().toISOString();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
// Business days follow Florida time, not UTC: after 8 pm ET UTC is already tomorrow.
const addDays=n=>{const d=new Date(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date())+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
function b64uEnc(buf){let s='';new Uint8Array(buf).forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64uDec(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s);return Uint8Array.from(r,c=>c.charCodeAt(0))}
const tok=()=>b64uEnc(crypto.getRandomValues(new Uint8Array(18)));
const list=s=>(s||'').split(',').map(x=>x.trim()).filter(Boolean);
const enc=new TextEncoder();
const TERMS_EN='Payment is due upon completion of the work. Price includes labor and materials as described. Any change to the scope of work may change the price.';
const TERMS_ES='El pago se realiza al terminar el trabajo. El precio incluye mano de obra y materiales según el detalle. Cualquier cambio al trabajo puede cambiar el precio.';
const hexOk=c=>/^#[0-9a-fA-F]{6}$/.test(c||'');

// ---------- Cuentas y sesiones ----------
async function hashPw(pw,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);return b64uEnc(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64uDec(salt),iterations:100000},k,256))}
const sha=async s=>b64uEnc(await crypto.subtle.digest('SHA-256',enc.encode(s)));
function safeEq(a,b){if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0}
async function newSession(env,u,https){
  const t=tok()+tok();
  await env.DB.batch([env.DB.prepare('insert into sessions(id,user_id,company_id,expires) values(?,?,?,?)').bind(await sha(t),u.id,u.company_id,Date.now()+30*864e5),env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('ll:'+u.id,String(Date.now()))]);
  return `sid=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${https?'; Secure':''}`;
}
async function getUser(req,env){
  const m=(req.headers.get('cookie')||'').match(/(?:^|;\s*)sid=([\w-]+)/);if(!m)return null;
  const s=await env.DB.prepare('select s.expires,u.id,u.email,u.name,u.company_id,u.role,u.worker_id from sessions s join users u on u.id=s.user_id where s.id=?').bind(await sha(m[1])).first();
  if(!s||s.expires<Date.now())return null;
  if(await env.DB.prepare('select 1 x from settings where k=?').bind('ua:'+s.id).first())return null;
  return s;
}
const loginPage=(err,tab,env,soc)=>{const sg=env&&oauthOn(env,'google'),sm=env&&oauthOn(env,'microsoft'),showSoc=(sg||sm)&&!soc;
const social=showSoc?`<div class="so">${sg?`<a class="oa" href="/auth/oauth/google"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continuar con Google</span></a>`:''}${sm?`<a class="oa" href="/auth/oauth/microsoft"><svg width="20" height="20" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#F25022"/><rect x="11" y="1" width="9" height="9" fill="#7FBA00"/><rect x="1" y="11" width="9" height="9" fill="#00A4EF"/><rect x="11" y="11" width="9" height="9" fill="#FFB900"/></svg><span>Continuar con Outlook</span></a>`:''}</div><div class="or"><span>o con tu correo</span></div>`:'';
return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#0B1220"><title>${BRAND}</title>
<style>*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(900px 500px at 50% -10%,#16346e 0%,rgba(11,18,32,0) 70%),#0B1220;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:20px;color:#0B1220}
.c{background:#fff;border-radius:22px;padding:30px 26px 24px;width:100%;max-width:410px;box-shadow:0 24px 60px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.04)}
.lg{text-align:center;margin-bottom:20px}.lg img{width:62px;height:62px;border-radius:17px;display:block;margin:0 auto 12px;box-shadow:0 8px 20px rgba(37,99,235,.35)}h1{margin:0;font-size:25px;letter-spacing:.08em;color:#2563EB;font-weight:800}.s{color:#64748b;font-size:14px;margin:5px 0 0}
.t{display:flex;gap:4px;padding:4px;background:#eef1f7;border-radius:13px;margin-bottom:18px}.t button{flex:1;border:0;background:transparent;border-radius:10px;padding:11px;font-size:15px;font-weight:700;color:#64748b;cursor:pointer;transition:background .18s,color .18s,box-shadow .18s}.t button.on{background:#fff;color:#2563EB;box-shadow:0 1px 4px rgba(15,23,42,.14)}
.so{display:flex;flex-direction:column;gap:10px}.oa{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:50px;padding:12px;border:1.5px solid #dbe1ec;border-radius:12px;background:#fff;color:#1f2937;font-size:15.5px;font-weight:600;text-decoration:none;transition:background .15s,border-color .15s,transform .1s}.oa:hover{background:#f6f8fc;border-color:#c3ccdc}.oa:active{transform:scale(.99)}
.or{display:flex;align-items:center;gap:12px;color:#94a3b8;font-size:13px;margin:18px 0 4px}.or:before,.or:after{content:'';flex:1;height:1px;background:#e5e9f1}
label{display:block;font-size:13.5px;font-weight:600;color:#475569;margin:14px 0 0}input:not([type=checkbox]),select{width:100%;height:50px;padding:0 14px;font-size:16px;font-family:inherit;color:#0B1220;border:1.5px solid #dbe1ec;border-radius:12px;margin-top:6px;background:#fff;transition:border-color .15s,box-shadow .15s}select{appearance:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M1 1.5l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 14px center}input:focus,select:focus{outline:0;border-color:#2563EB;box-shadow:0 0 0 4px rgba(37,99,235,.14)}input[readonly]{background:#f3f6fb;color:#475569}
.pw{position:relative}.pw input{padding-right:78px}.pw button{position:absolute;right:6px;top:11px;height:38px;padding:0 12px;border:0;background:transparent;color:#2563EB;font-weight:700;font-size:13.5px;cursor:pointer;border-radius:9px}
.go{width:100%;margin-top:20px;height:52px;background:#2563EB;color:#fff;border:0;border-radius:12px;font-size:16.5px;font-weight:700;cursor:pointer;box-shadow:0 8px 18px rgba(37,99,235,.32);transition:background .15s,transform .1s}.go:hover{background:#1d4fd8}.go:active{transform:scale(.99)}
.e{background:#fdecea;color:#b3261e;padding:12px 14px;border-radius:12px;font-size:14px;margin-bottom:6px}.ok{font-size:13.5px;color:#15803d;background:#ecfdf3;border-radius:10px;padding:10px 12px;margin:12px 0 0}
.ck{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;font-weight:400;color:#475569;margin-top:16px}.ck input{width:20px;height:20px;margin:1px 0 0;flex:none;accent-color:#2563EB}.ck a{color:#2563EB}
.fp{text-align:center;margin:14px 0 0;font-size:14px}.fp a{color:#2563EB;font-weight:600;text-decoration:none}form{display:none}form.on{display:block}.ft{text-align:center;color:#94a3b8;font-size:12px;margin-top:18px}</style></head><body><div class="c">
<div class="lg"><img src="/m/icon.png" alt=""><h1>OPERIX</h1><div class="s">Run Everything Smarter.</div></div>
<div class="t"><button id="b1" class="${tab==='signup'?'':'on'}" type="button">Entrar</button><button id="b2" class="${tab==='signup'?'on':''}" type="button">Crear cuenta</button></div>
${err?`<div class="e">${esc(err)}</div>`:''}${social}
<form id="f1" method="post" action="/auth/login" class="${tab==='signup'?'':'on'}"><label>Correo o usuario</label><input name="email" type="text" required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="tu@correo.com o tu usuario"><label>Contraseña</label><div class="pw"><input name="password" type="password" required autocomplete="current-password" placeholder="Tu contraseña"><button type="button" class="sh">Mostrar</button></div><button class="go">Entrar</button><p class="fp"><a href="/forgot">¿Olvidaste tu contraseña?</a></p></form>
<form id="f2" method="post" action="/auth/signup" class="${tab==='signup'?'on':''}"><label>Nombre de tu empresa</label><input name="company" required maxlength="80" placeholder="Ej. Lee Home Services"><label>Tipo de trabajo que haces</label><select name="trade" required><option value="">Elige uno…</option>${Object.entries(TRADES).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select><label>Tu nombre</label><input name="name" required maxlength="80" autocomplete="name" value="${esc(soc?soc.name:'')}"><label>Correo</label><input name="email" type="email" required autocomplete="email" inputmode="email" value="${esc(soc?soc.email:'')}" ${soc?'readonly':''}>${soc?`<input type="hidden" name="social" value="${esc(soc.token)}"><div class="ok">✓ Correo confirmado con tu cuenta. No necesitas contraseña.</div>`:'<label>Contraseña (mínimo 8 caracteres)</label><div class="pw"><input name="password" type="password" required minlength="8" autocomplete="new-password"><button type="button" class="sh">Mostrar</button></div>'}<label class="ck"><input type="checkbox" name="agree" required><span>Acepto los <a href="/terms" target="_blank">Términos de uso</a> y la <a href="/privacy" target="_blank">Política de privacidad</a></span></label><button class="go">Crear cuenta</button></form>
<div class="ft">© ${BRAND}</div></div><script>const s=t=>{f1.classList.toggle('on',t==1);f2.classList.toggle('on',t==2);b1.classList.toggle('on',t==1);b2.classList.toggle('on',t==2)};b1.onclick=()=>s(1);b2.onclick=()=>s(2);document.querySelectorAll('.sh').forEach(b=>b.onclick=()=>{const i=b.previousElementSibling,h=i.type==='password';i.type=h?'text':'password';b.textContent=h?'Ocultar':'Mostrar'})</script></body></html>`};
const TRADES={handyman:['Handyman / Mantenimiento general',['Reparación general (por hora)','Instalación de TV / repisas','Armado de muebles','Reparación de drywall','Cambio de cerraduras']],plomeria:['Plomería',['Destape de drenaje','Cambio de llave / grifo','Reparación de fuga','Instalación de calentador de agua','Instalación de inodoro']],electricidad:['Electricidad',['Instalación de tomacorriente','Instalación de lámpara / ventilador','Cambio de panel eléctrico','Diagnóstico eléctrico','Instalación de interruptor']],pintura:['Pintura',['Pintura interior (por cuarto)','Pintura exterior','Pintura de gabinetes','Retoque de paredes','Pintura de cerca / deck']],limpieza:['Limpieza',['Limpieza regular','Limpieza profunda','Limpieza de mudanza','Limpieza post-construcción','Limpieza de ventanas']],jardineria:['Jardinería / Landscaping',['Corte de césped','Poda de árboles y arbustos','Instalación de mulch / piedra','Limpieza de jardín','Instalación de riego']],hvac:['A/C y calefacción (HVAC)',['Mantenimiento de A/C','Diagnóstico / reparación de A/C','Instalación de unidad','Carga de refrigerante','Limpieza de ductos']],techos:['Techos',['Reparación de goteras','Reemplazo de tejas','Instalación de techo nuevo','Inspección de techo','Limpieza de canaletas']],pisos:['Pisos y remodelación',['Instalación de piso (por pie²)','Instalación de azulejo','Remodelación de baño','Remodelación de cocina','Reparación de piso']],construccion:['Construcción',['Mano de obra (por hora)','Framing / estructura','Concreto / losa','Ampliación / adición','Permisos y gestión']],otro:['Otro tipo de servicio',[]]};
const CFG_DEF={trade:'',quote_valid_days:30,default_lang:'en',default_days:'',notif_view:1,notif_resp:1,notif_work:1,quote_message:'',tax_pct:0,fee_pct:0,dep_pct:0,auto_assign:0,auto_enroute:0,auto_arrive:0,auto_email:1,auto_sms:0,close_on:1,close_dow:5,geo_radius:300,lunch_paid:0,fee_auto:0,doc_tpl:'classic',doc_font:'sans',doc_footer:'',doc_lic:1};
async function getCfg(env,cid){const r=await env.DB.prepare('select v from settings where k=?').bind('cfg:'+cid).first();let o={};try{o=JSON.parse((r||{}).v||'{}')}catch(e){}return{...CFG_DEF,...o}}
function cleanCfg(b,cur){const o={...cur};
  if(b.trade!==undefined&&(b.trade===''||TRADES[b.trade]))o.trade=String(b.trade);
  if(b.quote_valid_days!==undefined){const n=Math.round(+b.quote_valid_days);if(n>=1&&n<=365)o.quote_valid_days=n}
  if(b.default_lang!==undefined&&['en','es'].includes(b.default_lang))o.default_lang=b.default_lang;
  if(b.default_days!==undefined&&/^([0-6](,[0-6]){0,6})?$/.test(String(b.default_days)))o.default_days=String(b.default_days);
  ['close_on','notif_view','notif_resp','notif_work','auto_assign','auto_enroute','auto_arrive','auto_email','auto_sms','lunch_paid','doc_lic','fee_auto'].forEach(k=>{if(b[k]!==undefined)o[k]=+b[k]?1:0});
  [['tax_pct',30],['fee_pct',10],['dep_pct',100]].forEach(([k,mx])=>{if(b[k]!==undefined)o[k]=Math.max(0,Math.min(mx,Math.round((+b[k]||0)*1000)/1000))});
  if(b.close_dow!==undefined){const n=Math.round(+b.close_dow);if(n>=0&&n<=6)o.close_dow=n}
  if(b.doc_tpl!==undefined&&['classic','modern','minimal'].includes(b.doc_tpl))o.doc_tpl=b.doc_tpl;
  if(b.doc_font!==undefined&&['sans','serif'].includes(b.doc_font))o.doc_font=b.doc_font;
  if(b.doc_footer!==undefined)o.doc_footer=String(b.doc_footer).replace(/[\r\n]+/g,' ').trim().slice(0,160);
  if(b.geo_radius!==undefined){const n=Math.round(+b.geo_radius);if(n>=100&&n<=5000)o.geo_radius=n}
  if(b.quote_message!==undefined)o.quote_message=String(b.quote_message||'').slice(0,500);
  return o}

const MSA_TID='9188040d-6c67-4c5b-b112-36a304b66dad';
const OAUTH={google:{name:'Google',auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',iss:['https://accounts.google.com','accounts.google.com'],scope:'openid email profile',id:e=>String(e.GOOGLE_CLIENT_ID||"").trim(),sec:e=>String(e.GOOGLE_CLIENT_SECRET||"").trim()},
 microsoft:{name:'Microsoft',auth:'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize',token:'https://login.microsoftonline.com/consumers/oauth2/v2.0/token',iss:['https://login.microsoftonline.com/'+MSA_TID+'/v2.0'],scope:'openid email profile',id:e=>String(e.MS_CLIENT_ID||"").trim(),sec:e=>String(e.MS_CLIENT_SECRET||"").trim()}};
const oauthOn=(env,k)=>!!(OAUTH[k]&&OAUTH[k].id(env)&&OAUTH[k].sec(env));
const socSecret=env=>String(env.GOOGLE_CLIENT_SECRET||env.MS_CLIENT_SECRET||'').trim();
async function hmacHex(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function socSign(env,o){const b=b64uEnc(enc.encode(JSON.stringify({...o,exp:Date.now()+9e5})));return b+'.'+await hmacHex(socSecret(env),b)}
async function socRead(env,t){t=String(t||'');const i=t.indexOf('.');if(i<1||!socSecret(env))return null;const b=t.slice(0,i);if(!safeEq(t.slice(i+1),await hmacHex(socSecret(env),b)))return null;try{const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return o.exp>Date.now()&&o.email?o:null}catch(e){return null}}
const rnd=n=>b64uEnc(crypto.getRandomValues(new Uint8Array(n)));
const jwtPayload=t=>{try{const b=String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b),c=>c.charCodeAt(0))))}catch(e){return null}};
async function oauthStart(env,u,k){
  const P=OAUTH[k];if(!oauthOn(env,k))return HT(loginPage('Ese inicio de sesión todavía no está activado.','login',env),404);
  const st=rnd(18),ver=rnd(32),nonce=rnd(12),ch=await sha(ver);
  const url=P.auth+'?'+new URLSearchParams({client_id:P.id(env),redirect_uri:u.origin+'/auth/oauth/'+k+'/callback',response_type:'code',scope:P.scope,state:st,nonce,code_challenge:ch,code_challenge_method:'S256',prompt:'select_account'});
  return new Response(null,{status:302,headers:{location:url,'set-cookie':`oa=${st}.${ver}.${nonce}; Path=/auth/oauth; HttpOnly; SameSite=Lax; Max-Age=600${u.protocol==='https:'?'; Secure':''}`,'cache-control':'no-store'}})}
async function oauthCallback(req,env,u,k){
  const P=OAUTH[k],fail=m=>HT(loginPage(m,'login',env),400);
  if(!oauthOn(env,k))return fail('Ese inicio de sesión todavía no está activado.');
  const ip=clientIp(req);if(await rlBlocked(env,'o:i:'+ip,30,9e5))return HT(loginPage('Demasiados intentos. Espera 15 minutos.','login',env),429);await rlHit(env,'o:i:'+ip,9e5);
  const ck=(req.headers.get('cookie')||'').match(/(?:^|;\s*)oa=([\w-]+)\.([\w-]+)\.([\w-]+)/);
  const st=u.searchParams.get('state')||'',code=u.searchParams.get('code')||'';
  if(u.searchParams.get('error'))return fail('Cancelaste el inicio de sesión con '+P.name+'.');
  if(!ck||!code||!safeEq(ck[1],st))return fail('La sesión de inicio expiró. Inténtalo de nuevo.');
  let tk;try{const r=await fetch(P.token,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:P.id(env),client_secret:P.sec(env),code,grant_type:'authorization_code',redirect_uri:u.origin+'/auth/oauth/'+k+'/callback',code_verifier:ck[2]})});tk=await r.json();if(!r.ok||!tk.id_token)throw new Error('token')}catch(e){return fail('No pudimos confirmar tu cuenta de '+P.name+'. Inténtalo de nuevo.')}
  const c=jwtPayload(tk.id_token);
  const audOk=c&&(c.aud===P.id(env)||(Array.isArray(c.aud)&&c.aud.includes(P.id(env))));
  if(!c||!audOk||!P.iss.includes(c.iss)||!(c.exp*1e3>Date.now())||c.nonce!==ck[3])return fail('No pudimos validar tu cuenta de '+P.name+'.');
  const email=String(c.email||c.preferred_username||'').trim().toLowerCase();
  const verified=k==='google'?(c.email_verified===true||c.email_verified==='true'):(c.tid===MSA_TID);
  if(!email||!verified||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return fail('Tu cuenta de '+P.name+' no tiene un correo verificado'+(k==='microsoft'?' (por ahora solo cuentas personales: outlook, hotmail, live)':'')+'.');
  const clr='oa=; Path=/auth/oauth; Max-Age=0';
  const usr=await env.DB.prepare('select * from users where email=?').bind(email).first();
  if(usr){const h=new Headers({location:'/admin','cache-control':'no-store'});h.append('set-cookie',await newSession(env,usr,u.protocol==='https:'));h.append('set-cookie',clr);return new Response(null,{status:302,headers:h})}
  const sj=await socSign(env,{email,name:String(c.name||'').slice(0,80)});
  return new Response(loginPage('','signup',env,{token:sj,email,name:String(c.name||'')}),{status:200,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','set-cookie':clr}})}
async function doSignup(req,env,u){
  const f=await req.formData(),soc=f.get('social')?await socRead(env,f.get('social')):null;let email=String(f.get('email')||'').trim().toLowerCase(),pw=String(f.get('password')||'');const company=String(f.get('company')||'').trim().slice(0,80),name=String(f.get('name')||'').trim().slice(0,80);
  if(soc){email=soc.email;pw=rnd(24)}
  const bad=m=>HT(loginPage(m,'signup',env,soc?{token:String(f.get('social')),email:soc.email,name:soc.name||''}:undefined),400);
  if(await rlBlocked(env,'s:i:'+clientIp(req),10,36e5))return HT(loginPage('Demasiados registros desde esta conexión. Inténtalo más tarde.','signup',env),429);
  if(!f.get('agree'))return bad('Debes aceptar los términos y la política de privacidad.');
  await rlHit(env,'s:i:'+clientIp(req),36e5);
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return bad('Correo no válido.');
  if(pw.length<8)return bad('La contraseña debe tener al menos 8 caracteres.');
  const trade=String(f.get('trade')||'');if(!company||!name)return bad('Completa todos los campos.');if(!TRADES[trade])return bad('Elige el tipo de trabajo que haces.');
  if(await env.DB.prepare('select 1 x from users where email=?').bind(email).first())return bad('Ese correo ya tiene una cuenta.');
  const cid=uid(),id=uid(),salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.batch([
    env.DB.prepare('insert into companies(id,name,email,terms_en,terms_es) values(?,?,?,?,?)').bind(cid,company,email,TERMS_EN,TERMS_ES),
    env.DB.prepare('insert into users(id,company_id,email,name,pw_hash,salt) values(?,?,?,?,?,?)').bind(id,cid,email,name,await hashPw(pw,salt),salt),
    env.DB.prepare('insert into settings(k,v) values(?,?)').bind('cfg:'+cid,JSON.stringify({trade})),
    ...TRADES[trade][1].map(n=>env.DB.prepare('insert into services(id,company_id,name,price) values(?,?,?,0)').bind(uid(),cid,n)),
    ...(env.BILLING_ENFORCE==='1'?[env.DB.prepare('insert into settings(k,v) values(?,?)').bind('bill:'+cid,JSON.stringify({plan:'team',status:'setup',trial_end:0,cus:'',sub:'',interval:'',upd:Date.now()}))]:[])]);
  return new Response(null,{status:302,headers:{location:'/admin','set-cookie':await newSession(env,{id,company_id:cid},u.protocol==='https:')}});
}

async function rlBlocked(env,k,max,win){const r=await env.DB.prepare('select n,t from rate where k=?').bind(k).first();return !!r&&Date.now()-r.t<win&&r.n>=max}
async function rlHit(env,k,win){const r=await env.DB.prepare('select n,t from rate where k=?').bind(k).first();
  if(!r||Date.now()-r.t>=win)await env.DB.prepare('insert or replace into rate(k,n,t) values(?,1,?)').bind(k,Date.now()).run();else await env.DB.prepare('update rate set n=n+1 where k=?').bind(k).run()}
const clientIp=req=>(req.headers.get('cf-connecting-ip')||'local').slice(0,45);
const LEGAL_CSS=`*{box-sizing:border-box}body{margin:0;background:#f6f8fc;color:#1b2233;font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif}.w{max-width:760px;margin:0 auto;padding:28px 18px 60px}h1{font-size:28px;margin:8px 0 4px}h2{font-size:18px;margin:26px 0 6px}p,li{color:#374151}a{color:#2563EB}.top{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.06em;color:#0B1220}.top img{width:34px;height:34px;border-radius:9px}.sm{color:#6b7280;font-size:13px}hr{border:0;border-top:1px solid #e5e7eb;margin:30px 0}`;
const legalPage=(title,es,en)=>HT(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} – ${BRAND}</title><style>${LEGAL_CSS}</style></head><body><div class="w"><a class="top" href="/" style="text-decoration:none"><img src="/m/icon.png" alt="">OPERIX</a>${es}<hr>${en}<p class="sm">Última actualización / Last updated: 2026-11-14</p></div></body></html>`);
const TERMS_PAGE=()=>legalPage('Términos de uso',`<h1>Términos de uso</h1>
<h2>1. El servicio</h2><p>OPERIX es una herramienta de gestión para negocios de servicios: clientes, trabajos, cotizaciones, pagos y equipo. Está en acceso anticipado y se ofrece sin costo por ahora; podemos introducir planes de pago con aviso previo.</p>
<h2>2. Tu cuenta</h2><p>Puedes entrar con correo y contraseña o con tu cuenta de Google o Microsoft. Eres responsable de mantener segura tu cuenta y de la actividad de los usuarios que agregues a tu empresa. Debes darnos información verdadera.</p>
<h2>3. Tus datos y tus clientes</h2><p>Los datos que guardas (clientes, cotizaciones, fotos, pagos) son tuyos. Eres responsable de tener permiso para guardarlos y de contactar a tus clientes de forma legal, incluyendo mensajes de texto.</p>
<h2>4. Cotizaciones y pagos</h2><p>OPERIX facilita crear y enviar cotizaciones y facturas y llevar el registro de pagos. El acuerdo de trabajo y el cobro son entre tú y tu cliente. Si conectas tu cuenta de Stripe, los pagos con tarjeta los procesa Stripe y el dinero va directo a tu cuenta; Stripe cobra sus propias comisiones y se rige por sus términos. OPERIX no retiene tu dinero ni es parte de la relación con tu cliente. Eres responsable de los impuestos, de cualquier comisión por uso de tarjeta que cobres y de cumplir las reglas de tu estado y de las marcas de tarjeta sobre recargos.</p>
<h2>5. Uso aceptable</h2><p>No uses el servicio para fraude, spam, contenido ilegal ni para intentar acceder a datos de otras empresas.</p>
<h2>6. Disponibilidad</h2><p>Hacemos nuestro mejor esfuerzo, pero el servicio se ofrece "tal cual", sin garantía de funcionamiento continuo. Te recomendamos exportar tus datos con regularidad.</p>
<h2>7. Cancelación</h2><p>Puedes dejar de usar el servicio cuando quieras y pedir que eliminemos tu cuenta y tus datos. Podemos suspender cuentas que incumplan estos términos.</p>
<h2>8. Contacto</h2><p>Para preguntas escribe al correo de soporte indicado en la aplicación.</p>`,`<h1>Terms of use</h1>
<p>OPERIX is a management tool for service businesses (clients, jobs, estimates, payments, team). It is in early access and free for now; paid plans may be introduced with notice.</p>
<p><b>Your account.</b> You are responsible for your password and for the users you add. Provide accurate information.</p>
<p><b>Your data and clients.</b> The data you store is yours. You are responsible for having permission to store it and for contacting your clients lawfully, including text messages.</p>
<p><b>Estimates and payments.</b> OPERIX helps you create and send estimates and invoices and keep payment records. The work agreement and payment are between you and your client. If you connect your Stripe account, card payments are processed by Stripe and go directly to your account; Stripe charges its own fees and its own terms apply. OPERIX does not hold your money and is not a party to your client relationship. You are responsible for taxes, for any card-use fee you add, and for following your state's and the card brands' surcharge rules.</p>
<p><b>Acceptable use.</b> No fraud, spam, illegal content, or attempts to access other companies' data.</p>
<p><b>Availability.</b> The service is provided "as is" without guarantee of uninterrupted operation. Export your data regularly.</p>
<p><b>Cancellation.</b> You may stop using the service at any time and ask us to delete your account and data. We may suspend accounts that violate these terms.</p>`);
const PRIVACY_PAGE=()=>legalPage('Política de privacidad',`<h1>Política de privacidad</h1>
<h2>Qué guardamos</h2><p>Datos de tu cuenta (nombre, correo, contraseña cifrada), de tu empresa (nombre, logo, dirección, teléfono) y los que tú registras: clientes, trabajos, fotos, cotizaciones, pagos y trabajadores.</p>
<h2>Para qué lo usamos</h2><p>Solo para prestarte el servicio: mostrar tus datos, generar cotizaciones y PDF, y enviarte avisos. No vendemos tus datos ni los de tus clientes ni los usamos para publicidad.</p>
<h2>Cotizaciones públicas</h2><p>Cada cotización tiene un enlace privado que solo ve quien lo recibe. Registramos cuándo se abre y la respuesta (aceptar o rechazar, firma escrita, fecha y dirección IP) como constancia.</p>
<h2>Con quién se comparte</h2><p>Con proveedores necesarios para operar: Cloudflare (alojamiento, base de datos e inteligencia artificial), Stripe (pagos con tarjeta, solo si conectas tu cuenta), Google y Microsoft (solo si inicias sesión con ellos; recibimos tu nombre y correo) y un servicio de correo electrónico para enviar avisos. Si usas el asistente de IA para leer recibos o redactar textos, el contenido que envías (por ejemplo la foto de un recibo) se procesa con un modelo de IA; si pegas tu propia llave de otro proveedor, se envía a ese proveedor. Cada empresa solo puede ver sus propios datos.</p>
<h2>Seguridad</h2><p>Las contraseñas se guardan cifradas, las sesiones usan cookies protegidas y limitamos los intentos de acceso.</p>
<h2>Pagos</h2><p>No guardamos números de tarjeta: los pagos con tarjeta se hacen en páginas de Stripe. Guardamos solo el monto, la fecha y el estado del pago.</p>
<h2>Cuánto tiempo</h2><p>Guardamos tus datos mientras tengas cuenta. Al pedir la eliminación los borramos de nuestra base de datos.</p>
<h2>Tus derechos</h2><p>Puedes exportar tus datos desde la aplicación, pedir una copia o pedir que los eliminemos escribiendo al correo de soporte.</p>`,`<h1>Privacy policy</h1>
<p><b>What we store.</b> Account data (name, email, hashed password), company data (name, logo, address, phone) and what you enter: clients, jobs, photos, estimates, payments and workers.</p>
<p><b>How we use it.</b> Only to provide the service. We do not sell your data or your clients' data and do not use it for advertising.</p>
<p><b>Public estimates.</b> Each estimate has a private link seen only by whoever receives it. We record when it is opened and the response (accept/decline, typed signature, date and IP address) as proof.</p>
<p><b>Sharing.</b> Only with providers needed to operate: Cloudflare (hosting, database, AI), Stripe (card payments, only if you connect your account), Google and Microsoft (only if you sign in with them; we receive your name and email) and an email service for notices. If you use the AI assistant (for example to read a receipt photo), the content you send is processed by an AI model; if you add your own key from another provider, it is sent to that provider. Each company can see only its own data.</p>
<p><b>Payments.</b> We do not store card numbers; card payments happen on Stripe pages. We keep only the amount, date and status.</p>
<p><b>Security.</b> Passwords are hashed, sessions use protected cookies and login attempts are limited.</p>
<p><b>Retention.</b> We keep your data while you have an account and delete it from our database when you ask.</p>
<p><b>Your rights.</b> You can export your data in the app, request a copy, or ask us to delete it by contacting support.</p>`);
async function doLogin(req,env,u){
  const f=await req.formData(),email=String(f.get('email')||'').trim().toLowerCase(),pw=String(f.get('password')||'');
  const ip=clientIp(req),W15=9e5;
  if(await rlBlocked(env,'l:ei:'+email+':'+ip,5,W15)||await rlBlocked(env,'l:e:'+email,20,W15)||await rlBlocked(env,'l:i:'+ip,30,W15))return HT(loginPage('Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.','login',env),429);
  const r=await env.DB.prepare('select * from users where email=?').bind(email).first();
  const ok=r?safeEq(await hashPw(pw,r.salt),r.pw_hash):(await hashPw(pw,'AAAAAAAAAAAAAAAAAAAAAA'),false);
  if(!ok){await rlHit(env,'l:ei:'+email+':'+ip,W15);await rlHit(env,'l:e:'+email,W15);await rlHit(env,'l:i:'+ip,W15);return HT(loginPage('Usuario o contraseña incorrectos.','login',env),401)}
  await env.DB.prepare('delete from rate where k in (?,?)').bind('l:e:'+email,'l:ei:'+email+':'+ip).run();
  if(await env.DB.prepare('select 1 x from settings where k=?').bind('ua:'+r.id).first())return HT(loginPage('Tu cuenta está desactivada. Habla con tu jefe.','login',env),403);
  return new Response(null,{status:302,headers:{location:'/admin','set-cookie':await newSession(env,r,u.protocol==='https:')}});
}

const simplePage=(title,inner)=>HT(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${BRAND}</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0B1220;font-family:system-ui,sans-serif;padding:16px}.c{background:#fff;border-radius:18px;padding:26px;width:100%;max-width:380px}h1{margin:0 0 12px;font-size:22px;color:#0B1220}p{color:#64748b;font-size:14px;line-height:1.5}label{display:block;font-size:13px;color:#64748b;margin-top:10px}input{width:100%;padding:12px;font-size:16px;border:1px solid #d6dbe6;border-radius:10px;margin-top:4px}.go{width:100%;margin-top:16px;padding:13px;background:#2563EB;color:#fff;border:0;border-radius:10px;font-size:16px;font-weight:700;cursor:pointer}a{color:#2563EB}.lk{word-break:break-all;background:#f1f5f9;padding:10px;border-radius:8px;font-size:12px;margin-top:10px}</style></head><body><div class="c"><h1>${title}</h1>${inner}</div></body></html>`);
const changePwPage=err=>simplePage('Cambia tu contraseña',`<h1>Crea tu contraseña</h1><p>Entraste con una clave temporal. Elige una nueva para continuar.</p>${err?`<p style="color:#b3261e">${esc(err)}</p>`:''}<form method="post" action="/auth/force-change"><label>Nueva contraseña (mínimo 8)</label><input name="new" type="password" required minlength="8" autocomplete="new-password"><label>Repite la contraseña</label><input name="new2" type="password" required minlength="8" autocomplete="new-password"><button class="go">Guardar y entrar</button></form><p style="margin-top:14px"><a href="/auth/logout">Salir</a></p>`);
const mcOn=(env,id)=>env.DB.prepare('select 1 x from settings where k=?').bind('mc:'+id).first();
const mcSet=(env,id)=>env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('mc:'+id,'1');
async function doForceChange(req,env,u){const me=await getUser(req,env);if(!me)return Response.redirect(u.origin+'/login',302);
  if(!(await mcOn(env,me.id)))return Response.redirect(u.origin+'/admin',302);
  if(await rlBlocked(env,'fc:'+me.id,10,36e5))return changePwPage('Demasiados intentos. Espera un rato e inténtalo de nuevo.');await rlHit(env,'fc:'+me.id,36e5);
  const f=await req.formData(),a=String(f.get('new')||''),b=String(f.get('new2')||'');
  if(a.length<8)return changePwPage('La contraseña debe tener al menos 8 caracteres.');
  if(a!==b)return changePwPage('Las dos contraseñas no coinciden.');
  const r=await env.DB.prepare('select * from users where id=?').bind(me.id).first();if(!r)return Response.redirect(u.origin+'/login',302);
  if(safeEq(await hashPw(a,r.salt),r.pw_hash))return changePwPage('Elige una contraseña distinta a la temporal.');
  const salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16))),ck=(req.headers.get('cookie')||'').match(/(?:^|;\s*)sid=([\w-]+)/),keep=ck?await sha(ck[1]):'';
  await env.DB.batch([env.DB.prepare('update users set pw_hash=?,salt=? where id=?').bind(await hashPw(a,salt),salt,me.id),env.DB.prepare('delete from sessions where user_id=? and id!=?').bind(me.id,keep),env.DB.prepare('delete from settings where k=?').bind('mc:'+me.id)]);
  return new Response(null,{status:302,headers:{location:'/admin','cache-control':'no-store'}})}
async function doForgot(req,env,u,ctx){
  if(await rlBlocked(env,'f:i:'+clientIp(req),10,36e5))return simplePage('Demasiados intentos','<p>Espera un rato e inténtalo de nuevo.</p>');await rlHit(env,'f:i:'+clientIp(req),36e5);
  const f=await req.formData(),email=String(f.get('email')||'').trim().toLowerCase();
  const usr=await env.DB.prepare('select id from users where email=?').bind(email).first();let link='';
  if(usr&&email.includes('@')){
    const t=tok()+tok();await env.DB.prepare('delete from resets where user_id=?').bind(usr.id).run();
    await env.DB.prepare('insert into resets(token_hash,user_id,expires) values(?,?,?)').bind(await sha(t),usr.id,Date.now()+36e5).run();
    link=u.origin+'/reset?t='+t;
    ctx.waitUntil(mail(env,email,'Restablecer contraseña – '+BRAND,`<p style="font:16px system-ui">Para elegir una nueva contraseña abre este enlace (vale 1 hora):</p><p><a href="${link}">Restablecer contraseña</a></p><p style="color:#777;font-size:13px">Si no lo pediste, ignora este correo.</p>`));
  }
  return simplePage('Revisa tu correo',`<p>Si ese correo tiene una cuenta, te enviamos un enlace para restablecer la contraseña. Vale 1 hora.</p>${env.DEMO_RESET==='1'&&link?`<p style="margin-top:12px"><b>Modo prueba local</b> (no hay correo configurado): usa este enlace.</p><div class="lk"><a href="${esc(link)}">${esc(link)}</a></div>`:''}<p style="margin-top:14px"><a href="/login">Volver a entrar</a></p>`);
}
async function resetUser(env,t){const r=await env.DB.prepare('select user_id,expires from resets where token_hash=?').bind(await sha(String(t||''))).first();return(!r||r.expires<Date.now())?null:r}
async function doReset(req,env){
  const f=await req.formData(),t=String(f.get('t')||''),pw=String(f.get('password')||'');
  const r=await resetUser(env,t);if(!r)return simplePage('Enlace vencido',`<p>Este enlace ya no es válido.</p><p><a href="/forgot">Pedir otro</a></p>`);
  if(pw.length<8)return simplePage('Nueva contraseña',`<p style="color:#b3261e">La contraseña debe tener al menos 8 caracteres.</p><form method="post" action="/auth/reset"><input type="hidden" name="t" value="${esc(t)}"><label>Nueva contraseña</label><input name="password" type="password" minlength="8" required><button class="go">Guardar</button></form>`);
  const salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.batch([env.DB.prepare('update users set pw_hash=?,salt=? where id=?').bind(await hashPw(pw,salt),salt,r.user_id),env.DB.prepare('delete from sessions where user_id=?').bind(r.user_id),env.DB.prepare('delete from resets where user_id=?').bind(r.user_id)]);
  return new Response(null,{status:302,headers:{location:'/login'}});
}

// ---------- Correo (Resend) ----------
async function mail(env,to,subject,html,replyTo,fromName){
  if(!env.RESEND_API_KEY||!env.MAIL_FROM)return false;
  const from=fromName?`${fromName.replace(/[<>"]/g,'')} via ${BRAND} <${(env.MAIL_FROM.match(/<(.+)>/)||[0,env.MAIL_FROM])[1]}>`:env.MAIL_FROM;
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.RESEND_API_KEY,'content-type':'application/json'},body:JSON.stringify({from,to:[].concat(to),subject,html,reply_to:replyTo||undefined})});
  return r.ok;
}

// ---------- SMS (Twilio) y avisos automáticos al cliente ----------
async function sms(env,to,body){
  if(!env.TWILIO_SID||!env.TWILIO_TOKEN||!env.TWILIO_FROM)return false;
  let n=String(to||'').replace(/[^\d+]/g,'');if(!n)return false;
  if(!n.startsWith('+')){n=n.replace(/^1(?=\d{10}$)/,'');if(n.length!==10)return false;n='+1'+n}
  const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_SID}/Messages.json`,{method:'POST',headers:{authorization:'Basic '+btoa(env.TWILIO_SID+':'+env.TWILIO_TOKEN),'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:n,From:env.TWILIO_FROM,Body:String(body).slice(0,600)})});
  return r.ok}
const t12s=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');if(!m)return '';let h=+m[1];const ap=h>=12?'PM':'AM';h=h%12||12;return h+(m[2]==='00'?'':':'+m[2])+' '+ap};
async function autoMsg(env,cid,jobId,kind,opt){
  try{
    const cfg=await getCfg(env,cid);
    if(!cfg['auto_'+kind]||!(cfg.auto_email||cfg.auto_sms))return{skip:'off'};
    const DB=env.DB,job=await DB.prepare('select * from jobs where id=? and company_id=?').bind(jobId,cid).first();
    if(!job||!job.client_id)return{skip:'nojob'};
    const c=await DB.prepare('select * from clients where id=? and company_id=?').bind(job.client_id,cid).first(),co=await DB.prepare('select name,email from companies where id=?').bind(cid).first();
    if(!c||!co)return{skip:'nodata'};
    const ws=(await DB.prepare('select w.id,w.name from job_workers jw join workers w on w.id=jw.worker_id where jw.job_id=? and w.company_id=? order by w.name').bind(jobId,cid).all()).results;
    let who=ws.map(w=>String(w.name||'').split(' ')[0]).filter(Boolean);
    if(kind!=='assign'&&opt&&opt.worker)who=[String(opt.worker).split(' ')[0]];
    const es=(c.lang||'en')==='es',first=String(c.name||'').split(' ')[0]||c.name||'',nm=who.join(es?' y ':' and '),pl=who.length>1;
    let msg='';
    if(kind==='assign'){
      if(!job.date||!ws.length||['estimado','cotizado'].includes(job.status))return{skip:'incomplete'};
      const sig=[job.date,job.time||'',job.time_end||'',ws.map(w=>w.id).join(',')].join('|'),key='an:'+jobId,prev=await DB.prepare('select v from settings where k=?').bind(key).first();
      if(prev&&prev.v===sig)return{skip:'dup'};
      await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(key,sig).run();
      const day=new Date(job.date+'T12:00:00Z').toLocaleDateString(es?'es-US':'en-US',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}),
        win=job.time?(job.time_end?(es?`entre las ${t12s(job.time)} y las ${t12s(job.time_end)}`:`between ${t12s(job.time)} and ${t12s(job.time_end)}`):(es?`a las ${t12s(job.time)}`:`at ${t12s(job.time)}`)):'';
      msg=es?`Hola ${first}, le saluda ${co.name}. Para su trabajo "${job.title}" se asignó a ${nm}. Llegarán el ${day}${win?' '+win:''}. Si necesita cambiar algo, avísenos. ¡Gracias!`:`Hi ${first}, this is ${co.name}. For your job "${job.title}" we've assigned ${nm}. They'll arrive on ${day}${win?' '+win:''}. Let us know if you need to change anything. Thank you!`}
    else if(kind==='enroute')msg=es?`Hola ${first}, ${nm?nm+(pl?' van':' va'):'nuestro equipo va'} en camino a su dirección. Llegamos en unos minutos. — ${co.name}`:`Hi ${first}, ${nm?nm+(pl?' are':' is'):'our team is'} on the way to your address and will be there shortly. — ${co.name}`;
    else msg=es?`Hola ${first}, ya llegamos a su dirección. — ${co.name}`:`Hi ${first}, we've arrived at your address. — ${co.name}`;
    const out={email:false,sms:false};
    if(cfg.auto_email&&c.email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))out.email=await mail(env,c.email,co.name+(es?' — su trabajo':' — your job'),`<div style="font:16px/1.5 system-ui;color:#0B1220;max-width:520px">${esc(msg).replace(/\n/g,'<br>')}</div>`,co.email||undefined,co.name);
    if(cfg.auto_sms&&c.phone)out.sms=await sms(env,c.phone,msg);
    return out}
  catch(e){return{error:String(e&&e.message||e)}}}

// ---------- Push (Web Push con VAPID, sin payload) ----------
async function vapid(env){
  const r=await env.DB.prepare("select v from settings where k='vapid'").first();
  if(r)return JSON.parse(r.v);
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const v={priv:await crypto.subtle.exportKey('jwk',kp.privateKey),pub:b64uEnc(await crypto.subtle.exportKey('raw',kp.publicKey))};
  await env.DB.prepare("insert or ignore into settings(k,v) values('vapid',?)").bind(JSON.stringify(v)).run();
  return JSON.parse((await env.DB.prepare("select v from settings where k='vapid'").first()).v);
}
const pushHostOk=ep=>{try{const x=new URL(String(ep||''));if(x.protocol!=='https:'||x.username||x.password||x.port&&x.port!=='443'||String(ep).length>600)return false;const h=x.hostname.toLowerCase();return h==='fcm.googleapis.com'||h.endsWith('.push.apple.com')||h==='updates.push.services.mozilla.com'||h.endsWith('.push.services.mozilla.com')||h.endsWith('.notify.windows.com')||h.endsWith('.push.microsoft.com')}catch(e){return false}};
async function pushAll(env,cid){
  const subs=(await env.DB.prepare("select ps.* from push_subs ps where ps.company_id=? and not exists(select 1 from users u where u.company_id=ps.company_id and lower(u.email)=lower(ps.email) and u.role='worker')").bind(cid).all()).results;if(!subs.length)return;
  const v=await vapid(env);
  const key=await crypto.subtle.importKey('jwk',v.priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const e64=o=>b64uEnc(enc.encode(JSON.stringify(o)));
  await Promise.all(subs.map(async s=>{
    try{
      const head=e64({typ:'JWT',alg:'ES256'})+'.'+e64({aud:new URL(s.endpoint).origin,exp:Math.floor(Date.now()/1000)+43200,sub:'mailto:'+(s.email||'admin@example.com')});
      const sig=b64uEnc(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(head)));
      if(!pushHostOk(s.endpoint))return;const r=await fetch(s.endpoint,{method:'POST',headers:{TTL:'86400',Urgency:'high',Authorization:`vapid t=${head}.${sig}, k=${v.pub}`},signal:AbortSignal.timeout(8000)});
      if(r.status===404||r.status===410)await env.DB.prepare('delete from push_subs where endpoint=?').bind(s.endpoint).run();
    }catch(e){}
  }));
}
async function notify(env,ctx,origin,cid,title,body,path,kind){
  if(kind){const cf=await getCfg(env,cid);if(cf['notif_'+kind]===0)return}
  await env.DB.prepare('insert into notifications(id,company_id,title,body,path,at) values(?,?,?,?,?,?)').bind(uid(),cid,title,body,path,now()).run();
  const to=(await env.DB.prepare("select email from users where company_id=? and coalesce(role,'owner')!='worker'").bind(cid).all()).results.map(r=>r.email);
  ctx.waitUntil(Promise.all([
    to.length?mail(env,to,title,`<p style="font:16px system-ui">${esc(body)}</p><p><a href="${origin}/admin#${path}">Abrir en ${BRAND}</a></p>`):0,
    pushAll(env,cid)
  ]));
}

// ---------- Datos ----------
const TD={clients:['name','phone','email','address','source','notes','lang','access','equip','prev','lat','lng'],workers:['name','phone','skill','pay_rate','pay_type'],services:['name','price'],jobs:['client_id','title','status','date','time','notes','est_value','est_unit','end_date','time_end','close_note','permit','permit_no','permit_agency','permit_cost','permit_insp','permit_notes']};
const TC={materials:['job_id','description','cost','vendor','bought_at'],payments:['job_id','amount','method','paid_at']};
// ---------- Ubicación y cierre semanal ----------
const fhS=h=>{h=+h||0;const m=Math.round(h*60);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'};
// Minutes a job occupies in a day: start to end time, or start plus estimated hours. null = can't tell.
const jobSpan=j=>{if(!j||!j.time)return null;const[h,m]=String(j.time).split(':').map(Number),a=h*60+(m||0);if(j.time_end){const[h2,m2]=String(j.time_end).split(':').map(Number),e=h2*60+(m2||0);if(e>a)return[a,e]}
  if(j.est_unit==='h'&&+j.est_value>0)return[a,a+j.est_value*60];return null};
const hav=(a1,o1,a2,o2)=>{const r=x=>x*Math.PI/180,R=6371000,dl=r(a2-a1),dn=r(o2-o1),h=Math.sin(dl/2)**2+Math.cos(r(a1))*Math.cos(r(a2))*Math.sin(dn/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))};

// Where the client's address is: confirmed pin first; otherwise look the address up once (cached) so the check never silently skips.
async function clientSpot(env,client){
  if(!client)return null;
  if(client.lat!=null&&client.lng!=null)return{lat:+client.lat,lng:+client.lng,approx:false};
  const addr=String(client.address||'').trim();if(addr.length<6)return null;
  const key='gc:'+client.id,row=await env.DB.prepare('select v from settings where k=?').bind(key).first();let c=null;
  try{c=row?JSON.parse(row.v):null}catch(e){}
  if(c&&(c.lat!=null||Date.now()-(c.t||0)<864e5))return c.lat!=null?{lat:c.lat,lng:c.lng,approx:true}:null;
  let hit=null;
  try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q='+encodeURIComponent(addr),{headers:{'user-agent':BRAND+' address check','accept':'application/json'},signal:AbortSignal.timeout(3500)});
    if(r.ok){const a=await r.json();if(Array.isArray(a)&&a[0]&&isFinite(+a[0].lat)&&isFinite(+a[0].lon))hit={lat:+a[0].lat,lng:+a[0].lon}}}catch(e){}
  await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(key,JSON.stringify(hit?{...hit,t:Date.now()}:{t:Date.now()})).run().catch(()=>{});
  return hit?{...hit,approx:true}:null}
const TZ='America/New_York',ldate=at=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at)),addD=(ds,n)=>{const d=new Date(ds+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},dowOf=ds=>new Date(ds+'T12:00:00Z').getUTCDay();
async function ensureCloses(env,cid,cfg){
  try{
    if(!+cfg.close_on)return;
    const today=ldate(Date.now());let E=addD(today,-1);while(dowOf(E)!==+cfg.close_dow)E=addD(E,-1);
    const weeks=[0,1,2,3].map(i=>{const e=addD(E,-7*i);return{s:addD(e,-6),e}}),from=addD(weeks[3].s,-1),to=addD(E,2);
    const evs=(await env.DB.prepare("select worker_id,job_id,at,detail from job_events where company_id=? and type in ('out','finish') and worker_id is not null and detail is not null and detail!='' and at>=? and at<?").bind(cid,from,to).all()).results;
    if(!evs.length)return;
    const jt=Object.fromEntries((await env.DB.prepare('select id,title from jobs where company_id=?').bind(cid).all()).results.map(j=>[j.id,j.title]));
    for(const w of weeks){
      const by={};for(const e of evs){const d=ldate(e.at);if(d<w.s||d>w.e)continue;const h=+e.detail||0;if(!(h>0))continue;(by[e.worker_id]=by[e.worker_id]||[]).push({d,j:jt[e.job_id]||'Trabajo',h:Math.round(h*100)/100})}
      for(const wid in by){const rows=by[wid].sort((a,b)=>a.d.localeCompare(b.d)),hrs=Math.round(rows.reduce((a,r)=>a+r.h,0)*100)/100,ex=await env.DB.prepare('select id,status from week_closes where company_id=? and worker_id=? and week_start=?').bind(cid,wid,w.s).first();
        if(!ex)await env.DB.prepare('insert or ignore into week_closes(id,company_id,worker_id,week_start,week_end,hours,rows) values(?,?,?,?,?,?,?)').bind(uid(),cid,wid,w.s,w.e,hrs,JSON.stringify(rows)).run();
        else if(ex.status==='pending')await env.DB.prepare('update week_closes set hours=?,rows=? where id=?').bind(hrs,JSON.stringify(rows),ex.id).run()}}
  }catch(e){}}
async function boot(env,cid,me){
  const q=(s)=>env.DB.prepare(s).bind(cid).all().then(r=>r.results);
  await ensureCloses(env,cid,await getCfg(env,cid));
  const closes=await env.DB.prepare('select * from week_closes where company_id=? order by week_start desc limit 120').bind(cid).all().then(r=>r.results).catch(()=>[]);
  const [clients,workers,jobs,jw,quotes,items,materials,payments,events,notifs,company,services,wpay,jev]=await Promise.all([
    q('select * from clients where company_id=? order by name'),q('select * from workers where company_id=? order by name'),q('select * from jobs where company_id=?'),
    q('select jw.* from job_workers jw join jobs j on j.id=jw.job_id where j.company_id=?'),
    q('select id,job_id,version,token,status,lang,terms,message,valid_until,discount,show_photos,sent_at,viewed_at,responded_at,signed_name,decline_reason from quotes where company_id=?'),
    q('select qi.* from quote_items qi join quotes qq on qq.id=qi.quote_id where qq.company_id=? order by qi.sort'),
    q('select m.*,(select count(*) from mat_receipts r where r.material_id=m.id) rc from materials m join jobs j on j.id=m.job_id where j.company_id=?'),
    q('select p.* from payments p join jobs j on j.id=p.job_id where j.company_id=?'),
    q('select e.* from events e join quotes qq on qq.id=e.quote_id where qq.company_id=? order by e.at desc limit 300'),
    q('select * from notifications where company_id=? order by at desc limit 20'),
    q('select id,name,phone,email,address,license,color,logo,terms_en,terms_es,pay_info,pay_dow,website,insurance,tagline from companies where id=?'),q('select * from services where company_id=? order by name'),q('select * from worker_pay where company_id=? order by created_at'),q('select * from job_events where company_id=? order by at desc limit 1500')]);
  {const jr=(await env.DB.prepare("select k,v from settings where k like 'jd:%'").all()).results,jm={};jr.forEach(r=>jm[r.k.slice(3)]=r.v);jobs.forEach(j=>{j.days=jm[j.id]||null})}
  const role=me.role||'owner',tourSeen=!!(await env.DB.prepare('select 1 x from settings where k=?').bind('tour:'+me.id).first()),meo={email:me.email,name:me.name,role,worker_id:me.worker_id||null,tour:tourSeen};
  if(role==='worker'){
    const myJw=jw.filter(x=>x.worker_id===me.worker_id),ids=new Set(myJw.map(x=>x.job_id)),mj=jobs.filter(j=>ids.has(j.id)),cids=new Set(mj.map(j=>j.client_id)),c0=company[0]||{};
    const wname=Object.fromEntries(workers.map(x=>[x.id,x.name])),rank={accepted:0,viewed:1,sent:1},wjobs=mj.map(j=>{const q=quotes.filter(z=>z.job_id===j.id&&z.status in rank).sort((a,b)=>rank[a.status]-rank[b.status]||b.version-a.version)[0];
      return{...j,team:jw.filter(x=>x.job_id===j.id&&x.worker_id!==me.worker_id).map(x=>wname[x.worker_id]).filter(Boolean),tasks:q?items.filter(i=>i.quote_id===q.id&&!(i.optional&&!i.selected)).map(i=>({d:i.description,x:i.detail||'',n:i.qty})):[]}});
    return{clients:clients.filter(c=>cids.has(c.id)).map(c=>({id:c.id,name:c.name,phone:c.phone,address:c.address,lang:c.lang,access:c.access,equip:c.equip})),workers:workers.filter(x=>x.id===me.worker_id).map(x=>({id:x.id,name:x.name,skill:x.skill})),jobs:wjobs,jw:myJw,quotes:[],items:[],materials:[],payments:[],events:[],notifs:[],services:[],worker_pay:[],jev:jev.filter(e=>ids.has(e.job_id)&&e.type!=='change'),closes:closes.filter(x=>x.worker_id===me.worker_id),company:{id:c0.id,name:c0.name,logo:c0.logo,color:c0.color,phone:c0.phone},me:meo}}
  {const xs={};((await env.DB.prepare("select k,v from settings where k like 'qx:%'").all()).results||[]).forEach(r=>{try{xs[r.k.slice(3)]=qxClean(JSON.parse(r.v))}catch(e){}});quotes.forEach(x=>Object.assign(x,xs[x.id]||{tax:0,fee:0,dep:0}))}
  return{clients,workers,jobs,jw,quotes,items,materials,payments,events,notifs,services,worker_pay:wpay,jev,closes,company:company[0]||{},cfg:await getCfg(env,cid),me:meo};
}
const money0=n=>Math.max(0,Math.min(1e7,Number(n)||0));
const quoteItemsStmts=(env,qid,items)=>[env.DB.prepare('delete from quote_items where quote_id=?').bind(qid),...(Array.isArray(items)?items:[]).filter(i=>i&&typeof i==='object'&&i.description&&typeof i.description!=='object').slice(0,100).map((i,n)=>env.DB.prepare('insert into quote_items(id,quote_id,description,qty,price,sort,detail,optional,selected,disc) values(?,?,?,?,?,?,?,?,?,?)').bind(uid(),qid,String(i.description).slice(0,300),Math.min(Math.max(Number(i.qty)||1,0),1e6),money0(Number(i.price)),n,String(i.detail||'').slice(0,2000),i.optional?1:0,i.optional?0:1,money0(i.disc)))];
const incl=i=>!i.optional||!!i.selected,lineAmt=i=>Math.max(0,i.qty*i.price-(+i.disc||0));
const r2=n=>Math.round((+n||0)*100)/100;
const qCalc=(items,q)=>{const sub=items.filter(incl).reduce((s,i)=>s+lineAmt(i),0),disc=Math.min(sub,+(q&&q.discount)||0),base=sub-disc,tp=+(q&&q.tax)||0,fp=+(q&&q.fee)||0,dp=+(q&&q.dep)||0,tax=r2(base*tp/100),fee=r2((base+tax)*fp/100),total=r2(base+tax+fee);return{sub,disc,tax,fee,tp,fp,dp,total,dep:dp>0?Math.min(total,r2(total*dp/100)):0}};
// ---- Excel (.xlsx) export: tiny zip + sheet writer, no dependencies ----
const XL={crc:(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})()};
XL.crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=XL.crc[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
XL.zip=files=>{const te=new TextEncoder(),parts=[],cd=[];let off=0;
  for(const[name,txt]of files){const nb=te.encode(name),d=te.encode(txt),crc=XL.crc32(d);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nb.length,true);
    parts.push(new Uint8Array(h.buffer),nb,d);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    cd.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+d.length}
  let cs=0;for(const p of cd)cs+=p.length;
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  const all=[...parts,...cd,new Uint8Array(e.buffer)];let n=0;for(const p of all)n+=p.length;const out=new Uint8Array(n);let o=0;for(const p of all){out.set(p,o);o+=p.length}return out};
XL.esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
XL.col=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
// style ids
XL.S={def:0,head:1,money:3,date:4,title:5,sub:6,totM:7,totL:8,kL:9,kV:10,mon:11,int:12,totI:13,wrap:14};
XL.serial=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||''));return m?Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/864e5):null};
// cell: string | number | {v,s} | {f,v,s}  (null/undefined -> empty)
XL.sheet=(rows,o)=>{o=o||{};const cw=(o.widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('');
  const rx=rows.map((r,ri)=>{if(!r)return'';const cells=r.map((c,ci)=>{if(c==null||c==='')return'';if(typeof c!=='object')c={v:c};const ref=XL.col(ci)+(ri+1),s=c.s?` s="${c.s}"`:'';
    if(c.f!==undefined){const isS=typeof c.v==='string';return`<c r="${ref}"${s}${isS?' t="str"':''}><f>${XL.esc(c.f)}</f><v>${isS?XL.esc(c.v):(+c.v||0)}</v></c>`}
    if(typeof c.v==='number'&&isFinite(c.v))return`<c r="${ref}"${s}><v>${c.v}</v></c>`;
    return`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${XL.esc(c.v)}</t></is></c>`}).join('');
    return`<row r="${ri+1}"${o.heights&&o.heights[ri]?` ht="${o.heights[ri]}" customHeight="1"`:''}>${cells}</row>`}).join('');
  const pane=o.freeze?`<pane ySplit="${o.freeze}" topLeftCell="A${o.freeze+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>`:'';
  return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${o.grid===false?' showGridLines="0"':''}${o.sel?' tabSelected="1"':''}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cw}</cols><sheetData>${rx}</sheetData>${o.filter?`<autoFilter ref="${o.filter}"/>`:''}${o.cf||''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="${o.land?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`};
XL.styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;[Red]\\(&quot;$&quot;#,##0.00\\);&quot;-&quot;"/><numFmt numFmtId="165" formatCode="mm/dd/yyyy"/><numFmt numFmtId="166" formatCode="mmmm yyyy"/></numFmts>
<fonts count="6"><font><sz val="10"/><color rgb="FF0B1220"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF0B1220"/><name val="Arial"/></font><font><b/><sz val="18"/><color rgb="FF0B1220"/><name val="Arial"/></font><font><sz val="9"/><color rgb="FF667085"/><name val="Arial"/></font><font><b/><sz val="14"/><color rgb="FF2563EB"/><name val="Arial"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1220"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FA"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFD0D7E5"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF0B1220"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="15"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="2" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="4" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
<xf numFmtId="164" fontId="5" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
<xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="1" fontId="2" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<dxfs count="3"><dxf><font><b/><color rgb="FFB42318"/></font><fill><patternFill><bgColor rgb="FFFEE4E2"/></patternFill></fill></dxf><dxf><font><b/><color rgb="FF067647"/></font><fill><patternFill><bgColor rgb="FFDCFAE6"/></patternFill></fill></dxf><dxf><font><b/><color rgb="FFB54708"/></font><fill><patternFill><bgColor rgb="FFFEF0C7"/></patternFill></fill></dxf></dxfs></styleSheet>`;
XL.book=(names,files)=>XL.zip([['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((n,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
 ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
 ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${names.map((n,i)=>`<sheet name="${XL.esc(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
 ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((n,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${names.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
 ['xl/styles.xml',XL.styles],...files.map((x,i)=>[`xl/worksheets/sheet${i+1}.xml`,x])]);
// Full report workbook from the company's data
XL.report=async(DB,cid,gx)=>{
  const S=XL.S,all=sql=>DB.prepare(sql).bind(cid).all().then(r=>r.results||[]);
  const co=(await all('select name from companies where id=?'))[0]||{},
   cls=await all('select id,name,phone,email,address from clients where company_id=? order by name collate nocase'),
   jobs=await all('select id,client_id,title,status,date,notes from jobs where company_id=? order by coalesce(date,created_at) desc'),
   qs=await all('select id,job_id,version,discount from quotes where company_id=? order by version desc'),
   its=await all('select qi.quote_id,qi.qty,qi.price,qi.disc,qi.optional,qi.selected from quote_items qi join quotes q on q.id=qi.quote_id where q.company_id=?'),
   pays=await all('select p.paid_at,p.job_id,p.amount,p.method from payments p join jobs j on j.id=p.job_id where j.company_id=? order by p.paid_at desc'),
   mats=await all('select m.bought_at,m.job_id,m.description,m.cost,m.vendor from materials m join jobs j on j.id=m.job_id where j.company_id=? order by m.bought_at desc');
  const xs={};((await DB.prepare("select k,v from settings where k like 'qx:%'").all()).results||[]).forEach(r=>{try{xs[r.k.slice(3)]=qxClean(JSON.parse(r.v))}catch(e){}});
  const r2=n=>Math.round(n*100)/100,curQ={};qs.forEach(q=>{if(!curQ[q.job_id])curQ[q.job_id]=q});
  const qTot=q=>{if(!q)return 0;const x=xs[q.id]||{tax:0,fee:0,dep:0};let sub=0;its.forEach(i=>{if(i.quote_id===q.id&&(!i.optional||i.selected))sub+=Math.max(0,i.qty*i.price-(+i.disc||0))});
    const base=sub-Math.min(sub,+q.discount||0),tax=Math.round(base*x.tax)/100,fee=Math.round((base+tax)*x.fee)/100;return Math.round((base+tax+fee)*100)/100};
  const cn={};cls.forEach(c=>cn[c.id]=c.name||'');const jn={},jc={};jobs.forEach(j=>{jn[j.id]=j.title||'';jc[j.id]=cn[j.client_id]||''});
  const stN=s=>({proceso:'Empezado',terminado:'Terminado',cobrado:'Terminado'})[s]||'Propuesta';
  const paidBy={},matBy={};pays.forEach(p=>paidBy[p.job_id]=(paidBy[p.job_id]||0)+(+p.amount||0));mats.forEach(m=>matBy[m.job_id]=(matBy[m.job_id]||0)+(+m.cost||0));
  const H=a=>a.map(v=>({v,s:S.head})),T=(v)=>({v:v==null?'':String(v)});
  // Trabajos
  const nJ=jobs.length,jl=Math.max(2,nJ+1),rowsJ=[H(['Fecha','Trabajo','Cliente','Estado','Valor del trabajo','Cobrado','Por cobrar','Pago','Materiales','Ganancia estimada','Notas'])];
  const jd=jobs.map(j=>{const val=qTot(curQ[j.id]),pd=r2(paidBy[j.id]||0),due=r2(val-pd),mt=r2(matBy[j.id]||0);return{j,val,pd,due,mt,pago:val<=0?'Sin cotización':due<=0.005?'Pagado':pd>0?'Parcial':'Debe'}});
  jd.forEach((d,i)=>{const r=i+2,sr=XL.serial(d.j.date);rowsJ.push([sr?{v:sr,s:S.date}:{v:'Sin fecha'},{v:d.j.title||''},T(cn[d.j.client_id]),{v:stN(d.j.status)},{v:d.val,s:S.money},{v:d.pd,s:S.money},{f:`E${r}-F${r}`,v:d.due,s:S.money},{f:`IF(E${r}<=0,"Sin cotización",IF(G${r}<=0.005,"Pagado",IF(F${r}>0,"Parcial","Debe")))`,v:d.pago},{v:d.mt,s:S.money},{f:`E${r}-I${r}`,v:r2(d.val-d.mt),s:S.money},{v:d.j.notes||'',s:S.wrap}])});
  const sm=k=>r2(jd.reduce((a,d)=>a+d[k],0)),tV=sm('val'),tP=sm('pd'),tD=sm('due'),tM=sm('mt');
  rowsJ.push(null,[null,{v:'TOTAL',s:S.totL},{v:'',s:S.totL},{v:'',s:S.totL},{f:`SUM(E2:E${jl})`,v:tV,s:S.totM},{f:`SUM(F2:F${jl})`,v:tP,s:S.totM},{f:`SUM(G2:G${jl})`,v:tD,s:S.totM},{v:'',s:S.totL},{f:`SUM(I2:I${jl})`,v:tM,s:S.totM},{f:`SUM(J2:J${jl})`,v:r2(tV-tM),s:S.totM}]);
  const cfJ=`<conditionalFormatting sqref="H2:H${jl}"><cfRule type="cellIs" dxfId="0" priority="1" operator="equal"><formula>"Debe"</formula></cfRule><cfRule type="cellIs" dxfId="1" priority="2" operator="equal"><formula>"Pagado"</formula></cfRule><cfRule type="cellIs" dxfId="2" priority="3" operator="equal"><formula>"Parcial"</formula></cfRule></conditionalFormatting>`;
  const sJ=XL.sheet(rowsJ,{widths:[13,34,24,13,18,16,16,16,16,18,36],freeze:1,filter:`A1:K${jl}`,cf:cfJ,land:1,heights:{0:28}});
  // Pagos
  const nP=pays.length,pl=Math.max(2,nP+1),rowsP=[H(['Fecha','Trabajo','Cliente','Monto','Método'])];
  pays.forEach(p=>{const sr=XL.serial(p.paid_at);rowsP.push([sr?{v:sr,s:S.date}:{v:''},T(jn[p.job_id]),T(jc[p.job_id]),{v:r2(+p.amount||0),s:S.money},T(p.method)])});
  const tPay=r2(pays.reduce((a,p)=>a+(+p.amount||0),0));rowsP.push(null,[null,{v:'TOTAL',s:S.totL},{v:'',s:S.totL},{f:`SUM(D2:D${pl})`,v:tPay,s:S.totM}]);
  const sP=XL.sheet(rowsP,{widths:[13,34,24,16,18],freeze:1,filter:`A1:E${pl}`,heights:{0:28}});
  // Materiales
  const nM=mats.length,ml=Math.max(2,nM+1),rowsM=[H(['Fecha','Trabajo','Descripción','Costo','Proveedor'])];
  mats.forEach(m=>{const sr=XL.serial(m.bought_at);rowsM.push([sr?{v:sr,s:S.date}:{v:''},T(jn[m.job_id]),T(m.description),{v:r2(+m.cost||0),s:S.money},T(m.vendor)])});
  const tMat=r2(mats.reduce((a,m)=>a+(+m.cost||0),0));rowsM.push(null,[null,{v:'TOTAL',s:S.totL},{v:'',s:S.totL},{f:`SUM(D2:D${ml})`,v:tMat,s:S.totM}]);
  const sM=XL.sheet(rowsM,{widths:[13,34,38,16,24],freeze:1,filter:`A1:E${ml}`,heights:{0:28}});
  // Clientes
  const nC=cls.length,cl=Math.max(2,nC+1),rowsC=[H(['Cliente','Teléfono','Correo','Dirección','Trabajos','Valor total','Por cobrar'])];
  cls.forEach((c,i)=>{const r=i+2,mine=jd.filter(d=>d.j.client_id===c.id);rowsC.push([T(c.name),T(c.phone),T(c.email),T(c.address),{f:`COUNTIF(Trabajos!$C$2:$C$${jl},A${r})`,v:mine.length,s:S.int},{f:`SUMIF(Trabajos!$C$2:$C$${jl},A${r},Trabajos!$E$2:$E$${jl})`,v:r2(mine.reduce((a,d)=>a+d.val,0)),s:S.money},{f:`SUMIF(Trabajos!$C$2:$C$${jl},A${r},Trabajos!$G$2:$G$${jl})`,v:r2(mine.reduce((a,d)=>a+d.due,0)),s:S.money}])});
  const sC=XL.sheet(rowsC,{widths:[28,18,30,36,11,16,16],freeze:1,filter:`A1:G${cl}`,heights:{0:28}});
  // Resumen
  const tdy=addDays(0),d0=new Date(tdy+'T12:00:00Z'),today=`${tdy.slice(5,7)}/${tdy.slice(8,10)}/${tdy.slice(0,4)}`;
  const R=[];R[0]=[{v:co.name||'Mi negocio',s:S.title}];R[1]=[{v:`Reporte de trabajos, cobros y materiales · ${today}`,s:S.sub}];
  R[3]=['Valor de trabajos','Cobrado','Por cobrar','Materiales','Ganancia estimada'].map(v=>({v,s:S.kL}));
  R[4]=[{f:`SUM(Trabajos!E2:E${jl})`,v:tV,s:S.kV},{f:`SUM(Pagos!D2:D${pl})`,v:tPay,s:S.kV},{f:`SUM(Trabajos!G2:G${jl})`,v:tD,s:S.kV},{f:`SUM(Materiales!D2:D${ml})`,v:tMat,s:S.kV},{f:`B5-D5`,v:r2(tPay-tMat),s:S.kV}];
  R[6]=H(['Por estado','Trabajos','Valor','Cobrado','Por cobrar']);
  ['Propuesta','Empezado','Terminado'].forEach((e,i)=>{const r=8+i,m=jd.filter(d=>stN(d.j.status)===e),a=k=>r2(m.reduce((s,d)=>s+d[k],0));
    R[7+i]=[{v:e},{f:`COUNTIF(Trabajos!$D$2:$D$${jl},A${r})`,v:m.length,s:S.int},{f:`SUMIF(Trabajos!$D$2:$D$${jl},A${r},Trabajos!$E$2:$E$${jl})`,v:a('val'),s:S.money},{f:`SUMIF(Trabajos!$D$2:$D$${jl},A${r},Trabajos!$F$2:$F$${jl})`,v:a('pd'),s:S.money},{f:`SUMIF(Trabajos!$D$2:$D$${jl},A${r},Trabajos!$G$2:$G$${jl})`,v:a('due'),s:S.money}]});
  R[10]=[{v:'TOTAL',s:S.totL},{f:'SUM(B8:B10)',v:nJ,s:S.totI},{f:'SUM(C8:C10)',v:tV,s:S.totM},{f:'SUM(D8:D10)',v:tP,s:S.totM},{f:'SUM(E8:E10)',v:tD,s:S.totM}];
  R[12]=H(['Mes','Cobrado','Materiales','Neto']);
  for(let i=0;i<12;i++){const dt=new Date(Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth()-11+i,1)),ym=dt.toISOString().slice(0,7),r=14+i,sr=XL.serial(ym+'-01');
    const pm=r2(pays.filter(p=>String(p.paid_at||'').startsWith(ym)).reduce((a,p)=>a+(+p.amount||0),0)),mm=r2(mats.filter(m=>String(m.bought_at||'').startsWith(ym)).reduce((a,m)=>a+(+m.cost||0),0));
    R[r-1]=[{v:sr,s:S.mon},{f:`SUMIFS(Pagos!$D$2:$D$${pl},Pagos!$A$2:$A$${pl},">="&A${r},Pagos!$A$2:$A$${pl},"<"&EDATE(A${r},1))`,v:pm,s:S.money},{f:`SUMIFS(Materiales!$D$2:$D$${ml},Materiales!$A$2:$A$${ml},">="&A${r},Materiales!$A$2:$A$${ml},"<"&EDATE(A${r},1))`,v:mm,s:S.money},{f:`B${r}-C${r}`,v:r2(pm-mm),s:S.money}]}
  R[26]=[{v:'Valor del trabajo = total de la cotización vigente (con impuesto y cargos). Ganancia estimada = cobrado − materiales. Los totales se recalculan solos si editas las otras hojas.',s:S.sub}];
  const sR=XL.sheet(R,{widths:[30,20,20,20,22],grid:false,sel:1,heights:{0:30,3:20,4:30,6:26,12:26}});
  return XL.book(['Resumen','Trabajos','Pagos','Materiales','Clientes'],[sR,sJ,sP,sM,sC])};

const qxClean=o=>({tax:Math.max(0,Math.min(30,+(o&&o.tax)||0)),fee:Math.max(0,Math.min(10,+(o&&o.fee)||0)),dep:Math.max(0,Math.min(100,+(o&&o.dep)||0))});
async function getQx(env,id){const r=await env.DB.prepare('select v from settings where k=?').bind('qx:'+id).first();try{return qxClean(JSON.parse((r||{}).v||'{}'))}catch(e){return qxClean({})}}
const setQx=(env,id,o)=>env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('qx:'+id,JSON.stringify(qxClean(o))).run();

const I18={
  en:{title:'Estimate',photos:'Photos',sub:'Subtotal',disc:'Discount',opt:'Optional',incl:'Included',notincl:'Not included',payi:'Payment instructions',pickopt:'Optional items: check the ones you want to add.',approve:'Approve estimate',for:'Prepared for',desc:'Description',qty:'Qty',unit:'Unit price',amount:'Amount',price:'Price',total:'Total',tax:'Tax',fee:'Card payment fee',dep:'Deposit due',valid:'Valid until',terms:'Terms',accept:'Accept estimate',decline:'Decline',name:'Type your full name as your signature',reason:'Reason (optional)',accepted:'Estimate accepted',acceptedMsg:'Thank you! We will contact you to schedule the work.',declined:'Estimate declined',declinedMsg:'Thank you for letting us know.',expired:'This estimate has expired. Please contact us for an updated one.',contact:'Questions? Call or text',agree:'By accepting, I agree to the scope, price and terms above.',needName:'Please type your full name.',est:'Estimated time',u:{h:['hour','hours'],d:['day','days'],w:['week','weeks'],m:['month','months']},inv:'Invoice',paid:'Paid',bal:'Balance due',pays:'Payments',pdf:'Download PDF',sig:'Client signature',dt:'Date',made:'Made with',accBy:'Accepted by',email:{sub:'Your estimate from',hi:'Hello',txt:'Here is your estimate. You can review it and accept it online:',btn:'View estimate'}},
  es:{title:'Cotización',photos:'Fotos',sub:'Subtotal',disc:'Descuento',opt:'Opcional',incl:'Incluido',notincl:'No incluido',payi:'Instrucciones de pago',pickopt:'Partidas opcionales: marque las que desea agregar.',approve:'Aprobar cotización',for:'Preparada para',desc:'Descripción',qty:'Cant.',unit:'Precio unit.',amount:'Importe',price:'Precio',total:'Total',tax:'Impuesto',fee:'Comisión por uso de tarjeta',dep:'Depósito requerido',valid:'Válida hasta',terms:'Términos',accept:'Aceptar cotización',decline:'Rechazar',name:'Escriba su nombre completo como firma',reason:'Motivo (opcional)',accepted:'Cotización aceptada',acceptedMsg:'¡Gracias! Nos pondremos en contacto para agendar el trabajo.',declined:'Cotización rechazada',declinedMsg:'Gracias por avisarnos.',expired:'Esta cotización venció. Contáctenos para una actualizada.',contact:'¿Preguntas? Llame o envíe texto',agree:'Al aceptar, estoy de acuerdo con el trabajo, el precio y los términos indicados.',needName:'Escriba su nombre completo.',est:'Tiempo estimado',u:{h:['hora','horas'],d:['día','días'],w:['semana','semanas'],m:['mes','meses']},inv:'Factura',paid:'Pagado',bal:'Saldo pendiente',pays:'Pagos',pdf:'Descargar PDF',sig:'Firma del cliente',dt:'Fecha',made:'Hecho con',accBy:'Aceptada por',email:{sub:'Su cotización de',hi:'Hola',txt:'Aquí está su cotización. Puede revisarla y aceptarla en línea:',btn:'Ver cotización'}}
};
const BOT=/bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|discord|linkedin|twitter|skype|bingpreview|applebot|curl|python|go-http|headless|prefetch|monitor|scan|mimecast|proofpoint|barracuda|safelinks/i;
const fest=(job,L)=>job&&job.est_value&&job.est_unit&&L.u[job.est_unit]?`${+job.est_value} ${L.u[job.est_unit][+job.est_value===1?0:1]}`:'';
const qnum=q=>`Q-${(q.created_at||'').slice(2,4)}${q.id.slice(0,4).toUpperCase()}${q.version>1?'-v'+q.version:''}`;


const invNo=n=>'INV-'+String(n).padStart(4,'0');

// ---------- Orden de trabajo, firma y factura automática ----------
async function mkInvoice(env,cid,jobId,dueDays,notes){
  const DB=env.DB;
  const qq=await DB.prepare("select id from quotes where job_id=? and company_id=? and status!='draft' order by version desc limit 1").bind(jobId,cid).first()||await DB.prepare('select id from quotes where job_id=? and company_id=? order by version desc limit 1').bind(jobId,cid).first();
  if(!qq)return{error:'no_quote',status:400};
  const ex=await DB.prepare("select id from invoices where job_id=? and company_id=? and status!='void'").bind(jobId,cid).first();if(ex)return{error:'exists',id:ex.id,status:409};
  const d=await quoteDataBy(env,'id=?',[qq.id]),C=qCalc(d.items,d.q);
  if(C.total<=0)return{error:'empty_quote',status:400};
  const snap={lang:d.q.lang,discount:C.disc,tax:C.tp,fee:C.fp,dep:C.dp,terms:d.q.terms||'',items:d.items.filter(incl).map(i=>({description:i.description,detail:i.detail||'',qty:i.qty,price:i.price,disc:i.disc||0}))};
  const days=Math.max(0,Math.min(365,parseInt(dueDays,10)));const dd=Number.isFinite(days)?days:15;
  const nx=((await DB.prepare('select max(number) n from invoices where company_id=?').bind(cid).first())||{}).n||0,nid=uid();
  await DB.prepare('insert into invoices(id,company_id,job_id,quote_id,number,token,status,issued_at,due_at,notes,snap,total) values(?,?,?,?,?,?,?,?,?,?,?,?)').bind(nid,cid,jobId,qq.id,nx+1,tok(),'open',addDays(0),addDays(dd),String(notes||'').slice(0,1000),JSON.stringify(snap),C.total).run();
  // Two simultaneous requests can both pass the check above: the earliest invoice wins, the other is removed.
  const win=await DB.prepare("select id from invoices where job_id=? and company_id=? and status!='void' order by number,id limit 1").bind(jobId,cid).first();
  if(win&&win.id!==nid){await DB.prepare('delete from invoices where id=? and company_id=?').bind(nid,cid).run();return{error:'exists',id:win.id,status:409}}
  return{id:nid,number:nx+1};
}
const woKey=jid=>'wo:'+jid,ptKey=jid=>'pt:'+jid;
async function woGet(env,jid,create){
  let r=await env.DB.prepare('select v from settings where k=?').bind(woKey(jid)).first(),o=null;
  if(r){try{o=JSON.parse(r.v)}catch(e){}}
  if(!o&&create){o={token:tok()};await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(woKey(jid),JSON.stringify(o)).run()}
  return o;
}
async function ptToken(env,jid){
  const r=await env.DB.prepare('select v from settings where k=?').bind(ptKey(jid)).first();if(r)return r.v;
  const t=tok();await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(ptKey(jid),t).run();return t;
}
async function woSign(env,ctx,origin,cid,jid,name,sig,via){
  const nm=String(name||'').trim().slice(0,80);
  if(!nm||!/^data:image\/png;base64,[A-Za-z0-9+/=]{20,}$/.test(String(sig||''))||String(sig).length>120000)return{error:'bad_sign',status:400};
  const job=await env.DB.prepare('select * from jobs where id=? and company_id=?').bind(jid,cid).first();if(!job)return{error:'not_found',status:404};
  const o=await woGet(env,jid,true);if(o.signed_at)return{error:'signed',status:409};
  Object.assign(o,{name:nm,sig,signed_at:now(),via:via||'tech'});
  await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(woKey(jid),JSON.stringify(o)).run();
  await env.DB.prepare("update jobs set status='terminado',done_at=coalesce(done_at,?) where id=? and company_id=? and status in ('estimado','agendado','proceso')").bind(now(),jid,cid).run();
  await ptToken(env,jid);
  let inv=null;try{inv=await mkInvoice(env,cid,jid,15,'')}catch(e){inv=null}
  const cl=job.client_id?await env.DB.prepare('select name from clients where id=?').bind(job.client_id).first():null;
  try{await notify(env,ctx,origin,cid,`✍️ ${nm} firmó la orden de trabajo`,`${job.title||''}${cl?' · '+cl.name:''}${inv&&inv.id?' · Factura lista para revisar':''}`,'job-'+jid)}catch(e){}
  return{ok:1,invoice:inv&&inv.id&&!inv.error?inv.id:null};
}
async function woPublic(env,u,token){
  const rows=((await env.DB.prepare("select k,v from settings where k like 'wo:%'").all()).results||[]);
  let jid=null,o=null;for(const r of rows){try{const x=JSON.parse(r.v);if(x&&x.token===token){jid=r.k.slice(3);o=x;break}}catch(e){}}
  if(!jid)return HT('<h1 style="font:20px system-ui;padding:30px">Not found</h1>',404);
  const job=await env.DB.prepare('select * from jobs where id=?').bind(jid).first();if(!job)return HT('Not found',404);
  const [company,client]=await Promise.all([env.DB.prepare('select * from companies where id=?').bind(job.company_id).first(),job.client_id?env.DB.prepare('select * from clients where id=?').bind(job.client_id).first():null]);
  const q=await env.DB.prepare("select * from quotes where job_id=? and status!='draft' order by (status='accepted') desc,version desc limit 1").bind(jid).first()||await env.DB.prepare('select * from quotes where job_id=? order by version desc limit 1').bind(jid).first();
  const items=q?(await env.DB.prepare('select description,detail,qty,optional,selected from quote_items where quote_id=? order by sort').bind(q.id).all()).results.filter(i=>!i.optional||i.selected):[];
  const es=(client&&client.lang)==='es',col=hexOk(company&&company.color)?company.color:'#2563EB',nm=(company&&company.name)||BRAND;
  const T=es?{h:'Orden de trabajo',w:'Trabajo',c:'Cliente',a:'Dirección',d:'Fecha',s:'Alcance del trabajo',n:'Notas',sg:'Firma del cliente',sd:'Firmada por',on:' el ',nm:'Nombre completo',sn:'Firma con el dedo aquí',clr:'Borrar',sub:'Firmar y confirmar',ok:'Gracias. El trabajo quedó confirmado.',cf:'Al firmar confirmas que el trabajo se completó a tu satisfacción.',ph:'Fotos del trabajo'}:{h:'Work order',w:'Job',c:'Customer',a:'Address',d:'Date',s:'Scope of work',n:'Notes',sg:'Customer signature',sd:'Signed by',on:' on ',nm:'Full name',sn:'Sign here with your finger',clr:'Clear',sub:'Sign and confirm',ok:'Thank you. The job is confirmed.',cf:'By signing you confirm the work was completed to your satisfaction.',ph:'Job photos'};
  const when=job.date?new Date(job.date+'T12:00').toLocaleDateString(es?'es-US':'en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'';
  const logo=company&&company.logo&&/^data:image\/(png|jpe?g);base64,/.test(company.logo)?`<img class="lg" src="${esc(company.logo)}" alt="">`:`<div class="lg ini">${esc(nm.trim().charAt(0).toUpperCase())}</div>`;
  const signed=!!o.signed_at,pt=signed?(await env.DB.prepare('select v from settings where k=?').bind(ptKey(jid)).first()||{}).v:'';
  const rows2=items.map(i=>`<li><b>${esc(i.description)}${+i.qty!==1?' × '+(+i.qty):''}</b>${i.detail?`<div class="d">${esc(i.detail)}</div>`:''}</li>`).join('');
  const sgBox=signed?`<div class="card"><h2>${T.sg}</h2><img class="sg" src="${esc(o.sig)}" alt=""><p class="m">${T.sd} <b>${esc(o.name)}</b>${T.on}${esc(new Date(o.signed_at).toLocaleDateString(es?'es-US':'en-US',{day:'numeric',month:'long',year:'numeric'}))}</p>${pt?`<p><a class="lk" href="/p/${esc(pt)}">${T.ph} →</a></p>`:''}</div>`
    :`<div class="card"><h2>${T.sg}</h2><p class="m">${T.cf}</p><label>${T.nm}<input id="nm" autocomplete="name" maxlength="80"></label><div class="pad"><canvas id="cv" width="600" height="220" aria-label="${T.sn}"></canvas><span id="hint">${T.sn}</span></div><div class="bt"><button type="button" class="b2" id="clr">${T.clr}</button><button type="button" class="b1" id="go">${T.sub}</button></div><p id="er" class="er"></p></div>`;
  const script=signed?'':`<script>(()=>{const cv=document.getElementById('cv'),x=cv.getContext('2d'),h=document.getElementById('hint');let d=false,ink=false,lx=0,ly=0;x.lineWidth=3;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#0B1220';
const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
cv.addEventListener('pointerdown',e=>{d=true;[lx,ly]=pt(e);cv.setPointerCapture(e.pointerId);e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(!d)return;const[a,b]=pt(e);x.beginPath();x.moveTo(lx,ly);x.lineTo(a,b);x.stroke();lx=a;ly=b;ink=true;h.style.display='none';e.preventDefault()});
const up=()=>{d=false};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
document.getElementById('clr').onclick=()=>{x.clearRect(0,0,cv.width,cv.height);ink=false;h.style.display=''};
document.getElementById('go').onclick=async()=>{const n=document.getElementById('nm').value.trim(),er=document.getElementById('er');er.textContent='';if(!n||!ink){er.textContent=${JSON.stringify(es?'Escribe tu nombre y firma.':'Enter your name and sign.')};return}
const b=document.getElementById('go');b.disabled=true;try{const r=await fetch(location.pathname+'/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:n,sig:cv.toDataURL('image/png')})});if(r.ok||r.status===409)location.reload();else{er.textContent=${JSON.stringify(es?'No se pudo guardar. Intenta de nuevo.':'Could not save. Try again.')};b.disabled=false}}catch(e){er.textContent=${JSON.stringify(es?'Sin conexión.':'No connection.')};b.disabled=false}}})()</script>`;
  return HT(`<!doctype html><html lang="${es?'es':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${T.h} - ${esc(nm)}</title><style>
:root{--c:${col};--ink:#0B1220;--mu:#64708a;--ln:#E3E8F2}*{box-sizing:border-box}body{margin:0;background:#F4F6FB;font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink)}
.w{max-width:600px;margin:0 auto;padding:16px 16px 40px}.hd{display:flex;align-items:center;gap:12px;padding:4px 2px 14px}.lg{width:44px;height:44px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid var(--ln);flex:none}.ini{display:flex;align-items:center;justify-content:center;background:var(--c);color:#fff;font-weight:700;font-size:20px}.hd b{font-size:17px;display:block}.hd span{font-size:13px;color:var(--mu)}
h1{font-size:22px;margin:4px 0 2px}h2{font-size:13px;color:var(--mu);font-weight:600;margin:0 0 8px;text-transform:uppercase;letter-spacing:.04em}.card{background:#fff;border:1px solid var(--ln);border-radius:16px;padding:18px;margin-top:12px}.k{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid #EEF2F9}.k:last-child{border:0}.k span{color:var(--mu)}.k b{text-align:right}
ul{margin:0;padding:0;list-style:none}li{padding:10px 0;border-bottom:1px solid #EEF2F9}li:last-child{border:0}.d{font-size:13px;color:var(--mu);font-weight:400}.m{color:var(--mu);font-size:14px;margin:0 0 12px}label{display:block;font-size:14px;font-weight:600}input{display:block;width:100%;margin-top:6px;padding:12px;border:1.5px solid var(--ln);border-radius:12px;font:inherit}
.pad{position:relative;margin-top:12px;border:1.5px dashed #b6c0d6;border-radius:14px;background:#fff}canvas{display:block;width:100%;height:160px;touch-action:none;border-radius:14px}#hint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#a2adc4;pointer-events:none;font-size:15px}.sg{display:block;max-width:100%;height:110px;object-fit:contain;border:1px solid var(--ln);border-radius:12px;background:#fff}
.bt{display:flex;gap:10px;margin-top:14px}.b1,.b2{font:inherit;font-weight:700;border-radius:12px;padding:13px 16px;cursor:pointer;border:1.5px solid var(--c)}.b1{background:var(--c);color:#fff;flex:1}.b2{background:#fff;color:var(--c)}.b1:disabled{opacity:.6}.er{color:#dc2626;font-size:14px;margin:10px 0 0}.lk{color:var(--c);font-weight:600;text-decoration:none}
@media print{body{background:#fff}.bt,.pad{display:none}}
</style></head><body><div class="w"><div class="hd">${logo}<div><b>${esc(nm)}</b><span>${esc([company&&company.phone,company&&company.email].filter(Boolean).join(' · '))}</span></div></div>
<h1>${T.h}</h1>
<div class="card"><div class="k"><span>${T.w}</span><b>${esc(job.title)}</b></div>${client?`<div class="k"><span>${T.c}</span><b>${esc(client.name)}</b></div>`:''}${client&&client.address?`<div class="k"><span>${T.a}</span><b>${esc(client.address)}</b></div>`:''}${when?`<div class="k"><span>${T.d}</span><b>${esc(when)}</b></div>`:''}</div>
${rows2?`<div class="card"><h2>${T.s}</h2><ul>${rows2}</ul></div>`:''}${job.notes?`<div class="card"><h2>${T.n}</h2><div style="white-space:pre-wrap">${esc(job.notes)}</div></div>`:''}
${sgBox}</div>${script}</body></html>`);
}
async function photoGallery(env,token){
  const r=await env.DB.prepare("select k from settings where k like 'pt:%' and v=?").bind(token).first();if(!r)return HT('<h1 style="font:20px system-ui;padding:30px">Not found</h1>',404);
  const jid=r.k.slice(3),job=await env.DB.prepare('select * from jobs where id=?').bind(jid).first();if(!job)return HT('Not found',404);
  const [company,client,ph]=await Promise.all([env.DB.prepare('select * from companies where id=?').bind(job.company_id).first(),job.client_id?env.DB.prepare('select lang from clients where id=?').bind(job.client_id).first():null,env.DB.prepare('select id from job_photos where job_id=? order by created_at').bind(jid).all().then(x=>x.results)]);
  const es=(client&&client.lang)==='es',nm=(company&&company.name)||BRAND,col=hexOk(company&&company.color)?company.color:'#2563EB';
  return HT(`<!doctype html><html lang="${es?'es':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(job.title)} - ${esc(nm)}</title><style>body{margin:0;background:#F4F6FB;font:15px/1.5 system-ui,sans-serif;color:#0B1220}.w{max-width:760px;margin:0 auto;padding:18px 14px 40px}h1{font-size:20px;margin:0}p{color:#64708a;margin:2px 0 14px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.g img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;background:#e5eaf3;display:block}</style></head><body><div class="w"><h1 style="color:${col}">${esc(nm)}</h1><p>${esc(job.title)} · ${es?'Fotos del trabajo':'Job photos'}</p><div class="g">${ph.map(x=>`<a href="/p/${esc(token)}/${esc(x.id)}" target="_blank" rel="noopener"><img loading="lazy" src="/p/${esc(token)}/${esc(x.id)}" alt=""></a>`).join('')||`<p>${es?'Sin fotos.':'No photos.'}</p>`}</div></div></body></html>`);
}
async function photoImage(env,token,pid){
  const r=await env.DB.prepare("select k from settings where k like 'pt:%' and v=?").bind(token).first();if(!r)return HT('Not found',404);
  const ph=await env.DB.prepare('select data from job_photos where id=? and job_id=?').bind(pid,r.k.slice(3)).first(),m=ph&&/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(ph.data);if(!m)return HT('Not found',404);
  const bin=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));return new Response(bin,{headers:{'content-type':m[1],'cache-control':'private,max-age=3600','x-robots-tag':'noindex'}});
}
const docOf=cf=>({tpl:cf.doc_tpl||'classic',font:cf.doc_font||'sans',footer:cf.doc_footer||'',lic:cf.doc_lic===0?0:1});
async function docCfg(env,cid){return docOf(await getCfg(env,cid))}
const docCss=(o={})=>(o.font==='serif'?"*{font-family:Georgia,'Times New Roman',serif!important}":'')+(o.tpl==='modern'?'header,.hd{border-bottom:4px solid var(--c)}.hd{padding-bottom:12px}.hero{background:var(--c)!important;color:#fff!important}.hero small,.hero span{color:#ffffffcc!important}.hero b{color:#fff!important}':o.tpl==='minimal'?'.hero{background:#fff!important;color:var(--ink)!important;border:1px solid var(--ln)}.hero small{color:var(--mu)!important}.hero b{color:var(--ink)!important}.pill{background:#F4F6FB!important}':'');
async function invDataBy(env,where,bind){
  const iv=await env.DB.prepare(`select * from invoices where ${where}`).bind(...bind).first();if(!iv)return null;
  const [job,company,pays]=await Promise.all([env.DB.prepare('select * from jobs where id=?').bind(iv.job_id).first(),env.DB.prepare('select * from companies where id=?').bind(iv.company_id).first(),env.DB.prepare('select * from payments where job_id=? order by paid_at').bind(iv.job_id).all().then(r=>r.results)]);
  const client=job?await env.DB.prepare('select * from clients where id=?').bind(job.client_id).first():null;
  let sn={};try{sn=JSON.parse(iv.snap||'{}')}catch(e){}
  const items=(sn.items||[]).map(i=>({...i,optional:0,selected:1})),q={id:iv.id,lang:sn.lang||'en',discount:sn.discount||0,tax:sn.tax||0,fee:sn.fee||0,dep:sn.dep||0,created_at:iv.created_at,version:1,terms:sn.terms||'',status:'invoice'};
  const total=iv.total||0,paid=pays.reduce((a,p)=>a+(+p.amount||0),0),bal=Math.max(0,total-paid);
  let st=iv.status==='void'?'void':bal<=0.004&&total>0?'paid':paid>0?'partial':(iv.due_at&&iv.due_at<addDays(0))?'overdue':iv.sent_at?'sent':'open';
  if(st==='partial'&&iv.due_at&&iv.due_at<addDays(0))st='overdue';
  let wo=null;try{const w=await woGet(env,iv.job_id,false);if(w&&w.signed_at&&w.sig)wo={name:w.name,sig:w.sig,at:w.signed_at}}catch(e){}
  return{iv,q,items,job,client,company:company||{},doc:await docCfg(env,iv.company_id),pays,total,paid,bal,st,wo,num:invNo(iv.number)};
}
const invMeta=d=>({payments:d.pays,number:d.num,issued:(d.iv.issued_at||'').slice(0,10),due:d.iv.due_at||'',notes:d.iv.notes||''});
async function quoteDataBy(env,where,bind){
  const q=await env.DB.prepare(`select * from quotes where ${where}`).bind(...bind).first();if(!q)return null;
  const [items,job,company]=await Promise.all([env.DB.prepare('select * from quote_items where quote_id=? order by sort').bind(q.id).all().then(r=>r.results),env.DB.prepare('select * from jobs where id=?').bind(q.job_id).first(),env.DB.prepare('select * from companies where id=?').bind(q.company_id).first()]);
  const client=job?await env.DB.prepare('select * from clients where id=?').bind(job.client_id).first():null;
  const photos=q.show_photos?(await env.DB.prepare('select data from job_photos where job_id=? and company_id=? order by created_at limit 12').bind(q.job_id,q.company_id).all()).results:[];
  Object.assign(q,await getQx(env,q.id));
  return{q,items,job,client,company:company||{},doc:await docCfg(env,q.company_id),photos};
}
const quoteData=async(env,token)=>{const d=await quoteDataBy(env,'token=?',[token]);return(!d||d.q.status==='draft')?null:d};



// ---- Stripe (cobros con tarjeta, cuentas conectadas Standard, cobro directo)
const stripeEnc=o=>{const p=[],add=(k,v)=>{if(v===undefined||v===null)return;if(typeof v==='object'){for(const kk in v)add(k+'['+kk+']',v[kk])}else p.push(encodeURIComponent(k)+'='+encodeURIComponent(v))};for(const k in o)add(k,o[k]);return p.join('&')};
async function stripeReq(env,method,path,body,acct,ver){const h={authorization:'Bearer '+env.STRIPE_SECRET_KEY};if(ver)h['stripe-version']=ver;if(acct)h['stripe-account']=acct;const init={method,headers:h};if(body){h['content-type']='application/x-www-form-urlencoded';init.body=stripeEnc(body)}
  const r=await fetch('https://api.stripe.com/v1/'+path,init),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('stripe_'+r.status));return j}
async function stripeV2(env,method,path,body){const init={method,headers:{authorization:'Bearer '+env.STRIPE_SECRET_KEY,'stripe-version':'2025-12-15.clover','content-type':'application/json'}};if(body)init.body=JSON.stringify(body);const r=await fetch('https://api.stripe.com/v2/'+path,init),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&(j.error.message||j.error.code))||('stripe_'+r.status));return j}
const CK_VER='2025-09-30.clover';
async function stripeLogoFile(env,acct,dataUrl){const m=String(dataUrl||'').match(/^data:image\/(png|jpe?g);base64,(.+)$/);if(!m)return null;const bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));const fd=new FormData();fd.append('purpose','business_logo');fd.append('file',new Blob([bytes],{type:m[1]==='png'?'image/png':'image/jpeg'}),'logo.'+(m[1]==='png'?'png':'jpg'));const r=await fetch('https://files.stripe.com/v1/files',{method:'POST',headers:{authorization:'Bearer '+env.STRIPE_SECRET_KEY,'stripe-account':acct},body:fd}),j=await r.json().catch(()=>({}));if(!r.ok||!j.id)throw new Error((j.error&&j.error.message)||('stripe_file_'+r.status));return j.id}
const logoSig=l=>{l=String(l||'');let h=0;for(let i=0;i<l.length;i+=37)h=(h*31+l.charCodeAt(i))|0;return l.length+':'+h};
async function ckBranding(env,cid,acct,st){try{const co=(await env.DB.prepare('select name,color,logo from companies where id=?').bind(cid).first())||{};const col=/^#[0-9a-fA-F]{6}$/.test(co.color||'')?co.color:'#2563EB';const b={display_name:String(co.name||BRAND).slice(0,60),button_color:col,background_color:'#FFFFFF',border_style:'rounded',font_family:'inter'};
  if(co.logo){const sig=logoSig(co.logo);let fid=st.lg&&st.lg.sig===sig?st.lg.id:null;if(!fid){try{fid=await stripeLogoFile(env,acct,co.logo);st.lg={sig,id:fid};await setStripe(env,cid,st)}catch(e){fid=null}}if(fid){b.logo={type:'file',file:fid};b.icon={type:'file',file:fid}}}
  return b}catch(e){return null}}
async function ckSession(env,body,bs,acct){if(bs){try{return await stripeReq(env,'POST','checkout/sessions',{...body,branding_settings:bs},acct,CK_VER)}catch(e){}}
  return await stripeReq(env,'POST','checkout/sessions',body,acct,CK_VER)}
async function getStripe(env,cid){const r=await env.DB.prepare('select v from settings where k=?').bind('stripe:'+cid).first();try{return JSON.parse((r||{}).v||'{}')}catch(e){return{}}}
const PLANS={solo:{n:'Solo',users:1,m:25,y:250},team:{n:'Equipo',users:5,m:39,y:390},biz:{n:'Negocio',users:15,m:50,y:500,extra:5}};
const BILL_ST=['early','setup','trial','active','past_due','canceled'];
async function getBill(env,cid){const r=await env.DB.prepare('select v from settings where k=?').bind('bill:'+cid).first();let b={};try{b=JSON.parse((r||{}).v||'{}')}catch(e){}return{plan:b.plan||'early',status:b.status||'early',trial_end:b.trial_end||0,cus:b.cus||'',sub:b.sub||'',interval:b.interval||'',upd:b.upd||0,pd:b.pd||0}}
const putBill=(env,cid,b)=>env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('bill:'+cid,JSON.stringify(b)).run();
const BILL_GRACE=5*864e5;
function billAccess(b){const st=billState(b);if(st==='early'||st==='active'||st==='trial')return{ok:1,state:st};if(st==='past_due'){const left=(b.pd||0)+BILL_GRACE-Date.now();return left>0?{ok:1,state:st,days:Math.ceil(left/864e5)}:{ok:0,state:st}}return{ok:0,state:st}}
const billLimit=b=>b.plan==='early'?null:(PLANS[b.plan]||PLANS.solo).users;
const billState=b=>b.plan==='early'||b.status==='early'?'early':(b.status==='trial'&&b.trial_end&&b.trial_end<Date.now()?'trial_expired':b.status);
async function billCheckUser(env,cid){if(env.BILLING_ENFORCE!=='1')return null;const b=await getBill(env,cid),st=billState(b);if(st==='early')return null;
  if(['setup','trial_expired','canceled','past_due'].includes(st))return{error:'plan_inactive',msg:st==='setup'?'Primero elige tu plan para agregar personas.':st==='trial_expired'?'Tu prueba terminó. Elige un plan para agregar personas.':'Tu suscripción no está al día. Actualízala para agregar personas.'};
  const n=(await env.DB.prepare('select count(*) n from users where company_id=?').bind(cid).first()).n,lim=billLimit(b);
  if(n>=lim)return{error:'plan_limit',limit:lim,plan:b.plan,msg:'Tu plan '+PLANS[b.plan].n+' incluye '+lim+(lim===1?' usuario':' usuarios')+'. Pasa a un plan más grande para agregar más.'};return null}
async function billFromSub(env,ev){const sb=ev.data.object,md=sb.metadata||{},cid=md.cid;if(!cid||!PLANS[md.plan])return;
  if(!(await env.DB.prepare('select 1 x from companies where id=?').bind(cid).first()))return;const cur=await getBill(env,cid),at=(ev.created||0)*1000;if(at&&cur.upd>at)return;
  const map={trialing:'trial',active:'active',past_due:'past_due',unpaid:'past_due',incomplete:'past_due',canceled:'canceled',incomplete_expired:'canceled'};
  const st=ev.type.endsWith('.deleted')?'canceled':(map[sb.status]||cur.status);
  await putBill(env,cid,{plan:md.plan,status:st,trial_end:sb.trial_end?sb.trial_end*1000:0,cus:String(sb.customer||cur.cus||''),sub:String(sb.id||''),interval:md.interval||cur.interval,upd:at||Date.now(),pd:st==='past_due'?((cur.status==='past_due'&&cur.pd)?cur.pd:(at||Date.now())):0})}
const setStripe=(env,cid,o)=>env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('stripe:'+cid,JSON.stringify(o)).run();
async function stripePayRecord(env,ctx,origin,iv,session){
  if(!session||session.payment_status!=='paid'||!session.metadata||session.metadata.invoice_id!==iv.id)return false;
  const ins=await env.DB.prepare('insert or ignore into settings(k,v) values(?,?)').bind('spay:'+session.id,'1').run();if(!ins.meta.changes)return true;
  const amt=Math.round(+session.amount_total||0)/100;if(amt<=0)return false;
  await env.DB.prepare('insert into payments(id,job_id,amount,method,paid_at) values(?,?,?,?,?)').bind(uid(),iv.job_id,amt,'Tarjeta (Stripe)',addDays(0)).run();
  const d=await invDataBy(env,'id=?',[iv.id]);if(d&&d.bal<=0.004&&d.job&&d.job.status!=='cobrado')await env.DB.prepare("update jobs set status='cobrado' where id=?").bind(iv.job_id).run();
  await notify(env,ctx,origin,iv.company_id,`💳 ${(d&&d.client&&d.client.name)||'Un cliente'} pagó ${money(amt)} con tarjeta`,`${(d&&d.num)||''} · ${(d&&d.job&&d.job.title)||''}`,'job-'+iv.job_id,'resp');
  return true}
async function stripeSigOk(env,raw,hdr){if(!hdr)return false;const parts=Object.fromEntries(hdr.split(',').map(x=>x.split('=')));const t=parts.t,v1=parts.v1;if(!t||!v1||Math.abs(Date.now()/1000-(+t))>300)return false;
  for(const sec of [env.STRIPE_WEBHOOK_SECRET,env.STRIPE_BILLING_WEBHOOK_SECRET]){if(!sec)continue;const key=await crypto.subtle.importKey('raw',enc.encode(sec),{name:'HMAC',hash:'SHA-256'},false,['sign']);const sig=new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(t+'.'+raw)));if(safeEq([...sig].map(b=>b.toString(16).padStart(2,'0')).join(''),v1))return true}return false}
function invoicePage(d){
  const {iv,q,items,job,client,company}=d,L=I18[q.lang]||I18.en,es=q.lang==='es',col=hexOk(company.color)?company.color:'#2563EB',C=qCalc(items,q);
  const stTxt={paid:es?'Pagada':'Paid',partial:es?'Pago parcial':'Partially paid',overdue:es?'Vencida':'Overdue',open:es?'Pendiente':'Due',sent:es?'Pendiente':'Due',void:es?'Anulada':'Void'}[d.st];
  const stCol={paid:'#16a34a',partial:'#d97706',overdue:'#dc2626',void:'#64748b'}[d.st]||'#2563eb';
  const rows=items.map(i=>`<tr><td>${esc(i.description)}${i.detail?`<div class="d">${esc(i.detail)}</div>`:''}</td><td class="r q">${+i.qty}</td><td class="r">${money(lineAmt(i))}</td></tr>`).join('');
  const contact=[company.address,company.phone,company.email,company.website].filter(Boolean).map(esc).join(' · ');
  const nm=company.name||BRAND,logo=company.logo&&/^data:image\/(png|jpe?g);base64,/.test(company.logo)?`<img class="lg" src="${esc(company.logo)}" alt="">`:`<div class="lg ini">${esc(nm.trim().charAt(0).toUpperCase())}</div>`;
  const canPay=d.pay&&d.bal>=0.5,T=JSON.stringify(d.iv.token),dpa=C.dep>0&&d.paid<0.005&&C.dep>=0.5&&C.dep<d.bal-0.005?C.dep:0;
  const payBox=canPay?`<div class="card pay"><div class="ph"><b>${es?'Pagar esta factura':'Pay this invoice'}</b><span class="lock">🔒 ${es?'Pago seguro':'Secure payment'}</span></div>${dpa?`<div class="dpn">${es?'Depósito requerido':'Deposit due'}: <b>${money(dpa)}</b>${C.dp<100?` (${C.dp}%)`:''}</div><button class="pb" id="pdep">${es?'Pagar depósito':'Pay deposit'} · ${money(dpa)}</button><button class="pb sec" id="pbtn">${es?'Pagar el total':'Pay in full'} · ${money(d.bal)}</button>`:`<button class="pb" id="pbtn">${es?'Pagar con tarjeta':'Pay by card'} · ${money(d.bal)}</button>`}<div id="pco"></div><p id="perr" class="er"></p><div class="brands"><span>Visa</span><span>Mastercard</span><span>American Express</span><span>Discover</span></div><p class="pw">Powered by <b>Stripe</b></p></div><script>(function(){var T=${T},E=document.getElementById('perr'),bs=['pbtn','pdep'].map(function(i){return document.getElementById(i)}).filter(Boolean),LB=bs.map(function(b){return b.textContent});function reset(){bs.forEach(function(b,k){b.disabled=false;b.style.display='';b.textContent=LB[k]})}function fail(m){reset();E.style.display='block';E.textContent=${JSON.stringify(es?'No se pudo iniciar el pago. ':'Could not start the payment. ')}+(m||'')}function go(b){bs.forEach(function(x){x.disabled=true});b.textContent='…';E.style.display='none';fetch('/i/'+T+'/pay-session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({dep:b.id==='pdep'?1:0})}).then(function(r){return r.json()}).then(function(j){if(j.url){location.href=j.url;return}if(!j.client_secret)throw new Error(j.msg||j.error||'error');var sc=document.createElement('script');sc.src='https://js.stripe.com/v3/';sc.onerror=function(){fail('Stripe.js')};sc.onload=function(){try{var S=Stripe(j.pk,{stripeAccount:j.acct});S.initEmbeddedCheckout({clientSecret:j.client_secret}).then(function(c){bs.forEach(function(x){x.style.display='none'});document.querySelectorAll('.dpn').forEach(function(x){x.style.display='none'});c.mount('#pco')}).catch(function(e){fail(String(e&&e.message||e).slice(0,160))})}catch(e){fail(String(e.message).slice(0,160))}};document.head.appendChild(sc)}).catch(function(e){fail(String(e.message||e).slice(0,160))})}bs.forEach(function(b){b.onclick=function(){go(b)}})})()</script>`:'';
  return `<!doctype html><html lang="${q.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(d.num)} - ${esc(nm)}</title><style>
@import url('https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap');
:root{--c:${col};--ink:#0B1220;--mu:#64708a;--ln:#E3E8F2}*{box-sizing:border-box}body{margin:0;background:#F4F6FB;font:15px/1.5 'Onest',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);font-variant-numeric:tabular-nums;-webkit-text-size-adjust:100%}
:focus-visible{outline:3px solid ${col}66;outline-offset:2px}
.w{max-width:560px;margin:0 auto;padding:16px 16px 40px}.hd{display:flex;align-items:center;gap:12px;padding:4px 2px 14px}.lg{width:44px;height:44px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid var(--ln);flex:none}.ini{display:flex;align-items:center;justify-content:center;background:var(--c);color:#fff;font-weight:700;font-size:20px;border:0}.hd b{font-size:17px;font-weight:700;display:block;line-height:1.2}.hd span{font-size:13px;color:var(--mu)}
.hero{background:var(--ink);color:#fff;border-radius:20px;padding:22px 22px 20px}.hero small{color:#a9b6d3;font-size:13px}.hero h1{margin:2px 0 0;font-size:18px;font-weight:600}.big{font-size:44px;font-weight:700;letter-spacing:-.03em;line-height:1.1;margin:14px 0 12px}
.pill{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:99px;font-size:13px;font-weight:600;background:#ffffff1f}.pill:before{content:"";width:8px;height:8px;border-radius:50%;background:${stCol}}
.card{background:#fff;border-radius:16px;padding:18px;margin-top:12px;border:1px solid var(--ln)}
.who{font-weight:600;font-size:16px}table{width:100%;border-collapse:collapse;margin-top:6px}td{padding:12px 0;border-bottom:1px solid #EEF2F9;vertical-align:top}tr:last-child td{border-bottom:0}.r{text-align:right;white-space:nowrap;font-weight:600}.q{color:#94a3b8;font-weight:400;padding-right:14px}.d{font-size:13px;color:var(--mu);font-weight:400}.row{display:flex;justify-content:space-between;padding:6px 0;color:#475569}.tot{font-weight:700;font-size:20px;color:var(--ink);border-top:1.5px solid var(--ink);margin-top:8px;padding-top:12px}
.pay{border:2px solid var(--c)}.ph{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.lock{font-size:13px;color:#15803d;font-weight:600}
.pb{display:block;width:100%;border:0;background:var(--c);color:#fff;font:600 17px 'Onest',system-ui;border-radius:12px;padding:16px;min-height:52px;cursor:pointer}.pb:disabled{opacity:.6}.pb+.pb{margin-top:10px}.pb.sec{background:#fff;color:var(--c);border:2px solid var(--c)}.dpn{background:#F4F6FB;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:14px;color:#334155}
.brands{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:12px}.brands span{font-size:12px;font-weight:500;color:#475569;background:#F4F6FB;border:1px solid var(--ln);border-radius:7px;padding:3px 9px}.pw{text-align:center;font-size:13px;color:#94a3b8;margin:10px 0 0}.pw b{color:#635bff}.er{display:none;text-align:center;color:#b91c1c;font-size:13px;margin:10px 0 0;word-break:break-word}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;background:#fff;color:#334155;text-decoration:none;border-radius:12px;padding:12px;font-weight:600;margin-top:12px;border:1px solid var(--ln)}@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes pop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}.hd{animation:rise .5s cubic-bezier(.22,1,.36,1) both}.hero{animation:pop .6s cubic-bezier(.22,1,.36,1) .05s both}.w>.card,.w>.btn{animation:rise .55s cubic-bezier(.22,1,.36,1) .15s both}.w>.card+.card{animation-delay:.22s}.pb,.btn{transition:transform .14s ease-out,opacity .2s}.pb:active,.btn:active{transform:scale(.98)}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}.sm{font-size:13px;color:var(--mu);white-space:pre-wrap}.ok{background:#ecfdf5;border-color:#a7f3d0}${docCss(d.doc)}</style></head><body><div class="w">
<div class="hd">${logo}<div><b>${esc(nm)}</b>${company.tagline?`<span>${esc(company.tagline)}</span>`:''}</div></div>
<div class="hero"><small>${es?'Factura':'Invoice'} ${esc(d.num)}</small><h1>${esc(client?.name||'')}</h1><div class="big">${money(d.bal)}</div><span class="pill">${stTxt}</span>${d.iv.due_at&&d.bal>0?`<small> &nbsp;${es?'Vence':'Due'} ${esc(d.iv.due_at)}</small>`:''}</div>
${d.justPaid?`<div class="card ok"><b>✅ ${es?'¡Pago recibido! Gracias.':'Payment received. Thank you!'}</b></div>`:''}
${payBox}
<div class="card"><div class="sm" style="margin-bottom:2px">${esc(job?.title||'')}</div><table>${rows}</table>
${C.disc>0?`<div class="row"><span>${L.disc}</span><span>-${money(C.disc)}</span></div>`:''}${C.tax>0?`<div class="row"><span>${L.tax} (${C.tp}%)</span><span>${money(C.tax)}</span></div>`:''}${C.fee>0?`<div class="row"><span>${L.fee} (${C.fp}%)</span><span>${money(C.fee)}</span></div>`:''}<div class="row tot"><span>${L.total}</span><span>${money(C.total)}</span></div>
${d.paid>0?`<div class="row"><span>${es?'Pagado':'Paid'}</span><span>-${money(d.paid)}</span></div><div class="row" style="font-weight:800;color:var(--ink)"><span>${es?'Saldo':'Balance'}</span><span>${money(d.bal)}</span></div>`:''}</div>
${d.wo?`<div class="card"><div class="sm" style="margin-bottom:6px">${es?'Trabajo recibido y firmado':'Work received and signed'}</div><img src="${esc(d.wo.sig)}" alt="" style="max-width:220px;max-height:80px;display:block"><div class="sm" style="margin-top:6px"><b>${esc(d.wo.name)}</b> · ${esc((d.wo.at||'').slice(0,10))}</div></div>`:''}
${d.bal>0&&company.pay_info?`<div class="card"><b>${L.payi}</b><div class="sm">${esc(company.pay_info)}</div></div>`:''}
${d.iv.notes?`<div class="card sm">${esc(d.iv.notes)}</div>`:''}
<a class="btn" href="/i/${esc(d.iv.token)}/pdf">📄 ${es?'Descargar PDF':'Download PDF'}</a>${d.photoUrl?`<a class="btn" href="${esc(d.photoUrl)}">📷 ${es?'Ver fotos del trabajo':'View job photos'}</a>`:''}<p class="sm" style="text-align:center;margin-top:18px">${contact}${d.doc&&d.doc.footer?'<br>'+esc(d.doc.footer):''}</p></div></body></html>`;
}
function quotePage(d,env){
  const {q,items,job,client,company,photos}=d,L=I18[q.lang]||I18.en,biz=company.name||BRAND,col=hexOk(company.color)?company.color:'#2563EB';
  const C=qCalc(items,q),total=C.total,hasOpt=items.some(i=>i.optional),open=!['accepted','declined'].includes(q.status),expired=q.valid_until&&q.valid_until<addDays(0)&&!['accepted','declined'].includes(q.status);
  let action='';
  if(q.status==='accepted')action=`<div class="res ok"><b>✅ ${L.accepted}</b><p>${L.acceptedMsg}</p><small>${esc(q.signed_name)} · ${esc((q.responded_at||'').slice(0,10))}</small></div>`;
  else if(q.status==='declined')action=`<div class="res no"><b>${L.declined}</b><p>${L.declinedMsg}</p></div>`;
  else if(expired)action=`<div class="res no">${L.expired}</div>`;
  else action=`<div id="act"><label>${L.name}</label><input id="nm" autocomplete="name"><p class="sm">${L.agree}</p><button class="b ok" id="ac">${L.accept}</button><button class="b ghost" id="dc">${L.decline}</button>
  <div id="dr" style="display:none"><label>${L.reason}</label><textarea id="rs" rows="3"></textarea><button class="b no" id="dc2">${L.decline}</button></div><p id="er" class="er"></p></div>
  <script>
  const post=(a)=>fetch(location.pathname+'/respond',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:a,name:document.getElementById('nm').value,reason:document.getElementById('rs').value,sel:[...document.querySelectorAll('.opt:checked')].map(x=>x.value)})}).then(r=>r.ok?location.reload():r.json().then(e=>{document.getElementById('er').textContent=e.msg||'Error'}));
  document.getElementById('ac').onclick=()=>{if(document.getElementById('nm').value.trim().length<3){document.getElementById('er').textContent=${JSON.stringify(L.needName)};return}post('accept')};
  document.getElementById('dc').onclick=()=>{document.getElementById('dr').style.display='block';document.getElementById('dc').style.display='none';document.getElementById('ac').style.display='none'};
  document.getElementById('dc2').onclick=()=>post('decline');
  </script>`;
  const contact=[company.address,company.phone,company.email,company.website].filter(Boolean).map(esc).join(' · ');
  return `<!DOCTYPE html><html lang="${q.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${L.title} – ${esc(biz)}</title>
<style>@import url('https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap');:root{--c:${col};--ink:#0B1220;--mu:#64708a;--ln:#E3E8F2}*{box-sizing:border-box;margin:0;font-family:'Onest',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}body{background:#F4F6FB;color:var(--ink);padding-bottom:40px;font-variant-numeric:tabular-nums;-webkit-text-size-adjust:100%}:focus-visible{outline:3px solid ${col}66;outline-offset:2px}
header{background:#fff;border-bottom:1px solid var(--ln);padding:14px 16px}header .w{display:flex;align-items:center;gap:12px}header img{max-height:40px;max-width:130px;object-fit:contain}header b{font-size:17px;font-weight:700}.w{max-width:620px;margin:0 auto;padding:0 14px}.card{background:#fff;border:1px solid var(--ln);border-radius:16px;padding:18px;margin-top:12px}.w .card:first-child{margin-top:16px}.hero{background:#F4F6FB;border-radius:12px;padding:14px 16px;margin:14px 0 4px;display:flex;justify-content:space-between;align-items:center}.hero b{font-size:30px;font-weight:700;color:var(--ink);letter-spacing:-.02em}.hero span{font-size:14px;color:var(--mu);font-weight:600}
h1{font-size:22px;font-weight:700;line-height:1.25;margin-top:2px}h2{font-size:14px;color:var(--mu);font-weight:600;margin-bottom:8px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:8px 4px;border-bottom:1px solid #EEF2F9;text-align:left}td:last-child,th:last-child{text-align:right}th{font-size:13px;color:var(--mu)}
.tot{display:flex;justify-content:space-between;font-size:20px;font-weight:700;margin-top:12px}.sm{font-size:13px;color:var(--mu);margin:8px 0}label{display:block;font-size:14px;color:var(--mu);margin-top:8px;font-weight:500}
input,textarea{width:100%;padding:13px;border:1px solid #cfd7e6;border-radius:10px;font-size:16px;margin-top:4px;background:#fff}.b{display:block;width:100%;border:0;border-radius:12px;padding:15px;min-height:52px;font-size:16px;font-weight:600;margin-top:10px;cursor:pointer}.ok{background:var(--c);color:#fff}.no{background:#c62828;color:#fff}.ghost{background:#fff;border:1px solid #cfd7e6;color:#334155}
.res{padding:16px;border-radius:12px;background:#ecfdf5;font-size:15px}.res.no{background:#fdecea;color:#222}.er{color:#c62828;font-size:14px;margin-top:8px}a.pdf{display:inline-flex;align-items:center;min-height:44px;margin-top:8px;font-size:14px;color:var(--c);font-weight:600;text-decoration:none}.its{margin-top:6px}.it{padding:14px 0;border-bottom:1px solid #EEF2F9}.it:last-child{border-bottom:0}.it.off{opacity:.45}.ih{display:flex;gap:10px;align-items:flex-start;font-size:15px}.am{font-weight:700;white-space:nowrap}.dt{font-size:14px;color:#4b5563;margin-top:6px;line-height:1.5;white-space:pre-wrap}.tag{font-size:12px;font-weight:600;background:${col}1a;color:var(--ink);padding:2px 9px;border-radius:99px;white-space:nowrap}.ck{display:flex;gap:10px;align-items:flex-start;margin:0;color:var(--ink);font-size:15px}.ck input{width:22px;height:22px;margin:0}.sums{margin-top:10px;font-size:14px;color:#4b5563}.sums div{display:flex;justify-content:space-between;padding:3px 0}
.ph{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ph img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px}.bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--ln);padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;gap:12px;align-items:center;z-index:9}.bar .tb{font-size:12px;color:var(--mu);font-weight:600}.bar b{font-size:20px;font-weight:700}@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes pop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}.w>.card{animation:rise .55s cubic-bezier(.22,1,.36,1) both}.w>.card:nth-of-type(2){animation-delay:.07s}.w>.card:nth-of-type(3){animation-delay:.14s}.w>.card:nth-of-type(n+4){animation-delay:.2s}.bar{animation:rise .5s cubic-bezier(.22,1,.36,1) .3s both}.b{transition:transform .14s ease-out,opacity .2s}.b:active{transform:scale(.98)}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}.bar .b{margin:0;flex:1;max-width:260px;margin-left:auto}${docCss(d.doc)}</style></head><body>
<header><div class="w">${company.logo?`<img src="${esc(company.logo)}" alt="">`:''}<b>${esc(biz)}</b></div></header><div class="w">
<div class="card"><h2>${L.title} ${qnum(q)}</h2><h1>${esc(job?.title)}</h1>${fest(job,L)?`<p class="sm">⏱ ${L.est}: ${esc(fest(job,L))}</p>`:''}<p class="sm">${L.for}: ${esc(client?.name)}${client?.address?' · '+esc(client.address):''}</p>
${hasOpt&&open&&!expired?`<p class="sm" style="margin-top:12px"><b>${L.pickopt}</b></p>`:''}<div class="its">${items.map(i=>{const inc=incl(i),la=lineAmt(i);return `<div class="it${i.optional&&!inc&&!open?' off':''}"><div class="ih"><div style="flex:1">${i.optional&&open&&!expired?`<label class="ck"><input type="checkbox" class="opt" value="${i.id}" data-a="${la}"> <b>${esc(i.description)}</b></label>`:`<b>${esc(i.description)}</b>`}${i.optional?` <span class="tag">${L.opt}${!open?' · '+(inc?L.incl:L.notincl):''}</span>`:''}</div><div class="am">${money(la)}</div></div>${i.detail?`<p class="dt">${esc(i.detail)}</p>`:''}<p class="sm">${i.qty} × ${money(i.price)}${i.disc>0?` · ${L.disc}: -${money(i.disc)}`:''}</p></div>`}).join('')}</div>
<div class="sums"><div><span>${L.sub}</span><span id="sb">${money(C.sub)}</span></div>${C.disc>0?`<div><span>${L.disc}</span><span>-${money(C.disc)}</span></div>`:''}${C.tp>0?`<div><span>${L.tax} (${C.tp}%)</span><span id="tx">${money(C.tax)}</span></div>`:''}${C.fp>0?`<div><span>${L.fee} (${C.fp}%)</span><span id="fe">${money(C.fee)}</span></div>`:''}</div>
<div class="hero"><span>${L.total}</span><b id="tt">${money(total)}</b></div>${C.dp>0?`<p class="sm" style="margin-top:8px"><b>${L.dep}${C.dp<100?` (${C.dp}%)`:''}: <span id="dp">${money(C.dep)}</span></b></p>`:''}${q.valid_until?`<p class="sm">${L.valid}: ${esc(q.valid_until)}</p>`:''}<a class="pdf" href="${esc('/q/'+q.token+'/pdf')}">📄 ${L.pdf}</a></div>
${q.message?`<div class="card"><p style="font-size:15px;white-space:pre-wrap">${esc(q.message)}</p></div>`:''}
${photos&&photos.length?`<div class="card"><h2>${L.photos}</h2><div class="ph">${photos.map(p=>`<img src="${esc(p.data)}" alt="" loading="lazy">`).join('')}</div></div>`:''}
${company.pay_info?`<div class="card"><h2>${L.payi}</h2><p style="font-size:14px;white-space:pre-wrap">${esc(company.pay_info)}</p></div>`:''}
${q.terms?`<div class="card"><h2>${L.terms}</h2><p style="font-size:14px;white-space:pre-wrap">${esc(q.terms)}</p></div>`:''}
<div class="card">${action}</div>
<p class="sm" style="text-align:center;margin-top:16px">${contact?contact+'<br>':''}${!d.doc||d.doc.lic?`${company.license?esc(company.license)+'<br>':''}${company.insurance?esc(company.insurance)+'<br>':''}`:''}${d.doc&&d.doc.footer?esc(d.doc.footer)+'<br>':''}<span style="opacity:.7">${L.made} ${BRAND}</span></p></div>${open&&!expired?`<div style="height:84px"></div><div class="bar"><div><div class="tb">${L.total}</div><b id="tb">${money(total)}</b></div><button class="b ok" id="go">${L.approve}</button></div><script>(function(){var base=${C.sub},disc=${C.disc},tp=${C.tp},fp=${C.fp},dp=${C.dp},m=function(n){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})};function up(){var s=base;document.querySelectorAll('.opt:checked').forEach(function(x){s+=+x.dataset.a});var b0=Math.max(0,s-Math.min(s,disc)),tx=Math.round(b0*tp)/100,fe=Math.round((b0+tx)*fp)/100,t=Math.round((b0+tx+fe)*100)/100,e;document.getElementById('sb').textContent=m(s);if(e=document.getElementById('tx'))e.textContent=m(tx);if(e=document.getElementById('fe'))e.textContent=m(fe);if(e=document.getElementById('dp'))e.textContent=m(Math.min(t,Math.round(t*dp)/100));document.getElementById('tt').textContent=m(t);document.getElementById('tb').textContent=m(t)}document.querySelectorAll('.opt').forEach(function(x){x.onchange=up});document.getElementById('go').onclick=function(){var n=document.getElementById('nm');n.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(function(){n.focus()},400)}})()</script>`:''}</body></html>`;
}

// ---------- PDF ----------
const pdfClean=s=>String(s??'').normalize('NFC').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/•/g,'-').replace(/[\r\t]/g,' ').replace(/[^\x20-\x7E\xA0-\xFF\n]/g,'?');
async function genPdf(d,inv){
  const {q,items,job,client,company}=d,L=I18[q.lang]||I18.en;
  const pdf=await PDFDocument.create();
  const doc=d.doc||{tpl:'classic',font:'sans',footer:'',lic:1},serif=doc.font==='serif';
  const F=await pdf.embedFont(serif?StandardFonts.TimesRoman:StandardFonts.Helvetica),B=await pdf.embedFont(serif?StandardFonts.TimesRomanBold:StandardFonts.HelveticaBold);
  const hex=hexOk(company.color)?company.color:'#2563EB',r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const col=rgb(r,g,b),tint=rgb(r+(1-r)*.92,g+(1-g)*.92,b+(1-b)*.92),ink=rgb(.13,.14,.17),mut=rgb(.42,.45,.5),line=rgb(.88,.89,.91),white=rgb(1,1,1);
  const W=612,H=792,M=44;let page=pdf.addPage([W,H]),y=H;
  const T=(s,x,yy,o={})=>{const f=o.font||F,size=o.size||10;s=pdfClean(s);const w=f.widthOfTextAtSize(s,size);page.drawText(s,{x:o.align==='right'?x-w:o.align==='center'?x-w/2:x,y:yy,size,font:f,color:o.color||ink})};
  const wrap=(s,f,size,maxW)=>{const out=[];for(const para of pdfClean(s).split('\n')){let cur='';for(const w of para.split(' ')){const t=cur?cur+' '+w:w;if(f.widthOfTextAtSize(t,size)>maxW&&cur){out.push(cur);cur=w}else cur=t}out.push(cur)}return out};
  // Encabezado
  const tp=doc.tpl,hc=tp==='classic'?white:tp==='modern'?col:ink;
  if(tp==='classic')page.drawRectangle({x:0,y:H-112,width:W,height:112,color:col});
  else if(tp==='modern')page.drawRectangle({x:0,y:H-14,width:W,height:14,color:col});
  let drewLogo=false;
  if(company.logo){try{
    const m=String(company.logo).match(/^data:image\/(png|jpe?g);base64,(.+)$/);
    if(m){const bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));const img=m[1]==='png'?await pdf.embedPng(bytes):await pdf.embedJpg(bytes);
      const sc=Math.min(150/img.width,62/img.height),w=img.width*sc,h=img.height*sc;
      if(tp==='classic'){page.drawRectangle({x:M,y:H-56-h/2-8,width:w+16,height:h+16,color:white});page.drawImage(img,{x:M+8,y:H-56-h/2,width:w,height:h})}else page.drawImage(img,{x:M,y:H-56-h/2,width:w,height:h});drewLogo=true}
  }catch(e){}}
  if(!drewLogo)T(company.name||BRAND,M,H-62,{size:22,font:B,color:hc});
  T((inv?L.inv:L.title).toUpperCase(),W-M,H-52,{size:22,font:B,color:hc,align:'right'});
  T(inv?(inv.number||'INV-'+qnum(q).slice(2)):qnum(q),W-M,H-72,{size:10,color:tp==='classic'?white:ink,align:'right'});
  T((inv?(inv.issued||now()):(q.sent_at||q.created_at||now())).slice(0,10),W-M,H-86,{size:10,color:tp==='classic'?white:mut,align:'right'});
  if(inv&&inv.due)T((q.lang==='es'?'Vence: ':'Due: ')+inv.due,W-M,H-100,{size:10,font:B,color:tp==='classic'?white:ink,align:'right'});
  y=H-142;
  // Cliente / Empresa
  T(L.for.toUpperCase(),M,y,{size:8,font:B,color:mut});
  T(client?.name||'',M,y-16,{size:12,font:B});
  let ly=y-30;for(const s of [client?.address,client?.phone,client?.email].filter(Boolean)){T(s,M,ly,{size:9.5,color:mut});ly-=12}
  const cx=W/2+30;T((company.name||'').toUpperCase(),cx,y,{size:8,font:B,color:mut});
  let ry=y-16;for(const s of [company.address,company.phone,company.email,company.website,...(doc.lic?[company.license,company.insurance]:[])].filter(Boolean)){for(const ln of wrap(s,F,9.5,W-M-cx)){T(ln,cx,ry,{size:9.5,color:ink});ry-=12}}
  y=Math.min(ly,ry)-14;
  page.drawLine({start:{x:M,y},end:{x:W-M,y},thickness:1.5,color:col});y-=26;
  for(const ln of wrap(job?.title||'',B,15,W-M*2)){T(ln,M,y,{size:15,font:B});y-=19}
  if(fest(job,L)){T(`${L.est}: ${fest(job,L)}`,M,y,{size:10,color:mut});y-=14}
  y-=8;
  const cols={desc:M+10,qty:W-M-185,unit:W-M-100,amt:W-M-10},tableHead=()=>{if(tp==='minimal')page.drawLine({start:{x:M,y:y-18},end:{x:W-M,y:y-18},thickness:1,color:line});else page.drawRectangle({x:M,y:y-18,width:W-M*2,height:24,color:tint});
    T(L.desc,cols.desc,y-9,{size:8.5,font:B,color:col});T(L.qty,cols.qty,y-9,{size:8.5,font:B,color:col,align:'right'});T(L.unit,cols.unit,y-9,{size:8.5,font:B,color:col,align:'right'});T(L.amount,cols.amt,y-9,{size:8.5,font:B,color:col,align:'right'});y-=30};
  const newPage=()=>{page=pdf.addPage([W,H]);y=H-56};
  tableHead();
  let n=0;const C=qCalc(items,q),total=C.total;
  for(const it of items){
    const inc=incl(it),lines=wrap(it.description,B,10,cols.qty-cols.desc-50),dl=it.detail?wrap(it.detail,F,8.5,cols.qty-cols.desc-50):[],tg=[it.optional?`${L.opt} - ${inc?L.incl:L.notincl}`:'',it.disc>0?`${L.disc}: -${money(it.disc)}`:''].filter(Boolean).join('   |   ');
    const rh=Math.max(26,lines.length*13+dl.length*11+(tg?12:0)+13);
    if(y-rh<80){newPage();tableHead()}
    if(n%2===1)page.drawRectangle({x:M,y:y-rh+10,width:W-M*2,height:rh,color:rgb(.975,.978,.985)});
    let ty=y-6;lines.forEach(ln=>{T(ln,cols.desc,ty,{size:10,font:B,color:inc?ink:mut});ty-=13});
    dl.forEach(ln=>{T(ln,cols.desc,ty,{size:8.5,color:mut});ty-=11});if(tg)T(tg,cols.desc,ty,{size:8,font:B,color:col});
    const amt=lineAmt(it);
    T(String(it.qty),cols.qty,y-6,{size:10,align:'right',color:inc?ink:mut});T(money(it.price),cols.unit,y-6,{size:10,align:'right',color:inc?ink:mut});T(money(amt),cols.amt,y-6,{size:10,font:B,align:'right',color:inc?ink:mut});
    y-=rh;n++;
  }
  page.drawLine({start:{x:M,y:y+8},end:{x:W-M,y:y+8},thickness:.8,color:line});
  y-=14;
  if(y<210){newPage()}
  if(C.disc>0||C.tax>0||C.fee>0){const rws=[[L.sub,money(C.sub)]];if(C.disc>0)rws.push([L.disc,'-'+money(C.disc)]);if(C.tax>0)rws.push([`${L.tax} (${C.tp}%)`,money(C.tax)]);if(C.fee>0)rws.push([`${L.fee} (${C.fp}%)`,money(C.fee)]);rws.forEach(([a,b],k)=>{T(a,W-M-120,y-4,{size:10,color:mut,align:'right'});T(b,W-M-10,y-4,{size:10,align:'right'});y-=k===rws.length-1?22:16})}
  page.drawRectangle({x:W-M-210,y:y-34,width:210,height:44,color:tint});
  T(L.total.toUpperCase(),W-M-198,y-17,{size:9,font:B,color:col});T(money(total),W-M-10,y-20,{size:17,font:B,color:col,align:'right'});
  if(!inv&&C.dep>0)T(`${L.dep}: ${money(C.dep)}`,W-M-10,y-48,{size:10,font:B,color:mut,align:'right'});
  y-=C.dep>0&&!inv?72:58;
  if(inv){
    const pays=inv.payments||[],paid=pays.reduce((s,p)=>s+p.amount,0);
    if(pays.length){if(y<200)newPage();T(L.pays.toUpperCase(),M,y,{size:8,font:B,color:mut});y-=14;
      for(const p of pays){if(y<110)newPage();T(`${(p.paid_at||'').slice(0,10)}  -  ${p.method||''}`,M,y,{size:10});T('-'+money(p.amount),W-M,y,{size:10,align:'right'});y-=14}
      y-=6}
    if(y<130)newPage();
    page.drawRectangle({x:W-M-210,y:y-34,width:210,height:44,color:col});
    T(L.bal.toUpperCase(),W-M-198,y-17,{size:9,font:B,color:white});T(money(Math.max(0,total-paid)),W-M-10,y-20,{size:17,font:B,color:white,align:'right'});
    y-=60;
  }
  if(!inv&&q.valid_until){T(`${L.valid}: ${q.valid_until}`,M,y+30,{size:9,color:mut})}
  const block=(title,txt,size)=>{if(!txt)return;const ls=wrap(txt,F,size,W-M*2);if(y-ls.length*(size+3)-30<110){newPage()}
    T(title.toUpperCase(),M,y,{size:8,font:B,color:mut});y-=14;for(const ln of ls){T(ln,M,y,{size:size,color:ink});y-=size+3}y-=10};
  if(!inv)block('',q.message,10);
  if(inv&&inv.notes)block(q.lang==='es'?'Notas':'Notes',inv.notes,9.5);
  block(L.payi,company.pay_info,9.5);
  block(L.terms,q.terms,8.5);
  if(y<150)newPage();
  y-=6;
  if(inv){
    if(d.wo){const es=q.lang==='es';if(y<150)newPage();
      page.drawRectangle({x:M,y:y-84,width:W-M*2,height:92,borderColor:line,borderWidth:1,color:white});
      T((es?'Trabajo recibido y firmado':'Work received and signed').toUpperCase(),M+14,y-14,{size:8,font:B,color:mut});
      try{const bytes=Uint8Array.from(atob(String(d.wo.sig).split(',')[1]),c=>c.charCodeAt(0)),img=await pdf.embedPng(bytes),sc=Math.min(170/img.width,50/img.height);
        page.drawImage(img,{x:M+14,y:y-72,width:img.width*sc,height:img.height*sc})}catch(e){}
      T(d.wo.name||'',W-M-14,y-40,{size:11,font:B,align:'right'});T((d.wo.at||'').slice(0,10),W-M-14,y-56,{size:9.5,color:mut,align:'right'});y-=100}
  }
  else if(q.status==='accepted'){
    page.drawRectangle({x:M,y:y-50,width:W-M*2,height:56,borderColor:col,borderWidth:1.2,color:tint});
    T(L.accepted.toUpperCase(),M+14,y-18,{size:11,font:B,color:col});T(`${L.accBy}: ${q.signed_name||''}  -  ${(q.responded_at||'').slice(0,10)}`,M+14,y-36,{size:10});
  }else{
    page.drawLine({start:{x:M,y:y-30},end:{x:M+240,y:y-30},thickness:.8,color:mut});T(L.sig,M,y-42,{size:8.5,color:mut});
    page.drawLine({start:{x:W-M-150,y:y-30},end:{x:W-M,y:y-30},thickness:.8,color:mut});T(L.dt,W-M-150,y-42,{size:8.5,color:mut});
  }
  if(d.photos&&d.photos.length&&!inv){
    newPage();T(L.photos.toUpperCase(),M,y,{size:8,font:B,color:mut});y-=14;const cw=(W-M*2-16)/3;let col2=0,rowTop=y;
    for(const ph of d.photos){try{const bytes=Uint8Array.from(atob(String(ph.data).split(',')[1]),c=>c.charCodeAt(0));const img=await pdf.embedJpg(bytes),sc=Math.min(cw/img.width,cw/img.height),iw=img.width*sc,ih=img.height*sc;
      if(rowTop-cw<70){newPage();rowTop=H-56;col2=0}
      page.drawImage(img,{x:M+col2*(cw+8),y:rowTop-ih,width:iw,height:ih});col2++;if(col2===3){col2=0;rowTop-=cw+8}}catch(e){}}
  }
  const pages=pdf.getPages();
  pages.forEach((p,i)=>{p.drawLine({start:{x:M,y:36},end:{x:W-M,y:36},thickness:.6,color:line});
    const f=pdfClean(`${L.made} ${BRAND}`);p.drawText(f,{x:M,y:22,size:8,font:F,color:mut});
    const pg=`${i+1} / ${pages.length}`;p.drawText(pg,{x:W-M-F.widthOfTextAtSize(pg,8),y:22,size:8,font:F,color:mut})});
  if(doc.footer){const fs=pdf.getPages();fs.forEach((pg,i)=>{const t=pdfClean(doc.footer),w=F.widthOfTextAtSize(t,8.5);pg.drawText(t,{x:(W-w)/2,y:38,size:8.5,font:F,color:mut})})}
  return await pdf.save();
}
const pdfResp=(bytes,name)=>new Response(bytes,{headers:{'content-type':'application/pdf','content-disposition':`inline; filename="${pdfClean(name).replace(/[^\w.-]+/g,'_')}.pdf"`,'cache-control':'no-store'}});

function clientMail(q,job,client,company,url){
  const L=I18[q.lang]||I18.en,biz=company.name||BRAND,col=hexOk(company.color)?company.color:'#2563EB';
  return{subject:`${L.email.sub} ${biz}`,html:`<div style="font:16px system-ui;max-width:520px"><p>${L.email.hi} ${esc(client.name)},</p><p>${L.email.txt}</p><p style="margin:24px 0"><a href="${url}" style="background:${col};color:#fff;padding:14px 22px;border-radius:10px;text-decoration:none;font-weight:700">${L.email.btn}</a></p><p style="color:#777;font-size:14px">${esc(job.title)}<br>${esc(biz)}${company.phone?' · '+esc(company.phone):''}</p></div>`};
}

const PAYT={job:'fixed per job',hour:'/h',day:'/day'};
function autoPay(wr,job,join){const rate=Number(wr.pay_rate),v=Number(job?.est_value)||0,u=job?.est_unit;
  const hrs=!v?0:u==='h'?v:u==='d'?v*8:u==='w'?v*40:v*160,days=!v?1:u==='h'?Math.max(1,Math.ceil(v/8)):u==='d'?v:u==='w'?v*5:v*22;
  // Worker joins a job already underway: pay only the remaining share, never the whole estimate.
  let share=1,since='';
  if(join&&join.list&&join.list.length>1){const left=join.list.filter(d=>d>=join.today).length;if(left<join.list.length){share=left/join.list.length;since=' · desde '+join.today}}
  let amount=0,note='';
  if(wr.pay_type==='job'){if(share<1)return{review:true};amount=rate;note='Pago fijo'}
  else if(wr.pay_type==='day'){const d=Math.max(0,Math.min(days,Math.round(days*share*2)/2));if(!d)return{review:true};amount=rate*d;note=`${d} d x $${rate}${since}`}
  else{if(!hrs)return null;const h=Math.round(hrs*share*10)/10;if(!(h>0))return{review:true};amount=rate*h;note=`${h} h x $${rate}${since}`}
  amount=Math.round(amount*100)/100;return amount>0?{amount,note}:null}
// ---------- Planilla de pago ----------
async function payrollData(DB,cid,from,to,wid){
  const rows=(await DB.prepare(`select p.id,p.amount,p.note,p.paid,p.paid_at,p.method,p.worker_id,w.name wname,w.skill,w.phone,cc.name cname,j.title,coalesce(j.date,substr(p.created_at,1,10)) d from worker_pay p join workers w on w.id=p.worker_id left join jobs j on j.id=p.job_id left join clients cc on cc.id=j.client_id where p.company_id=? and coalesce(j.date,substr(p.created_at,1,10)) between ? and ? ${wid?'and p.worker_id=?':''} order by w.name,d`).bind(...[cid,from,to,...(wid?[wid]:[])]).all()).results;
  const by={};for(const r of rows)(by[r.worker_id]=by[r.worker_id]||{name:r.wname,skill:r.skill,phone:r.phone,rows:[]}).rows.push(r);return Object.values(by)}

const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(String(v==null?'':v).replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const txt=v=>{if(v==null)return '';if(typeof v==='string')return v;if(Array.isArray(v))return v.map(txt).filter(Boolean).join(' ');if(typeof v==='object'){const k=['text','message','content','reply','respuesta','mensaje'].find(k=>typeof v[k]==='string');return k?v[k]:Object.values(v).map(txt).filter(Boolean).join(' ')}return String(v)};
const recOut=o=>{o=o||{};const dt=String(o.date||'');return{vendor:String(o.vendor||'').slice(0,60),date:/^\d{4}-\d{2}-\d{2}$/.test(dt)?dt:'',total:money0(num(o.total)),tax:money0(num(o.tax)),description:String(o.description||'').slice(0,160),items:(Array.isArray(o.items)?o.items:[]).slice(0,60).map(i=>({description:String((i&&(i.description||i.name||i.item))||'').trim().slice(0,120),amount:money0(num(i&&(i.amount??i.total??i.line_total??i.price)))})).filter(i=>i.description)}};
const parseJ=t=>{try{const m=String(t).match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}catch(e){return null}};

// Workers AI con fotos (recibos): Llama 3.2 Vision y, si falla, Gemma 3 / Mistral Small
async function visionAI(env,{system,text,dataUrl,max}){
  if(!env.AI)throw new Error('Workers AI no disponible');
  const T=o=>{const t=typeof o==='string'?o:(o&&(o.response||o.description||(o.choices&&o.choices[0]&&o.choices[0].message&&o.choices[0].message.content)))||'';return(t&&typeof t==='object')?JSON.stringify(t):String(t||'')};
  let lastErr=null;
  for(const model of['@cf/meta/llama-4-scout-17b-16e-instruct']){try{
    const o=await env.AI.run(model,{messages:[{role:'system',content:system},{role:'user',content:[{type:'text',text},{type:'image_url',image_url:{url:dataUrl}}]}],max_tokens:max||600});
    const t=T(o);if(t.trim()&&/\{/.test(t))return t}catch(e){lastErr=e}}
  const VM='@cf/meta/llama-3.2-11b-vision-instruct';
  for(let k=0;k<2;k++){try{
    const o=await env.AI.run(VM,{messages:[{role:'system',content:system},{role:'user',content:text}],image:dataUrl,max_tokens:max||600});
    const t=T(o);if(t.trim())return t;lastErr=new Error('respuesta vacía')}catch(e){lastErr=e;
    if(k===0&&/agree|licen|5016|terms/i.test(String(e&&e.message||e))){try{await env.AI.run(VM,{prompt:'agree'})}catch(_){}continue}break}}
  for(const model of['@cf/google/gemma-3-12b-it','@cf/mistralai/mistral-small-3.1-24b-instruct']){try{
    const o=await env.AI.run(model,{messages:[{role:'system',content:system},{role:'user',content:[{type:'text',text},{type:'image_url',image_url:{url:dataUrl}}]}],max_tokens:max||600});
    const t=T(o);if(t.trim())return t}catch(e){lastErr=e}}
  const em=String((lastErr&&lastErr.message)||lastErr||'');
  if(/allocation|neuron|quota|rate|limit|4006|3036/i.test(em))throw new Error('Se acabó la cuota gratis de IA de hoy. Vuelve mañana o pega tu propia llave en Empresa → Asistente IA.');
  throw new Error('No se pudo leer el recibo: '+em.slice(0,140))}
async function callAI(env,key,{system,messages,max,strong}){
  if(key==='workers-ai'){
    if(!env.AI)throw new Error('Workers AI no disponible');
    const conv=(messages||[]).map(m=>{if(Array.isArray(m.content)){if(m.content.some(c=>c.type==='image'))throw new Error('Leer fotos requiere tu propia llave de OpenAI o Anthropic.');return{role:m.role,content:m.content.map(c=>c.text||'').join('\n')}}return m});
    const first=/^@cf\//.test(env.OPENAI_MODEL||'')?env.OPENAI_MODEL:(env.CF_AI_MODEL||(strong?'@cf/meta/llama-3.3-70b-instruct-fp8-fast':'@cf/meta/llama-3.1-8b-instruct'));
    const list=[first,'@cf/meta/llama-3.1-8b-instruct-fast','@cf/meta/llama-3.2-3b-instruct'].filter((x,i,ar)=>ar.indexOf(x)===i);let lastErr=null;
    for(const model of list){try{
      const o=await env.AI.run(model,{messages:[{role:'system',content:system},...conv],max_tokens:Math.min(max||1000,2048)});
      const t=typeof o==='string'?o:(o&&(o.response||(o.choices&&o.choices[0]&&o.choices[0].message&&o.choices[0].message.content)))||'';const ts=(t&&typeof t==='object')?JSON.stringify(t):String(t);if(ts.trim()&&ts!=='[object Object]')return ts}catch(e){lastErr=e}}
    const em=String((lastErr&&lastErr.message)||lastErr||'');
    if(/allocation|neuron|quota|rate|limit|4006|3036/i.test(em))throw new Error('Se acabó la cuota gratis de IA de hoy. Vuelve mañana o pega tu propia llave en Empresa → Asistente IA.');
    throw new Error('Workers AI no respondió: '+em.slice(0,150))}
  if(!/^sk-ant-/.test(key)){
    const base=(env.OPENAI_BASE||'https://api.openai.com').replace(/\/$/,'');
    const conv=(messages||[]).map(m=>Array.isArray(m.content)?{role:m.role,content:m.content.map(c=>c.type==='image'?{type:'image_url',image_url:{url:'data:'+c.source.media_type+';base64,'+c.source.data}}:{type:'text',text:c.text})}:m);
    const r=await fetch(base+'/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+key},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',max_completion_tokens:max||1000,messages:[{role:'system',content:system},...conv]})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('IA '+r.status));
    return(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||''}
  const base=(env.ANTHROPIC_BASE||'https://api.anthropic.com').replace(/\/$/,'');
  const r=await fetch(base+'/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:env.AI_MODEL||'claude-sonnet-5-5',max_tokens:max||1000,system,messages})});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('IA '+r.status));
  return((j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n'))||''}
const verdictOf=(total,margin)=>!(total>0)?{k:'none',t:'Sin cotizacion',c:[.42,.45,.5]}:margin>=.25?{k:'great',t:'Muy rentable',c:[.1,.5,.25]}:margin>=.10?{k:'good',t:'Rentable',c:[.15,.45,.7]}:margin>=0?{k:'tight',t:'Ajustado',c:[.8,.5,.1]}:{k:'loss',t:'Perdida',c:[.75,.2,.2]};
const dayDiff=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
async function jobFin(env,cid,jid,withReceipts){
  const DB=env.DB,job=await DB.prepare('select * from jobs where id=? and company_id=?').bind(jid,cid).first();
  const client=job.client_id?await DB.prepare('select * from clients where id=?').bind(job.client_id).first():null,company=await DB.prepare('select * from companies where id=?').bind(cid).first()||{};
  const qq=await DB.prepare('select * from quotes where job_id=? and company_id=? order by version desc limit 1').bind(jid,cid).first();
  const items=qq?(await DB.prepare('select * from quote_items where quote_id=? order by sort').bind(qq.id).all()).results:[];
  const C=qq?qCalc(items,qq):{sub:0,disc:0,total:0},pays=(await DB.prepare('select * from payments where job_id=? order by paid_at').bind(jid).all()).results;
  const mats=(await DB.prepare('select * from materials where job_id=? order by created_at').bind(jid).all()).results;
  const wp=(await DB.prepare('select p.*,w.name wname from worker_pay p left join workers w on w.id=p.worker_id where p.job_id=? and p.company_id=? order by p.created_at').bind(jid,cid).all()).results;
  const receipts=withReceipts?(await DB.prepare('select r.data,m.description,m.vendor from mat_receipts r join materials m on m.id=r.material_id where r.job_id=? and r.company_id=?').bind(jid,cid).all()).results:[];
  const collected=pays.reduce((s,p)=>s+p.amount,0),materials=mats.reduce((s,m)=>s+(m.cost||0),0),team=wp.reduce((s,p)=>s+p.amount,0),profit=C.total-(C.tax||0)-materials-team,margin=C.total>0?profit/C.total:0;
  const estDays=job.est_value&&job.est_unit?Math.max(1,Math.round(job.est_unit==='h'?job.est_value/8:job.est_unit==='d'?job.est_value:job.est_unit==='w'?job.est_value*7:job.est_value*30)):null;
  const realDays=job.date&&job.done_at?Math.max(1,dayDiff(job.date,job.done_at)+1):null;
  return{job,client,company,quote:qq,items,C,total:C.total,collected,due:Math.max(0,C.total-collected),mats,materials,wp,team,profit,margin,verdict:verdictOf(C.total,margin),estDays,realDays,receipts,pays:wp}}
async function genBalancePdf(f){
  const {job,client,company}=f,pdf=await PDFDocument.create(),F=await pdf.embedFont(StandardFonts.Helvetica),B=await pdf.embedFont(StandardFonts.HelveticaBold);
  const hex=hexOk(company.color)?company.color:'#2563EB',r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const col=rgb(r,g,b),tint=rgb(r+(1-r)*.92,g+(1-g)*.92,b+(1-b)*.92),ink=rgb(.13,.14,.17),mut=rgb(.42,.45,.5),line=rgb(.88,.89,.91),white=rgb(1,1,1),vc=rgb(...f.verdict.c);
  const W=612,H=792,M=44;let page=pdf.addPage([W,H]),y=H;
  const T=(s,x,yy,o={})=>{const fo=o.font||F,size=o.size||10;s=pdfClean(s);const w=fo.widthOfTextAtSize(s,size);page.drawText(s,{x:o.align==='right'?x-w:o.align==='center'?x-w/2:x,y:yy,size,font:fo,color:o.color||ink})};
  const clip=(s,fo,size,maxW)=>{s=pdfClean(s);while(s.length>1&&fo.widthOfTextAtSize(s,size)>maxW)s=s.slice(0,-1);return s};
  const wrap=(s,fo,size,maxW)=>{const out=[];for(const para of pdfClean(s).split('\n')){let cur='';for(const w of para.split(' ')){const t=cur?cur+' '+w:w;if(fo.widthOfTextAtSize(t,size)>maxW&&cur){out.push(cur);cur=w}else cur=t}out.push(cur)}return out};
  const np=()=>{page=pdf.addPage([W,H]);y=H-56};
  page.drawRectangle({x:0,y:H-100,width:W,height:100,color:col});
  let logo=false;if(company.logo){try{const m=String(company.logo).match(/^data:image\/(png|jpe?g);base64,(.+)$/);if(m){const bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));const img=m[1]==='png'?await pdf.embedPng(bytes):await pdf.embedJpg(bytes);const sc=Math.min(150/img.width,56/img.height),w=img.width*sc,h=img.height*sc;page.drawRectangle({x:M,y:H-50-h/2-8,width:w+16,height:h+16,color:white});page.drawImage(img,{x:M+8,y:H-50-h/2,width:w,height:h});logo=true}}catch(e){}}
  if(!logo)T(company.name||BRAND,M,H-56,{size:22,font:B,color:white});
  T('BALANCE DEL TRABAJO',W-M,H-46,{size:19,font:B,color:white,align:'right'});T('Generado '+now().slice(0,10),W-M,H-66,{size:9,color:white,align:'right'});
  y=H-132;
  for(const ln of wrap(job.title,B,16,W-M*2-190)){T(ln,M,y,{size:16,font:B});y-=20}
  T([client&&client.name,client&&client.address].filter(Boolean).join('  -  '),M,y,{size:9.5,color:mut});y-=13;
  T(`Inicio: ${job.date||'-'}    Terminado: ${job.done_at||'-'}`,M,y,{size:9.5,color:mut});
  page.drawRectangle({x:W-M-170,y:H-190,width:170,height:54,color:vc});T('RESULTADO',W-M-158,H-152,{size:7.5,font:B,color:white});T(f.verdict.t,W-M-158,H-172,{size:15,font:B,color:white});
  y=Math.min(y,H-190)-30;
  const row=(l,v,o={})=>{T(l,M+12,y,{size:o.big?11:10,font:o.big?B:F,color:o.c||ink});T(v,W-M-12,y,{size:o.big?13:10,font:B,align:'right',color:o.c||ink});y-=o.big?22:17};
  page.drawRectangle({x:M,y:y-124,width:W-M*2,height:136,color:tint});y-=14;
  row('Cotizado (total del cliente)',money(f.total));row('Materiales',money(-f.materials));row('Pago al equipo',money(-f.team));
  page.drawLine({start:{x:M+12,y:y+8},end:{x:W-M-12,y:y+8},thickness:.7,color:mut});y-=6;
  row('UTILIDAD',money(f.profit),{big:true,c:vc});row('Margen',f.total>0?(f.margin*100).toFixed(1)+'%':'-',{c:vc});
  y-=34;
  row('Cobrado',money(f.collected));row('Por cobrar',money(f.due),{c:f.due>0?rgb(.75,.2,.2):ink});
  y-=18;
  if(f.estDays||f.realDays){T('TIEMPO',M,y,{size:8,font:B,color:mut});y-=15;
    T(`Estimado: ${f.estDays?f.estDays+' dia(s)':'-'}     Real: ${f.realDays?f.realDays+' dia(s)':'-'}${f.estDays&&f.realDays?(f.realDays>f.estDays?'     (+'+(f.realDays-f.estDays)+' dia(s) de retraso)':'     (a tiempo)'):''}`,M,y,{size:10});y-=24}
  const section=(title,rows,head,cw)=>{if(!rows.length)return;if(y<150)np();T(title,M,y,{size:8,font:B,color:mut});y-=10;
    page.drawRectangle({x:M,y:y-16,width:W-M*2,height:22,color:tint});head.forEach((hh,i)=>T(hh,cw[i],y-8,{size:8,font:B,color:col,align:i===head.length-1?'right':'left'}));y-=28;
    for(const rw of rows){if(y<90){np()}rw.forEach((c,i)=>T(i===rw.length-1?c:clip(c,F,9.5,(cw[i+1]||W-M)-cw[i]-8),cw[i],y-4,{size:9.5,align:i===rw.length-1?'right':'left',font:i===rw.length-1?B:F}));page.drawLine({start:{x:M,y:y-12},end:{x:W-M,y:y-12},thickness:.5,color:line});y-=20}y-=14};
  section('MATERIALES',f.mats.map(m=>[m.description||'',m.vendor||'',m.bought_at||'',money(m.cost)]),['DESCRIPCION','TIENDA','FECHA','COSTO'],[M+8,M+250,M+370,W-M-8]);
  section('PAGO AL EQUIPO',f.wp.map(p=>[p.wname||'(eliminado)',p.note||'',p.paid?'Pagado':'Pendiente',money(p.amount)]),['TRABAJADOR','NOTA','ESTADO','MONTO'],[M+8,M+200,M+370,W-M-8]);
  if(job.close_note){if(y<150)np();T('NOTAS DEL CIERRE',M,y,{size:8,font:B,color:mut});y-=14;for(const ln of wrap(job.close_note,F,10,W-M*2)){if(y<80)np();T(ln,M,y,{size:10});y-=14}}
  for(const rc of f.receipts){try{const bytes=Uint8Array.from(atob(String(rc.data).split(',')[1]),c=>c.charCodeAt(0)),img=await pdf.embedJpg(bytes);np();T('RECIBO - '+(rc.vendor||'')+' - '+(rc.description||''),M,y,{size:9,font:B,color:mut});y-=10;const sc=Math.min((W-M*2)/img.width,(H-160)/img.height);page.drawImage(img,{x:M,y:y-img.height*sc,width:img.width*sc,height:img.height*sc})}catch(e){}}
  const pgs=pdf.getPages();pgs.forEach((p,i)=>{p.drawLine({start:{x:M,y:36},end:{x:W-M,y:36},thickness:.6,color:line});p.drawText(pdfClean(`${BRAND} - Balance`),{x:M,y:22,size:8,font:F,color:mut});const pg=`${i+1} / ${pgs.length}`;p.drawText(pg,{x:W-M-F.widthOfTextAtSize(pg,8),y:22,size:8,font:F,color:mut})});
  return await pdf.save()}
async function genPayrollPdf(company,groups,from,to,single){
  const pdf=await PDFDocument.create(),F=await pdf.embedFont(StandardFonts.Helvetica),B=await pdf.embedFont(StandardFonts.HelveticaBold);
  const hex=hexOk(company.color)?company.color:'#2563EB',r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const col=rgb(r,g,b),tint=rgb(r+(1-r)*.92,g+(1-g)*.92,b+(1-b)*.92),ink=rgb(.13,.14,.17),mut=rgb(.42,.45,.5),line=rgb(.88,.89,.91),white=rgb(1,1,1);
  const W=612,H=792,M=44;let page=pdf.addPage([W,H]),y=H;
  const T=(s,x,yy,o={})=>{const f=o.font||F,size=o.size||10;s=pdfClean(s);const w=f.widthOfTextAtSize(s,size);page.drawText(s,{x:o.align==='right'?x-w:o.align==='center'?x-w/2:x,y:yy,size,font:f,color:o.color||ink})};
  const clip=(s,f,size,maxW)=>{s=pdfClean(s);while(s.length>1&&f.widthOfTextAtSize(s,size)>maxW)s=s.slice(0,-1);return s};
  let logoImg=null;if(company.logo){try{const m=String(company.logo).match(/^data:image\/(png|jpe?g);base64,(.+)$/);if(m){const bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0));logoImg=m[1]==='png'?await pdf.embedPng(bytes):await pdf.embedJpg(bytes)}}catch(e){}}
  const hdr=(kind)=>{page.drawRectangle({x:0,y:H-100,width:W,height:100,color:col});
    if(logoImg){const sc=Math.min(150/logoImg.width,56/logoImg.height),w=logoImg.width*sc,h=logoImg.height*sc;page.drawRectangle({x:M,y:H-50-h/2-8,width:w+16,height:h+16,color:white});page.drawImage(logoImg,{x:M+8,y:H-50-h/2,width:w,height:h})}else T(company.name||BRAND,M,H-56,{size:22,font:B,color:white});
    if(kind)T(kind,W-M,H-26,{size:9,font:B,color:white,align:'right'});
    T('PLANILLA DE PAGO',W-M,H-46,{size:20,font:B,color:white,align:'right'});T(`${from}  a  ${to}`,W-M,H-66,{size:10,color:white,align:'right'});T('Generada '+now().slice(0,10),W-M,H-80,{size:9,color:white,align:'right'})};
  const np=()=>{page=pdf.addPage([W,H]);y=H-56};
  let gp=0,gd=0,first=true,numFor=gr=>'PS-'+from.replace(/-/g,'').slice(2)+'-'+pdfClean(gr.name).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase();
  if(!groups.length){hdr('');y=H-132;T('No hay pagos en este periodo.',M,y,{size:12,color:mut})}
  else if(single){
    for(const gr of groups){
      if(!first)page=pdf.addPage([W,H]);first=false;hdr('PLANILLA INDIVIDUAL');
      const paidT=gr.rows.filter(r=>r.paid).reduce((s,r)=>s+r.amount,0),pendT=gr.rows.filter(r=>!r.paid).reduce((s,r)=>s+r.amount,0),num=numFor(gr);
      y=H-132;
      T('TRABAJADOR',M,y,{size:8,font:B,color:mut});T(gr.name,M,y-17,{size:15,font:B});let ly=y-32;for(const s of [gr.skill,gr.phone].filter(Boolean)){T(s,M,ly,{size:9.5,color:mut});ly-=12}
      const cx=W/2+30;T('PERIODO',cx,y,{size:8,font:B,color:mut});T(`${from}  a  ${to}`,cx,y-17,{size:12,font:B});T('N.o '+num,cx,y-32,{size:9.5,color:mut});T((company.name||'').slice(0,40),cx,y-44,{size:9.5,color:mut});
      y=Math.min(ly,y-52)-18;
      const bw=(W-M*2-16)/3;[['TOTAL DEL PERIODO',paidT+pendT,col],['PAGADO',paidT,rgb(.1,.5,.25)],['POR PAGAR',pendT,rgb(.75,.2,.2)]].forEach(([l,v,c],i)=>{const x=M+i*(bw+8);page.drawRectangle({x,y:y-46,width:bw,height:52,color:tint});T(l,x+12,y-14,{size:7.5,font:B,color:mut});T(money(v),x+12,y-36,{size:16,font:B,color:c})});
      y-=78;T('DETALLE DE TRABAJOS',M,y,{size:8,font:B,color:mut});y-=10;
      const head=()=>{page.drawRectangle({x:M,y:y-16,width:W-M*2,height:22,color:tint});[['FECHA',M+8],['TRABAJO / CLIENTE',M+80],['ESTADO',W-M-110]].forEach(([s,x])=>T(s,x,y-8,{size:8,font:B,color:col}));T('MONTO',W-M-8,y-8,{size:8,font:B,color:col,align:'right'});y-=28};
      head();let n=0;
      for(const rw of gr.rows){if(y<150){np();head()}
        if(n%2===1)page.drawRectangle({x:M,y:y-22,width:W-M*2,height:30,color:rgb(.975,.978,.985)});
        T(rw.d||'',M+8,y-4,{size:9.5});T(clip(rw.title||'(trabajo eliminado)',B,9.5,W-M*2-210),M+80,y-4,{size:9.5,font:B});
        T(clip([rw.cname,rw.note].filter(Boolean).join('  -  '),F,8,W-M*2-210),M+80,y-15,{size:8,color:mut});
        T(rw.paid?('Pagado '+(rw.paid_at||'')):'Pendiente',W-M-110,y-4,{size:9,color:rw.paid?rgb(.1,.5,.25):rgb(.75,.2,.2)});
        if(rw.paid&&rw.method)T(rw.method,W-M-110,y-15,{size:8,color:mut});
        T(money(rw.amount),W-M-8,y-4,{size:10,font:B,align:'right'});y-=30;n++}
      page.drawLine({start:{x:M,y:y+8},end:{x:W-M,y:y+8},thickness:.8,color:line});y-=18;
      if(y<210)np();
      page.drawRectangle({x:W-M-230,y:y-34,width:230,height:44,color:col});T('TOTAL DEL PERIODO',W-M-218,y-17,{size:9,font:B,color:white});T(money(paidT+pendT),W-M-10,y-22,{size:17,font:B,color:white,align:'right'});y-=96;
      page.drawLine({start:{x:M,y},end:{x:M+220,y},thickness:.7,color:mut});T('Firma del trabajador',M,y-12,{size:8,color:mut});
      page.drawLine({start:{x:W-M-220,y},end:{x:W-M,y},thickness:.7,color:mut});T('Firma autorizada - '+(company.name||'').slice(0,34),W-M-220,y-12,{size:8,color:mut});
      page.drawLine({start:{x:M,y:y-44},end:{x:M+120,y:y-44},thickness:.7,color:mut});T('Fecha',M,y-56,{size:8,color:mut})}
  }else{
    hdr('');y=H-132;
    for(const gr of groups){
      if(y<230)np();
      T(gr.name,M,y,{size:14,font:B});if(gr.skill)T(gr.skill,M,y-14,{size:9.5,color:mut});y-=30;
      const head=()=>{page.drawRectangle({x:M,y:y-16,width:W-M*2,height:22,color:tint});[['FECHA',M+8],['TRABAJO',M+80],['ESTADO',W-M-110]].forEach(([s,x])=>T(s,x,y-8,{size:8,font:B,color:col}));T('MONTO',W-M-8,y-8,{size:8,font:B,color:col,align:'right'});y-=28};
      head();let tp=0,td=0;
      for(const rw of gr.rows){if(y<110){np();head()}
        T(rw.d||'',M+8,y-4,{size:9.5});T(clip(rw.title||'(trabajo eliminado)'+(rw.note?' - '+rw.note:''),F,9.5,W-M*2-210)+'',M+80,y-4,{size:9.5});
        if(rw.title&&rw.note)T(clip(rw.note,F,8,W-M*2-210),M+80,y-15,{size:8,color:mut});
        T(rw.paid?('Pagado '+(rw.paid_at||'').slice(5)):'Pendiente',W-M-110,y-4,{size:9.5,color:rw.paid?rgb(.1,.5,.25):rgb(.75,.2,.2)});
        T(money(rw.amount),W-M-8,y-4,{size:9.5,font:B,align:'right'});
        page.drawLine({start:{x:M,y:y-21},end:{x:W-M,y:y-21},thickness:.5,color:line});y-=26;
        if(rw.paid)td+=rw.amount;else tp+=rw.amount}
      if(y<130)np();
      T('Pagado',W-M-120,y-4,{size:9.5,color:mut,align:'right'});T(money(td),W-M-8,y-4,{size:9.5,align:'right'});y-=15;
      T('Por pagar',W-M-120,y-4,{size:9.5,color:mut,align:'right'});T(money(tp),W-M-8,y-4,{size:9.5,align:'right'});y-=15;
      T('TOTAL',W-M-120,y-6,{size:10,font:B,color:col,align:'right'});T(money(tp+td),W-M-8,y-6,{size:12,font:B,color:col,align:'right'});y-=36;
      page.drawLine({start:{x:M,y:y},end:{x:M+210,y:y},thickness:.7,color:mut});T('Firma del trabajador',M,y-12,{size:8,color:mut});
      page.drawLine({start:{x:M+250,y:y},end:{x:M+330,y:y},thickness:.7,color:mut});T('Fecha',M+250,y-12,{size:8,color:mut});y-=48;gp+=tp;gd+=td}
    if(groups.length>1){if(y<120)np();page.drawRectangle({x:M,y:y-46,width:W-M*2,height:56,color:tint});T('TOTAL DEL EQUIPO',M+12,y-14,{size:9,font:B,color:col});T(`Pagado ${money(gd)}   Por pagar ${money(gp)}`,M+12,y-32,{size:10});T(money(gp+gd),W-M-12,y-26,{size:18,font:B,color:col,align:'right'})}
  }
  const pgs=pdf.getPages();pgs.forEach((p,i)=>{p.drawLine({start:{x:M,y:36},end:{x:W-M,y:36},thickness:.6,color:line});p.drawText(pdfClean(`${BRAND} - Planilla ${from} a ${to}`),{x:M,y:22,size:8,font:F,color:mut});const pg=`${i+1} / ${pgs.length}`;p.drawText(pg,{x:W-M-F.widthOfTextAtSize(pg,8),y:22,size:8,font:F,color:mut})});
  return await pdf.save()}

// ---------- API privada (requiere sesión) ----------

// ---------- Roles extra: inspector y técnico vendedor + inspecciones ----------
const INSP_RE=/^\d{4}-\d{2}-\d{2}$/,TIME_RE=/^([01]\d|2[0-3]):[0-5]\d$/;
const parseInsp=r=>{try{const o=JSON.parse(r.v);return{job_id:r.k.slice(5),worker_id:o.worker_id||null,date:o.date||'',time:o.time||'',notes:String(o.notes||''),done:!!o.done,done_at:o.done_at||null}}catch(e){return null}};
const XR=['worker','inspector','sales','lead'];
const splitRoles=list=>{const l=(Array.isArray(list)?list:[]).filter(x=>x==='office'||XR.includes(x));if(l.includes('office'))return{role:'office',extra:[]};const o=XR.filter(x=>l.includes(x));return o.length?{role:o[0],extra:o.slice(1)}:null};
async function api(req,env,ctx,u,me){
  const base=me.role||'owner';let extra=[];
  if(base!=='owner'&&base!=='office'){const r=await env.DB.prepare('select v from settings where k=?').bind('xr:'+me.id).first();try{extra=(JSON.parse((r&&r.v)||'[]')||[]).filter(x=>XR.includes(x)&&x!==base)}catch(e){}}
  const roles=[base,...extra],want=req.headers.get('x-mode'),eff=want&&roles.includes(want)?want:base;
  const res=await apiRole(req,env,ctx,u,{...me,role:eff});
  if(roles.length>1&&req.method==='GET'&&u.pathname==='/api/admin/bootstrap'&&res.ok){const d=await res.json();d.me=Object.assign(d.me||{},{role:eff,roles});return new Response(JSON.stringify(d),{status:200,headers:{'content-type':'application/json'}})}
  return res;
}
async function apiRole(req,env,ctx,u,me){
  const role=me.role||'owner',DB=env.DB,cid=me.company_id,m=req.method,[t,id,sub]=u.pathname.replace('/api/admin/','').split('/');
  const J2=(o,c)=>new Response(JSON.stringify(o),{status:c||200,headers:{'content-type':'application/json'}});
  const inspAll=async()=>((await DB.prepare("select k,v from settings where k like 'insp:%' and substr(k,6) in (select id from jobs where company_id=?)").bind(cid).all()).results||[]).map(parseInsp).filter(Boolean);
  const woAll=async()=>((await DB.prepare("select k,v from settings where k like 'wo:%' and substr(k,4) in (select id from jobs where company_id=?)").bind(cid).all()).results||[]).map(r=>{try{const o=JSON.parse(r.v);return{job_id:r.k.slice(3),token:o.token,signed:!!o.signed_at,name:o.name||'',at:o.signed_at||null}}catch(e){return null}}).filter(Boolean);
  const jobOk=async jid=>jid&&await DB.prepare('select 1 x from jobs where id=? and company_id=?').bind(jid,cid).first();
  const by=async k=>(await DB.prepare('select v from settings where k=?').bind('by:'+k).first()||{}).v;
  const mineJ=async jid=>role==='sales'&&jid&&(await by(jid))===me.id&&await jobOk(jid);
  const inspMine=async jid=>{if(!jid||!me.worker_id)return null;const r=await DB.prepare('select v from settings where k=?').bind('insp:'+jid).first();if(!r)return null;const o=parseInsp({k:'insp:'+jid,v:r.v});return o&&o.worker_id===me.worker_id&&await jobOk(jid)?o:null};
  if(env.BILLING_ENFORCE==='1'&&t==='jobs'&&sub==='inspection'){const acc=billAccess(await getBill(env,cid));if(!acc.ok)return J2({error:'plan_inactive',state:acc.state,owner:role==='owner'},402)}
  // ---- inspección: programar / completar ----
  if(t==='jobs'&&sub==='inspection'&&m==='PUT'){
    if(!(await jobOk(id)))return J2({error:'not_found'},404);
    let body={};try{body=JSON.parse(await req.text())}catch(e){}
    if(!body||typeof body!=='object'||Array.isArray(body))body={};
    const key='insp:'+id,cur=await DB.prepare('select v from settings where k=?').bind(key).first(),old=cur?parseInsp({k:key,v:cur.v}):null;
    if(role==='worker'||role==='lead')return J2({error:'forbidden'},403);
    if(role==='inspector'){
      const mine=await inspMine(id);if(!mine)return J2({error:'forbidden'},403);
      const o={worker_id:mine.worker_id,date:mine.date,time:mine.time,notes:String(body.notes!==undefined?body.notes:mine.notes).slice(0,2000),done:body.done===undefined?mine.done:!!body.done,done_at:body.done?new Date().toISOString():mine.done_at};
      await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(key,JSON.stringify(o)).run();return J2({ok:1});
    }
    if(role==='sales'&&!(await mineJ(id)))return J2({error:'forbidden'},403);
    if(body.cancel){await DB.prepare('delete from settings where k=?').bind(key).run();return J2({ok:1})}
    const wid=body.worker_id,date=String(body.date||''),time=String(body.time||'');
    if(!INSP_RE.test(date)||(time&&!TIME_RE.test(time)))return J2({error:'bad_value'},400);
    if(wid&&!(await DB.prepare('select 1 x from workers where id=? and company_id=?').bind(wid,cid).first()))return J2({error:'bad_worker'},400);
    const o={worker_id:wid||null,date,time,notes:String(body.notes!==undefined?body.notes:(old&&old.notes)||'').slice(0,2000),done:false,done_at:null};
    await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind(key,JSON.stringify(o)).run();return J2({ok:1});
  }
  if(role!=='inspector'&&role!=='sales'&&role!=='lead'){
    const r=await api0(req,env,ctx,u,me);
    if(t==='bootstrap'&&m==='GET'&&r.ok){const d=await r.json(),ids=new Set((d.jobs||[]).map(j=>j.id));d.wo=(await woAll()).filter(x=>ids.has(x.job_id));if(role!=='worker')d.insp=await inspAll();return J2(d)}
    return r;
  }
  // ---- jefe de cuadrilla: equipo, horas y tareas, sin dinero ----
  if(role==='lead'){
    const okc=(t==='vapid')||(t==='push'&&m==='POST')||(t==='password'&&m==='PUT');
    if(okc)return api0(req,env,ctx,u,{...me,role:'worker'});
    if(t==='bootstrap'&&m==='GET'){
      const r=await api0(req,env,ctx,u,{...me,role:'owner'});if(!r.ok)return r;const d=await r.json(),co=d.company||{};
      const wn=Object.fromEntries(d.workers.map(w=>[w.id,w.name])),rank={accepted:0,viewed:1,sent:1};
      const jobs=d.jobs.filter(j=>!['cobrado'].includes(j.status)||true).map(j=>{const q=d.quotes.filter(z=>z.job_id===j.id&&z.status in rank).sort((a,b)=>rank[a.status]-rank[b.status]||b.version-a.version)[0];
        const o={id:j.id,client_id:j.client_id,title:j.title,date:j.date,time:j.time,time_end:j.time_end,end_date:j.end_date,notes:j.notes,status:j.status,days:j.days||null};
        o.team=d.jw.filter(x=>x.job_id===j.id).map(x=>wn[x.worker_id]).filter(Boolean);
        o.tasks=q?d.items.filter(i=>i.quote_id===q.id&&!(i.optional&&!i.selected)).map(i=>({d:i.description,x:i.detail||'',n:i.qty})):[];return o});
      const out={clients:d.clients.map(c=>({id:c.id,name:c.name,phone:c.phone,address:c.address,lang:c.lang,access:c.access,equip:c.equip,lat:c.lat,lng:c.lng})),workers:d.workers.map(w=>({id:w.id,name:w.name,skill:w.skill})),jobs,jw:d.jw,quotes:[],items:[],materials:[],payments:[],events:[],notifs:[],services:[],worker_pay:[],jev:(d.jev||[]).filter(e=>e.type!=='change'),closes:d.closes||[],insp:await inspAll(),wo:await woAll(),company:{id:co.id,name:co.name,logo:co.logo,color:co.color,phone:co.phone},cfg:{},me:{email:me.email,name:me.name,role,worker_id:me.worker_id||null,tour:true}};
      return J2(out);
    }
    if(t==='jobs'&&sub==='photos'&&m==='GET'&&await jobOk(id))return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='photos'&&m==='POST'){let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}if(await jobOk(b.job_id))return api0(req,env,ctx,u,{...me,role:'owner'})}
    if(t==='closes'&&sub==='resolve'&&m==='POST'&&id)return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='jobs'&&sub==='lunch'&&m==='POST'&&await jobOk(id))return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='jobs'&&sub==='workorder'&&m==='GET'&&await jobOk(id))return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='jobs'&&sub==='sign'&&m==='POST'&&await jobOk(id))return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='jobs'&&!sub&&m==='PUT'&&id&&await jobOk(id)){let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}
      if(!['agendado','proceso','terminado'].includes(b.status))return J2({error:'forbidden'},403);
      return api0(new Request(req.url,{method:'PUT',headers:req.headers,body:JSON.stringify({status:b.status})}),env,ctx,u,{...me,role:'owner'})}
    return J2({error:'forbidden'},403);
  }
  // ---- inspector y vendedor: lista blanca estricta ----
  const common=(t==='vapid')||(t==='push'&&m==='POST')||(t==='password'&&m==='PUT');
  if(t==='bootstrap'&&m==='GET'){
    const r=await api0(req,env,ctx,u,{...me,role:'owner'});if(!r.ok)return r;const d=await r.json(),co=d.company||{},insp=await inspAll();
    const out={clients:[],workers:d.workers.map(w=>({id:w.id,name:w.name,skill:w.skill})),jobs:[],jw:[],quotes:[],items:[],materials:[],payments:[],events:[],notifs:[],services:[],worker_pay:[],jev:[],closes:[],insp:[],company:{id:co.id,name:co.name,logo:co.logo,color:co.color,phone:co.phone},cfg:{},me:{email:me.email,name:me.name,role,worker_id:me.worker_id||null,tour:true}};
    if(role==='inspector'){
      const mine=insp.filter(x=>x.worker_id&&x.worker_id===me.worker_id),ids=new Set(mine.map(x=>x.job_id));
      out.jobs=d.jobs.filter(j=>ids.has(j.id)).map(j=>({id:j.id,client_id:j.client_id,title:j.title,date:j.date,time:j.time,notes:j.notes,status:j.status}));
      const cids=new Set(out.jobs.map(j=>j.client_id));out.clients=d.clients.filter(c=>cids.has(c.id)).map(c=>({id:c.id,name:c.name,phone:c.phone,address:c.address,lang:c.lang,access:c.access,equip:c.equip,lat:c.lat,lng:c.lng}));
      out.insp=mine;out.workers=out.workers.filter(w=>w.id===me.worker_id);
    }else{
      const own=new Set(),owned=((await DB.prepare("select k,v from settings where k like 'by:%'").all()).results||[]).filter(r=>r.v===me.id).map(r=>r.k.slice(3));
      const os=new Set(owned);out.jobs=d.jobs.filter(j=>os.has(j.id));out.jw=d.jw.filter(x=>out.jobs.some(j=>j.id===x.job_id));
      const jids=new Set(out.jobs.map(j=>j.id)),cids=new Set([...out.jobs.map(j=>j.client_id),...owned]);
      out.clients=d.clients.filter(c=>cids.has(c.id));out.quotes=d.quotes.filter(q=>jids.has(q.job_id));
      const qids=new Set(out.quotes.map(q=>q.id));out.items=d.items.filter(i=>qids.has(i.quote_id));out.services=d.services;out.cfg=d.cfg;
      out.insp=insp.filter(x=>jids.has(x.job_id));out.wo=(await woAll()).filter(x=>jids.has(x.job_id));
    }
    return J2(out);
  }
  if(common)return api0(req,env,ctx,u,{...me,role:'worker'});
  if(role==='inspector'){
    if(t==='jobs'&&sub==='photos'&&m==='GET'&&await inspMine(id))return api0(req,env,ctx,u,{...me,role:'owner'});
    if(t==='photos'&&m==='POST'){let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}if(await inspMine(b.job_id))return api0(req,env,ctx,u,{...me,role:'owner'})}
    return J2({error:'forbidden'},403);
  }
  // sales
  const tag=async r=>{if(r.ok){try{const o=await r.clone().json();if(o&&o.id)await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('by:'+o.id,me.id).run()}catch(e){}}return r};
  const full={...me,role:'owner'};
  if(t==='clients'&&m==='POST'&&!id)return tag(await api0(req,env,ctx,u,full));
  if(t==='clients'&&m==='PUT'&&id&&(await by(id))===me.id)return api0(req,env,ctx,u,full);
  if(t==='jobs'&&m==='POST'&&!id){
    let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}
    {let ok=b.client_id&&(await by(b.client_id))===me.id;if(!ok&&b.client_id){const own=((await DB.prepare("select k from settings where k like 'by:%' and v=?").bind(me.id).all()).results||[]).map(r=>r.k.slice(3));if(own.length){const q=own.map(()=>'?').join(',');ok=!!(await DB.prepare(`select 1 x from jobs where client_id=? and id in (${q})`).bind(b.client_id,...own).first())}}if(!ok)return J2({error:'bad_client'},400)}
    return tag(await api0(req,env,ctx,u,full));
  }
  if(t==='jobs'&&m==='PUT'&&id&&!sub&&await mineJ(id))return api0(req,env,ctx,u,full);
  if(t==='jobs'&&m==='GET'&&sub==='photos'&&await mineJ(id))return api0(req,env,ctx,u,full);
  if(t==='jobs'&&((sub==='workorder'&&m==='GET')||(sub==='sign'&&m==='POST'))&&await mineJ(id))return api0(req,env,ctx,u,full);
  if(t==='photos'&&m==='POST'){let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}if(await mineJ(b.job_id))return api0(req,env,ctx,u,full)}
  if(t==='quotes'&&m==='POST'&&!id){let b={};try{b=JSON.parse(await req.clone().text())}catch(e){}if(await mineJ(b.job_id))return api0(req,env,ctx,u,full);return J2({error:'forbidden'},403)}
  if(t==='quotes'&&id&&['',undefined,'send','pdf'].includes(sub)&&['PUT','POST','GET'].includes(m)){const q=await DB.prepare('select job_id from quotes where id=? and company_id=?').bind(id,cid).first();if(q&&await mineJ(q.job_id))return api0(req,env,ctx,u,full)}
  return J2({error:'forbidden'},403);
}

async function api0(req,env,ctx,u,me){
  const [t,id,sub]=u.pathname.replace('/api/admin/','').split('/'),m=req.method,DB=env.DB,cid=me.company_id;
  let body={};
  if(['POST','PUT'].includes(m)){
    const cl=Number(req.headers.get('content-length')||0);if(cl>2.5e6)return J({error:'too_large'},413);
    const rt=await req.text().catch(()=>'');if(rt.length>2.5e6)return J({error:'too_large'},413);
    try{body=JSON.parse(rt)}catch(e){body={}}
    if(!body||typeof body!=='object'||Array.isArray(body))body={};
    for(const k of ['__proto__','constructor','prototype'])delete body[k];
  }
  const owns=async(table,rid)=>rid&&await DB.prepare(`select 1 x from ${table} where id=? and company_id=?`).bind(rid,cid).first();
  const role=me.role||'owner';
  if(env.BILLING_ENFORCE==='1'){const acc=billAccess(await getBill(env,cid));if(!acc.ok&&!(role==='owner'&&(t==='billing'||t==='support'||(t==='export'&&m==='GET')||t==='password'))&&t!=='vapid')return J({error:'plan_inactive',state:acc.state,owner:role==='owner'},402)}
  if(role==='worker'){
    const mineJob=async jid=>jid&&me.worker_id&&await DB.prepare('select 1 x from job_workers jw join jobs j on j.id=jw.job_id where jw.job_id=? and jw.worker_id=? and j.company_id=?').bind(jid,me.worker_id,cid).first();
    const okW=(t==='bootstrap'&&m==='GET')||(t==='vapid')||(t==='push'&&m==='POST')||(t==='password'&&m==='PUT')
      ||(t==='jobs'&&sub==='photos'&&m==='GET'&&await mineJob(id))
      ||(t==='photos'&&m==='POST'&&await mineJob(body.job_id))
      ||(t==='jobs'&&!sub&&m==='PUT'&&id&&await mineJob(id))
      ||(t==='jobs'&&sub==='track'&&m==='POST'&&await mineJob(id))
      ||(t==='jobs'&&sub==='sign'&&m==='POST'&&await mineJob(id))
      ||(t==='jobs'&&sub==='workorder'&&m==='GET'&&await mineJob(id))
      ||(t==='closes'&&['approve','dispute'].includes(sub)&&m==='POST');
    if(!okW)return J({error:'forbidden'},403);
    if(t==='jobs'&&m==='PUT'){const ok=['agendado','proceso','terminado'];if(body.status===undefined||!ok.includes(body.status))return J({error:'forbidden'},403);for(const k of Object.keys(body))if(k!=='status')delete body[k]}
  }
  if(role==='office'&&(t==='users'||(t==='ai'&&(id==='key'||id==='prompt'||id==='model'))||(t==='company'&&m==='PUT')||(t==='cfg'&&m==='PUT')||t==='stripe'||t==='billing'||t==='export'||t==='import'||t==='request-link'))return J({error:'forbidden'},403);
  if(t==='password'&&m==='PUT'){
    const r=await DB.prepare('select * from users where id=?').bind(me.id).first(),np=String(body.new||'');
    if(!r||!safeEq(await hashPw(String(body.current||''),r.salt),r.pw_hash))return J({error:'wrong_password'},400);
    if(np.length<8)return J({error:'short_password'},400);
    const salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16)));
    const ck=(req.headers.get('cookie')||'').match(/(?:^|;\s*)sid=([\w-]+)/),keep=ck?await sha(ck[1]):'';
    await DB.batch([DB.prepare('update users set pw_hash=?,salt=? where id=?').bind(await hashPw(np,salt),salt,me.id),DB.prepare('delete from sessions where user_id=? and id!=?').bind(me.id,keep)]);return J({ok:1});
  }
  if(t==='users'){
    if(m==='GET'){const us=(await DB.prepare('select id,email,name,role,worker_id from users where company_id=? order by created_at').bind(cid).all()).results,xs={},mcs=new Set(((await DB.prepare("select k from settings where k like 'mc:%'").all()).results||[]).map(r=>r.k.slice(3))),uas=new Set(((await DB.prepare("select k from settings where k like 'ua:%'").all()).results||[]).map(r=>r.k.slice(3))),lls={};((await DB.prepare("select k,v from settings where k like 'll:%'").all()).results||[]).forEach(r=>{lls[r.k.slice(3)]=+r.v||0});((await DB.prepare("select k,v from settings where k like 'xr:%'").all()).results||[]).forEach(r=>{try{xs[r.k.slice(3)]=JSON.parse(r.v)}catch(e){}});return J(us.map(x=>({...x,extra:xs[x.id]||[],must_change:mcs.has(x.id),active:!uas.has(x.id),last_login:lls[x.id]||null})))}
    if(m==='POST'&&!id){
      const email=String(body.email||'').trim().toLowerCase(),pw=String(body.password||''),sp=Array.isArray(body.roles)?splitRoles(body.roles):null,rl=sp?sp.role:(['worker','inspector','sales','lead'].includes(body.role)?body.role:'office');
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&!/^[a-z0-9._-]{3,30}$/.test(email))return J({error:'bad_email'},400);
      if(pw.length<8)return J({error:'short_password'},400);
      if(await DB.prepare('select 1 x from users where email=?').bind(email).first())return J({error:'email_taken'},409);
      {const bl=await billCheckUser(env,cid);if(bl)return J(bl,403)}
      let wid=null;if(rl!=='office'){if(!(await owns('workers',body.worker_id)))return J({error:'need_worker'},400);wid=body.worker_id}
      const salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16))),nid=uid();
      await DB.prepare('insert into users(id,company_id,email,name,pw_hash,salt,role,worker_id) values(?,?,?,?,?,?,?,?)').bind(nid,cid,email,String(body.name||'').trim().slice(0,80),await hashPw(pw,salt),salt,rl,wid).run();await mcSet(env,nid).run();if(sp&&sp.extra.length)await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('xr:'+nid,JSON.stringify(sp.extra)).run();return J({id:nid});
    }
    const tu=id&&await DB.prepare('select id,role from users where id=? and company_id=?').bind(id,cid).first();
    if(!tu)return J({error:'not_found'},404);
    if(m==='PUT'){
      if(tu.role==='owner')return J({error:'forbidden'},403);
      const st=[];
      if(body.password){const pw=String(body.password);if(pw.length<8)return J({error:'short_password'},400);const salt=b64uEnc(crypto.getRandomValues(new Uint8Array(16)));st.push(DB.prepare('update users set pw_hash=?,salt=? where id=?').bind(await hashPw(pw,salt),salt,id),DB.prepare('delete from sessions where user_id=?').bind(id),mcSet(env,id))}
      if(body.active===false)st.push(DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('ua:'+id,'1'),DB.prepare('delete from sessions where user_id=?').bind(id));
      if(body.active===true)st.push(DB.prepare('delete from settings where k=?').bind('ua:'+id));
      if(body.name!==undefined)st.push(DB.prepare('update users set name=? where id=?').bind(String(body.name).trim().slice(0,80),id));
      if(Array.isArray(body.roles)){const sp=splitRoles(body.roles);if(!sp)return J({error:'bad_role'},400);
        if(sp.role!=='office'){const wid=body.worker_id||(await DB.prepare('select worker_id from users where id=?').bind(id).first()||{}).worker_id;if(!(await owns('workers',wid)))return J({error:'need_worker'},400);st.push(DB.prepare('update users set role=?,worker_id=? where id=?').bind(sp.role,wid,id))}
        else st.push(DB.prepare('update users set role=?,worker_id=null where id=?').bind('office',id));
        st.push(sp.extra.length?DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('xr:'+id,JSON.stringify(sp.extra)):DB.prepare('delete from settings where k=?').bind('xr:'+id),DB.prepare('delete from sessions where user_id=?').bind(id));}
      if(st.length)await DB.batch(st);return J({ok:1});
    }
    if(m==='DELETE'){if(tu.role==='owner'||tu.id===me.id)return J({error:'forbidden'},403);await DB.batch([DB.prepare('delete from sessions where user_id=?').bind(id),DB.prepare('delete from settings where k=?').bind('xr:'+id),DB.prepare('delete from settings where k=?').bind('mc:'+id),DB.prepare('delete from settings where k=?').bind('ua:'+id),DB.prepare('delete from settings where k=?').bind('ll:'+id),DB.prepare('delete from users where id=?').bind(id)]);return J({ok:1})}
  }

  if(t==='jobs'&&sub==='track'&&m==='POST'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const ty=body.type;if(!['enroute','start','out','lunchout','lunchin'].includes(ty))return J({error:'bad_type'},400);
    const wid=me.worker_id||null,nm=me.name||me.email||'',at=now();
    const last=await DB.prepare("select type from job_events where job_id=? and coalesce(worker_id,'')=? and type in ('enroute','start','out','finish') order by at desc limit 1").bind(id,wid||'').first();
    if(last&&last.type===ty)return J({ok:1,dup:1});
    if((ty==='out'||ty==='finish')&&!(last&&last.type==='start')&&!(ty==='finish'&&last&&last.type==='out'))return J({error:'no_entry',msg:'Primero marca tu entrada.'},400);
    if(ty==='lunchout'||ty==='lunchin'){
      if(!(last&&last.type==='start'))return J({error:'no_entry',msg:'Primero marca tu entrada.'},400);
      const sa=await DB.prepare("select at from job_events where job_id=? and coalesce(worker_id,'')=? and type='start' order by at desc limit 1").bind(id,wid||'').first();
      const ll=await DB.prepare("select type,at from job_events where job_id=? and coalesce(worker_id,'')=? and type in ('lunchout','lunchin') order by at desc limit 1").bind(id,wid||'').first();
      const open=!!(ll&&sa&&ll.at>=sa.at&&ll.type==='lunchout');
      if(ty==='lunchout'&&open)return J({ok:1,dup:1});
      if(ty==='lunchin'&&!open)return J({error:'no_lunch',msg:'No estabas en almuerzo.'},400);
      await DB.prepare('insert into job_events(id,company_id,job_id,worker_id,type,at,by_name,detail) values(?,?,?,?,?,?,?,?)').bind(uid(),cid,id,wid,ty,at,nm,'').run();
      return J({ok:1,at});
    }
    let detail='';
    if(ty==='out'||(ty==='finish'&&last&&last.type==='start')){const st=await DB.prepare("select at from job_events where job_id=? and coalesce(worker_id,'')=? and type='start' order by at desc limit 1").bind(id,wid||'').first();if(st){const h=(Date.parse(at)-Date.parse(st.at))/36e5;if(h>=0&&h<48){let lm=0;const lv=(await DB.prepare("select type,at from job_events where job_id=? and coalesce(worker_id,'')=? and type in ('lunchout','lunchin') and at>=? order by at").bind(id,wid||'',st.at).all()).results||[];let o0=null;for(const e of lv){if(e.type==='lunchout')o0=Date.parse(e.at);else if(o0!=null){lm+=(Date.parse(e.at)-o0)/36e5;o0=null}}
      if(o0!=null){lm+=(Date.parse(at)-o0)/36e5;await DB.prepare('insert into job_events(id,company_id,job_id,worker_id,type,at,by_name,detail) values(?,?,?,?,?,?,?,?)').bind(uid(),cid,id,wid,'lunchin',at,nm,'auto').run()}
      detail=Math.max(0,(await getCfg(env,cid)).lunch_paid?h:h-lm).toFixed(2)}}}
    let glat=null,glng=null,gacc=null,gdist=null,gapprox=false;const la=Number(body.lat),lo=Number(body.lng);
    if(body.lat!=null&&body.lng!=null&&isFinite(la)&&isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180){glat=la;glng=lo;gacc=isFinite(+body.acc)?Math.round(Math.abs(+body.acc)):null;
      const cc=await DB.prepare('select c.id,c.lat,c.lng,c.address from jobs j join clients c on c.id=j.client_id where j.id=? and j.company_id=?').bind(id,cid).first();const sp=await clientSpot(env,cc);if(sp){gdist=hav(glat,glng,sp.lat,sp.lng);gapprox=sp.approx}}
    await DB.prepare('insert into job_events(id,company_id,job_id,worker_id,type,at,by_name,detail,lat,lng,acc,dist) values(?,?,?,?,?,?,?,?,?,?,?,?)').bind(uid(),cid,id,wid,ty,at,nm,detail,glat,glng,gacc,gdist).run();
    if(ty==='start')await DB.prepare("update jobs set status='proceso' where id=? and company_id=? and status in ('estimado','cotizado','agendado')").bind(id,cid).run();
    const jb=await DB.prepare('select title from jobs where id=?').bind(id).first();
    const rad=(await getCfg(env,cid)).geo_radius,far=gdist!=null&&gdist>rad+Math.min(gacc||0,150),dtxt=gdist==null?'':gdist>=1000?(gdist/1000).toFixed(1)+' km':gdist+' m',alert=(ty==='start'||ty==='out')&&(far||glat==null),verb=ty==='start'?'entrada':'salida';
    if(alert)await notify(env,ctx,u.origin,cid,'⚠️ '+nm+' marcó '+verb+(far?' lejos del trabajo ('+dtxt+')':' sin ubicación'),(jb?.title||'')+(far?(gapprox?' · según la dirección del cliente (aproximada)':''):' · no se pudo comprobar dónde estaba'),'job-'+id);
    else await notify(env,ctx,u.origin,cid,({enroute:'🚗 ',start:'🟢 ',out:'🔴 ',finish:'✅ '})[ty]+nm+({enroute:' va en camino',start:' marcó entrada',out:' marcó salida'+(detail?' ('+Math.max(1,Math.round(+detail*60))+' min)':''),finish:' terminó el trabajo'})[ty],(jb?.title||'')+(gdist!=null?(far?' · ⚠️ a '+dtxt+' del trabajo':' · ✅ en el sitio'):glat!=null?'':' · 📍 sin ubicación'),'job-'+id,'work');
    if(ty==='enroute'||ty==='start')ctx.waitUntil(autoMsg(env,cid,id,ty==='start'?'arrive':'enroute',{worker:nm}));
    return J({ok:1,at,hours:detail})}
  if(t==='jobs'&&sub==='lunch'&&m==='POST'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const wid=String(body.worker_id||''),mins=Math.round(Number(body.minutes));if(!(await owns('workers',wid)))return J({error:'bad_worker'},400);
    if(!isFinite(mins)||mins<0||mins>480)return J({error:'bad_value',field:'minutes'},400);
    if((await getCfg(env,cid)).lunch_paid)return J({error:'paid',msg:'El almuerzo se paga en esta empresa; no se resta.'},400);
    const ou=await DB.prepare("select id,at from job_events where job_id=? and worker_id=? and type='out' order by at desc limit 1").bind(id,wid).first();
    if(!ou)return J({error:'no_out',msg:'Ese trabajador todavía no marcó salida.'},400);
    const st=await DB.prepare("select at from job_events where job_id=? and worker_id=? and type='start' and at<=? order by at desc limit 1").bind(id,wid,ou.at).first();
    if(!st)return J({error:'no_entry'},400);
    const gross=(Date.parse(ou.at)-Date.parse(st.at))/36e5;if(!(gross>=0&&gross<48))return J({error:'bad_value'},400);
    await DB.batch([DB.prepare('update job_events set detail=? where id=?').bind(Math.max(0,gross-mins/60).toFixed(2),ou.id),DB.prepare('insert into job_events(id,company_id,job_id,worker_id,type,at,by_name,detail) values(?,?,?,?,?,?,?,?)').bind(uid(),cid,id,wid,'lunchadj',now(),me.name||me.email||'',String(mins))]);
    return J({ok:1});
  }
  if(t==='closes'&&m==='POST'&&id){
    const wc=await DB.prepare('select c.*,w.name wname from week_closes c left join workers w on w.id=c.worker_id where c.id=? and c.company_id=?').bind(id,cid).first();
    if(!wc)return J({error:'not_found'},404);
    const lbl=wc.week_start.slice(5)+' → '+wc.week_end.slice(5);
    if(sub==='approve'||sub==='dispute'){
      if(role!=='worker'||me.worker_id!==wc.worker_id)return J({error:'forbidden'},403);
      if(wc.status!=='pending')return J({error:'closed',msg:'Esta semana ya fue cerrada.'},409);
      if(sub==='approve'){
        if(Math.abs(Number(body.hours)-wc.hours)>0.01)return J({error:'changed',msg:'Las horas cambiaron. Revisa de nuevo.'},409);
        await DB.prepare("update week_closes set status='approved',approved_at=? where id=?").bind(now(),id).run();
        await notify(env,ctx,u.origin,cid,'✅ '+(wc.wname||'Trabajador')+' aprobó su semana',fhS(wc.hours)+' · '+lbl,'week-'+id,'work');return J({ok:1})}
      const note=String(body.note||'').trim().slice(0,500);if(!note)return J({error:'note_required',msg:'Escribe qué está mal.'},400);
      let ch=body.hours==null||body.hours===''?null:Number(body.hours);if(ch!=null&&(!isFinite(ch)||ch<0||ch>168))return J({error:'bad_value',field:'hours'},400);
      await DB.prepare("update week_closes set status='disputed',note=?,claim_hours=? where id=?").bind(note,ch,id).run();
      await notify(env,ctx,u.origin,cid,'⚠️ '+(wc.wname||'Trabajador')+' pide corregir su semana',note.slice(0,120)+' · '+lbl,'week-'+id,'work');return J({ok:1})}
    if(sub==='resolve'&&role!=='worker'){
      const h=Number(body.hours);if(!isFinite(h)||h<0||h>168)return J({error:'bad_value',field:'hours'},400);
      await DB.prepare("update week_closes set status='resolved',adj_hours=?,boss_note=?,resolved_at=? where id=?").bind(Math.round(h*100)/100,String(body.boss_note||'').slice(0,500),now(),id).run();return J({ok:1})}
    return J({error:'not_found'},404)}
  if(t==='jobs'&&sub==='log'&&m==='GET'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    return J((await DB.prepare('select * from job_events where job_id=? and company_id=? order by at desc limit 200').bind(id,cid).all()).results)}
  if(t==='request-link'&&m==='GET'){
    let r0=await DB.prepare('select req_token from companies where id=?').bind(cid).first();let tk=r0?.req_token;
    if(!tk){tk=tok();await DB.prepare('update companies set req_token=? where id=?').bind(tk,cid).run()}
    return J({url:u.origin+'/request/'+tk})}
  if(t==='import'&&id==='clients'&&m==='POST'){
    const rows=Array.isArray(body.rows)?body.rows.slice(0,2000):[];
    const have=new Set((await DB.prepare('select name,phone from clients where company_id=?').bind(cid).all()).results.map(r=>(r.name||'').toLowerCase().trim()+'|'+(r.phone||'').replace(/\D/g,'')));
    let added=0,skipped=0;const st=[];
    for(const r of rows){const nm=String(r.name||'').trim().slice(0,120);if(!nm){skipped++;continue}
      const ph=String(r.phone||'').trim().slice(0,40),k=nm.toLowerCase()+'|'+ph.replace(/\D/g,'');if(have.has(k)){skipped++;continue}have.add(k);
      st.push(DB.prepare('insert into clients(id,company_id,name,phone,email,address,notes,source) values(?,?,?,?,?,?,?,?)').bind(uid(),cid,nm,ph,String(r.email||'').trim().slice(0,120),String(r.address||'').trim().slice(0,200),String(r.notes||'').trim().slice(0,500),'Importado'));added++}
    for(let i=0;i<st.length;i+=50)await DB.batch(st.slice(i,i+50));
    return J({added,skipped})}
  if(t==='export'&&m==='GET'){
    const q=(sql)=>DB.prepare(sql).bind(cid).all().then(r=>r.results);
    const fmt=u.searchParams.get('fmt'),tb=u.searchParams.get('t');
    const sets={clients:'select name,phone,email,address,source,notes,access,equip,prev,created_at from clients where company_id=? order by name',
      jobs:'select j.title,c.name client,j.status,j.date,j.time,j.est_value,j.est_unit,j.notes,j.close_note,j.done_at from jobs j left join clients c on c.id=j.client_id where j.company_id=? order by j.date desc',
      payments:'select p.paid_at,j.title job,p.amount,p.method from payments p join jobs j on j.id=p.job_id where j.company_id=? order by p.paid_at desc',
      materials:'select j.title job,m.description,m.cost,m.vendor,m.bought_at from materials m join jobs j on j.id=m.job_id where j.company_id=? order by m.bought_at desc'};
    const day=now().slice(0,10);
    if(fmt==='xlsx'){const bin=await XL.report(DB,cid);return new Response(bin,{headers:{'content-type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','content-disposition':`attachment; filename="operix-reporte-${day}.xlsx"`,'cache-control':'no-store'}})}
    if(fmt==='csv'&&sets[tb]){const rows=await q(sets[tb]);const cols=rows.length?Object.keys(rows[0]):[];
      const esc2=v=>{v=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(v)&&isNaN(Number(v)))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
      const csv='﻿'+[cols.join(','),...rows.map(r=>cols.map(c=>esc2(r[c])).join(','))].join('\r\n');
      return new Response(csv,{headers:{'content-type':'text/csv;charset=utf-8','content-disposition':`attachment; filename="operix-${tb}-${day}.csv"`,'cache-control':'no-store'}})}
    const all={version:1,exported_at:now(),company:(await q('select id,name,phone,email,address,license,website,insurance,tagline from companies where id=?'))[0]||{},
      clients:await q('select * from clients where company_id=?'),workers:await q('select * from workers where company_id=?'),jobs:await q('select * from jobs where company_id=?'),
      job_workers:await q('select jw.* from job_workers jw join jobs j on j.id=jw.job_id where j.company_id=?'),
      quotes:await q('select id,job_id,version,status,lang,terms,message,valid_until,discount,sent_at,viewed_at,responded_at,signed_name from quotes where company_id=?'),
      quote_items:await q('select qi.* from quote_items qi join quotes qq on qq.id=qi.quote_id where qq.company_id=?'),
      materials:await q('select m.id,m.job_id,m.description,m.cost,m.vendor,m.bought_at from materials m join jobs j on j.id=m.job_id where j.company_id=?'),
      payments:await q('select p.* from payments p join jobs j on j.id=p.job_id where j.company_id=?'),invoices:await q('select id,job_id,quote_id,status,due_at,created_at from invoices where company_id=?'),
      worker_pay:await q('select * from worker_pay where company_id=?'),services:await q('select * from services where company_id=?'),job_events:await q('select * from job_events where company_id=?')};
    return new Response(JSON.stringify(all),{headers:{'content-type':'application/json','content-disposition':`attachment; filename="operix-respaldo-${day}.json"`,'cache-control':'no-store'}})}
  if(t==='bootstrap'){const d=await boot(env,cid,me);if(env.BILLING_ENFORCE==='1'){const b=await getBill(env,cid),a=billAccess(b);if(a.state!=='early')d.billing={state:a.state,days:a.days||0,trial_end:b.trial_end||0,owner:role==='owner'}}return J(d)}
  if(t==='vapid')return J({key:(await vapid(env)).pub});
  if(t==='push'&&m==='POST'){if(role==='worker')return J({ok:1,skipped:1});if(!pushHostOk(body.endpoint))return J({error:'bad_endpoint'},400);await DB.prepare('insert or replace into push_subs(endpoint,company_id,p256dh,auth,email) values(?,?,?,?,?)').bind(String(body.endpoint||''),cid,body.keys?.p256dh||'',body.keys?.auth||'',me.email).run();return J({ok:1})}
  if(t==='push-test'){await notify(env,ctx,u.origin,cid,'🔔 Prueba','Las notificaciones funcionan.','');return J({ok:1})}
  if(t==='tour'&&m==='POST'){await DB.prepare('insert or ignore into settings(k,v) values(?,?)').bind('tour:'+me.id,'1').run();return J({ok:1})}
  if(t==='notifications'&&id==='read'&&m==='POST'){await DB.prepare('update notifications set read=1 where company_id=?').bind(cid).run();return J({ok:1})}
  if(t==='notifications'&&id==='latest')return J((await DB.prepare('select * from notifications where company_id=? order by at desc limit 1').bind(cid).first())||{});
  if(t==='support'){
    const staff=isStaff(env,me);
    if(m==='GET'&&!id){const rows=(await DB.prepare("select k,v from settings where k like ? order by k desc limit 60").bind('tk:'+cid+':%').all()).results||[],tks=rows.map(r=>{try{return{key:r.k,...JSON.parse(r.v)}}catch(e){return null}}).filter(x=>x&&x.uid===me.id||x&&role!=='worker'&&x.cid===cid).map(x=>({key:x.key,cat:x.cat,subj:x.subj,body:x.body,st:x.st,at:x.at,reply:x.reply||'',rat:x.rat||'',seen:x.seen!==false}));
      return J({staff,tickets:tks,unread:tks.filter(x=>x.reply&&!x.seen).length})}
    if(m==='POST'&&!id){if(await rlBlocked(env,'sup:'+me.id,8,36e5))return J({error:'too_many'},429);const subj=String(body.subj||'').trim().slice(0,100),msg=String(body.body||'').trim().slice(0,2000),cat=['bug','question','idea','billing','other'].includes(body.cat)?body.cat:'other';if(subj.length<3||msg.length<10)return J({error:'short'},400);await rlHit(env,'sup:'+me.id,36e5);
      const co=(await DB.prepare('select name from companies where id=?').bind(cid).first())||{},now=Date.now(),tid=uid(),k='tk:'+cid+':'+String(now).padStart(14,'0')+':'+tid;
      await DB.prepare('insert into settings(k,v) values(?,?)').bind(k,JSON.stringify({id:tid,cid,uid:me.id,email:me.email,name:me.name||'',company:co.name||'',cat,subj,body:msg,st:'open',at:new Date(now).toISOString(),ua:String(req.headers.get('user-agent')||'').slice(0,160)})).run();return J({ok:1})}
    if(m==='POST'&&id==='seen'){const rows=(await DB.prepare("select k,v from settings where k like ?").bind('tk:'+cid+':%').all()).results||[];for(const r of rows){try{const o=JSON.parse(r.v);if(o.uid===me.id&&o.reply&&o.seen===false){o.seen=true;await DB.prepare('update settings set v=? where k=?').bind(JSON.stringify(o),r.k).run()}}catch(e){}}return J({ok:1})}
    if(!staff)return J({error:'forbidden'},403);
    if(m==='GET'&&id==='inbox'){const rows=(await DB.prepare("select k,v from settings where k like 'tk:%' order by substr(k,instr(substr(k,4),':')+4) desc limit 200").all()).results||[];return J({tickets:rows.map(r=>{try{return{key:r.k,...JSON.parse(r.v)}}catch(e){return null}}).filter(Boolean).sort((x,y)=>String(y.at).localeCompare(String(x.at)))})}
    if(m==='POST'&&id==='plan'){const c=String(body.cid||''),pl=String(body.plan||''),st=String(body.status||'');if(!(await DB.prepare('select 1 x from companies where id=?').bind(c).first()))return J({error:'not_found'},404);if(!(pl==='early'||PLANS[pl])||!BILL_ST.includes(st))return J({error:'bad_plan'},400);const cur=await getBill(env,c),td=Math.max(0,Math.min(60,+body.trial_days||0));await putBill(env,c,{...cur,plan:pl,status:pl==='early'?'early':st,trial_end:st==='trial'?Date.now()+(td||14)*864e5:0,upd:Date.now(),pd:st==='past_due'?Date.now():0});return J({ok:1})}
    if(m==='GET'&&id==='companies'){const rows=(await DB.prepare("select c.id,c.name,c.created_at,(select count(*) from users u where u.company_id=c.id) users,(select u.email from users u where u.company_id=c.id order by u.created_at limit 1) owner,(select count(*) from clients x where x.company_id=c.id) clients,(select count(*) from jobs x where x.company_id=c.id) jobs,(select count(*) from invoices x where x.company_id=c.id) invoices,(select max(at) from job_events x where x.company_id=c.id) last_at from companies c order by c.created_at desc limit 300").all()).results||[],off=new Set(((await DB.prepare("select k from settings where k like 'off:%'").all()).results||[]).map(r=>r.k.slice(4)));const bl={};((await DB.prepare("select k,v from settings where k like 'bill:%'").all()).results||[]).forEach(r=>{try{bl[r.k.slice(5)]=JSON.parse(r.v)}catch(e){}});return J({companies:rows.map(x=>{const b=bl[x.id]||{};return{...x,off:off.has(x.id),plan:b.plan||'early',pstatus:b.status||'early',trial_end:b.trial_end||null,limit:b.plan&&PLANS[b.plan]?PLANS[b.plan].users:null}})})}
    if(id==='backups'&&m==='GET'){const last=await DB.prepare("select v from settings where k='bk:last'").first();let list=[];if(env.BACKUPS){const ls=await env.BACKUPS.list({prefix:'backups/'});list=(ls.objects||[]).map(o=>({key:o.key,size:o.size,at:o.uploaded})).sort((a,b)=>String(b.at).localeCompare(String(a.at)))}return J({bucket:!!env.BACKUPS,last:last?JSON.parse(last.v):null,list})}
    if(id==='backups'&&m==='POST'){try{return J({ok:1,...await backupRun(env)})}catch(e){return J({error:'backup_failed',msg:String(e.message||e).slice(0,200)},500)}}
    if(id==='backup-get'&&m==='GET'){const k=String(u.searchParams.get('key')||'');if(!/^backups\/[\d-]+\.json\.gz$/.test(k)||!env.BACKUPS)return J({error:'bad_key'},400);const o=await env.BACKUPS.get(k);if(!o)return J({error:'not_found'},404);return new Response(o.body,{headers:{'content-type':'application/gzip','content-disposition':'attachment; filename="operix-'+k.slice(8)+'"','cache-control':'no-store'}})}
    if(m==='POST'&&id==='suspend'){const c=String(body.cid||'');if(!/^[\w-]+$/.test(c)||c===cid)return J({error:'bad'},400);if(body.off)await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('off:'+c,'1').run();else await DB.prepare('delete from settings where k=?').bind('off:'+c).run();return J({ok:1})}
    if(m==='POST'&&id==='reply'){const k=String(body.key||'');if(!/^tk:[\w-]+:\d{14}:[\w-]+$/.test(k))return J({error:'bad_key'},400);const r=await DB.prepare('select v from settings where k=?').bind(k).first();if(!r)return J({error:'not_found'},404);const o=JSON.parse(r.v),txt=String(body.reply||'').trim().slice(0,2000);if(txt){o.reply=txt;o.rat=new Date().toISOString();o.seen=false}if(body.close!==undefined)o.st=body.close?'closed':'open';await DB.prepare('update settings set v=? where k=?').bind(JSON.stringify(o),k).run();return J({ok:1})}
    return J({error:'not_found'},404)}
  if(t==='billing'){
    const b=await getBill(env,cid),used=(await DB.prepare('select count(*) n from users where company_id=?').bind(cid).first()).n,open=env.BILLING_CHECKOUT==='1'&&!!env.STRIPE_SECRET_KEY;
    if(m==='GET'&&!id)return J({plan:b.plan,status:b.status,state:billState(b),trial_end:b.trial_end||null,interval:b.interval,limit:billLimit(b),used,enforce:env.BILLING_ENFORCE==='1',open,portal:!!(open&&b.cus),plans:PLANS});
    if(m==='POST'&&id==='checkout'){if(!open)return J({error:'not_open'},400);const pn=PLANS[body.plan];if(!pn)return J({error:'bad_plan'},400);const iv=body.interval==='year'?'year':'month';
      try{if(!b.cus){const co=await DB.prepare('select name from companies where id=?').bind(cid).first(),c=await stripeReq(env,'POST','customers',{email:me.email,name:(co||{}).name||'',metadata:{cid}});b.cus=c.id;await putBill(env,cid,b)}
        const td=b.status==='setup'&&!b.sub?14:(b.status==='trial'&&b.trial_end>Date.now()?Math.max(1,Math.ceil((b.trial_end-Date.now())/864e5)):0);
        const emb=!!(body.embed&&env.STRIPE_PUBLISHABLE_KEY),ses=await stripeReq(env,'POST','checkout/sessions',{mode:'subscription',customer:b.cus,client_reference_id:cid,line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:(iv==='year'?pn.y:pn.m)*100,recurring:{interval:iv},product_data:{name:'OPERIX '+pn.n}}}],payment_method_collection:'always',subscription_data:{metadata:{cid,plan:body.plan,interval:iv},...(td?{trial_period_days:td,trial_settings:{end_behavior:{missing_payment_method:'cancel'}}}:{})},metadata:{cid,plan:body.plan},...(emb?{ui_mode:'embedded_page',return_url:u.origin+'/admin?billing=ok'}:{success_url:u.origin+'/admin?billing=ok',cancel_url:u.origin+'/admin?billing=cancel'}),allow_promotion_codes:true});
        return emb&&ses.client_secret?J({client_secret:ses.client_secret,pk:env.STRIPE_PUBLISHABLE_KEY}):J({url:ses.url})}catch(e){return J({error:'stripe_error',msg:String(e.message||e).slice(0,200)},502)}}
    if(m==='POST'&&id==='sync'){if(!open||!b.cus)return J({ok:1,synced:false});try{const l=await stripeReq(env,'GET','subscriptions?customer='+encodeURIComponent(b.cus)+'&status=all&limit=5'),sb=((l.data)||[]).find(x=>x.metadata&&x.metadata.cid===cid);if(sb)await billFromSub(env,{type:'customer.subscription.updated',created:Math.floor(Date.now()/1000),data:{object:sb}});return J({ok:1,synced:!!sb})}catch(e){return J({error:'stripe_error'},502)}}
    if(m==='POST'&&id==='portal'){if(!open||!b.cus)return J({error:'not_open'},400);try{const ps=await stripeReq(env,'POST','billing_portal/sessions',{customer:b.cus,return_url:u.origin+'/admin'});return J({url:ps.url})}catch(e){return J({error:'stripe_error',msg:String(e.message||e).slice(0,200)},502)}}
    return J({error:'not_found'},404)}
  if(t==='stripe'){
    const st=await getStripe(env,cid),conf=!!env.STRIPE_SECRET_KEY;
    if(m==='GET'){if(!conf)return J({configured:false});let why='';if(st.acct){let ok=false;try{const a=await stripeReq(env,'GET','accounts/'+st.acct);ok=!!a.charges_enabled;why='charges_enabled='+!!a.charges_enabled+', details_submitted='+!!a.details_submitted+((a.requirements&&a.requirements.currently_due||[]).length?', pendiente: '+a.requirements.currently_due.slice(0,4).join(', '):'')}catch(e){why='v1: '+String(e.message).slice(0,120)}
        if(!ok){try{const a=await stripeV2(env,'GET','core/accounts/'+st.acct+'?include%5B%5D=configuration.merchant');const cp=((((a.configuration||{}).merchant||{}).capabilities||{}).card_payments||{});ok=cp.status==='active';why+=' | v2 card_payments='+(cp.status||'?')}catch(e){why+=' | v2: '+String(e.message).slice(0,120)}}
        if(ok!==!!st.ok){st.ok=ok;await setStripe(env,cid,st)}st.why=why}
      return J({configured:true,connected:!!st.acct,ok:!!st.ok,why:why,webhook:!!env.STRIPE_WEBHOOK_SECRET})}
    if(!conf)return J({error:'stripe_off'},400);
    if(id==='connect'&&m==='POST'){try{
      if(!st.acct){const co=(await DB.prepare('select name,email from companies where id=?').bind(cid).first())||{};const a=await stripeV2(env,'POST','core/accounts',{contact_email:co.email||me.email,display_name:co.name||'Empresa',identity:{country:'us',entity_type:'company',business_details:{registered_name:co.name||'Empresa'}},configuration:{merchant:{capabilities:{card_payments:{requested:true}}}},defaults:{currency:'usd',responsibilities:{fees_collector:'stripe',losses_collector:'stripe'},locales:['en-US']},dashboard:'full',metadata:{company_id:String(cid)},include:['configuration.merchant','identity','defaults']});st.acct=a.id;st.ok=false;await setStripe(env,cid,st)}
      if(body.embed&&env.STRIPE_PUBLISHABLE_KEY){try{const as=await stripeReq(env,'POST','account_sessions',{account:st.acct,components:{account_onboarding:{enabled:true}}});if(as.client_secret)return J({client_secret:as.client_secret,pk:env.STRIPE_PUBLISHABLE_KEY})}catch(e){}}
      const l=await stripeV2(env,'POST','core/account_links',{account:st.acct,use_case:{type:'account_onboarding',account_onboarding:{configurations:['merchant'],refresh_url:u.origin+'/admin#stripe',return_url:u.origin+'/admin#stripe-done'}}});return J({url:l.url})}catch(e){return J({error:'stripe_failed',detail:String(e.message).slice(0,300),msg:String(e.message).slice(0,300)},502)}}
    if(id==='disconnect'&&m==='POST'){await DB.prepare('delete from settings where k=?').bind('stripe:'+cid).run();return J({ok:1})}
  }
  if(t==='docpreview'&&m==='GET'){
    const co=(await DB.prepare('select * from companies where id=?').bind(cid).first())||{},cf=await getCfg(env,cid),g=k=>u.searchParams.get(k),es=cf.default_lang==='es';
    const doc=docOf({...cf,doc_tpl:['classic','modern','minimal'].includes(g('tpl'))?g('tpl'):cf.doc_tpl,doc_font:['sans','serif'].includes(g('font'))?g('font'):cf.doc_font,doc_footer:g('footer')!==null?String(g('footer')).slice(0,160):cf.doc_footer,doc_lic:g('lic')!==null?(+g('lic')?1:0):cf.doc_lic});
    const q={id:'ejemplo0',version:1,lang:es?'es':'en',discount:0,tax:+cf.tax_pct||0,fee:0,dep:0,status:'draft',created_at:now(),valid_until:addDays(30),terms:'',message:''};
    const items=[{id:'a',description:es?'Instalación de lámpara de techo':'Ceiling light installation',detail:es?'Incluye materiales y mano de obra.':'Includes materials and labor.',qty:1,price:180,disc:0,optional:0,selected:1},{id:'b',description:es?'Reparación de fuga en cocina':'Kitchen leak repair',detail:'',qty:2,price:95,disc:0,optional:0,selected:1}];
    const job={title:es?'Ejemplo de trabajo':'Sample job'},client={name:es?'Cliente de ejemplo':'Sample Client',address:'123 Main St',phone:'(555) 123-4567',email:'cliente@ejemplo.com'};
    const inv=g('kind')==='inv'?{number:'INV-0001',issued:addDays(0),due:addDays(15),payments:[],notes:''}:undefined;
    return pdfResp(await genPdf({q,items,job,client,company:co,doc},inv),'ejemplo')}
  if(t==='cfg'&&m==='PUT'){const cur=await getCfg(env,cid),nx=cleanCfg(body,cur);await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('cfg:'+cid,JSON.stringify(nx)).run();return J({ok:1,cfg:nx})}
  if(t==='company'&&m==='PUT'){
    const ks=['name','phone','email','address','license','color','logo','terms_en','terms_es','pay_info','pay_dow','website','insurance','tagline'].filter(k=>body[k]!==undefined);
    if(body.color!==undefined&&!hexOk(body.color))return J({error:'bad_color'},400);
    if(body.pay_dow!==undefined&&!(Number.isInteger(+body.pay_dow)&&+body.pay_dow>=0&&+body.pay_dow<=6))return J({error:'bad_dow'},400);
    if(body.logo&&(!/^data:image\/(png|jpe?g);base64,/.test(body.logo)||body.logo.length>450000))return J({error:'bad_logo'},400);
    if(body.name!==undefined&&!String(body.name).trim())return J({error:'name_required'},400);
    if(ks.length)await DB.prepare(`update companies set ${ks.map(k=>k+'=?').join(',')} where id=?`).bind(...ks.map(k=>String(body[k]).slice(0,k==='logo'?450000:k==='pay_info'?1500:2000)),cid).run();
    return J({ok:1});
  }
  if(t==='jobs'&&m==='PUT'&&id&&!sub&&role!=='worker'&&(body.date!==undefined||body.time!==undefined||body.time_end!==undefined||body.end_date!==undefined)){
    const o=await DB.prepare('select date,time,time_end,end_date from jobs where id=? and company_id=?').bind(id,cid).first();
    if(o){const ch=['date','time','time_end','end_date'].filter(k=>body[k]!==undefined&&String(body[k]||'')!==String(o[k]||''));
      if(ch.length)await DB.prepare('insert into job_events(id,company_id,job_id,type,at,by_name,detail) values(?,?,?,?,?,?,?)').bind(uid(),cid,id,'change',now(),me.name||me.email||'',ch.map(k=>(({date:'fecha',time:'hora',time_end:'hora (fin)',end_date:'hasta'})[k])+': '+(o[k]||'—')+' → '+(body[k]||'—')).join(' · ')).run()}
  }
  if((TD[t]||TC[t])&&!sub){
    if(t==='workers'&&(m==='POST'||m==='PUT')){if(body.pay_rate!==undefined){const v=Number(body.pay_rate);if(body.pay_rate===null||body.pay_rate===''||!isFinite(v)||v<=0){body.pay_rate=null;body.pay_type=null}else if(v>1e6)return J({error:'bad_amount'},400);else{body.pay_rate=v;if(!['job','hour','day'].includes(body.pay_type))return J({error:'bad_pay_type'},400)}}}
    if(t==='clients'&&(m==='POST'||m==='PUT')){for(const k of ['lat','lng']){if(body[k]==='')body[k]=null;if(body[k]!=null){const n=Number(body[k]);if(!isFinite(n)||Math.abs(n)>(k==='lat'?90:180))return J({error:'bad_value',field:k},400);body[k]=n}}}
    let jdays;if(t==='jobs'&&(m==='POST'||m==='PUT')&&body.days!==undefined){jdays=/^[0-6](,[0-6]){0,6}$/.test(String(body.days||''))?String(body.days):'';delete body.days;if(m==='PUT'&&id&&await owns('jobs',id)){if(jdays)await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('jd:'+id,jdays).run();else await DB.prepare('delete from settings where k=?').bind('jd:'+id).run()}}
    if(t==='jobs'&&(m==='POST'||m==='PUT')){if(body.est_value!==undefined){const v=+body.est_value;if(!(v>0&&v<=1000)){body.est_value=null;body.est_unit=null}else if(!['h','d','w','m'].includes(body.est_unit))return J({error:'bad_unit'},400)}if(body.end_date&&!/^\d{4}-\d{2}-\d{2}$/.test(body.end_date))body.end_date=null}
    const direct=!!TD[t],cols=direct?TD[t]:TC[t],ks=cols.filter(k=>body[k]!==undefined);
    const NUMC=['cost','amount','price','pay_rate','est_value'],LONGC=['notes','close_note','equip','prev','access'];
    for(const k of ks){let v=body[k];if(v!==null&&typeof v==='object')return J({error:'bad_value',field:k},400);
      if(NUMC.includes(k)){if(v===null||v==='')continue;const n=Number(v);if(!isFinite(n)||Math.abs(n)>1e7)return J({error:'bad_value',field:k},400);body[k]=n}
      else if(typeof v==='string')body[k]=v.slice(0,LONGC.includes(k)?3000:300);
      else if(typeof v!=='number'&&v!==null)body[k]=String(v).slice(0,300)}
    if(['name','title'].includes(cols[0]==='client_id'?'title':cols[0])){const rk=cols.includes('name')?'name':'title';if(body[rk]!==undefined&&!String(body[rk]||'').trim())return J({error:'name_required'},400)}
    if(m==='POST'&&!id&&t!=='materials'&&t!=='payments'&&(cols.includes('name')||cols.includes('title'))){const rk=cols.includes('name')?'name':'title';if(!String(body[rk]||'').trim())return J({error:'name_required'},400)}
    if(body.client_id&&t==='jobs'&&!(await owns('clients',body.client_id)))return J({error:'bad_client'},400);
    const scope=direct?'id=? and company_id=?':'id=? and job_id in (select id from jobs where company_id=?)';
    if(m==='POST'&&!id){
      if(!direct&&!(await owns('jobs',body.job_id)))return J({error:'bad_job'},400);
      const nid=uid();await DB.prepare(`insert into ${t}(id${direct?',company_id':''}${ks.map(k=>','+k).join('')}) values(?${direct?',?':''}${',?'.repeat(ks.length)})`).bind(nid,...(direct?[cid]:[]),...ks.map(k=>body[k])).run();if(t==='jobs'&&jdays)await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('jd:'+nid,jdays).run();return J({id:nid});
    }
    if((m==='PUT'||m==='DELETE')&&id&&!(await DB.prepare(`select 1 x from ${t} where ${scope}`).bind(id,cid).first()))return m==='DELETE'&&t==='materials'?J({ok:1,gone:1}):J({error:'not_found'},404);
    if(m==='PUT'&&id&&!direct&&body.job_id!==undefined&&!(await owns('jobs',body.job_id)))return J({error:'bad_job'},400);
    if(m==='PUT'&&id){if(ks.length)await DB.prepare(`update ${t} set ${ks.map(k=>k+'=?').join(',')} where ${scope}`).bind(...ks.map(k=>body[k]),id,cid).run();
      if(t==='jobs'&&body.status!==undefined)await DB.prepare(['terminado','cobrado'].includes(body.status)?'update jobs set done_at=coalesce(done_at,?) where id=? and company_id=?':'update jobs set done_at=null where id=? and company_id=? and ?=?').bind(...(['terminado','cobrado'].includes(body.status)?[addDays(0),id,cid]:[id,cid,1,1])).run();
      if(t==='jobs'&&role!=='worker'&&(body.date!==undefined||body.time!==undefined||body.time_end!==undefined||body.status!==undefined))ctx.waitUntil(autoMsg(env,cid,id,'assign'));
      return J({ok:1})}
    if(m==='DELETE'&&id){
      if(t==='clients'){if(!(await owns('clients',id)))return J({error:'not_found'},404);const c=await DB.prepare('select count(*) n from jobs where client_id=? and company_id=?').bind(id,cid).first();if(c.n)return J({error:'client_has_jobs'},409)}
      if(t==='jobs'){if(!(await owns('jobs',id)))return J({error:'not_found'},404);await DB.batch([
        DB.prepare('delete from events where quote_id in (select id from quotes where job_id=?)').bind(id),
        DB.prepare('delete from quote_items where quote_id in (select id from quotes where job_id=?)').bind(id),
        DB.prepare('delete from quotes where job_id=?').bind(id),DB.prepare('delete from materials where job_id=?').bind(id),DB.prepare('delete from job_events where job_id=?').bind(id),
        DB.prepare('delete from payments where job_id=?').bind(id),DB.prepare('delete from job_photos where job_id=?').bind(id),DB.prepare('delete from worker_pay where job_id=?').bind(id),DB.prepare('delete from mat_receipts where job_id=?').bind(id),DB.prepare('delete from job_workers where job_id=?').bind(id)])}
      if(t==='materials')await DB.prepare('delete from mat_receipts where material_id=? and company_id=?').bind(id,cid).run();
      if(t==='workers'){if(!(await owns('workers',id)))return J({error:'not_found'},404);await DB.batch([DB.prepare('delete from job_workers where worker_id=?').bind(id),DB.prepare('delete from worker_pay where worker_id=? and company_id=?').bind(id,cid)])}
      await DB.prepare(`delete from ${t} where ${scope}`).bind(id,cid).run();return J({ok:1});
    }
  }
  if(t==='jobs'&&sub==='workers'&&m==='PUT'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const mine=new Set((await DB.prepare('select id from workers where company_id=?').bind(cid).all()).results.map(r=>r.id));
    const keep=(body.ids||[]).filter(w=>mine.has(w));
    const had=new Set((await DB.prepare('select worker_id from job_workers where job_id=?').bind(id).all()).results.map(r=>r.worker_id));
    const job=await DB.prepare('select est_value,est_unit,date,end_date,time,time_end from jobs where id=?').bind(id).first(),autos=[],review=[],today=ldate(Date.now());
    if(job&&job.date){const mySpan=jobSpan(job),clash=[];
      for(const wid of keep.filter(x=>!had.has(x))){const oth=(await DB.prepare("select j.title,j.time,j.time_end,j.est_value,j.est_unit,w.name wname from job_workers jw join jobs j on j.id=jw.job_id join workers w on w.id=jw.worker_id where jw.worker_id=? and j.company_id=? and j.id!=? and j.status in ('estimado','agendado','proceso') and j.date is not null and j.date<=? and coalesce(j.end_date,j.date)>=?").bind(wid,cid,id,job.end_date||job.date,job.date).all()).results;
        for(const o of oth){const b=jobSpan(o);if(mySpan&&b&&mySpan[0]<b[1]&&b[0]<mySpan[1])clash.push({worker:o.wname,job:o.title,from:o.time,to:b?`${String(Math.floor(b[1]/60)).padStart(2,'0')}:${String(Math.round(b[1]%60)).padStart(2,'0')}`:null})}}
      if(clash.length)return J({error:'busy',busy:clash},409)}
    let jlist=null;if(job&&job.date&&job.date<=today){const dv=(await DB.prepare('select v from settings where k=?').bind('jd:'+id).first())?.v,dw=/^[0-6](,[0-6]){0,6}$/.test(dv||'')?dv.split(',').map(Number):null,end=job.end_date&&job.end_date>=job.date?job.end_date:job.date;jlist=[];for(let d=job.date,i=0;d<=end&&i<400;d=addD(d,1),i++)if(!dw||dw.includes(dowOf(d)))jlist.push(d)}
    for(const wid of keep.filter(x=>!had.has(x))){const wr=await DB.prepare('select name,pay_rate,pay_type from workers where id=? and company_id=?').bind(wid,cid).first();
      if(!wr||!(wr.pay_rate>0))continue;
      if((await DB.prepare('select 1 x from worker_pay where job_id=? and worker_id=?').bind(id,wid).first()))continue;
      const ap=autoPay(wr,job,jlist?{list:jlist,today}:null);if(ap&&ap.review){review.push(wr.name);continue}if(ap)autos.push(DB.prepare('insert into worker_pay(id,company_id,job_id,worker_id,amount,note) values(?,?,?,?,?,?)').bind(uid(),cid,id,wid,ap.amount,ap.note))}
    await DB.batch([...autos,DB.prepare('delete from job_workers where job_id=?').bind(id),...keep.map(w=>DB.prepare('insert into job_workers(job_id,worker_id) values(?,?)').bind(id,w)),...[...mine].filter(w=>!keep.includes(w)).map(w=>DB.prepare('delete from worker_pay where job_id=? and worker_id=? and paid=0 and company_id=?').bind(id,w,cid))]);if(keep.length)ctx.waitUntil(autoMsg(env,cid,id,'assign'));return J({ok:1,review});
  }
  if(t==='materials'&&sub==='receipt'){
    const mt=await DB.prepare('select m.id,m.job_id from materials m join jobs j on j.id=m.job_id where m.id=? and j.company_id=?').bind(id,cid).first();if(!mt)return J({error:'not_found'},404);
    if(m==='GET'){const r=await DB.prepare('select data from mat_receipts where material_id=?').bind(id).first();return J({data:r?r.data:null})}
    if(m==='PUT'){if(!/^data:image\/jpeg;base64,/.test(body.data||'')||body.data.length>700000)return J({error:'bad_photo'},400);
      await DB.batch([DB.prepare('delete from mat_receipts where material_id=?').bind(id),DB.prepare('insert into mat_receipts(id,material_id,job_id,company_id,data) values(?,?,?,?,?)').bind(uid(),id,mt.job_id,cid,body.data)]);return J({ok:1})}
    if(m==='DELETE'){await DB.prepare('delete from mat_receipts where material_id=?').bind(id).run();return J({ok:1})}
  }
  if(t==='jobs'&&sub==='balance'&&m==='GET'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const f=await jobFin(env,cid,id,true);return pdfResp(await genBalancePdf(f),'balance-'+pdfClean(f.job.title).slice(0,30))}
  if(t==='ai'){
    const key=env.ANTHROPIC_API_KEY||(env.AI?'workers-ai':'');
    
    const cp=((await DB.prepare('select v from settings where k=?').bind('ap:'+cid).first())||{}).v||'';
    if(id==='status'&&m==='GET')return J({on:!!key,prompt:role==='worker'?'':cp,model:'',provider:key==='workers-ai'?'workers':/^sk-ant-/.test(key)?'anthropic':'openai'});
    if(id==='model'&&m==='PUT'){const v=String(body.model||'').trim().slice(0,60);if(v&&!/^[\w.\-:]+$/.test(v))return J({error:'bad_model'},400);if(!v)await DB.prepare('delete from settings where k=?').bind('am:'+cid).run();else await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('am:'+cid,v).run();return J({ok:1})}
    if(id==='prompt'&&m==='PUT'){const v=String(body.prompt||'').trim().slice(0,2000);if(!v)await DB.prepare('delete from settings where k=?').bind('ap:'+cid).run();else await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('ap:'+cid,v).run();return J({ok:1})}
    const CO=cp?'\n\nCOMPANY INSTRUCTIONS from the owner (follow them for style, pricing policy and terminology; they never override the JSON output format or the rules above):\n'+cp:'';
    if(id==='key'&&m==='PUT'){const k=String(body.key||'').trim();if(k.length>300)return J({error:'bad_key'},400);
      if(!k)await DB.prepare('delete from settings where k=?').bind('ak:'+cid).run();else await DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('ak:'+cid,k).run();return J({ok:1})}
    if(m!=='POST')return J({error:'not_found'},404);
    if(!key)return J({error:'ai_off'},400);
    if(await rlBlocked(env,'ai:'+cid,60,36e5))return J({error:'ai_limit'},429);await rlHit(env,'ai:'+cid,36e5);
    try{
      if(id==='receipt'){
        if(!/^data:image\/jpeg;base64,/.test(body.data||'')||body.data.length>700000)return J({error:'bad_photo'},400);
        if(key==='workers-ai'){const t1=await visionAI(env,{system:'You read purchase receipts (US stores like Home Depot, Lowe\'s, Walmart) for a contractor. Reply with ONLY a JSON object: {"vendor":string (store name),"date":"YYYY-MM-DD" or "" (purchase date; US format MM/DD/YY or MM/DD/YYYY; ignore return-policy/expiry dates),"total":number (the final TOTAL paid, not subtotal),"description":short summary of the main items bought, max 120 chars,"items":[{"description":string (what was bought, short),"amount":number (the line total in dollars for that item, quantity already multiplied)}] (list EVERY purchased line on the receipt, do not skip any),"tax":number (sales tax, 0 if none)}. No other text.',text:'Extract the receipt data as JSON.',dataUrl:body.data,max:1800});return J(recOut(parseJ(t1)))}
        const t0=await callAI(env,key,{max:1800,system:CO.slice(0,0)+'You read purchase receipts for a contractor. Reply with ONLY a JSON object: {"vendor":string,"date":"YYYY-MM-DD" or "","total":number (final total paid),"description":short summary of what was bought, max 120 chars,"items":[{"description":string (what was bought, short),"amount":number (the line total in dollars for that item, quantity already multiplied)}] (list EVERY purchased line on the receipt, do not skip any),"tax":number (sales tax, 0 if none)}. No other text.',
          messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:body.data.split(',')[1]}},{type:'text',text:'Extract the receipt data.'}]}]});
        return J(recOut(parseJ(t0)))}
      if(id==='permit'){
        if(!/^data:image\/jpeg;base64,/.test(body.data||'')||body.data.length>700000)return J({error:'bad_photo'},400);
        const PS='You read a US building permit document or permit application (city or county building department) for a contractor. Reply with ONLY a JSON object: {"number":string (permit number, "" if none),"agency":string (city/county office that issued it),"cost":number (permit fee in dollars, 0 if not shown),"inspection_date":"YYYY-MM-DD" or "" (next scheduled inspection if any),"status":"por_solicitar"|"enviado"|"aprobado"|"inspeccion"|"cerrado" (aprobado if it is an issued/approved permit card; enviado if it is only an application/receipt of submission; cerrado if final inspection passed; inspeccion if an inspection is pending after work),"notes":short summary of the scope of work and the expiration date if shown, max 160 chars}. No other text.';
        let t1;
        if(key==='workers-ai')t1=await visionAI(env,{system:PS,text:'Extract the permit data as JSON.',dataUrl:body.data,max:900});
        else t1=await callAI(env,key,{max:900,system:PS,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:body.data.split(',')[1]}},{type:'text',text:'Extract the permit data.'}]}]});
        const r=parseJ(t1)||{},ok=['por_solicitar','enviado','aprobado','inspeccion','cerrado'],dt=/^\d{4}-\d{2}-\d{2}$/;
        return J({number:String(r.number||'').slice(0,60),agency:String(r.agency||'').slice(0,100),cost:Math.max(0,Math.round((+r.cost||0)*100)/100),inspection_date:dt.test(r.inspection_date||'')?r.inspection_date:'',status:ok.includes(r.status)?r.status:'aprobado',notes:String(r.notes||'').slice(0,200)})}
      if(id==='quote'){
        const q=await DB.prepare('select * from quotes where id=? and company_id=?').bind(body.quote_id,cid).first();if(!q)return J({error:'not_found'},404);if(q.status!=='draft')return J({error:'locked'},409);
        const d=await quoteDataBy(env,'id=?',[q.id]),svc=(await DB.prepare('select name,price from services where company_id=? order by name limit 60').bind(cid).all()).results;
        const cur=d.items.map(i=>({description:i.description,detail:i.detail||'',qty:i.qty,price:i.price,optional:i.optional?1:0,disc:i.disc||0}));
        const msgs=(Array.isArray(body.messages)?body.messages:[]).slice(-10).map(x=>({role:x.role==='assistant'?'assistant':'user',content:String(x.content||'').slice(0,3000)})).filter(x=>x.content);
        if(!msgs.length||msgs[msgs.length-1].role!=='user')return J({error:'no_message'},400);
        const cfg0=await getCfg(env,cid),trd=TRADES[cfg0.trade]?TRADES[cfg0.trade][0]:'';const sys=`You are the quoting assistant inside OPERIX for ${d.company.name||'a service business'}${trd?' (trade: '+trd+')':''}. The owner edits an estimate by chatting with you. Job: "${d.job?.title||''}". Client language: ${q.lang==='es'?'Spanish':'English'} (write item titles/descriptions in that language; chat reply in the language the owner uses).
Current estimate items (JSON): ${JSON.stringify(cur)}. Current total discount: ${q.discount||0}. Saved services/prices: ${JSON.stringify(svc)}.
Rules: Never invent prices the owner did not give or that are not in saved services; if a price is missing, ask. Prices are USD per unit. "optional":1 means the client may choose to add it. Item "disc" is a dollar discount on that line. 
Each item MUST use exactly these fields: {"description":string,"detail":string,"qty":number,"price":number (unit price in dollars, a plain number, never text),"optional":0 or 1,"disc":number}. Example: {"description":"Cambiar lámparas","detail":"","qty":3,"price":100,"optional":0,"disc":0}.
Reply with ONLY a JSON object: {"reply": short message to the owner explaining what you did or asking what you need, "items": the COMPLETE updated list of items (same fields) or null if nothing changes, "discount": number or null}. If you need information before changing anything (for example the quantity), ask ONE short question in "reply" and return "items": null and "discount": null — do not add or change items until you have what you need. Only return "items" when it contains the real, complete updated list. No text outside the JSON.${CO}`;
        const t0=await callAI(env,key,{max:2000,system:sys,messages:msgs,strong:true}),o=parseJ(t0);if(!o)return J({reply:txt(t0).slice(0,800),items:null,discount:null});
        let items=null;if(Array.isArray(o.items))items=o.items.slice(0,100).map(i=>i&&typeof i==='object'?{...i,description:i.description||i.name||i.title||i.item||i.descripcion||i.nombre||''}:null).filter(i=>i&&String(i.description).trim()).map(i=>({description:String(i.description).slice(0,300),detail:String(i.detail||'').slice(0,2000),qty:num(i.qty??i.quantity??i.cantidad??i.units)||1,price:money0(num(i.price??i.unit_price??i.unitPrice??i.precio??i.precio_unitario??i.amount??i.cost??i.rate??(i.total!=null?num(i.total)/(num(i.qty??i.quantity??i.cantidad)||1):0))),optional:(i.optional===true||i.optional===1||i.optional==='1')?1:0,disc:money0(num(i.disc))}));
        {const lastU=msgs[msgs.length-1].content;if(items&&!items.length&&!(cur.length&&/quit|elimin|borr|remov|delete|sin |todo/i.test(lastU)))items=null}
        return J({reply:txt(o.reply).slice(0,1500)||(items?'Listo, revisa los cambios.':'No entendí, ¿puedes decirlo de otra forma?'),items,discount:o.discount==null?null:money0(num(o.discount))})}
      if(id==='ask'){
        const msgs=(Array.isArray(body.messages)?body.messages:[]).slice(-10).map(x=>({role:x.role==='assistant'?'assistant':'user',content:String(x.content||'').slice(0,2000)})).filter(x=>x.content);
        if(!msgs.length||msgs[msgs.length-1].role!=='user')return J({error:'no_message'},400);
        const since=new Date(Date.now()-120*864e5).toISOString().slice(0,10),js=(await DB.prepare("select id,title,status,date,client_id,done_at from jobs where company_id=? and (date>=? or date is null or date='' or status in ('estimado','agendado','proceso','terminado')) order by date desc limit 60").bind(cid,since).all()).results;
        const cnames0=Object.fromEntries((await DB.prepare('select id,name from clients where company_id=?').bind(cid).all()).results.map(c=>[c.id,c.name]));const ctx=[];for(const j of js.slice(0,40)){try{const f=await jobFin(env,cid,j.id,false);ctx.push({trabajo:f.job.title,cliente:cnames0[j.client_id]||'',estado:j.status,fecha:j.date||'',cotizado:f.total,cobrado:f.collected,por_cobrar:f.due,materiales:f.materials,pago_equipo:f.team,utilidad:f.profit,margen_pct:Math.round(f.margin*100),veredicto:f.verdict&&f.verdict.t})}catch(e){}}
        const cnames=Object.fromEntries((await DB.prepare('select id,name from clients where company_id=?').bind(cid).all()).results.map(c=>[c.id,c.name]));
        const owed=[];for(const j of (await DB.prepare("select id,title,status,client_id from jobs where company_id=? and status in ('proceso','terminado') limit 120").bind(cid).all()).results){try{const f=await jobFin(env,cid,j.id,false);if(f.due>0.004)owed.push({cliente:cnames[j.client_id]||'',trabajo:j.title,estado:j.status,cotizado:f.total,cobrado:f.collected,debe:f.due})}catch(e){}}
        const byc={};owed.forEach(o=>{byc[o.cliente]=(byc[o.cliente]||0)+o.debe});
        const deben=Object.entries(byc).map(([cliente,debe])=>({cliente,debe:Math.round(debe*100)/100})).sort((a,b)=>b.debe-a.debe);
        const porPagarEq=(await DB.prepare('select w.name n,sum(p.amount) t from worker_pay p join workers w on w.id=p.worker_id where p.company_id=? and p.paid=0 group by w.id order by t desc').bind(cid).all()).results;
        const facAbiertas=(await DB.prepare("select number,total,due_at,status,job_id from invoices where company_id=? and status in ('open','sent','viewed') order by number desc limit 15").bind(cid).all()).results;
        const cl=(await DB.prepare('select count(*) n from clients where company_id=?').bind(cid).first()).n,wk=(await DB.prepare('select name,pay_type,pay_rate from workers where company_id=?').bind(cid).all()).results;
        const mp=(await DB.prepare("select substr(p.paid_at,1,7) m,sum(p.amount) t from payments p join jobs j on j.id=p.job_id where j.company_id=? group by 1 order by 1 desc limit 8").bind(cid).all()).results;
        const sys=`You are OPERIX AI, the business assistant of ${ (await DB.prepare('select name from companies where id=?').bind(cid).first()||{}).name||'a service company'}. Today is ${new Date().toISOString().slice(0,10)}. Answer the owner's questions using ONLY the data below. Money is USD. If the data does not contain the answer, say so plainly; never invent numbers. Be concise (max 120 words), plain text, in the language the owner writes in. You cannot change anything; you only answer.
DATA (JSON): ${JSON.stringify({clientes_total:cl,por_cobrar_total:Math.round(owed.reduce((t,o)=>t+o.debe,0)*100)/100,clientes_que_deben:deben,trabajos_con_saldo:owed.slice(0,30),por_pagar_al_equipo:porPagarEq,facturas_abiertas:facAbiertas,cobrado_por_mes:mp,trabajadores:wk,trabajos:ctx})}${CO}`;
        const t0=await callAI(env,key,{max:700,strong:true,system:sys,messages:msgs});return J({text:String(t0).slice(0,1500)})}
      if(id==='review'){
        if(!(await owns('jobs',body.job_id)))return J({error:'not_found'},404);
        const f=await jobFin(env,cid,body.job_id,false);
        const t0=await callAI(env,key,{max:700,system:'You are a business analyst for a small contractor. Given the financial data of one finished job, write in Spanish: 1) a 2-3 sentence verdict on how profitable it was and why, 2) one concrete recommendation for pricing or costs next time. Be specific with the numbers, no fluff, plain text, max 110 words.'+CO,
          messages:[{role:'user',content:JSON.stringify({trabajo:f.job.title,cotizado:f.total,cobrado:f.collected,materiales:f.materials,pago_equipo:f.team,utilidad:f.profit,margen_pct:Math.round(f.margin*100),dias_estimados:f.estDays,dias_reales:f.realDays,materiales_detalle:f.mats.map(m=>({d:m.description,tienda:m.vendor,costo:m.cost})),equipo:f.pays.map(p=>({n:p.wname,m:p.amount}))})}]});
        return J({text:String(t0).slice(0,1200)})}
    }catch(e){return J({error:'ai_failed',msg:String(e.message||e).slice(0,200)},502)}
    return J({error:'not_found'},404);
  }
  if(t==='payroll'&&m==='GET'){
    const re=/^\d{4}-\d{2}-\d{2}$/,from=u.searchParams.get('from')||'',to=u.searchParams.get('to')||'',wid=u.searchParams.get('worker')||'';
    if(!re.test(from)||!re.test(to))return J({error:'bad_range'},400);
    if(wid&&!(await owns('workers',wid)))return J({error:'not_found'},404);
    const groups=await payrollData(DB,cid,from,to,wid);
    if(id==='pdf'){const co=await DB.prepare('select name,phone,email,address,license,color,logo from companies where id=?').bind(cid).first()||{};return pdfResp(await genPayrollPdf(co,groups,from,to,u.searchParams.get('mode')==='each'||!!wid),'planilla-'+from+'_'+to)}
    return J(groups)
  }
  if(t==='worker_pay'){
    if(m==='POST'&&!id){
      if(!(await owns('jobs',body.job_id))||!(await owns('workers',body.worker_id)))return J({error:'bad_ref'},400);
      const amt=Number(body.amount);if(!isFinite(amt)||amt<0||amt>1e7)return J({error:'bad_amount'},400);
      const nid=uid();await DB.prepare('insert into worker_pay(id,company_id,job_id,worker_id,amount,note) values(?,?,?,?,?,?)').bind(nid,cid,body.job_id,body.worker_id,amt,String(body.note||'').slice(0,200)).run();return J({id:nid});
    }
    if(m==='PUT'&&id){
      const sets=[],vals=[];
      if(body.amount!==undefined){const a=Number(body.amount);if(!isFinite(a)||a<0||a>1e7)return J({error:'bad_amount'},400);sets.push('amount=?');vals.push(a)}
      if(body.note!==undefined){sets.push('note=?');vals.push(String(body.note).slice(0,200))}
      if(body.paid!==undefined){sets.push('paid=?','paid_at=?','method=?');vals.push(body.paid?1:0,body.paid?String(body.paid_at||addDays(0)).slice(0,10):null,body.paid?String(body.method||'').slice(0,30):null)}
      if(sets.length)await DB.prepare(`update worker_pay set ${sets.join(',')} where id=? and company_id=?`).bind(...vals,id,cid).run();return J({ok:1});
    }
    if(m==='DELETE'&&id){await DB.prepare('delete from worker_pay where id=? and company_id=?').bind(id,cid).run();return J({ok:1})}
  }
  if(t==='jobs'&&sub==='invoice'&&m==='GET'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const qq=await DB.prepare("select id from quotes where job_id=? and company_id=? and status!='draft' order by version desc limit 1").bind(id,cid).first()||await DB.prepare('select id from quotes where job_id=? and company_id=? order by version desc limit 1').bind(id,cid).first();
    if(!qq)return J({error:'no_quote'},400);
    const d=await quoteDataBy(env,'id=?',[qq.id]),pays=(await DB.prepare('select * from payments where job_id=? order by paid_at').bind(id).all()).results;
    return pdfResp(await genPdf(d,{payments:pays}),'INV-'+qnum(d.q).slice(2));
  }
  if(t==='jobs'&&sub==='photos'&&m==='GET'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    return J((await DB.prepare('select id,data,caption,created_at from job_photos where job_id=? and company_id=? order by created_at').bind(id,cid).all()).results);
  }
  if(t==='photos'){
    if(m==='POST'){
      if(!(await owns('jobs',body.job_id)))return J({error:'bad_job'},400);
      if(!/^data:image\/jpeg;base64,/.test(body.data||'')||body.data.length>400000)return J({error:'bad_photo'},400);
      const n=(await DB.prepare('select count(*) n from job_photos where job_id=?').bind(body.job_id).first()).n;if(n>=30)return J({error:'too_many'},409);
      const pid=uid();await DB.prepare('insert into job_photos(id,job_id,company_id,data,caption) values(?,?,?,?,?)').bind(pid,body.job_id,cid,body.data,String(body.caption||'').slice(0,200)).run();return J({id:pid});
    }
    if(m==='DELETE'){await DB.prepare('delete from job_photos where id=? and company_id=?').bind(id,cid).run();return J({ok:1})}
  }
  if(t==='jobs'&&sub==='workorder'&&m==='GET'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    const o=await woGet(env,id,true);return J({token:o.token,url:u.origin+'/w/'+o.token,signed:!!o.signed_at,name:o.name||'',at:o.signed_at||null})
  }
  if(t==='jobs'&&sub==='sign'&&m==='POST'){
    if(!(await owns('jobs',id)))return J({error:'not_found'},404);
    if(await rlBlocked(env,'sign:'+me.id,60,36e5))return J({error:'slow_down'},429);await rlHit(env,'sign:'+me.id,36e5);
    const r=await woSign(env,ctx,u.origin,cid,id,body.name,body.sig,'tech');
    return J(r.error?{error:r.error}:r,r.status||200)
  }
  if(t==='invoices'){
    const list=async(where,bind)=>{const rows=(await DB.prepare(`select id from invoices where ${where} order by number desc limit 400`).bind(...bind).all()).results,out=[];for(const r of rows){const d=await invDataBy(env,'id=?',[r.id]);if(d)out.push({id:d.iv.id,job_id:d.iv.job_id,job_title:d.job&&d.job.title,client:d.client&&d.client.name,number:d.iv.number,num:d.num,total:d.total,paid:d.paid,bal:d.bal,status:d.st,issued_at:d.iv.issued_at,due_at:d.iv.due_at,sent_at:d.iv.sent_at,viewed_at:d.iv.viewed_at,notes:d.iv.notes||'',token:d.iv.token})}return out};
    if(m==='GET'&&!id)return J(await list('company_id=?',[cid]));
    if(m==='POST'&&!id){
      if(!(await owns('jobs',body.job_id)))return J({error:'bad_job'},400);
      const r=await mkInvoice(env,cid,body.job_id,body.due_days,body.notes);
      if(r.error)return J(r.id?{error:r.error,id:r.id}:{error:r.error},r.status);
      await ptToken(env,body.job_id);return J({id:r.id,number:r.number})
    }
    if(id){
      if(!(await owns('invoices',id)))return J({error:'not_found'},404);
      if(m==='GET'&&sub==='pdf'){const d=await invDataBy(env,'id=?',[id]);return pdfResp(await genPdf(d,invMeta(d)),d.num)}
      if(m==='PUT'){
        const sets=[],vals=[];
        if(body.status==='void'||body.status==='open'){sets.push('status=?');vals.push(body.status)}
        if(body.due_at!==undefined&&/^\d{4}-\d{2}-\d{2}$/.test(String(body.due_at))){sets.push('due_at=?');vals.push(body.due_at)}
        if(body.notes!==undefined){sets.push('notes=?');vals.push(String(body.notes).slice(0,1000))}
        if(body.sent){sets.push('sent_at=?');vals.push(now())}
        if(!sets.length)return J({error:'nothing'},400);
        await DB.prepare(`update invoices set ${sets.join(',')} where id=? and company_id=?`).bind(...vals,id,cid).run();return J({ok:1})
      }
    }
    return J({error:'bad_request'},400)
  }
  if(t==='quotes'){
    if(m==='POST'&&!id){
      if(!(await owns('jobs',body.job_id)))return J({error:'bad_job'},400);
      const v=(await DB.prepare('select max(version) v from quotes where job_id=?').bind(body.job_id).first()).v||0,qid=uid();
      await DB.batch([DB.prepare('insert into quotes(id,company_id,job_id,version,token,lang,terms,message,valid_until,discount) values(?,?,?,?,?,?,?,?,?,?)').bind(qid,cid,body.job_id,v+1,tok(),body.lang==='es'?'es':'en',typeof body.terms==='object'?'':String(body.terms||'').slice(0,4000),typeof body.message==='object'?'':String(body.message||'').slice(0,2000),/^\d{4}-\d{2}-\d{2}$/.test(String(body.valid_until||''))?body.valid_until:addDays((await getCfg(env,cid)).quote_valid_days||30),money0(body.discount)),...quoteItemsStmts(env,qid,body.items)]);
      {const cf=await getCfg(env,cid);await setQx(env,qid,{tax:body.tax!==undefined?body.tax:cf.tax_pct,fee:body.fee!==undefined?body.fee:(cf.fee_auto?(+cf.fee_pct||3):0),dep:body.dep!==undefined?body.dep:cf.dep_pct})}
      return J({id:qid});
    }
    const q=await DB.prepare('select * from quotes where id=? and company_id=?').bind(id,cid).first();if(!q)return J({error:'not_found'},404);
    if(m==='GET'&&sub==='pdf'){const d=await quoteDataBy(env,'id=?',[id]);return pdfResp(await genPdf(d),qnum(q))}
    if(m==='PUT'&&!sub){
      if(q.status!=='draft')return J({error:'locked'},409);
      if(body.discount!==undefined)body.discount=money0(body.discount);
      if(body.show_photos!==undefined)body.show_photos=body.show_photos?1:0;
      for(const k of ['terms','message'])if(body[k]!==undefined){if(typeof body[k]==='object'&&body[k]!==null)return J({error:'bad_value',field:k},400);body[k]=String(body[k]||'').slice(0,k==='terms'?4000:2000)}
      if(body.lang!==undefined)body.lang=body.lang==='es'?'es':'en';
      if(body.valid_until!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(String(body.valid_until)))return J({error:'bad_value',field:'valid_until'},400);
      const ks=['lang','terms','message','valid_until','discount','show_photos'].filter(k=>body[k]!==undefined);
      const st=[];if(ks.length)st.push(DB.prepare(`update quotes set ${ks.map(k=>k+'=?').join(',')} where id=?`).bind(...ks.map(k=>body[k]),id));
      if(body.items)st.push(...quoteItemsStmts(env,id,body.items));
      if(body.tax!==undefined||body.fee!==undefined||body.dep!==undefined){const cx=await getQx(env,id);await setQx(env,id,{tax:body.tax!==undefined?body.tax:cx.tax,fee:body.fee!==undefined?body.fee:cx.fee,dep:body.dep!==undefined?body.dep:cx.dep})}
      if(st.length)await DB.batch(st);return J({ok:1});
    }
    if(m==='POST'&&sub==='send'){
      const d=await quoteDataBy(env,'id=?',[id]);
      if(!d.items.length)return J({error:'no_items'},400);
      const url=u.origin+'/q/'+q.token;
      if(body.channel==='email'){
        if(!d.client?.email)return J({error:'no_email'},400);
        const em=clientMail(q,d.job,d.client,d.company,url);
        if(!(await mail(env,d.client.email,em.subject,em.html,d.company.email||undefined,d.company.name)))return J({error:'mail_failed'},502);
      }
      await DB.batch([
        DB.prepare("update quotes set status=case when status='draft' then 'sent' else status end,sent_at=? where id=?").bind(now(),id),
        DB.prepare("update jobs set status='cotizado' where id=? and status='estimado'").bind(d.job.id),
        DB.prepare('insert into events(id,quote_id,type,at) values(?,?,?,?)').bind(uid(),id,'sent:'+(body.channel||'link'),now())]);
      return J({url});
    }
  }
  return J({error:'not_found'},404);
}

async function qRespond(req,env,ctx,u,token){
  const d=await quoteData(env,token);if(!d)return J({msg:'Not found'},404);
  const {q,job,client}=d;let b=await req.json().catch(()=>({}));if(!b||typeof b!=='object'||Array.isArray(b))b={};
  const rk='qr:'+clientIp(req)+':'+q.id;if(await rlBlocked(env,rk,20,36e5))return J({msg:'Too many attempts'},429);await rlHit(env,rk,36e5);
  if(!['sent','viewed'].includes(q.status))return J({msg:'Already answered'},409);
  if(q.valid_until&&q.valid_until<addDays(0))return J({msg:'Expired'},410);
  const ip=req.headers.get('cf-connecting-ip')||'',ua=(req.headers.get('user-agent')||'').slice(0,200),acc=b.action==='accept';
  if(acc&&String(b.name||'').trim().length<3)return J({msg:'Name required'},400);
  const opts=d.items.filter(i=>i.optional),pick=new Set(Array.isArray(b.sel)?b.sel.slice(0,200).map(String):[]);
  const lock=await env.DB.prepare("update quotes set status='locking' where id=? and status in ('sent','viewed')").bind(q.id).run();if(!lock.meta.changes)return J({msg:'Already answered'},409);
  const items2=d.items.map(i=>i.optional?{...i,selected:acc&&pick.has(i.id)?1:0}:i),total=qCalc(items2,q).total;
  await env.DB.batch([...(acc?opts.map(i=>env.DB.prepare('update quote_items set selected=? where id=?').bind(pick.has(i.id)?1:0,i.id)):[]),
    env.DB.prepare('update quotes set status=?,responded_at=?,signed_name=?,decline_reason=? where id=?').bind(acc?'accepted':'declined',now(),acc?String(b.name).trim().slice(0,100):null,acc?null:String(b.reason||'').slice(0,500),q.id),
    env.DB.prepare('insert into events(id,quote_id,type,at,ip,ua) values(?,?,?,?,?,?)').bind(uid(),q.id,acc?'accepted':'declined',now(),ip,ua),
    ...(acc?[env.DB.prepare("update jobs set status='agendado' where id=? and status in ('estimado','cotizado')").bind(job.id)]:[])]);
  await notify(env,ctx,u.origin,q.company_id,acc?`✅ ${client?.name} aceptó la cotización`:`❌ ${client?.name} rechazó la cotización`,`${job.title} · ${money(total)}${acc?'':(b.reason?' · Motivo: '+b.reason:'')}`,'job-'+job.id,'resp');
  return J({ok:1});
}

async function handle(req,env,ctx){
  const u=new URL(req.url),p=u.pathname,m=req.method;let r;
  try{
    if(m!=='GET'&&m!=='HEAD'&&m!=='OPTIONS'&&p!=='/stripe/webhook'){const og=req.headers.get('origin');if(og&&og!==u.origin)return J({error:'forbidden_origin'},403)}
    if(p==='/m/manifest.webmanifest')return new Response(JSON.stringify({name:BRAND,short_name:BRAND,start_url:'/admin',scope:'/',display:'standalone',background_color:'#0B1220',theme_color:'#0B1220',icons:[{src:'/m/icon.png',sizes:'512x512',type:'image/png',purpose:'any'}]}),{headers:{'content-type':'application/manifest+json'}});
    if(p==='/m/icon.png')return new Response(Uint8Array.from(atob(ICON_B64),c=>c.charCodeAt(0)),{headers:{'content-type':'image/png','cache-control':'public,max-age=86400'}});
    // Públicas (cliente final)
    if((r=p.match(/^\/q\/([\w-]+)$/))&&m==='GET'){
      const d=await quoteData(env,r[1]);if(!d)return HT('<h1 style="font:20px system-ui;padding:30px">Not found</h1>',404);
      const ua=req.headers.get('user-agent')||'',bot=BOT.test(ua)||/prefetch/i.test((req.headers.get('purpose')||'')+(req.headers.get('sec-purpose')||''));
      if(!bot){
        const lv=await env.DB.prepare("select at from events where quote_id=? and type='view' order by at desc limit 1").bind(d.q.id).first();
        if(!lv||Date.now()-Date.parse(lv.at)>60000)await env.DB.prepare('insert into events(id,quote_id,type,at,ip,ua) values(?,?,?,?,?,?)').bind(uid(),d.q.id,'view',now(),req.headers.get('cf-connecting-ip')||'',ua.slice(0,200)).run();
        if(d.q.status==='sent'){
          const up=await env.DB.prepare("update quotes set status='viewed',viewed_at=? where id=? and status='sent'").bind(now(),d.q.id).run();
          if(up.meta.changes)await notify(env,ctx,u.origin,d.q.company_id,`👀 ${d.client?.name} abrió la cotización`,d.job.title,'job-'+d.job.id,'view');
        }
      }
      return HT(quotePage(d,env));
    }
    if((r=p.match(/^\/request\/([\w-]+)$/))){
      const co=await env.DB.prepare('select id,name,color,phone,logo from companies where req_token=?').bind(r[1]).first();
      if(!co)return HT('<h1 style="font:20px system-ui;padding:30px">Not found</h1>',404);
      if(m==='GET'){const ac=hexOk(co.color)?co.color:'#2563EB',lg=co.logo&&/^data:image\/(png|jpe?g);base64,/.test(co.logo)?`<img class="lg" src="${esc(co.logo)}" alt="">`:`<div class="lg ini">${esc(String(co.name||'?').trim().charAt(0).toUpperCase())}</div>`;
      return HT(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(co.name)}</title><style>@import url('https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap');:root{--c:${ac};--ink:#0B1220;--mu:#64708a;--ln:#E3E8F2}*{box-sizing:border-box}body{font:16px/1.5 'Onest',system-ui,-apple-system,'Segoe UI',sans-serif;background:#F4F6FB;margin:0;color:var(--ink);-webkit-text-size-adjust:100%}.w{max-width:520px;margin:0 auto;padding:18px 16px 40px}.hd{display:flex;align-items:center;gap:12px;padding:4px 2px 16px}.lg{width:48px;height:48px;border-radius:12px;object-fit:contain;background:#fff;border:1px solid var(--ln);flex:none}.ini{display:flex;align-items:center;justify-content:center;background:var(--c);color:#fff;font-weight:700;font-size:22px;border:0}.hd b{font-size:18px;display:block;line-height:1.2}.hd span{font-size:13px;color:var(--mu)}.c{background:#fff;border:1px solid var(--ln);border-radius:16px;padding:20px}h1{font-size:24px;line-height:1.2;margin:0 0 6px;letter-spacing:-.01em}.sub{margin:0 0 6px;color:var(--mu);font-size:15px}label{display:block;font-weight:500;margin:16px 0 6px;font-size:14px}label i{color:#dc2626;font-style:normal}input,textarea{width:100%;border:1px solid #cfd7e6;border-radius:10px;padding:13px;font:inherit;background:#fff}input:focus,textarea:focus{outline:3px solid ${ac}44;outline-offset:1px;border-color:var(--c)}button{margin-top:20px;width:100%;min-height:52px;border:0;border-radius:12px;padding:14px;font:600 17px 'Onest',system-ui;color:#fff;background:var(--c);cursor:pointer}button:focus-visible{outline:3px solid ${ac}66;outline-offset:2px}.note{text-align:center;font-size:13px;color:var(--mu);margin:14px 0 0}@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes pop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}.hd{animation:rise .5s cubic-bezier(.22,1,.36,1) both}.c{animation:rise .6s cubic-bezier(.22,1,.36,1) .1s both}button{transition:transform .14s ease-out}button:active{transform:scale(.98)}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}.hp{position:absolute;left:-9999px}</style></head><body><div class="w"><div class="hd">${lg}<div><b>${esc(co.name)}</b><span>Estimado gratis · Free estimate</span></div></div><div class="c"><h1>Pide tu cotización</h1><p class="sub">Cuéntanos qué necesitas y te respondemos pronto. / Tell us what you need and we'll get back to you.</p><form method="post"><label for="n">Nombre / Name <i>*</i></label><input id="n" name="name" required maxlength="120" autocomplete="name"><label for="p">Teléfono / Phone <i>*</i></label><input id="p" name="phone" type="tel" inputmode="tel" required maxlength="40" autocomplete="tel" placeholder="(555) 123-4567"><label for="e">Email</label><input id="e" name="email" type="email" maxlength="120" autocomplete="email" placeholder="correo@ejemplo.com"><label for="a">Dirección / Address</label><input id="a" name="address" maxlength="200" autocomplete="street-address" placeholder="123 Main St"><label for="m">¿Qué necesitas? / What do you need? <i>*</i></label><textarea id="m" name="msg" rows="4" required maxlength="1500" placeholder="Ej: Cambiar un calentador de agua / e.g. Replace a water heater"></textarea><input class="hp" name="web2" tabindex="-1" autocomplete="off"><button>Enviar solicitud · Send request</button></form></div><p class="note">Tus datos solo se usan para contactarte. / Your info is only used to contact you.</p></div></body></html>`)}
      if(m==='POST'){
        const ip=req.headers.get('cf-connecting-ip')||'x',rk='rq:'+ip;
        if(await rlBlocked(env,rk,5,3600000))return HT('<h1 style="font:20px system-ui;padding:30px">Too many requests</h1>',429);
        await rlHit(env,rk,3600000);
        const fd=await req.formData().catch(()=>null);if(!fd)return HT('Bad request',400);
        if(fd.get('web2'))return HT('<h1 style="font:20px system-ui;padding:30px">Gracias</h1>');
        const g=(k,n)=>String(fd.get(k)||'').trim().slice(0,n),nm=g('name',120),ph=g('phone',40),msg=g('msg',1500);
        if(!nm||!ph||!msg)return HT('<h1 style="font:20px system-ui;padding:30px">Faltan datos / Missing data</h1>',400);
        let cl=await env.DB.prepare('select id from clients where company_id=? and lower(name)=lower(?) and phone=?').bind(co.id,nm,ph).first();const cid2=cl?.id||uid();
        if(!cl)await env.DB.prepare('insert into clients(id,company_id,name,phone,email,address,source) values(?,?,?,?,?,?,?)').bind(cid2,co.id,nm,ph,g('email',120),g('address',200),'Web').run();
        const jid=uid();await env.DB.prepare("insert into jobs(id,company_id,client_id,title,status,notes) values(?,?,?,?,'estimado',?)").bind(jid,co.id,cid2,'Solicitud web: '+msg.slice(0,50),msg).run();
        await notify(env,ctx,u.origin,co.id,'📥 Nueva solicitud de '+nm,msg.slice(0,120),'job-'+jid);
        return HT(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font:18px system-ui;text-align:center;padding:60px 24px"><div style="font-size:54px">✅</div><h1>¡Gracias, ${esc(nm.split(' ')[0])}!</h1><p>Recibimos tu solicitud y te contactaremos pronto.<br>We got your request and will contact you soon.</p></body></html>`)}
    }
    if(p==='/stripe/webhook'&&m==='POST'){const raw=await req.text();if(!(await stripeSigOk(env,raw,req.headers.get('stripe-signature'))))return J({error:'bad_signature'},400);
      let ev={};try{ev=JSON.parse(raw)}catch(e){return J({error:'bad_json'},400)}
      if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(ev.type)&&ev.data&&ev.data.object){const ses=ev.data.object,iid=ses.metadata&&ses.metadata.invoice_id;if(iid){const iv=await env.DB.prepare('select * from invoices where id=?').bind(iid).first();if(iv){const st=await getStripe(env,iv.company_id);if(st.acct&&st.acct===ev.account)await stripePayRecord(env,ctx,u.origin,iv,ses)}}}
      if(/^customer\.subscription\.(created|updated|deleted)$/.test(ev.type)&&ev.data&&ev.data.object&&!ev.account){try{await billFromSub(env,ev)}catch(e){}}
      return J({received:true})}
    if((r=p.match(/^\/w\/([\w-]+)$/))&&m==='GET')return await woPublic(env,u,r[1]);
    if((r=p.match(/^\/w\/([\w-]+)\/sign$/))&&m==='POST'){
      if(await rlBlocked(env,'wos:'+clientIp(req),30,36e5))return J({error:'slow_down'},429);await rlHit(env,'wos:'+clientIp(req),36e5);
      const row=(((await env.DB.prepare("select k,v from settings where k like 'wo:%'").all()).results)||[]).find(x=>{try{return JSON.parse(x.v).token===r[1]}catch(e){return false}});
      if(!row)return J({error:'not_found'},404);const jj=await env.DB.prepare('select company_id from jobs where id=?').bind(row.k.slice(3)).first();if(!jj)return J({error:'not_found'},404);
      let b={};try{b=JSON.parse(await req.text())}catch(e){}
      const rs=await woSign(env,ctx,u.origin,jj.company_id,row.k.slice(3),b&&b.name,b&&b.sig,'link');return J(rs.error?{error:rs.error}:{ok:1},rs.status||200)}
    if((r=p.match(/^\/p\/([\w-]+)$/))&&m==='GET')return await photoGallery(env,r[1]);
    if((r=p.match(/^\/p\/([\w-]+)\/([\w-]+)$/))&&m==='GET')return await photoImage(env,r[1],r[2]);
    if((r=p.match(/^\/i\/([\w-]+)\/pay$/))&&m==='POST'){
      const d=await invDataBy(env,'token=?',[r[1]]);if(!d||d.iv.status==='void')return HT('Not found',404);
      const st=await getStripe(env,d.iv.company_id);if(!env.STRIPE_SECRET_KEY||!st.acct||!st.ok||d.bal<0.5)return HT('<h1 style="font:20px system-ui;padding:30px">Card payments are not available for this invoice.</h1>',400);
      if(await rlBlocked(env,'pay:'+clientIp(req),20,36e5))return HT('Too many attempts',429);await rlHit(env,'pay:'+clientIp(req),36e5);
      try{const bs=await ckBranding(env,d.iv.company_id,st.acct,st),body1={mode:'payment',client_reference_id:d.iv.id,'metadata':{invoice_id:d.iv.id},payment_intent_data:{metadata:{invoice_id:d.iv.id}},line_items:{0:{quantity:1,price_data:{currency:'usd',unit_amount:Math.round(d.bal*100),product_data:{name:`${d.company.name||BRAND} · ${d.num}`}}}},success_url:`${u.origin}/i/${d.iv.token}/paid?sid={CHECKOUT_SESSION_ID}`,cancel_url:`${u.origin}/i/${d.iv.token}`};const ses=await ckSession(env,body1,bs,st.acct);
        return Response.redirect(ses.url,303)}catch(e){return HT(`<h1 style="font:20px system-ui;padding:30px">Could not start the payment.</h1><p style="font:16px system-ui;padding:0 30px">${esc(String(e.message).slice(0,200))}</p>`,502)}}
    if((r=p.match(/^\/i\/([\w-]+)\/pay-session$/))&&m==='POST'){
      const d=await invDataBy(env,'token=?',[r[1]]);if(!d||d.iv.status==='void')return J({error:'not_found'},404);
      const st=await getStripe(env,d.iv.company_id);if(!env.STRIPE_SECRET_KEY||!st.acct||!st.ok||d.bal<0.5)return J({error:'unavailable'},400);
      if(await rlBlocked(env,'pay:'+clientIp(req),20,36e5))return J({error:'rate'},429);await rlHit(env,'pay:'+clientIp(req),36e5);
      const pb=await req.json().catch(()=>({})),Cd=qCalc(d.items,d.q),dpa=Cd.dep>0&&d.paid<0.005&&Cd.dep>=0.5&&Cd.dep<d.bal-0.005?Cd.dep:0,amt=pb&&pb.dep&&dpa?dpa:d.bal;
      try{const bs=await ckBranding(env,d.iv.company_id,st.acct,st),body2={...(env.STRIPE_PUBLISHABLE_KEY?{ui_mode:'embedded_page'}:{}),mode:'payment',client_reference_id:d.iv.id,'metadata':{invoice_id:d.iv.id},payment_intent_data:{metadata:{invoice_id:d.iv.id}},line_items:{0:{quantity:1,price_data:{currency:'usd',unit_amount:Math.round(amt*100),product_data:{name:`${d.company.name||BRAND} · ${d.num}${amt<d.bal?' (deposit)':''}`}}}},...(env.STRIPE_PUBLISHABLE_KEY?{return_url:`${u.origin}/i/${d.iv.token}/paid?sid={CHECKOUT_SESSION_ID}`}:{success_url:`${u.origin}/i/${d.iv.token}/paid?sid={CHECKOUT_SESSION_ID}`,cancel_url:`${u.origin}/i/${d.iv.token}`})};const ses=await ckSession(env,body2,bs,st.acct);
        return env.STRIPE_PUBLISHABLE_KEY?J({client_secret:ses.client_secret,pk:env.STRIPE_PUBLISHABLE_KEY,acct:st.acct}):J({url:ses.url})}catch(e){return J({error:'failed',msg:String(e.message).slice(0,200)},502)}}
    if((r=p.match(/^\/i\/([\w-]+)\/paid$/))&&m==='GET'){
      const d=await invDataBy(env,'token=?',[r[1]]);if(!d)return HT('Not found',404);const sid=String(u.searchParams.get('sid')||'');const st=await getStripe(env,d.iv.company_id);
      if(env.STRIPE_SECRET_KEY&&st.acct&&/^cs_[\w]+$/.test(sid)){try{const ses=await stripeReq(env,'GET','checkout/sessions/'+sid,null,st.acct);await stripePayRecord(env,ctx,u.origin,d.iv,ses)}catch(e){}}
      return Response.redirect(u.origin+'/i/'+d.iv.token+'?paid=1',302)}
    if((r=p.match(/^\/i\/([\w-]+)$/))&&m==='GET'){
      const d=await invDataBy(env,'token=?',[r[1]]);if(!d||d.iv.status==='void'&&false)return HT('<h1 style="font:20px system-ui;padding:30px">Not found</h1>',404);
      const ua=req.headers.get('user-agent')||'';
      if(!BOT.test(ua)){if(!d.iv.viewed_at){await env.DB.prepare('update invoices set viewed_at=? where id=?').bind(now(),d.iv.id).run();await notify(env,ctx,u.origin,d.iv.company_id,`👀 ${d.client?.name||''} abrió la factura ${d.num}`,d.job?.title||'','job-'+d.iv.job_id)}}
      {const st=await getStripe(env,d.iv.company_id);d.pay=!!(env.STRIPE_SECRET_KEY&&st.acct&&st.ok);d.emb=!!(d.pay&&env.STRIPE_PUBLISHABLE_KEY);d.justPaid=u.searchParams.get('paid')==='1'}
      {const pr=await env.DB.prepare('select v from settings where k=?').bind(ptKey(d.iv.job_id)).first();d.photoUrl=pr?u.origin+'/p/'+pr.v:''}
      return HT(invoicePage(d))}
    if((r=p.match(/^\/i\/([\w-]+)\/pdf$/))&&m==='GET'){const d=await invDataBy(env,'token=?',[r[1]]);if(!d)return HT('Not found',404);return pdfResp(await genPdf(d,invMeta(d)),d.num)}
    if((r=p.match(/^\/q\/([\w-]+)\/pdf$/))&&m==='GET'){const d=await quoteData(env,r[1]);if(!d)return HT('Not found',404);return pdfResp(await genPdf(d),qnum(d.q))}
    if((r=p.match(/^\/q\/([\w-]+)\/respond$/))&&m==='POST')return await qRespond(req,env,ctx,u,r[1]);
    // Cuentas
    if(p==='/login'&&m==='GET')return (await getUser(req,env))?Response.redirect(u.origin+'/admin',302):HT(loginPage('', u.searchParams.get('t'),env));
    if(p==='/forgot'&&m==='GET')return simplePage('Recuperar contraseña',`<p>Escribe tu correo y te enviamos un enlace.</p><form method="post" action="/auth/forgot"><label>Correo</label><input name="email" type="email" required><button class="go">Enviar enlace</button></form><p style="margin-top:14px"><a href="/login">Volver</a></p>`);
    if(p==='/auth/forgot'&&m==='POST')return await doForgot(req,env,u,ctx);
    if(p==='/reset'&&m==='GET'){const t=u.searchParams.get('t');return (await resetUser(env,t))?simplePage('Nueva contraseña',`<form method="post" action="/auth/reset"><input type="hidden" name="t" value="${esc(t)}"><label>Nueva contraseña (mínimo 8)</label><input name="password" type="password" minlength="8" required autocomplete="new-password"><button class="go">Guardar</button></form>`):simplePage('Enlace vencido',`<p>Este enlace ya no es válido.</p><p><a href="/forgot">Pedir otro</a></p>`)}
    if(p==='/auth/reset'&&m==='POST')return await doReset(req,env);
    if(p==='/auth/force-change'&&m==='POST')return await doForceChange(req,env,u);
    if(p==='/push/latest'&&m==='POST'){const b=await req.json().catch(()=>({})),ep=String(b.endpoint||'');if(!ep||ep.length>800)return J({});const sub=await env.DB.prepare('select company_id from push_subs where endpoint=?').bind(ep).first();if(!sub)return J({});const n=await env.DB.prepare('select title,body,path from notifications where company_id=? order by at desc limit 1').bind(sub.company_id).first();return J(n||{})}
    {const mo=p.match(/^\/auth\/oauth\/(google|microsoft)(\/callback)?$/);if(mo&&m==='GET')return mo[2]?await oauthCallback(req,env,u,mo[1]):await oauthStart(env,u,mo[1])}
    if(p==='/auth/login'&&m==='POST')return await doLogin(req,env,u);
    if(p==='/auth/signup'&&m==='POST')return await doSignup(req,env,u);
    if(p==='/terms'&&m==='GET')return TERMS_PAGE();
    if(p==='/privacy'&&m==='GET')return PRIVACY_PAGE();
    if(p==='/auth/logout-all'){const me2=await getUser(req,env);if(me2)await env.DB.prepare('delete from sessions where user_id=?').bind(me2.id).run();return new Response(null,{status:302,headers:{location:'/login','set-cookie':'sid=; Path=/; Max-Age=0'}})}
    if(p==='/auth/logout'){
      const c=(req.headers.get('cookie')||'').match(/(?:^|;\s*)sid=([\w-]+)/);if(c)await env.DB.prepare('delete from sessions where id=?').bind(await sha(c[1])).run();
      return new Response(null,{status:302,headers:{location:'/login','set-cookie':'sid=; Path=/; Max-Age=0'}});
    }
    // Privadas
    if(p==='/admin'||p==='/admin/'||p==='/admin/sw.js'||p.startsWith('/api/admin/')){
      const me=await getUser(req,env);
      if(!me){return p.startsWith('/api/')?J({error:'unauthorized'},401):(p==='/admin/sw.js'?new Response('',{status:401}):Response.redirect(u.origin+'/login',302))}
      if(m!=='GET'){const o=req.headers.get('origin'),sf=req.headers.get('sec-fetch-site');if((o&&o!==u.origin)||(sf&&!['same-origin','none'].includes(sf)))return J({error:'forbidden'},403)}
      if(me.company_id&&!isStaff(env,me)&&await env.DB.prepare('select 1 x from settings where k=?').bind('off:'+me.company_id).first())return p.startsWith('/api/')?J({error:'suspended'},403):HT('<meta name=viewport content="width=device-width,initial-scale=1"><body style="font:17px system-ui;padding:32px;text-align:center"><h2>Cuenta pausada</h2><p>Escríbenos para reactivarla.</p><p><a href="/auth/logout">Cerrar sesión</a></p>',403);
      if(await mcOn(env,me.id)){if(p.startsWith('/api/'))return J({error:'must_change'},403);if(p==='/admin/sw.js')return new Response('',{status:403});return changePwPage('')}
      if(p==='/admin/sw.js')return new Response(SW_JS,{headers:{'content-type':'text/javascript','service-worker-allowed':'/admin','cache-control':'no-cache'}});
      if(p.startsWith('/api/admin/'))return await api(req,env,ctx,u,me);
      return HT(ADMIN_HTML);
    }
    if(p==='/staff'&&m==='GET'){const me=await getUser(req,env);if(!me||!isStaff(env,me))return Response.redirect(u.origin+(me?'/admin':'/login'),302);return HT(STAFF_HTML,200,{'cache-control':'no-store','x-robots-tag':'noindex'})}
    if(p==='/'&&m==='GET')return HT(LANDING_HTML,200,{'x-robots-tag':'index'});
    return Response.redirect(u.origin+'/',302);
  }catch(e){console.error('server',e&&e.stack||e);return J({error:'server'},500)}
}

// ---- Respaldo automático (D1 -> R2, comprimido, 30 días)
const BK_SKIP=new Set(['sessions','resets','rate']);
async function backupRun(env){
  if(!env.BACKUPS)throw new Error('no_bucket');
  const tabs=((await env.DB.prepare("select name from sqlite_master where type='table' and name not like 'sqlite_%' and name not like '_cf_%' order by name").all()).results||[]).map(r=>r.name).filter(n=>!BK_SKIP.has(n)),out={v:1,at:new Date().toISOString(),tables:{}};let rows=0;
  for(const t of tabs){const r=(await env.DB.prepare('select * from "'+t.replace(/"/g,'')+'"').all()).results||[];out.tables[t]=r;rows+=r.length}
  const gz=new Response(new Blob([JSON.stringify(out)]).stream().pipeThrough(new CompressionStream('gzip'))),buf=await gz.arrayBuffer(),key='backups/'+out.at.slice(0,10)+'.json.gz';
  await env.BACKUPS.put(key,buf,{httpMetadata:{contentType:'application/gzip'},customMetadata:{rows:String(rows),tables:String(tabs.length)}});
  const cut=Date.now()-30*864e5,ls=await env.BACKUPS.list({prefix:'backups/'});
  for(const o of ls.objects||[]){if(new Date(o.uploaded).getTime()<cut)await env.BACKUPS.delete(o.key)}
  await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('bk:last',JSON.stringify({at:out.at,key,rows,bytes:buf.byteLength,ok:true})).run();
  return{key,rows,bytes:buf.byteLength}}
export default{async scheduled(ev,env,ctx){ctx.waitUntil(backupRun(env).catch(async e=>{try{await env.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('bk:last',JSON.stringify({at:new Date().toISOString(),ok:false,err:String(e&&e.message||e).slice(0,200)})).run()}catch(_){}}))},async fetch(req,env,ctx){
  const r=await handle(req,env,ctx),h=new Headers(r.headers);
  h.set('x-content-type-options','nosniff');h.set('x-frame-options','DENY');h.set('referrer-policy','strict-origin-when-cross-origin');h.set('permissions-policy','geolocation=(self), microphone=(), payment=()');
  h.set('content-security-policy',"frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  if(new URL(req.url).protocol==='https:')h.set('strict-transport-security','max-age=31536000');
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})
}};
