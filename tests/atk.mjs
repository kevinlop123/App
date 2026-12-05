import fs from 'fs';
const B='http://127.0.0.1:47998';
const raw=async(ck,m,p,body,hdr={})=>{const r=await fetch(B+p,{method:m,redirect:'manual',headers:{cookie:'lt=t'+(ck?'; '+ck:''),origin:B,...(body&&typeof body!=='string'?{'content-type':'application/json'}:{}),...hdr},body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});let t='';try{t=await r.text()}catch(e){}let j=null;try{j=JSON.parse(t)}catch(e){}return{s:r.status,t,j,h:r.headers}};
const A=fs.readFileSync('/tmp/sid','utf8').trim();
const signup=async(co,em)=>{const r=await fetch(B+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`company=${co}&name=Eve&email=${em}&password=secret123&trade=handyman&agree=on`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const Bk=await signup('Evil+Co','eve'+Date.now()+'@x.co');console.log('B session',!!Bk);
const api=(ck,m,p,b)=>raw(ck,m,'/api/admin/'+p,b);
const snap=async()=>JSON.stringify((await api(A,'GET','export')).j,(k,v)=>k==='exported_at'?undefined:v);
const bo=(await api(A,'GET','bootstrap')).j;
const before=await snap();
const ids={clients:bo.clients[0].id,jobs:bo.jobs[0].id,workers:bo.workers[0].id,quotes:bo.quotes[0].id,payments:bo.payments[0].id,materials:(bo.materials[0]||{}).id,services:(bo.services[0]||{}).id};
const inv=(await api(A,'GET','invoices')).j;if(inv[0])ids.invoices=inv[0].id;
const jid=bo.jobs[0].id,qid=bo.quotes[0].id;
const findings=[];const flag=(k,d)=>{findings.push(k+' :: '+d);console.log('❌',k,d)};
// 1. unauth
for(const p of ['bootstrap','export','clients','invoices','ai/status','jobs/'+jid+'/log','payroll/pdf?from=2020-01-01&to=2030-01-01']){const r=await api('','GET',p);if(r.s!==401)flag('UNAUTH',p+' '+r.s)}
// 2. cross-tenant
const subs=['','/photos','/log','/track','/workers','/balance','/invoice','/pdf','/send','/receipt'];
for(const [res,id] of Object.entries(ids)){if(!id)continue;for(const sub of subs)for(const m of ['GET','PUT','POST','DELETE']){
  const body=m==='GET'||m==='DELETE'?undefined:{type:'start',status:'terminado',title:'HACK',name:'HACK',amount:1,ids:[],job_id:jid,description:'HACK',client_id:ids.clients};
  const r=await api(Bk,m,res+'/'+id+sub,body);
  if(r.s<400&&r.s>=200&&!(m==='DELETE'&&/"gone":1/.test(r.t))&&!(m==='GET'&&r.s===200&&r.t.length<5))flag('XTENANT',`${m} ${res}/${id}${sub} -> ${r.s} ${r.t.slice(0,80)}`)}}
// 2b. create objects referencing A's ids
for(const [res,body] of [['materials',{job_id:jid,description:'HACK',cost:1}],['payments',{job_id:jid,amount:1}],['photos',{job_id:jid,data:'data:image/jpeg;base64,AAAA'}],['worker_pay',{job_id:jid,worker_id:ids.workers,amount:1}],['jobs',{client_id:ids.clients,title:'HACK'}],['quotes',{job_id:jid,items:[]}],['invoices',{job_id:jid}],['ai/review',{job_id:jid}],['ai/quote',{quote_id:qid,messages:[{role:'user',content:'x'}]}],['ai/receipt',{job_id:jid}]]){const r=await api(Bk,'POST',res,body);if(r.s<400)flag('XTENANT-CREATE',`POST ${res} -> ${r.s} ${r.t.slice(0,80)}`)}
// B creates own material/payment then moves it to A's job
const bj=(await api(Bk,'POST','jobs',{title:'mine'})).j;const bm=(await api(Bk,'POST','materials',{job_id:bj.id,description:'m',cost:1})).j;
let r=await api(Bk,'PUT','materials/'+bm.id,{job_id:jid});if(r.s<400){const a2=(await api(A,'GET','bootstrap')).j;if(a2.materials.some(m=>m.id===bm.id))flag('MOVE-INTO-A','material reassigned to A job')}
const bp=(await api(Bk,'POST','payments',{job_id:bj.id,amount:5})).j;r=await api(Bk,'PUT','payments/'+bp.id,{job_id:jid});if(r.s<400){const a2=(await api(A,'GET','bootstrap')).j;if(a2.payments.some(m=>m.id===bp.id))flag('MOVE-INTO-A','payment reassigned to A job')}
const bw=(await api(Bk,'POST','workers',{name:'w'})).j;r=await api(Bk,'PUT','jobs/'+jid+'/workers',{ids:[bw.id]});
// B own job: set client_id to A's client
r=await api(Bk,'PUT','jobs/'+bj.id,{client_id:ids.clients});if(r.s<400)flag('CLIENT-REF','job -> A client accepted '+r.s);
// mass assignment
r=await api(Bk,'PUT','clients/'+(await api(Bk,'POST','clients',{name:'c'})).j.id,{company_id:'x',id:'y',name:'ok'});
// 3. after-state diff
const after=await snap();if(before!==after)flag('A-DATA-CHANGED','export differs after attacks');
// 4. public routes
for(const p of ["/q/'%20or%201=1--",'/q/'+'a'.repeat(5000),'/i/../../etc/passwd','/request/%00','/q/<script>']){const r=await raw('', 'GET',p);if(r.s>=500)flag('PUBLIC-5XX',p.slice(0,40)+' '+r.s)}
console.log('findings',findings.length);fs.writeFileSync('/tmp/atk1.txt',findings.join('\n'));
