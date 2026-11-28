import {seed} from '/tmp/seed.mjs';
const {s,A,sid}=await seed(4873,{empty:true});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const wI=await A('POST','workers',{name:'Ines Inspector'}),wS=await A('POST','workers',{name:'Sam Sales'}),wT=await A('POST','workers',{name:'Tito Tecnico'});
for(const [em,rl,w] of [['i@t.co','inspector',wI],['s@t.co','sales',wS],['t@t.co','worker',wT]]){const r=await A('POST','users',{email:em,password:'secret123',role:rl,worker_id:w.id});ok(r.id,'user '+rl+JSON.stringify(r))}
const login=async em=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const B=async(ck,m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+ck},body:b?JSON.stringify(b):undefined});let j={};try{j=await x.json()}catch(e){}return Object.assign(Array.isArray(j)?{arr:j}:j,{_s:x.status})};
const ci=await login('i@t.co'),cs=await login('s@t.co');
// owner data
const c=await A('POST','clients',{name:'Dueño Cli',address:'1 A St'});const j=await A('POST','jobs',{title:'Trabajo dueño',client_id:c.id});
await A('POST','services',{name:'Svc',price:50});
// owner schedules inspection
let r=await A('PUT','jobs/'+j.id+'/inspection',{date:'2030-01-05',time:'09:30',worker_id:wI.id,notes:'ver tuberia'});ok(r.ok,'owner sched');
r=await A('PUT','jobs/'+j.id+'/inspection',{date:'bad'});ok(r._s===400,'bad date');
let bs=await A('GET','bootstrap');ok(bs.insp&&bs.insp.length===1,'owner sees insp');
// inspector
bs=await B(ci,'GET','bootstrap');ok(bs.jobs.length===1&&bs.jobs[0].id===j.id,'inspector job');ok(bs.quotes.length===0&&bs.payments.length===0&&bs.services.length===0,'inspector no money');ok(bs.clients.length===1&&bs.insp.length===1,'insp data');
ok((await B(ci,'GET','users'))._s===403,'insp users forbidden');ok((await B(ci,'POST','clients',{name:'x'}))._s===403,'insp clients forbidden');ok((await B(ci,'PUT','jobs/'+j.id,{title:'hack'}))._s===403,'insp job edit forbidden');
r=await B(ci,'PUT','jobs/'+j.id+'/inspection',{done:true,notes:'ok revisado',date:'2031-01-01'});ok(r.ok,'insp done');
bs=await A('GET','bootstrap');ok(bs.insp[0].done&&bs.insp[0].date==='2030-01-05'&&bs.insp[0].notes==='ok revisado','insp done persisted, date unchanged');
const j2=await A('POST','jobs',{title:'Otro',client_id:c.id});ok((await B(ci,'PUT','jobs/'+j2.id+'/inspection',{done:true}))._s===403,'insp other job forbidden');
// sales
bs=await B(cs,'GET','bootstrap');ok(bs.jobs.length===0&&bs.clients.length===0&&bs.services.length>=1,'sales sees nothing of owner '+bs.jobs.length+' '+bs.clients.length+' '+bs.services.length+' '+bs._s);
const sc=await B(cs,'POST','clients',{name:'Cli Venta',address:'2 B St'});ok(sc.id,'sales create client');
ok((await B(cs,'POST','jobs',{title:'x',client_id:c.id}))._s===400,'sales cannot use owner client');
const sj=await B(cs,'POST','jobs',{title:'Trabajo venta',client_id:sc.id});ok(sj.id,'sales create job');
const sq=await B(cs,'POST','quotes',{job_id:sj.id});ok(sq.id,'sales create quote');
ok((await B(cs,'PUT','quotes/'+sq.id,{items:[{description:'A',qty:1,price:100}]})).ok,'sales edit quote');
ok((await B(cs,'POST','quotes',{job_id:j.id}))._s===403,'sales quote on owner job');
ok((await B(cs,'PUT','jobs/'+j.id,{title:'h'}))._s===403,'sales edit owner job');
ok((await B(cs,'GET','users'))._s===403,'sales users forbidden');ok((await B(cs,'POST','payments',{job_id:sj.id,amount:5}))._s===403,'sales payments forbidden');ok((await B(cs,'GET','export'))._s===403,'sales export forbidden');
bs=await B(cs,'GET','bootstrap');ok(bs.jobs.length===1&&bs.clients.length===1&&bs.quotes.length===1&&bs.items.length===1&&bs.payments.length===0,'sales own data only');
ok((await B(cs,'PUT','jobs/'+sj.id+'/inspection',{date:'2030-02-02',worker_id:wI.id})).ok,'sales schedules inspection own job');
ok((await B(cs,'PUT','jobs/'+j.id+'/inspection',{date:'2030-02-02'}))._s===403,'sales sched owner job forbidden');
const pg=await B(ci,'GET','jobs/'+j.id+'/photos');ok(pg._s===200,'insp photos get '+pg._s);const pp=await B(ci,'POST','photos',{job_id:j.id,data:'data:image/jpeg;base64,/9j/4AAQ'});ok(pp._s===200,'insp photo post '+pp._s+JSON.stringify(pp));console.log(fails?'FAILS '+fails:'ALL OK');await new Promise(r=>setTimeout(r,800));process.exit(fails?1:0)
