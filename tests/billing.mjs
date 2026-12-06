import crypto from 'crypto';
process.env.STAFF_EMAILS='lee@test.co';const NOENF=!!process.env.NOENF;if(!NOENF){process.env.BILLING_ENFORCE='1';process.env.BILLING_CHECKOUT='1'}process.env.STRIPE_SECRET_KEY='sk_test_fake';process.env.STRIPE_WEBHOOK_SECRET='whsec_c';process.env.STRIPE_BILLING_WEBHOOK_SECRET='whsec_b';
const calls=[];const rf=globalThis.fetch;globalThis.fetch=async(u,i)=>{u=String(u);if(u.startsWith('https://api.stripe.com/v1/')){const p=u.slice(26),b=i&&i.body?decodeURIComponent(String(i.body)):'';calls.push([p,b]);const J=o=>new Response(JSON.stringify(o),{status:200,headers:{'content-type':'application/json'}});if(p==='customers')return J({id:'cus_T1'});if(p==='checkout/sessions')return J({id:'cs_1',url:'https://checkout.stripe.test/s1',client_secret:'cs_secret_1'});if(p==='billing_portal/sessions')return J({url:'https://portal.stripe.test/p1'});return J({})}return rf(u,i)};
const {seed}=await import('./_seed.mjs');
let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))}};
const {s,A}=await seed(4934,{empty:true});
const co=(await A('GET','support/companies')).companies;const cid=co[0].id;ok(NOENF?co[0].plan==='early':co[0].plan==='team'&&co[0].pstatus==='setup','plan inicial',co[0]);
let r=await A('GET','billing');ok(NOENF?(r.state==='early'&&r.limit===null&&r.used===1&&r.open===false):(r.state==='setup'&&r.limit===5),'estado inicial',r);
// sin enforce: no limita aunque el plan sea solo
if(NOENF){await A('POST','support/plan',{cid,plan:'solo',status:'active'});for(const e of ['u2','u3']){r=await A('POST','users',{email:e+'@test.co',name:e,password:'secret123',roles:['office']});ok(!r.error,'sin BILLING_ENFORCE no limita',r)}r=await A('GET','billing');ok(r.enforce===false&&r.open===false,'flags apagados',r);r=await A('POST','billing/checkout',{plan:'team'});ok(r.error==='not_open','checkout cerrado por defecto',r);console.log(fails?'FAILS':'ALL OK');process.exit(0)}
await A('POST','support/plan',{cid,plan:'xx',status:'active'}).then(r=>ok(r.error==='bad_plan','plan inválido',r));
await A('POST','support/plan',{cid,plan:'solo',status:'active'});
// con enforce
r=await A('POST','users',{email:'u3@test.co',name:'U3',password:'secret123',roles:['office']});ok(r.error==='plan_limit'&&r.limit===1,'solo bloquea 2º usuario',r);
await A('POST','support/plan',{cid,plan:'team',status:'active'});
r=await A('POST','users',{email:'u3@test.co',name:'U3',password:'secret123',roles:['office']});ok(!r.error,'team permite hasta 5',r);
await A('POST','support/plan',{cid,plan:'team',status:'trial',trial_days:5});r=await A('GET','billing');ok(r.state==='trial'&&r.trial_end>Date.now(),'trial vigente',r);
await A('POST','support/plan',{cid,plan:'team',status:'past_due'});
r=await A('POST','users',{email:'u4@test.co',name:'U4',password:'secret123',roles:['office']});ok(r.error==='plan_inactive','past_due bloquea',r);
r=await A('POST','billing/checkout',{plan:'zzz'});ok(r.error==='bad_plan','plan malo checkout',r);
await A('POST','support/plan',{cid,plan:'team',status:'trial',trial_days:5});
r=await A('POST','billing/checkout',{plan:'team',interval:'year'});ok(r.url==='https://checkout.stripe.test/s1','checkout url',r);
r=await A('POST','billing/checkout',{plan:'team',interval:'year',embed:1});ok(r.url==='https://checkout.stripe.test/s1'&&!r.client_secret,'embed sin pk cae a redirect',r);process.env.STRIPE_PUBLISHABLE_KEY='pk_test_fake';calls.length=0;r=await A('POST','billing/checkout',{plan:'team',interval:'year',embed:1});const ce=calls.find(c=>c[0]==='checkout/sessions');ok(r.client_secret==='cs_secret_1'&&r.pk==='pk_test_fake'&&!r.url&&ce&&/ui_mode=embedded_page/.test(ce[1])&&/return_url=/.test(ce[1])&&!/success_url/.test(ce[1]),'embed devuelve client_secret',{r,ce});delete process.env.STRIPE_PUBLISHABLE_KEY;calls.length=0;r=await A('POST','billing/checkout',{plan:'team',interval:'year'});
const cs=calls.find(c=>c[0]==='checkout/sessions');ok(cs&&/mode=subscription/.test(cs[1])&&/unit_amount\]=39000/.test(cs[1])&&/interval\]=year/.test(cs[1])&&/trial_period_days\]=5/.test(cs[1])&&/metadata\]\[plan\]=team/.test(cs[1]),'cuerpo checkout',cs);
r=await A('POST','billing/portal',{});ok(r.url==='https://portal.stripe.test/p1','portal',r);
// webhook
const raw=(p,body,sec)=>{const t=Math.floor(Date.now()/1000),sg=`t=${t},v1=${crypto.createHmac('sha256',sec).update(`${t}.${body}`).digest('hex')}`;return fetch(s.origin+p,{method:'POST',headers:{'stripe-signature':sg,'content-type':'application/json',cookie:'lt=t'},body})};
const B=Math.floor(Date.now()/1000)+100;const ev=(type,o,created)=>JSON.stringify({type,created,data:{object:o}});
let w=await raw('/stripe/webhook',ev('customer.subscription.created',{id:'sub_1',status:'active',customer:'cus_T1',metadata:{cid,plan:'biz',interval:'month'}},B+10),'whsec_b');ok(w.status===200,'webhook billing ok',w.status);
r=await A('GET','billing');ok(r.plan==='biz'&&r.status==='active'&&r.limit===15,'webhook actualiza plan',r);
w=await raw('/stripe/webhook',ev('customer.subscription.updated',{id:'sub_1',status:'past_due',customer:'cus_T1',metadata:{cid,plan:'biz',interval:'month'}},B),'whsec_b');
r=await A('GET','billing');ok(r.status==='active','evento viejo ignorado',r);
w=await raw('/stripe/webhook',ev('customer.subscription.deleted',{id:'sub_1',status:'canceled',customer:'cus_T1',metadata:{cid,plan:'biz',interval:'month'}},B+20),'whsec_b');
r=await A('GET','billing');ok(r.state==='canceled','cancelación',r);
w=await raw('/stripe/webhook',ev('customer.subscription.updated',{id:'x',status:'active',metadata:{cid:'otra',plan:'biz'}},B+30),'whsec_b');ok(w.status===200,'empresa inexistente no rompe');
w=await raw('/stripe/webhook',ev('customer.subscription.updated',{id:'sub_1',status:'active',metadata:{cid,plan:'solo'}},B+40),'bad');ok(w.status===400,'firma mala');
r=await A('GET','billing');ok(r.state==='canceled','firma mala no cambia nada',r);
// registro nuevo con enforce = prueba 14 días plan Equipo
const sg=await fetch(s.origin+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'company=Nueva&name=Ana&email=ana3@test.co&password=secret123&trade=handyman&agree=on'});ok(sg.status===302,'signup',sg.status);
const co2=(await A('GET','support/companies')).companies.find(x=>x.name==='Nueva');ok(co2&&co2.plan==='team'&&co2.pstatus==='setup','signup queda pendiente de elegir plan',co2);
// desde setup, el checkout da 14 días de prueba pidiendo tarjeta
await A('POST','support/plan',{cid,plan:'team',status:'setup'});calls.length=0;r=await A('POST','billing/checkout',{plan:'solo',interval:'month'});const cs2=calls.find(c=>c[0]==='checkout/sessions');ok(cs2&&/trial_period_days\]=14/.test(cs2[1])&&/payment_method_collection=always/.test(cs2[1]),'checkout desde setup: 14 días con tarjeta',cs2);
console.log(fails?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),200)
