// Bloqueo de acceso por suscripción: prueba vencida, pago fallido con gracia, cancelada, activa, cuenta temprana, sync.
process.env.STAFF_EMAILS='lee@test.co';process.env.BILLING_ENFORCE='1';process.env.BILLING_CHECKOUT='1';process.env.STRIPE_SECRET_KEY='sk_test_fake';
let subStatus='active';let CID='';
const rf=globalThis.fetch;globalThis.fetch=async(u,i)=>{u=String(u);if(u.startsWith('https://api.stripe.com/v1/')){const p=u.slice(26),J=o=>new Response(JSON.stringify(o),{status:200,headers:{'content-type':'application/json'}});
 if(p==='customers')return J({id:'cus_P1'});if(p==='checkout/sessions')return J({id:'cs_1',url:'https://checkout.stripe.test/s1'});
 if(p.startsWith('subscriptions?'))return J({data:[{id:'sub_P1',status:subStatus,customer:'cus_P1',metadata:{cid:CID,plan:'team',interval:'month'}}]});return J({})}return rf(u,i)};
const {seed}=await import('./_seed.mjs');
let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x).slice(0,200))}};
const {s,A}=await seed(4935,{empty:true});
const cid=(await A('GET','support/companies')).companies[0].id;CID=cid;
const setBill=o=>s.DB.prepare('insert or replace into settings(k,v) values(?,?)').bind('bill:'+cid,JSON.stringify({plan:'team',status:'trial',trial_end:0,cus:'cus_P1',sub:'',interval:'',upd:0,pd:0,...o})).run();
await setBill({status:'active'});
// empleado (rol oficina) creado mientras estaba activo
await A('POST','users',{email:'emp@test.co',name:'Emp',password:'secret123',roles:['office']});
const rawLogin=async(e,p)=>{const r=await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:e,password:p}).toString()});return (r.headers.get('set-cookie')||'').split(';')[0]};
const empSid=await rawLogin('emp@test.co','secret123');
// el empleado debe haber cambiado su clave primero
await fetch(s.origin+'/auth/force-change',{method:'POST',redirect:'manual',headers:{cookie:'lt=t; '+empSid,origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({new:'otraClave88',new2:'otraClave88'}).toString()});
const E=async(m,p,b)=>{const x=await fetch(s.origin+'/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+empSid,origin:s.origin},body:b?JSON.stringify(b):undefined});return{s:x.status,b:await x.json().catch(()=>({}))}};
const O=async(m,p,b)=>{const x=await fetch(s.origin+'/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+(await ownerSid()),origin:s.origin},body:b?JSON.stringify(b):undefined});return{s:x.status,b:await x.json().catch(()=>({}))}};
let _o;const ownerSid=async()=>_o||(_o=await rawLogin('lee@test.co','secret123'));
await setBill({status:'trial',trial_end:Date.now()+864e5});
// 1. prueba vigente
let r=await O('GET','bootstrap');ok(r.s===200&&r.b.billing&&r.b.billing.state==='trial'&&r.b.billing.owner===true,'prueba vigente entra',r);
// 1b. recién registrado sin plan: bloquea al dueño y no al staff
await setBill({status:'setup',trial_end:0,cus:''});
r=await O('GET','bootstrap');ok(r.s===402&&r.b.state==='setup'&&r.b.owner===true,'sin plan elegido bloquea al dueño',r);
r=await O('GET','billing');ok(r.s===200&&r.b.state==='setup','dueño ve planes en setup',r);
await setBill({status:'trial',trial_end:Date.now()+864e5});
// 2. prueba vencida
await setBill({status:'trial',trial_end:Date.now()-1000});
r=await O('GET','bootstrap');ok(r.s===402&&r.b.error==='plan_inactive'&&r.b.state==='trial_expired'&&r.b.owner===true,'prueba vencida bloquea al dueño',r);
r=await O('GET','jobs');ok(r.s===402,'otras rutas del dueño también bloqueadas',r.s);
r=await O('GET','billing');ok(r.s===200&&r.b.state==='trial_expired','dueño sí ve su plan',r);
r=await fetch(s.origin+'/api/admin/export',{headers:{cookie:'lt=t; '+await ownerSid()}});ok(r.status===200,'dueño sí puede exportar datos',r.status);
r=await O('POST','users',{email:'x@test.co',name:'X',password:'secret123',roles:['office']});ok(r.s===402,'no crea usuarios',r.s);
r=await E('GET','bootstrap');ok(r.s===402&&r.b.owner===false,'empleado bloqueado y sin opciones de pago',r);
r=await E('GET','billing');ok(r.s===402||r.s===403,'empleado no ve facturación',r.s);
// 3. cuenta pública del cliente sigue funcionando (sitio sin sesión)
r=await fetch(s.origin+'/privacy',{headers:{cookie:'lt=t'}});ok(r.status===200,'páginas públicas siguen abiertas',r.status);
// 4. pago fallido: dentro y fuera de gracia
await setBill({status:'past_due',pd:Date.now()-1*864e5});
r=await O('GET','bootstrap');ok(r.s===200&&r.b.billing.state==='past_due'&&r.b.billing.days>=3&&r.b.billing.days<=5,'past_due dentro de gracia entra',r.b&&r.b.billing);
await setBill({status:'past_due',pd:Date.now()-6*864e5});
r=await O('GET','bootstrap');ok(r.s===402&&r.b.state==='past_due','past_due fuera de gracia bloquea',r);
// 5. cancelada
await setBill({status:'canceled'});r=await O('GET','bootstrap');ok(r.s===402&&r.b.state==='canceled','cancelada bloquea',r);
// 6. sync tras pagar (el webhook aún no llegó)
subStatus='active';r=await O('POST','billing/sync',{});ok(r.s===200&&r.b.synced===true,'sync encuentra la suscripción',r);
r=await O('GET','bootstrap');ok(r.s===200&&r.b.billing.state==='active','tras pagar vuelve el acceso',r);
r=await E('GET','bootstrap');ok(r.s===200,'el empleado también vuelve a entrar',r.s);
// 7. cancelada en Stripe se refleja con sync
subStatus='canceled';await O('POST','billing/sync',{});r=await O('GET','bootstrap');ok(r.s===402,'cancelada en Stripe bloquea',r.s);
// 8. cuentas tempranas (Kevin y Lee) nunca se bloquean
await A('POST','support/plan',{cid,plan:'early',status:'early'});
r=await O('GET','bootstrap');ok(r.s===200&&!r.b.billing,'cuenta temprana siempre entra y sin avisos',r.b&&r.b.billing);
r=await E('GET','bootstrap');ok(r.s===200,'empleado de cuenta temprana entra',r.s);
console.log(fails?'FAILED '+fails:'ALL OK');s.close();process.exit(fails?1:0);
