import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid,dstr}=await seed(4899,{});
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const login=async em=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const bs=await A('GET','bootstrap');const W=bs.workers;
const jI=bs.jobs.find(x=>x.title==='Cambiar lámpara');
await A('PUT','jobs/'+jI.id+'/inspection',{worker_id:W[1].id,date:dstr(0),time:'10:00'});
const mk=async(ck,mobile)=>{const br=await chromium.launch();const c=await br.newContext({viewport:{width:mobile?430:1280,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=').slice(1).join('='),url:s.origin}]);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});return {br,p}};
{const {br,p}=await mk(sid,false);
 await p.evaluate(()=>{tab='hoy';render()});await p.waitForTimeout(300);
 let t=await p.innerText('#app');ok(t.includes('Inspección: Cambiar lámpara'),'week list shows inspection');
 ok(await p.locator('[data-act=calw]').count()>=1,'filter present');
 await p.selectOption('[data-act=calw]',W[0].id);await p.waitForTimeout(300);
 t=await p.innerText('#app');ok(!t.includes('Inspección: Cambiar lámpara'),'filter hides other worker inspection');
 await p.selectOption('[data-act=calw]',W[1].id);await p.waitForTimeout(300);t=await p.innerText('#app');ok(t.includes('Inspección: Cambiar lámpara'),'filter shows its inspector');
 await p.selectOption('[data-act=calw]','');await p.waitForTimeout(200);
 await p.evaluate(()=>{calOpen=true;selDay=iso(new Date());render()});await p.waitForTimeout(300);
 ok(await p.locator('.calpanel .cal .d u').count()>=1,'calendar cell marker');
 ok((await p.innerText('.calpanel')).includes('Inspección: Cambiar lámpara'),'agenda panel lists inspection');
 await p.locator('.calpanel [data-act=job]').last().click();await p.waitForTimeout(500);ok(!p.errs.length,'no errors '+p.errs);await br.close()}
await A('POST','users',{email:'l@t.co',password:'secret123',roles:['lead'],worker_id:W[0].id});
{const {br,p}=await mk(await login('l@t.co'),true);const t=await p.innerText('#app');ok(t.toLowerCase().includes('inspecciones')&&t.includes('Cambiar lámpara'),'lead sees inspections');ok(!p.errs.length,'lead no errors');await br.close()}
console.log(f?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300)
