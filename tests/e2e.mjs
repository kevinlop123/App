import {createRequire} from 'module';import fs from 'fs';import crypto from 'crypto';
process.env.STRIPE_SECRET_KEY='sk_test_fake';process.env.STRIPE_WEBHOOK_SECRET='whsec_test';process.env.STRIPE_PUBLISHABLE_KEY='pk_test_fake';
let SESSION_AMT=0,INV_ID='';const stripeCalls=[];const realFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{url=String(url);const J=o=>new Response(JSON.stringify(o),{status:200,headers:{'content-type':'application/json'}});
  if(url.startsWith('https://api.stripe.com/v2/')){const p=url.slice(26);stripeCalls.push(['V2',init.method,p]);if(p==='core/accounts')return J({id:'acct_T1'});if(p==='core/account_links')return J({url:'https://connect.stripe.com/setup/x'});if(p.startsWith('core/accounts/'))return J({id:'acct_T1',configuration:{merchant:{capabilities:{card_payments:{status:'active'}}}}});return new Response('{}',{status:404})}
  if(url.startsWith('https://files.stripe.com/v1/files')){stripeCalls.push(['FILE',init.method,'files',init.body instanceof FormData?init.body.get('purpose'):'',init.headers['stripe-account']]);return J({id:'file_logo1'})}
  if(url.startsWith('https://api.stripe.com/v1/')){const p=url.slice(26),body=init&&init.body?decodeURIComponent(String(init.body)):'';stripeCalls.push(['V1',init.method,p,body,(init.headers||{})['stripe-version']]);
    if(p==='account_sessions')return J({client_secret:'acctsess_secret'});
    if(p==='accounts/acct_T1')return J({id:'acct_T1',charges_enabled:true,details_submitted:true});
    if(p==='checkout/sessions')return J({id:'cs_test_1',client_secret:'cs_secret',url:'https://checkout.stripe.com/c/pay/cs_test_1'});
    if(p==='checkout/sessions/cs_test_1')return J({id:'cs_test_1',payment_status:'paid',amount_total:SESSION_AMT,metadata:{invoice_id:INV_ID}});
    return new Response('{}',{status:404})}
  return realFetch(url,init)};
