import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid,dstr}=await seed(4895,{});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const login=async em=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const B=async(ck,m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+ck},body:b?JSON.stringify(b):undefined});let j={};try{j=await x.json()}catch(e){}return Object.assign(Array.isArray(j)?{arr:j}:j,{_s:x.status})};
const bs=await A('GET','bootstrap');const W=bs.workers;const w1=W.find(x=>x.name==='Pedro Ruiz');const bt=t=>bs.jobs.find(x=>x.title===t);const jobs=[bt('Instalar azulejo en baño'),bt('Arreglar fuga cocina'),bt('Cambiar lámpara'),bt('Pintar sala')];await A('PUT','jobs/'+jobs[3].id,{date:dstr(3)});
await A('POST','users',{email:'t@t.co',password:'secret123',roles:['worker'],worker_id:w1.id});
await A('POST','users',{email:'l@t.co',password:'secret123',roles:['lead'],worker_id:W[0].id});
const j=jobs[0];await A('PUT','jobs/'+j.id+'/workers',{ids:[w1.id]});
const ck=await login('t@t.co'),cl=await login('l@t.co');
const T=async ty=>{const r=await B(ck,'POST','jobs/'+j.id+'/track',{type:ty});if(process.env.DBG)console.log(ty,JSON.stringify(r));return r};console.log('ck',ck.slice(0,20),JSON.stringify(await B(ck,'GET','bootstrap')).slice(0,150));
ok((await T('lunchout'))._s===400,'lunchout needs entry');
ok((await T('start'))._s===200,'start');
ok((await T('lunchin'))._s===400,'lunchin needs lunchout');
ok((await T('lunchout'))._s===200,'lunchout');
ok((await T('lunchout')).dup===1,'dup lunchout');
ok((await T('lunchin'))._s===200,'lunchin');
const ago=h=>new Date(Date.now()-h*36e5).toISOString();
const setAt=async(ty,h)=>s.DB.prepare("update job_events set at=? where job_id=? and type=?").bind(ago(h),j.id,ty).run();
await setAt('start',4);await setAt('lunchout',3);await setAt('lunchin',2.5);
let r=await T('out');ok(r._s===200&&Math.abs(+r.hours-3.5)<0.05,'out subtracts lunch '+r.hours);
// open lunch at out auto-closes
const j2=jobs[1];await A('PUT','jobs/'+j2.id+'/workers',{ids:[w1.id]});
const T2=ty=>B(ck,'POST','jobs/'+j2.id+'/track',{type:ty});
await T2('start');await T2('lunchout');
await s.DB.prepare("update job_events set at=? where job_id=? and type='start'").bind(ago(3),j2.id).run();await s.DB.prepare("update job_events set at=? where job_id=? and type='lunchout'").bind(ago(1),j2.id).run();
r=await T2('out');ok(r._s===200&&Math.abs(+r.hours-2)<0.05,'open lunch closed at out '+r.hours);
const ev=(await s.DB.prepare("select type,detail from job_events where job_id=? and type='lunchin'").bind(j2.id).all()).results;ok(ev.length===1&&ev[0].detail==='auto','auto lunchin');
// fix
r=await B(ck,'POST','jobs/'+j.id+'/lunch',{worker_id:w1.id,minutes:60});ok(r._s===403,'worker cannot fix');
r=await B(cl,'POST','jobs/'+j.id+'/lunch',{worker_id:w1.id,minutes:60});ok(r._s===200,'lead fixes');
let d=(await s.DB.prepare("select detail from job_events where job_id=? and type='out'").bind(j.id).first()).detail;ok(Math.abs(+d-3)<0.05,'fixed hours '+d);
r=await A('POST','jobs/'+j.id+'/lunch',{worker_id:w1.id,minutes:30});ok(r.ok,'owner fixes');d=(await s.DB.prepare("select detail from job_events where job_id=? and type='out'").bind(j.id).first()).detail;ok(Math.abs(+d-3.5)<0.05,'owner fixed '+d);
r=await A('POST','jobs/'+j.id+'/lunch',{worker_id:w1.id,minutes:9999});ok(r._s===400,'bad minutes');
// paid company
await A('PUT','cfg',{lunch_paid:1});
const j3=jobs[2];await A('PUT','jobs/'+j3.id+'/workers',{ids:[w1.id]});
const T3=ty=>B(ck,'POST','jobs/'+j3.id+'/track',{type:ty});await T3('start');await T3('lunchout');await T3('lunchin');
await s.DB.prepare("update job_events set at=? where job_id=? and type='start'").bind(ago(4),j3.id).run();await s.DB.prepare("update job_events set at=? where job_id=? and type='lunchout'").bind(ago(3),j3.id).run();await s.DB.prepare("update job_events set at=? where job_id=? and type='lunchin'").bind(ago(2.5),j3.id).run();
r=await T3('out');ok(Math.abs(+r.hours-4)<0.05,'paid lunch not subtracted '+r.hours);
r=await A('POST','jobs/'+j3.id+'/lunch',{worker_id:w1.id,minutes:30});ok(r._s===400,'fix refused when paid');
await A('PUT','cfg',{lunch_paid:0});
// UI worker button
const j4=jobs[3];await A('PUT','jobs/'+j4.id+'/workers',{ids:[w1.id]});await B(ck,'POST','jobs/'+j4.id+'/track',{type:'start'});
const b=await chromium.launch();const c=await b.newContext({viewport:{width:430,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=').slice(1).join('='),url:s.origin}]);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});
await p.evaluate(id=>{view={type:'job',id};render()},j4.id);await p.waitForTimeout(500);
ok(await p.locator('[data-type=lunchout]').count()===1,'ui lunchout button');
await p.click('[data-type=lunchout]');await p.waitForTimeout(1200);
ok(await p.locator('[data-type=lunchin]').count()===1&&(await p.innerText('#app')).includes('En almuerzo'),'ui lunch running');
await p.click('[data-type=lunchin]');await p.waitForTimeout(1200);ok(await p.locator('[data-type=lunchout]').count()===1,'ui back');
ok(errs.length===0,'errors '+errs.join('|'));
// owner sees fix row
const c2=await b.newContext({viewport:{width:430,height:900}});await c2.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p2=await c2.newPage();await p2.goto(s.origin+'/admin');await p2.waitForTimeout(1300);await p2.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});
await p2.evaluate(id=>{tab='trabajos';view={type:'job',id};render()},j.id);await p2.waitForTimeout(600);
ok((await p2.innerText('#app')).toLowerCase().includes('horas y almuerzo')&&await p2.locator('[data-act=lunchfix]').count()>=1,'owner fix row');
await b.close();console.log(fails?'FAILS '+fails:'ALL OK');setTimeout(()=>process.exit(0),400)
