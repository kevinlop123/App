import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4874,{empty:true});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const wI=await A('POST','workers',{name:'Ines'}),wS=await A('POST','workers',{name:'Sam'});
await A('POST','users',{email:'i@t.co',password:'secret123',role:'inspector',worker_id:wI.id});await A('POST','users',{email:'s@t.co',password:'secret123',role:'sales',worker_id:wS.id});
const c=await A('POST','clients',{name:'Cli Uno',address:'1 A St',phone:'5551112222'});const j=await A('POST','jobs',{title:'Fuga baño',client_id:c.id});
const login=async em=>{const r=await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const b=await chromium.launch();
const open=async ck=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);return p};
// owner schedules
let p=await open(sid);await p.locator('nav button[data-id=trabajos]').click();await p.waitForTimeout(300);await p.locator('.card.tap').first().click();await p.waitForTimeout(400);
ok(await p.locator('[data-act=inspedit]').count()===1,'owner sees agendar');
await p.locator('[data-act=inspedit]').click();await p.waitForTimeout(300);await p.fill('#f_date','2030-03-04');await p.fill('#f_time','10:00');await p.selectOption('#f_worker_id',wI.id);await p.fill('#f_notes','Revisar tubería');await p.click('#fs');await p.waitForTimeout(1200);
ok((await p.locator('body').innerText()).includes('Revisar tubería'),'inspection shown');
// inspector
p=await open(await login('i@t.co'));
let t=await p.locator('body').innerText();ok(t.includes('Fuga baño')&&t.includes('Pendiente'),'inspector list');ok(!/Dinero|Equipo/.test(await p.locator('#nav').innerText()),'no nav');
await p.locator('[data-act=iopen]').click();await p.waitForTimeout(500);ok(await p.locator('#inotes').count()===1,'detail');
await p.fill('#inotes','Todo revisado');await p.locator('[data-act=idone]').click();await p.waitForTimeout(1200);
ok((await p.locator('body').innerText()).includes('Hecha'),'marked done');
await p.waitForTimeout(500);ok(!/Cargando/.test(await p.locator('#ph').innerText()),'photos loaded');await p.screenshot({path:'/tmp/insp.png'});
// sales
p=await open(await login('s@t.co'));
t=await p.locator('#nav').innerText();ok(/Clientes/.test(t)&&!/Dinero|Equipo/.test(t),'sales nav: '+t.replace(/\n/g,','));
await p.locator('nav button[data-id=trabajos]').click();await p.waitForTimeout(300);ok(!(await p.locator('body').innerText()).includes('Fuga baño'),'sales no owner jobs');
await p.screenshot({path:'/tmp/sales.png'});
console.log(fails?'FAILS '+fails:'ALL OK');await b.close();await new Promise(r=>setTimeout(r,800));process.exit(fails?1:0)
