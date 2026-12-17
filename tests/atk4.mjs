// Auditoría de seguridad profunda: fugas entre empresas por claves en "settings", escalada de roles,
// cuentas, sesiones, páginas públicas, webhooks, subidas y cantidades raras. Servidor propio en su puerto.
import crypto from 'crypto';
process.env.STAFF_EMAILS='staff@test.co';process.env.BILLING_ENFORCE='';
const {seed}=await import('./_seed.mjs');
const {s,A,sid}=await seed(47971,{});
const B=s.origin,F=[];const flag=(k,d)=>{F.push(k+' :: '+d);console.log('❌',k,d)};
const raw=async(ck,m,p,body,hdr={})=>{const r=await fetch(B+p,{method:m,redirect:'manual',headers:{cookie:'lt=t'+(ck?'; '+ck:''),origin:B,...(body&&typeof body!=='string'?{'content-type':'application/json'}:{}),...hdr},body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});let t='';try{t=await r.text()}catch(e){}let j=null;try{j=JSON.parse(t)}catch(e){}return{s:r.status,t,j,h:r.headers}};
const api=(ck,m,p,b,h)=>raw(ck,m,'/api/admin/'+p,b,h);
const signup=async(co,em,name='Eve')=>{const r=await fetch(B+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`company=${co}&name=${name}&email=${em}&password=secret123&trade=handyman&agree=on`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const login=async(em,pw='secret123')=>{const r=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`email=${encodeURIComponent(em)}&password=${encodeURIComponent(pw)}`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const loginFC=async(em)=>{const ck=await login(em);if(!ck)return '';await fetch(B+'/auth/force-change',{method:'POST',redirect:'manual',headers:{cookie:'lt=t; '+ck,origin:B,'content-type':'application/x-www-form-urlencoded'},body:'new=claveNueva9876&new2=claveNueva9876'});return ck};
const SA='sid='+sid.replace(/^sid=/,'');const ownerA=sid.startsWith('sid=')?sid:'sid='+sid;
const ST=await signup('Staff+Co','staff@test.co','Staff');
await signup('Brute+Co','brute@test.co');
const SB=await signup('Empresa+B','owner'+Date.now()+'@b.co','Bob');
const boA=(await api(ownerA,'GET','bootstrap')).j;const jidA=boA.jobs[0].id,wA=boA.workers[0].id;

// ===== 1. Fugas entre empresas por datos guardados en "settings" =====
const SECRET='SECRETO-EMPRESA-A-'+Date.now();
let r=await api(ownerA,'PUT','jobs/'+jidA+'/inspection',{date:'2030-01-02',time:'10:00',worker_id:wA,notes:SECRET});
const woA=(await api(ownerA,'GET','jobs/'+jidA+'/workorder')).j||{};const woTok=woA.token||'';
console.log('inspección A',r.s,'token wo A',!!woTok);
const leakIn=(o,label)=>{const t=JSON.stringify(o||{});if(t.includes(SECRET))flag('XTENANT-INSP-LEAK',label+' ve notas de inspección de otra empresa');if(woTok&&t.includes(woTok))flag('XTENANT-WO-LEAK',label+' ve token de orden de trabajo de otra empresa')};
leakIn((await api(SB,'GET','bootstrap')).j,'dueño B (bootstrap)');
// crear usuarios de B con otros roles
const bo=(await api(SB,'GET','bootstrap')).j;
const wB=(await api(SB,'POST','workers',{name:'Obrero B'})).j;
const roles={};
for(const [rl,extra] of [['lead',{worker_id:wB.id,roles:['lead']}],['worker',{worker_id:wB.id,roles:['worker']}],['inspector',{worker_id:wB.id,roles:['inspector']}],['sales',{worker_id:wB.id,roles:['sales']}],['office',{roles:['office']}]]){
  const em=rl+Date.now()+'@b.co';const c=await api(SB,'POST','users',{email:em,name:rl,password:'secret123',...extra});if(c.s>=400){console.log('no pude crear',rl,c.s,c.t);continue}roles[rl]=await loginFC(em)}
for(const [rl,ck] of Object.entries(roles)){const b=await api(ck,'GET','bootstrap');leakIn(b.j,'rol '+rl+' de B')}

// ===== 2. Escalada de privilegios =====
const staffPaths=['support/companies','support/inbox'];
for(const [who,ck] of [['dueño B',SB],...Object.entries(roles)]){for(const p of staffPaths){const x=await api(ck,'GET',p);if(x.s===200&&/"companies"|"tickets"/.test(x.t))flag('STAFF-ACCESS',who+' abre '+p)}
  const x=await api(ck,'POST','support/plan',{cid:boA.company.id,plan:'solo',status:'canceled'});if(x.s===200&&!x.j?.error)flag('STAFF-PLAN',who+' cambia plan de otra empresa')}
// office intenta crear owner / cambiar usuarios / facturación
if(roles.office){for(const [m,p,b] of [['POST','users',{email:'x'+Date.now()+'@b.co',password:'secret123',role:'owner'}],['POST','billing/checkout',{plan:'solo'}],['GET','export'],['PUT','company',{name:'hack'}]]){const x=await api(roles.office,m,p,b);if(x.s<400&&!(x.j&&x.j.error))flag('OFFICE-ESC',m+' '+p+' '+x.s)}}
// worker intenta usar x-mode para tomar rol de owner
if(roles.worker){for(const mode of ['owner','office','lead']){const x=await api(roles.worker,'GET','bootstrap',undefined,{'x-mode':mode});if(x.j&&x.j.me&&['owner','office'].includes(x.j.me.role))flag('XMODE-ESC','worker obtiene rol '+x.j.me.role);}
  const u=await api(roles.worker,'GET','users');if(u.s===200&&Array.isArray(u.j))flag('WORKER-USERS','worker lista usuarios')}
// dueño de B intenta tocar usuario de A
const usersA=(await api(ownerA,'GET','users')).j;for(const u of usersA||[]){for(const [m,b] of [['PUT',{password:'hacked1234'}],['PUT',{active:false}],['DELETE',undefined]]){const x=await api(SB,m,'users/'+u.id,b);if(x.s<400)flag('XTENANT-USER',m+' usuario de A '+x.s)}}
const lg=await login('lee@test.co','hacked1234');if(lg)flag('XTENANT-USER-PW','se cambió la contraseña de A desde B');
// mass assignment al crear usuario
{const em='mass'+Date.now()+'@b.co';await api(SB,'POST','users',{email:em,password:'secret123',name:'m',company_id:boA.company.id,role:'owner',id:'x'});const ck=await loginFC(em);if(ck){const b=(await api(ck,'GET','bootstrap')).j;if(b&&b.company&&b.company.id===boA.company.id)flag('MASS-ASSIGN','usuario creado dentro de empresa A')}}

// ===== 3. Cuentas, contraseñas, sesiones =====
{ // enumeración de usuarios: respuesta de login igual para correo existente y no existente
  const a=await raw('','POST','/auth/login','email=lee%40test.co&password=mala1234',{'content-type':'application/x-www-form-urlencoded'});
  const b=await raw('','POST','/auth/login','email=noexiste%40test.co&password=mala1234',{'content-type':'application/x-www-form-urlencoded'});
  if(a.s!==b.s||a.t.replace(/value="[^"]*"/g,'')!==b.t.replace(/value="[^"]*"/g,''))flag('USER-ENUM-LOGIN','respuestas distintas '+a.s+'/'+b.s);
  const c=await raw('','POST','/auth/forgot','email=lee%40test.co',{'content-type':'application/x-www-form-urlencoded'});
  const d=await raw('','POST','/auth/forgot','email=noexiste%40test.co',{'content-type':'application/x-www-form-urlencoded'});
  const nolk=t=>t.replace(/<p style="margin-top:12px">.*?<\/div>/s,'');if(c.s!==d.s||nolk(c.t).length!==nolk(d.t).length)flag('USER-ENUM-FORGOT','forgot distingue '+c.s+'/'+d.s);
  const e=await raw('','POST','/auth/signup','company=X&name=Y&email=lee%40test.co&password=secret123&trade=handyman&agree=on',{'content-type':'application/x-www-form-urlencoded'});if(/ya tiene una cuenta/.test(e.t))console.log('ℹ️ registro revela que el correo existe (enumeración, riesgo bajo)')}
// fuerza bruta distribuida: muchas contraseñas a un mismo correo
{let blocked=false;for(let i=0;i<40;i++){const x=await raw('','POST','/auth/login','email=brute%40test.co&password=intento'+i,{'content-type':'application/x-www-form-urlencoded','cf-connecting-ip':'9.9.'+(i%250)+'.'+i});if(x.s===429||/demasiad/i.test(x.t)){blocked=true;break}}if(!blocked)flag('BRUTE-FORCE-PER-ACCOUNT','40 intentos desde 40 IP distintas contra un correo sin bloqueo por cuenta')}
// sesión: cambiar contraseña cierra otras sesiones
{const em='sess'+Date.now()+'@b.co';await api(SB,'POST','users',{email:em,password:'secret123',name:'s',roles:['office']});const c1=await loginFC(em),c2=await login(em,'claveNueva9876');
  const ch=await api(c1,'PUT','password',{current:'claveNueva9876',new:'nuevaClave123'});const x=await api(c2,'GET','bootstrap');if(ch.s===200&&x.s===200)flag('SESSION-AFTER-PW','la otra sesión sigue viva tras cambiar contraseña')}
// usuario desactivado
{const em='dis'+Date.now()+'@b.co';const cr=await api(SB,'POST','users',{email:em,password:'secret123',name:'d',roles:['office']});const c1=await loginFC(em);await api(SB,'PUT','users/'+cr.j.id,{active:false});const x=await api(c1,'GET','bootstrap');if(x.s===200)flag('DISABLED-USER-SESSION','sesión de usuario desactivado sigue válida');if(await login(em,'claveNueva9876'))flag('DISABLED-USER-LOGIN','usuario desactivado puede iniciar sesión')}
// cookie flags
{const x=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'});const sc=x.headers.get('set-cookie')||'';if(!/HttpOnly/i.test(sc)||!/SameSite/i.test(sc))flag('COOKIE-FLAGS',sc)}
// redirección abierta
for(const p of ['/auth/login?next=https://evil.com','/login?next=//evil.com','/login?redirect=https://evil.com']){const x=await raw('','GET',p);const loc=x.h.get('location')||'';if(/evil\.com/.test(loc))flag('OPEN-REDIRECT',p)}
// reset de contraseña: token inventado
for(const t of ['abc','a'.repeat(40),"' or 1=1--"]){const x=await raw('','POST','/auth/reset','token='+encodeURIComponent(t)+'&password=hackeada123',{'content-type':'application/x-www-form-urlencoded'});if(x.s<300||(x.s===302&&!/error|invalid|expir/i.test(x.h.get('location')||'')&&!/error|inv|expir|vencid/i.test(x.t)))console.log('ℹ️ reset con token falso:',x.s,(x.h.get('location')||x.t.slice(0,60)))}

// ===== 4. Páginas públicas y XSS almacenado =====
const XSS='"><img src=x onerror=alert(1)><script>alert(2)</script>';
await api(ownerA,'POST','clients',{name:'Cli'+XSS,address:XSS,notes:XSS,access:XSS,equip:XSS});
const cl=(await api(ownerA,'GET','bootstrap')).j.clients.find(c=>c.name.startsWith('Cli"'));
const jx=(await api(ownerA,'POST','jobs',{title:'T'+XSS,client_id:cl.id,est_value:5,est_unit:'h'})).j;await api(ownerA,'PUT','jobs/'+jx.id,{notes:XSS});
const qx=(await api(ownerA,'POST','quotes',{job_id:jx.id})).j;await api(ownerA,'PUT','quotes/'+qx.id,{items:[{description:'I'+XSS,detail:XSS,qty:1,price:10}],notes:XSS});await api(ownerA,'POST','quotes/'+qx.id+'/send',{});
const qtok=((await api(ownerA,'GET','bootstrap')).j.quotes.find(q=>q.id===qx.id)||{}).token;
const wo2=(await api(ownerA,'GET','jobs/'+jx.id+'/workorder')).j;
const pages=[['/q/'+qtok],['/w/'+(wo2&&wo2.token)]];
const inv=await api(ownerA,'POST','invoices',{job_id:jx.id});if(inv.j&&inv.j.id){const iv=((await api(ownerA,'GET','invoices')).j||[]).find(i=>i.id===inv.j.id);if(iv&&iv.token)pages.push(['/i/'+iv.token])}
for(const [p] of pages){if(!p||p.endsWith('undefined'))continue;const x=await raw('','GET',p);if(x.s!==200){console.log('página',p.slice(0,6),x.s);continue}if(/<img src=x onerror|<script>alert\(2\)/.test(x.t))flag('STORED-XSS',p.slice(0,3)+' refleja HTML sin escapar')}
// cabeceras de seguridad en página pública y en admin
{const x=await raw('','GET','/q/'+qtok);for(const h of ['x-content-type-options','content-security-policy','referrer-policy'])if(!x.h.get(h))console.log('ℹ️ falta cabecera',h,'en /q/')}
// tokens públicos: enumeración y longitud
{const toks=[qtok,woTok].filter(Boolean);for(const t of toks)if(t.length<20)flag('WEAK-TOKEN','token corto '+t.length)}
// firma de orden de trabajo: firmar con token de A desde nada / dos veces
if(woTok){const f=()=>raw('','POST','/w/'+woTok+'/sign',{name:'Atacante',sig:'data:image/png;base64,AAAA'});const a=await f(),b2=await f();console.log('firma wo 1ª/2ª',a.s,b2.s);if(a.s===200&&b2.s===200)flag('WO-RESIGN','la orden se puede firmar dos veces (puede sobrescribir firma)')}
// responder cotización con acción rara y precios manipulados
{const x=await raw('','POST','/q/'+qtok+'/respond',{action:'accept',name:'Cliente',selected:['no-existe','__proto__'],total:0});if(x.s>=500)flag('RESPOND-5XX',x.s)}
// foto: tipo de contenido servido
{const up=await api(ownerA,'POST','photos',{job_id:jidA,data:'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64')});console.log('foto svg',up.s,up.t.slice(0,80));
  const up2=await api(ownerA,'POST','photos',{job_id:jidA,data:'data:text/html;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64')});if(up2.s<400&&!(up2.j&&up2.j.error))flag('UPLOAD-HTML','se acepta data:text/html como foto '+up2.s+' '+up2.t.slice(0,60))}

// push: endpoint arbitrario (SSRF ciega)
for(const ep of ['http://127.0.0.1:8080/x','https://evil.example.com/push','https://fcm.googleapis.com.evil.com/x','https://user:pw@fcm.googleapis.com/x','file:///etc/passwd']){const x=await api(SB,'POST','push',{endpoint:ep,keys:{p256dh:'a',auth:'b'}});if(x.s<400&&!(x.j&&(x.j.error||x.j.skipped)))flag('PUSH-SSRF','endpoint aceptado: '+ep)}
{const x=await api(SB,'POST','push',{endpoint:'https://fcm.googleapis.com/fcm/send/abc',keys:{p256dh:'a',auth:'b'}});if(x.s>=400)flag('PUSH-LEGIT','endpoint FCM legítimo rechazado '+x.s)}

// ===== 5. Webhooks de Stripe =====
{const ev=JSON.stringify({type:'customer.subscription.updated',created:Math.floor(Date.now()/1000),data:{object:{id:'sub_x',status:'active',customer:'cus_x',metadata:{cid:boA.company.id,plan:'team'}}}});
  const bad=await raw('','POST','/stripe/webhook',ev,{'stripe-signature':'t='+Math.floor(Date.now()/1000)+',v1=deadbeef','content-type':'application/json'});if(bad.s!==400)flag('WEBHOOK-NOSIG',bad.s);
  const none=await raw('','POST','/stripe/webhook',ev,{'content-type':'application/json'});if(none.s!==400)flag('WEBHOOK-NOHDR',none.s);
  const stale=await raw('','POST','/stripe/webhook',ev,{'stripe-signature':'t=1000,v1=00','content-type':'application/json'});if(stale.s!==400)flag('WEBHOOK-STALE',stale.s)}

// ===== 6. Valores raros: negativos, enormes, NaN =====
const jm=(await api(ownerA,'POST','jobs',{title:'num'})).j;
for(const [res,body] of [['payments',{job_id:jm.id,amount:-500}],['payments',{job_id:jm.id,amount:1e308}],['payments',{job_id:jm.id,amount:'NaN'}],['materials',{job_id:jm.id,description:'x',cost:-99999}],['worker_pay',{job_id:jm.id,worker_id:wA,amount:-100}]]){const x=await api(ownerA,'POST',res,body);if(x.s>=500)flag('NUM-5XX',res+' '+JSON.stringify(body)+' '+x.s);else if(x.s<300&&!(x.j&&x.j.error))console.log('ℹ️ acepta valor negativo (diseño actual):',res,JSON.stringify(body).slice(0,60))}
{const q=(await api(ownerA,'POST','quotes',{job_id:jm.id})).j;const x=await api(ownerA,'PUT','quotes/'+q.id,{items:[{description:'neg',qty:-5,price:100},{description:'huge',qty:1e12,price:1e12}]});if(x.s>=500)flag('QUOTE-NUM-5XX',x.s);else if(x.s<300&&!(x.j&&x.j.error))console.log('ℹ️ cotización acepta cantidades negativas/enormes',x.s)}

// ===== 7. Inyección SQL en parámetros =====
for(const p of ["clients?q=' or 1=1--","jobs?status=' union select 1--","export?fmt=csv&t=clients' or '1'='1","invoices?from=2020'--"]){const x=await api(ownerA,'GET',p);if(x.s>=500)flag('SQLI-5XX',p+' '+x.s)}
const sq=await api(ownerA,'POST','clients',{name:"x'); drop table clients;--"});const chk=await api(ownerA,'GET','clients');if(chk.s>=500)flag('SQLI-DROP','tabla afectada');

console.log('\nhallazgos',F.length);s.close();process.exit(F.length?1:0);
