import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid,dstr}=await seed(4890,{});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const login=async em=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const B=async(ck,m,p,b,mode)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+ck,...(mode?{'x-mode':mode}:{})},body:b?JSON.stringify(b):undefined});let j={};try{j=await x.json()}catch(e){}return Object.assign(Array.isArray(j)?{arr:j}:j,{_s:x.status})};
const ws=(await A('GET','workers')).arr||await A('GET','workers');const W=(await A('GET','bootstrap')).workers;
const w1=W[0],w2=W[1];
const u1=await A('POST','users',{email:'combo@t.co',password:'secret123',roles:['worker','inspector','sales'],worker_id:w1.id});ok(u1.id,'create combo user');
const u2=await A('POST','users',{email:'lead@t.co',password:'secret123',roles:['lead'],worker_id:w2.id});ok(u2.id,'create lead');
const u3=await A('POST','users',{email:'w@t.co',password:'secret123',roles:['worker'],worker_id:w2.id});ok(u3.id,'create worker');
const ul=await A('GET','users');const L=ul.arr||ul;const cu=L.find(x=>x.email==='combo@t.co');ok(cu.role==='worker'&&cu.extra.join()==='inspector,sales','users GET extra '+JSON.stringify(cu));
const bs=await A('GET','bootstrap');const j1=bs.jobs[0];
await A('PUT','jobs/'+j1.id+'/workers',{ids:[w1.id]});
await A('PUT','jobs/'+j1.id+'/inspection',{worker_id:w1.id,date:dstr(1)});
const ck=await login('combo@t.co');
let b=await B(ck,'GET','bootstrap');ok(b.me.role==='worker'&&b.me.roles.length===3,'combo default worker '+JSON.stringify(b.me));
b=await B(ck,'GET','bootstrap',null,'inspector');ok(b.me.role==='inspector'&&b.insp.length===1,'mode inspector');
b=await B(ck,'GET','bootstrap',null,'sales');ok(b.me.role==='sales'&&b.jobs.length===0&&b.services.length>=0,'mode sales empty');
b=await B(ck,'GET','bootstrap',null,'lead');ok(b.me.role==='worker','mode lead not allowed -> base');
let r=await B(ck,'POST','clients',{name:'Cliente Mio'},'sales');ok(r._s===200&&r.id,'sales creates client');
b=await B(ck,'GET','bootstrap',null,'sales');ok(b.clients.length===1,'sales sees own client');
r=await B(ck,'GET','quotes',null,'worker');ok(r._s===403,'worker cannot quotes');
const ckw=await login('w@t.co');b=await B(ckw,'GET','bootstrap',null,'sales');ok(b.me.role==='worker'&&!b.me.roles,'single role ignores x-mode');
r=await B(ckw,'POST','clients',{name:'x'},'sales');ok(r._s===403,'worker x-mode sales write denied');
const ckl=await login('lead@t.co');
b=await B(ckl,'GET','bootstrap');ok(b.me.role==='lead'&&b.jobs.length>=4&&b.quotes.length===0&&b.items.length===0&&b.payments.length===0&&b.worker_pay.length===0,'lead bootstrap');
ok(!JSON.stringify(b).match(/est_value|pay_rate|"price"/),'lead no money fields');
ok(b.jobs.every(j=>!('est_value' in j)),'lead jobs no est_value');
ok(b.jobs.find(j=>j.id===j1.id).tasks.length>=0&&Array.isArray(b.jobs[0].team),'lead tasks/team');
r=await B(ckl,'PUT','jobs/'+j1.id,{status:'proceso'});ok(r._s===200,'lead sets status');
r=await B(ckl,'PUT','jobs/'+j1.id,{title:'hack'});ok(r._s===403,'lead cannot edit title');
r=await B(ckl,'PUT','jobs/'+j1.id,{status:'cobrado'});ok(r._s===403,'lead cannot cobrado');
for(const [m,p] of [['GET','quotes'],['GET','users'],['GET','invoices'],['GET','payroll'],['POST','clients'],['GET','cfg'],['PUT','jobs/'+j1.id+'/inspection']])ok((await B(ckl,m,p,m==='GET'?null:{name:'x'}))._s===403,'lead forbidden '+m+' '+p);
r=await B(ckl,'GET','jobs/'+j1.id+'/photos');ok(r._s===200,'lead photos');
// edit roles
r=await A('PUT','users/'+u3.id,{roles:['worker','lead'],worker_id:w2.id});ok(r.ok,'edit roles');
const ck2=await login('w@t.co');b=await B(ck2,'GET','bootstrap');ok(b.me.roles&&b.me.roles.join()==='worker,lead','edited roles '+JSON.stringify(b.me.roles));
b=await B(ck2,'GET','bootstrap',null,'lead');ok(b.me.role==='lead','switch to lead');
r=await A('PUT','users/'+u3.id,{roles:['office']});ok(r.ok,'to office');
const ck3=await login('w@t.co');b=await B(ck3,'GET','bootstrap');ok(b.me.role==='office','now office');
r=await A('PUT','users/'+u3.id,{roles:[]});ok(r._s===400,'empty roles rejected');
r=await A('POST','users',{email:'x@t.co',password:'secret123',roles:['inspector'],worker_id:'nope'});ok(r._s===400,'bad worker');
// UI
const br=await chromium.launch();
const mk=async(cookie)=>{const c=await br.newContext({viewport:{width:430,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:cookie.split('=')[0],value:cookie.split('=').slice(1).join('='),url:s.origin}]);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});return {p,errs}};
{const {p,errs}=await mk(ck);
 ok(await p.locator('.rpick button').count()===3,'ui picker 3');
 await p.click('.rpick [data-id=inspector]');await p.waitForTimeout(900);ok((await p.innerText('#app')).toLowerCase().includes('mis inspecciones'),'ui inspector view');
 await p.click('.rpick [data-id=sales]');await p.waitForTimeout(900);ok(await p.locator('.rpick .on').innerText()==='Cotizar','ui sales view');
 ok(await p.evaluate(()=>localStorage.getItem('opx_mode'))==='sales','mode persisted');
 await p.reload();await p.waitForTimeout(1200);ok(await p.locator('.rpick .on').innerText()==='Cotizar','mode after reload');
 ok(errs.length===0,'ui errors '+errs.join('|'));await p.screenshot({path:'/tmp/perm_combo.png'})}
{const {p,errs}=await mk(ckl);
 ok((await p.innerText('#app')).toLowerCase().includes('hoy'),'lead ui hoy');
 await p.evaluate(()=>{tab='equipo';render()});await p.waitForTimeout(400);ok((await p.innerText('#app')).includes('Horas hoy'),'lead equipo hours');
 await p.evaluate(()=>{tab='hoy';render()});await p.waitForTimeout(300);
 const jid=await p.evaluate(()=>D.jobs.find(j=>['agendado','proceso'].includes(j.status)).id);
 await p.evaluate(id=>{IV=id;render()},jid);await p.waitForTimeout(600);const t=(await p.innerText('#app')).toLowerCase();ok(t.includes('tareas')&&t.includes('equipo')&&!/\$\d/.test(t),'lead job detail no $');
 await p.click('[data-act=lstatus][data-type=terminado]');await p.waitForTimeout(900);
 ok((await B(ckl,'GET','bootstrap')).jobs.find(j=>j.id===jid).status==='terminado','ui lead status saved');
 ok(errs.length===0,'lead ui errors '+errs.join('|'));await p.screenshot({path:'/tmp/perm_lead.png'})}
{const {p,errs}=await mk(sid);await p.evaluate(()=>showUsers());await p.waitForTimeout(700);ok((await p.innerText('#sheet')).includes('Técnico + Inspector + Vendedor'),'users list labels');
 await p.click('[data-act=usernew]');await p.waitForTimeout(500);ok(await p.locator('.rk').count()===5,'checkboxes 5');
 await p.fill('#ue','nuevo@t.co');await p.fill('#up','secret123');await p.check('.rk[value=inspector]');await p.selectOption('#uw',w1.id);await p.click('#usv');await p.waitForTimeout(1200);
 const ul2=(await A('GET','users'));const n=(ul2.arr||ul2).find(x=>x.email==='nuevo@t.co');ok(n&&n.role==='worker'&&n.extra.join()==='inspector','ui created combo');
 ok(errs.length===0,'owner ui errors '+errs.join('|'))}
await br.close();console.log(fails?'FAILS '+fails:'ALL OK');setTimeout(()=>process.exit(0),400)
