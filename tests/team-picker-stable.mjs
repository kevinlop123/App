import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4872,{empty:true});
for(const n of ['Zed','Ana','Mia','Bob'])await A('POST','workers',{name:n});
const c=await A('POST','clients',{name:'Ana C',address:'1 Main St'});const j=await A('POST','jobs',{title:'P',client_id:c.id,date:'2026-12-01',time:'09:00'});const q=await A('POST','quotes',{job_id:j.id});await s.DB.prepare("update quotes set status='accepted' where id=?").bind(q.id).run();
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1024,height:768},hasTouch:true});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.locator('nav button[data-id=trabajos]').click();await p.waitForTimeout(400);await p.locator('.card.tap').first().click();await p.waitForTimeout(500);
await p.locator('[data-act=jtab][data-id=eq]').click();await p.waitForTimeout(400);
const names=()=>p.$$eval('.tp-row b',e=>e.map(x=>x.textContent).join(','));
console.log(await p.locator('.jtabs').innerText(),'|',(await p.locator('[role=tabpanel]').innerText()).slice(0,200));const a=await names();await p.locator('.tp-row').nth(2).click();await p.waitForTimeout(150);const m=await names();await p.waitForTimeout(1200);const z=await names();
console.log(a,'|',m,'|',z,'| on',await p.locator('.tp-row.on').count());
await b.close();process.exit(0)
