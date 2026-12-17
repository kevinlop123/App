// Paywall: con la suscripción cancelada, ninguna ruta (de ningún rol) debe permitir leer o escribir datos del negocio.
process.env.STAFF_EMAILS='lee@test.co';process.env.BILLING_ENFORCE='1';process.env.BILLING_CHECKOUT='1';
const {seed}=await import('./_seed.mjs');
const {s,sid:ST}=await seed(47973,{empty:true});
const B=s.origin,F=[];const flag=(k,d)=>{F.push(k+' :: '+d);console.log('❌',k,d)};
const raw=async(ck,m,p,body,hdr={})=>{const r=await fetch(B+p,{method:m,redirect:'manual',headers:{cookie:'lt=t'+(ck?'; '+ck:''),origin:B,...(body&&typeof body!=='string'?{'content-type':'application/json'}:{}),...hdr},body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});let t='';try{t=await r.text()}catch(e){}let j=null;try{j=JSON.parse(t)}catch(e){}return{s:r.status,t,j}};
const api=(ck,m,p,b)=>raw(ck,m,'/api/admin/'+p,b);
const signup=async(co,em)=>{const r=await fetch(B+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`company=${co}&name=Z&email=${em}&password=secret123&trade=handyman&agree=on`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const login=async(em,pw)=>{const r=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`email=${encodeURIComponent(em)}&password=${pw}`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const fc=async(em)=>{const ck=await login(em,'secret123');await fetch(B+'/auth/force-change',{method:'POST',redirect:'manual',headers:{cookie:'lt=t; '+ck,origin:B,'content-type':'application/x-www-form-urlencoded'},body:'new=claveNueva9876&new2=claveNueva9876'});return ck};
const sid=await signup('EmpresaB','dueno@b.co');
const cid=(await api(sid,'GET','billing')).j&&((await raw(ST,'GET','/api/admin/support/companies')).j.companies||[]).find(c=>c.name==='EmpresaB').id;
console.log('company B',!!cid);
await api(ST,'POST','support/plan',{cid,plan:'team',status:'active'});
const wk=(await api(sid,'POST','workers',{name:'Obrero'})).j,wid=wk.id;const cl=(await api(sid,'POST','clients',{name:'Cli',address:'1 Main St'})).j,clid=cl.id;const jb=(await api(sid,'POST','jobs',{title:'Trabajo',client_id:clid})).j,jid=jb.id;
const roles={};for(const rl of ['lead','worker','inspector','sales','office']){const em=rl+'@z.co';const x=await api(sid,'POST','users',{email:em,name:rl,password:'secret123',roles:[rl],worker_id:wid});if(x.s>=400){console.log('sin rol',rl,x.s,x.t.slice(0,80));continue}roles[rl]=await fc(em)}
await api(ST,'POST','support/plan',{cid,plan:'team',status:'canceled'});
const chk=await api(sid,'GET','bootstrap');console.log('dueño con plan cancelado → bootstrap',chk.s);
const all={owner:sid,...roles};
const calls=[['GET','bootstrap'],['GET','clients'],['GET','invoices'],['GET','users'],['GET','payroll/pdf?from=2020-01-01&to=2031-01-01'],['GET','jobs/'+jid+'/log'],['GET','jobs/'+jid+'/photos'],['GET','export'],
 ['POST','clients',{name:'nuevo'}],['POST','jobs',{title:'nuevo',client_id:clid}],['PUT','jobs/'+jid,{notes:'x'}],['PUT','jobs/'+jid+'/inspection',{date:'2031-01-01',time:'10:00',worker_id:wid,notes:'x'}],['POST','jobs/'+jid+'/track',{type:'start'}],['POST','materials',{job_id:jid,description:'x',cost:1}],['POST','payments',{job_id:jid,amount:1}],['POST','workers',{name:'x'}],['POST','ai/quote',{messages:[{role:'user',content:'hola'}]}],['PUT','jobs/'+jid+'/workers',{ids:[wid]}],['POST','photos',{job_id:jid,data:'data:image/jpeg;base64,AAAA'}]];
for(const [who,ck] of Object.entries(all)){for(const [m,p,b] of calls){const x=await api(ck,m,p,b);
  const allowed=who==='owner'&&(p==='export'||p.startsWith('billing')||p.startsWith('support'));
  if(x.s>=200&&x.s<300&&!allowed&&!(x.j&&x.j.error==='plan_inactive')&&!(x.j&&x.j.error))flag('PAYWALL-BYPASS',who+' '+m+' '+p+' -> '+x.s)}}
// el dueño sí debe poder ver billing, descargar datos y cambiar contraseña
for(const [m,p] of [['GET','billing'],['GET','export']]){const x=await api(sid,m,p);if(x.s!==200)flag('OWNER-LOCKED-OUT',p+' '+x.s)}
console.log('\nhallazgos',F.length);s.close();process.exit(F.length?1:0)