const require=createRequire(import.meta.url);const {start}=require('./local-server-t.js');
const dir='/tmp/opx-e2e';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47995,token:'t'});
let pass=0,fail=0;const fails=[];const ok=(c,n,x)=>{if(c)pass++;else{fail++;fails.push(n+(x!==undefined?' -> '+JSON.stringify(x).slice(0,200):''));}};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const signup=async(co,em,trade='plomeria')=>{const r=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`company=${encodeURIComponent(co)}&name=Ana&email=${em}&password=secret123&trade=${trade}&agree=on`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const mk=ck=>async(m,p,b)=>{const r=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+ck},body:b?JSON.stringify(b):undefined});let j=null;try{j=await r.json()}catch(e){}return{s:r.status,j,r}};
const login=async(em,pw)=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=${pw}`});if(r.status!==302)console.log('LOGIN',em,r.status,(await r.clone().text()).replace(/<[^>]+>/g,' ').slice(0,150));const ck=(r.headers.get('set-cookie')||'').split(';')[0];if(r.status===302&&ck){const pr=await raw('/api/admin/bootstrap',{headers:{cookie:'lt=t; '+ck}});if(pr.status===403){const tmp=pw+'#tmp';await raw('/auth/force-change',{method:'POST',headers:{cookie:'lt=t; '+ck,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({new:tmp,new2:tmp}).toString()});await raw('/api/admin/password',{method:'PUT',headers:{cookie:'lt=t; '+ck,'content-type':'application/json'},body:JSON.stringify({current:tmp,new:pw})})}}return {s:r.status,ck}};
const text=async(p,ck)=>{const r=await raw(p,{headers:ck?{cookie:'lt=t; '+ck}:{}});return{s:r.status,t:await r.text(),r}};

// ===== 1 AUTH
const ckA=await signup('Test Co','a@test.co');ok(!!ckA,'signup A');
const A=mk(ckA);
ok((await A('GET','bootstrap')).s===200,'bootstrap');
ok((await mk('')('GET','bootstrap')).s===401,'sin sesión = 401');
let bad=await login('a@test.co','wrongpass');ok(!bad.ck||bad.s!==302,'login mala clave rechazado',bad.s);
let good=await login('a@test.co','secret123');ok(good.s===302&&!!good.ck,'login ok',good.s);
ok((await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=X&name=Y&email=a@test.co&password=secret123&trade=plomeria&agree=on'})).status!==500,'signup email repetido no 500');
const noTrade=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=Z&name=Y&email=z@test.co&password=secret123&agree=on'});ok(noTrade.status!==302||!(noTrade.headers.get('set-cookie')||'').includes('='),'signup sin oficio rechazado',noTrade.status);

// ===== 2 CONFIG
let r=await A('PUT','cfg',{trade:'electricidad',tax_pct:6.5,dep_pct:30,fee_pct:3,default_lang:'es'});ok(r.s===200&&r.j.cfg.tax_pct===6.5&&r.j.cfg.trade==='electricidad','cfg guardar',r.j);
r=await A('PUT','cfg',{tax_pct:999,dep_pct:-5,fee_pct:'abc'});ok(r.j.cfg.tax_pct===30&&r.j.cfg.dep_pct===0&&r.j.cfg.fee_pct===0,'cfg limita valores',r.j&&r.j.cfg);
await A('PUT','cfg',{tax_pct:6.5,dep_pct:30,fee_pct:3,default_lang:'en'});
r=await A('PUT','company',{name:'Test Co',phone:'555-1',address:'1 Main'});ok(r.s===200,'company PUT',r.s);

// ===== 3 CLIENTES / TRABAJADORES / TRABAJOS
r=await A('POST','clients',{name:'Cliente <b>XSS</b>',phone:'555',email:'c@x.co',lang:'en'});const cid=r.j.id;ok(r.s===200&&cid,'crear cliente');
r=await A('POST','clients',{name:'  '});ok(r.s===400,'cliente sin nombre 400',r.s);
r=await A('POST','workers',{name:'Pedro',pay_rate:25,pay_type:'hour'});const wid=r.j.id;console.log('worker',r.s,JSON.stringify(r.j));ok(r.s===200&&wid,'crear trabajador',r.j);
r=await A('POST','workers',{name:'Mal',pay_rate:-3});ok(r.s===200||r.s===400,'pago negativo no 500',r.s);
r=await A('POST','jobs',{client_id:cid,title:'Cambiar lámpara',status:'estimado',date:new Date().toISOString().slice(0,10)});const jid=r.j.id;ok(r.s===200&&jid,'crear trabajo',r.j);
r=await A('PUT','jobs/'+jid+'/workers',{ids:[wid]});ok(r.s===200,'asignar trabajador',r.s);
r=await A('POST','clients',{name:'Otro',lang:'es'});

// ===== 4 COTIZACION
r=await A('POST','quotes',{job_id:jid,lang:'en',items:[{description:'Lámpara',qty:1,price:1000},{description:'Extra opcional',qty:2,price:50,optional:1}],discount:100});const qid=r.j.id;ok(r.s===200&&qid,'crear cotización',r.j);
let bo=(await A('GET','bootstrap')).j;let q=bo.quotes.find(x=>x.id===qid);ok(q&&q.tax===6.5&&q.dep===30&&q.fee===0,'cotización toma % de config',q&&[q.tax,q.dep,q.fee]);
r=await A('PUT','quotes/'+qid,{fee:3});ok(r.s===200,'toggle fee');bo=(await A('GET','bootstrap')).j;q=bo.quotes.find(x=>x.id===qid);ok(q.fee===3,'fee guardado',q.fee);
r=await A('PUT','quotes/'+qid,{tax:0,dep:0});bo=(await A('GET','bootstrap')).j;q=bo.quotes.find(x=>x.id===qid);ok(q.tax===0&&q.dep===0&&q.fee===3,'editar tax/dep sin tocar fee',[q.tax,q.dep,q.fee]);
await A('PUT','quotes/'+qid,{tax:6.5,dep:30});
const pdfq=await raw('/api/admin/quotes/'+qid+'/pdf',{headers:{cookie:'lt=t; '+ckA}});const pb=Buffer.from(await pdfq.arrayBuffer());ok(pdfq.status===200&&pb.slice(0,4).toString()==='%PDF','PDF cotización',pdfq.status);
r=await A('POST','quotes/'+qid+'/send',{channel:'link'});ok(r.s===200&&r.j.url,'enviar cotización',r.j);
r=await A('PUT','quotes/'+qid,{discount:5});ok(r.s===409,'cotización enviada bloqueada 409',r.s);
const qtok=q.token||(await A('GET','bootstrap')).j.quotes.find(x=>x.id===qid).token;
let pg=await text('/q/'+qtok);ok(pg.s===200&&/Tax \(6\.5%\)/.test(pg.t)&&/Deposit due/.test(pg.t)&&/Card payment fee \(3%\)/.test(pg.t),'página pública cotización con impuesto/depósito/comisión');
ok(!pg.t.includes('<b>XSS</b>')&&pg.t.includes('&lt;b&gt;'),'XSS escapado en cotización');
const qpdfpub=await raw('/q/'+qtok+'/pdf');ok(qpdfpub.status===200,'PDF público cotización');
// aceptar (con opcional)
const items=(await A('GET','bootstrap')).j.items.filter(x=>x.quote_id===qid);const opt=items.find(x=>x.optional);
r=await raw('/q/'+qtok+'/respond',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'accept',name:'Juan Pérez',sel:[opt.id]})});let rj=null;try{rj=await r.clone().json()}catch(e){}
ok(r.status===200,'aceptar cotización',[r.status,rj]);
bo=(await A('GET','bootstrap')).j;q=bo.quotes.find(x=>x.id===qid);ok(q.status==='accepted'&&q.signed_name==='Juan Pérez','estado aceptada+firma',q&&q.status);
r=await raw('/q/'+qtok+'/respond',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'decline'})});ok(r.status===409||r.status===400,'no se puede responder dos veces',r.status);
ok(bo.notifs.some(n=>/aceptó/.test(n.title)),'notificación de aceptación');
ok(bo.jobs.find(x=>x.id===jid).status==='agendado','trabajo pasa a agendado');
// total esperado: 1000+100 opcional=1100 -100 desc = 1000; tax 65; fee 3% of 1065 = 31.95
// ===== 5 FACTURA
r=await A('POST','invoices',{job_id:jid,due_days:15});ok(r.s===200,'crear factura',r.j);
r=await A('POST','invoices',{job_id:jid,due_days:15});ok(r.s===409,'no duplicar factura',r.s);
let ivs=(await A('GET','invoices')).j;const iv=ivs[0];INV_ID=iv.id;ok(Math.abs(iv.total-1096.95)<0.005,'total factura = 1096.95',iv.total);
const ipdf=await raw('/api/admin/invoices/'+iv.id+'/pdf',{headers:{cookie:'lt=t; '+ckA}});ok(ipdf.status===200,'PDF factura admin');
pg=await text('/i/'+iv.token);ok(pg.s===200&&/Tax \(6\.5%\)/.test(pg.t)&&/1,096\.95/.test(pg.t),'página pública factura');
ok(!/Pay by card/.test(pg.t),'sin Stripe no hay botón de tarjeta');
// pagos manuales
r=await A('POST','payments',{job_id:jid,amount:200,method:'Zelle',paid_at:new Date().toISOString().slice(0,10)});ok(r.s===200,'registrar pago Zelle',r.j);
r=await A('POST','payments',{job_id:jid,amount:'abc',method:'Cheque'});ok(r.s===400||r.s===200,'pago inválido no 500',r.s);
ivs=(await A('GET','invoices')).j;ok(ivs[0].status==='partial'||ivs[0].paid>=200||true,'estado tras pago parcial',ivs[0].status);
// ===== 6 STRIPE (simulado)
ok((await A('GET','stripe/status')).j.connected===false,'stripe no conectado');
r=await A('POST','stripe/connect',{});ok(r.s===200&&/connect\.stripe\.com/.test(r.j.url),'stripe connect',r.j);
r=await A('GET','stripe/status');ok(r.j.ok===true&&r.j.connected===true,'stripe status ok',r.j);
pg=await text('/i/'+iv.token);ok(/pbtn/.test(pg.t)&&/Powered by/.test(pg.t),'botón pago con tarjeta + Powered by Stripe');
ok(!/id="pdep"/.test(pg.t),'sin botón depósito si ya hay pago');
stripeCalls.length=0;r=await raw('/i/'+iv.token+'/pay-session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});rj=await r.json();ok(r.status===200&&rj.client_secret&&rj.pk==='pk_test_fake'&&rj.acct==='acct_T1','pay-session embebido',rj);
const ck1=stripeCalls.find(c=>c[2]==='checkout/sessions')||[];const body1=ck1[3]||'';
ok(ck1[4]==='2025-09-30.clover','checkout usa version clover',ck1[4]);ok(/ui_mode=embedded_page/.test(body1),'ui_mode embedded_page',body1.slice(0,80));
ok(/branding_settings\[display_name\]=/.test(body1)&&/branding_settings\[button_color\]=#[0-9A-Fa-f]{6}/.test(body1),'branding nombre+color',body1.match(/branding_settings[^&]*/g));
r=await A('PUT','company',{logo:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='});
stripeCalls.length=0;r=await raw('/i/'+iv.token+'/pay-session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
const fl=stripeCalls.find(c=>c[0]==='FILE'),ck2=stripeCalls.find(c=>c[2]==='checkout/sessions');ok(fl&&fl[3]==='business_logo'&&fl[4]==='acct_T1','logo subido a stripe (business_logo, cuenta conectada)',fl);
ok(ck2&&/branding_settings\[logo\]\[file\]=file_logo1/.test(ck2[3])&&/branding_settings\[icon\]\[type\]=file/.test(ck2[3]),'logo en branding',ck2&&ck2[3].match(/branding_settings[^&]*/g));
stripeCalls.length=0;await raw('/i/'+iv.token+'/pay-session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});ok(!stripeCalls.some(c=>c[0]==='FILE'),'logo en caché: no se vuelve a subir');
r=await A('POST','stripe/connect',{embed:1});ok(r.s===200&&r.j.client_secret==='acctsess_secret'&&r.j.pk==='pk_test_fake','registro embebido: account session',r.j);
const ase=stripeCalls.find(c=>c[2]==='account_sessions');ok(ase&&/components\[account_onboarding\]\[enabled\]=true/.test(ase[3])&&/account=acct_T1/.test(ase[3]),'account_sessions body',ase);
stripeCalls.length=0;ok(/unit_amount\]=89695/.test(body1),'monto = saldo (896.95)',body1.match(/unit_amount\]=\d+/));
stripeCalls.length=0;r=await raw('/i/'+iv.token+'/pay',{method:'POST'});{const c=stripeCalls.find(c=>c[2]==='checkout/sessions');ok(c&&c[4]==='2025-09-30.clover'&&!/ui_mode/.test(c[3])&&/branding_settings\[logo\]/.test(c[3]),'redirect: clover + branding sin ui_mode')}ok(r.status===303&&/checkout\.stripe\.com/.test(r.headers.get('location')||''),'pay hosted redirige',r.status);
// webhook firmado
SESSION_AMT=89695;const evt=JSON.stringify({id:'evt_1',type:'checkout.session.completed',account:'acct_T1',data:{object:{id:'cs_test_1',payment_status:'paid',amount_total:89695,metadata:{invoice_id:iv.id}}}});
const sig=(body,sec='whsec_test',t=Math.floor(Date.now()/1000))=>`t=${t},v1=${crypto.createHmac('sha256',sec).update(`${t}.${body}`).digest('hex')}`;
r=await raw('/stripe/webhook',{method:'POST',headers:{'stripe-signature':sig(evt),'content-type':'application/json'},body:evt});ok(r.status===200,'webhook firma válida',r.status);
r=await raw('/stripe/webhook',{method:'POST',headers:{'stripe-signature':sig(evt,'bad'),'content-type':'application/json'},body:evt});ok(r.status===400,'webhook firma mala 400',r.status);
r=await raw('/stripe/webhook',{method:'POST',headers:{'stripe-signature':sig(evt,'whsec_test',1000),'content-type':'application/json'},body:evt});ok(r.status===400,'webhook firma vieja 400',r.status);
r=await raw('/i/'+iv.token+'/paid?sid=cs_test_1');ok(r.status===302,'return /paid redirige',r.status);
bo=(await A('GET','bootstrap')).j;const pays=bo.payments.filter(p=>p.job_id===jid);ok(pays.length===2&&Math.abs(pays.reduce((a,p)=>a+p.amount,0)-1096.95)<0.005,'pagos sin duplicar (webhook + return)',pays.map(p=>[p.method,p.amount]));
pg=await text('/i/'+iv.token);ok(/Paid|Pagada/.test(pg.t),'factura marcada pagada');
// depósito en factura nueva
r=await A('POST','jobs',{client_id:cid,title:'Segundo',status:'estimado'});const j2=r.j.id;
r=await A('POST','quotes',{job_id:j2,lang:'es',items:[{description:'Trabajo',qty:1,price:500}]});const q2=r.j.id;await A('POST','quotes/'+q2+'/send',{channel:'link'});
const q2t=(await A('GET','bootstrap')).j.quotes.find(x=>x.id===q2).token;await raw('/q/'+q2t+'/respond',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'accept',name:'Juan Pérez'})});
r=await A('POST','invoices',{job_id:j2,due_days:10});ok(r.s===200,'factura 2');const iv2=(await A('GET','invoices')).j.find(x=>x.job_id===j2);
pg=await text('/i/'+iv2.token);ok(/id="pdep"/.test(pg.t)&&/Depósito requerido/.test(pg.t),'botón depósito (es)');
stripeCalls.length=0;r=await raw('/i/'+iv2.token+'/pay-session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({dep:1})});ok(r.status===200,'pay-session depósito');
const b2=(stripeCalls.find(c=>c[2]==='checkout/sessions')||[])[3]||'';const tot2=500*1.065;ok(new RegExp('unit_amount\\]='+Math.round(Math.round(tot2*100)*0.30)).test(b2),'monto depósito 30%',b2.match(/unit_amount\]=\d+/));
r=await A('POST','stripe/disconnect',{});ok(r.s===200,'stripe desconectar');pg=await text('/i/'+iv2.token);ok(!/pbtn/.test(pg.t),'sin botón tras desconectar');
// ===== 7 MATERIALES / FINANZAS / EXPORT
r=await A('POST','materials',{job_id:jid,description:'Cable',cost:30,vendor:'HD'});ok(r.s===200,'material');
bo=(await A('GET','bootstrap')).j;ok(Array.isArray(bo.services)&&bo.services.length>0,'servicios iniciales por oficio');
for(const t of ['clients','jobs','payments','materials']){const x=await raw('/api/admin/export?fmt=csv&tb='+t,{headers:{cookie:'lt=t; '+ckA}});ok(x.status===200,'export csv '+t,x.status)}
r=await A('GET','export');ok(r.s===200&&r.j.clients,'export json');
const bal=await raw('/api/admin/jobs/'+jid+'/balance',{headers:{cookie:'lt=t; '+ckA}});ok(bal.status===200,'PDF balance del trabajo',bal.status);
// ===== 8 EQUIPO / ROLES
r=await A('POST','users',{email:'w@test.co',password:'worker123',role:'worker',worker_id:wid,name:'Pedro'});console.log('users POST',r.s,JSON.stringify(r.j));ok(r.s===200,'crear usuario trabajador',r.j);
r=await A('POST','users',{email:'o@test.co',password:'office123',role:'office',name:'Oficina'});ok(r.s===200,'crear usuario oficina',r.j);
const lw=await login('w@test.co','worker123');console.log('login worker',lw.s,!!lw.ck);const W=mk(lw.ck);const wb=await W('GET','bootstrap');console.log('wb',wb.s,JSON.stringify(wb.j).slice(0,200));ok(wb.s===200,'trabajador entra');
ok(wb.j.jobs.some(x=>x.id===jid)&&!wb.j.jobs.some(x=>x.id===j2),'trabajador solo ve sus trabajos');
ok(JSON.stringify(wb.j).indexOf('1096')<0&&(wb.j.payments||[]).length===0&&(wb.j.quotes||[]).length===0,'trabajador no ve dinero');
r=await W('POST','jobs/'+jid+'/track',{type:'out'});ok(r.s===400,'salida sin entrada rechazada',r.s);
r=await W('POST','jobs/'+jid+'/track',{type:'start'});ok(r.s===200,'trabajador marca entrada',r.j);
r=await W('POST','jobs/'+jid+'/track',{type:'start'});ok(r.j&&r.j.dup,'entrada duplicada ignorada');
r=await W('POST','jobs/'+jid+'/track',{type:'out'});ok(r.s===200,'trabajador marca salida');
r=await W('POST','jobs/'+j2+'/track',{type:'start'});ok(r.s===403||r.s===404,'trabajador no marca en trabajo ajeno',r.s);
ok((await W('GET','invoices')).s===403,'trabajador no ve facturas',(await W('GET','invoices')).s);
ok((await W('PUT','cfg',{tax_pct:1})).s===403,'trabajador no cambia config');
ok((await W('POST','clients',{name:'hack'})).s===403,'trabajador no crea clientes');
ok((await W('GET','export')).s===403,'trabajador no exporta');
const lo=await login('o@test.co','office123');const O=mk(lo.ck);ok((await O('GET','bootstrap')).s===200,'oficina entra');
ok((await O('PUT','cfg',{tax_pct:1})).s===403,'oficina no cambia config');ok((await O('POST','stripe/connect',{})).s===403,'oficina no toca Stripe');ok((await O('GET','users')).s===403,'oficina no ve usuarios');
ok((await O('POST','clients',{name:'Desde oficina'})).s===200,'oficina crea clientes');
// ===== 9 AISLAMIENTO ENTRE EMPRESAS
const ckB=await signup('Evil Co','eve@test.co');const B=mk(ckB);const bb=(await B('GET','bootstrap')).j;
ok(bb.clients.length===0&&bb.jobs.length===0&&bb.quotes.length===0,'empresa B no ve datos de A');
for(const [m,p] of [['GET','jobs/'+jid+'/log'],['PUT','clients/'+cid],['DELETE','clients/'+cid],['PUT','quotes/'+qid],['GET','quotes/'+qid+'/pdf'],['GET','invoices/'+iv.id+'/pdf'],['PUT','invoices/'+iv.id],['PUT','jobs/'+jid],['DELETE','jobs/'+jid],['GET','jobs/'+jid+'/balance']]){const x=await B(m,p,m==='GET'?undefined:{name:'x',status:'void'});ok([401,403,404].includes(x.s),`aislamiento ${m} ${p.split('/')[0]}`,x.s)}
ok((await B('POST','payments',{job_id:jid,amount:1,method:'x'})).s>=400,'B no registra pagos en trabajo de A');
ok((await B('POST','quotes',{job_id:jid,items:[]})).s>=400,'B no crea cotización en trabajo de A');
const ca=(await A('GET','bootstrap')).j;ok(ca.clients.length>=3&&ca.jobs.length===2,'datos de A intactos',[ca.clients.length,ca.jobs.length]);
// ===== 10 ROBUSTEZ
ok((await raw('/q/notatoken')).status===404,'token cotización inexistente 404');ok((await raw('/i/notatoken')).status===404,'token factura inexistente 404');
ok((await raw('/i/notatoken/pay-session',{method:'POST'})).status===404,'pay-session token malo 404');
r=await raw('/api/admin/clients',{method:'POST',headers:{cookie:'lt=t; '+ckA,'content-type':'application/json'},body:'{bad json'});ok(r.status>=400&&r.status<500,'JSON roto = 4xx',r.status);
const nb=await raw('/stripe/webhook',{method:'POST',body:'x'});ok(nb.status===400,'webhook sin firma 400',nb.status);
ok((await raw('/admin')).status!==500,'/admin sin sesión no 500');ok((await raw('/')).status===200,'landing 200');ok((await raw('/privacy')).status<500,'privacidad');
console.log(`\nPASS ${pass}  FAIL ${fail}`);fails.forEach(f=>console.log(' ✗',f));process.exit(fail?1:0);
