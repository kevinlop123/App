import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4875,{empty:true});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const w1=await A('POST','workers',{name:'Tec Uno'}),w2=await A('POST','workers',{name:'Tec Dos'});
await A('POST','users',{email:'t1@t.co',password:'secret123',role:'worker',worker_id:w1.id});
const login=async em=>{const r=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const B=async(ck,m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+ck},body:b?JSON.stringify(b):undefined});let j={};try{j=await x.json()}catch(e){}return Object.assign(Array.isArray(j)?{arr:j}:j,{_s:x.status})};
const c=await A('POST','clients',{name:'Cliente Firma',address:'9 Elm St',lang:'es'});
const j=await A('POST','jobs',{title:'Cambiar grifo',client_id:c.id,date:'2030-01-02'});await A('PUT','jobs/'+j.id,{status:'agendado'});
const j2=await A('POST','jobs',{title:'Otro',client_id:c.id});
const q=await A('POST','quotes',{job_id:j.id});await A('PUT','quotes/'+q.id,{items:[{description:'Grifo nuevo',detail:'Cromado',qty:1,price:123.45},{description:'Mano de obra',qty:2,price:99}]});
await s.DB.prepare("update quotes set status='accepted' where id=?").bind(q.id).run();
await A('PUT','jobs/'+j.id+'/workers',{ids:[w1.id]});
await A('POST','photos',{job_id:j.id,data:'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='});
const wo=await A('GET','jobs/'+j.id+'/workorder');ok(wo.url&&wo.token&&!wo.signed,'workorder create');
let pg=await raw('/w/'+wo.token);let html=await pg.text();ok(pg.status===200&&html.includes('Grifo nuevo')&&html.includes('Firma del cliente'),'public wo page');ok(!/123\.45|\$|198/.test(html.replace(/<style[\s\S]*?<\/style>/,'').replace(/<script[\s\S]*?<\/script>/,'')),'no prices on wo');
ok((await raw('/w/nonexistenttoken')).status===404,'wo 404');
// bad sign
let r=await raw('/w/'+wo.token+'/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'',sig:PNG})});ok(r.status===400,'bad sign name');
r=await raw('/w/'+wo.token+'/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'X',sig:'data:text/html;base64,AAAA'})});ok(r.status===400,'bad sign type');
// worker cannot sign other job, can sign own
const ck=await login('t1@t.co');
ok((await B(ck,'POST','jobs/'+j2.id+'/sign',{name:'A',sig:PNG}))._s===403,'worker other job');
ok((await B(ck,'GET','jobs/'+j2.id+'/workorder'))._s===403,'worker wo other job');
// sign via public link
r=await raw('/w/'+wo.token+'/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Cliente Firma',sig:PNG})});ok(r.status===200,'link sign '+r.status);
r=await raw('/w/'+wo.token+'/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Otro',sig:PNG})});ok(r.status===409,'double sign');
const bs=await A('GET','bootstrap');ok(bs.jobs.find(x=>x.id===j.id).status==='terminado','job terminado');ok(bs.wo.find(x=>x.job_id===j.id).signed,'bootstrap wo');ok(!JSON.stringify(bs.wo).includes('base64'),'no sig in bootstrap');
const inv=await A('GET','invoices');ok((inv.arr||inv).length===1,'invoice auto '+JSON.stringify(inv).slice(0,100));
pg=await raw('/w/'+wo.token);html=await pg.text();ok(html.includes('Firmada por')&&html.includes('/p/'),'signed page shows photos link');
const pt=html.match(/\/p\/([\w-]+)/)[1];const gal=await raw('/p/'+pt);const gh=await gal.text();ok(gal.status===200&&/\/p\/[\w-]+\/[\w-]+/.test(gh),'gallery');
const pid=gh.match(/\/p\/[\w-]+\/([\w-]+)"/)[1];const im=await raw('/p/'+pt+'/'+pid);ok(im.status===200&&im.headers.get('content-type')==='image/jpeg','image');
ok((await raw('/p/'+pt+'/zzz')).status===404&&(await raw('/p/badtoken')).status===404,'p 404');
const ivs=await A('GET','invoices');const ivTok=(await s.DB.prepare('select token from invoices limit 1').first()).token;const ip=await (await raw('/i/'+ivTok)).text();ok(ip.includes('/p/'+pt),'invoice has photo link');
// worker own job sign (j2 assigned to w1)
await A('PUT','jobs/'+j2.id+'/workers',{ids:[w1.id]});ok((await B(ck,'POST','jobs/'+j2.id+'/sign',{name:'Cli',sig:PNG}))._s===200,'worker signs own job');
// UI: owner signs j via sheet
const j3=await A('POST','jobs',{title:'Pintar',client_id:c.id});await A('PUT','jobs/'+j3.id,{status:'agendado'});
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);
await p.locator('nav button[data-id=trabajos]').click();await p.waitForTimeout(400);await p.locator('.card.tap',{hasText:'Pintar'}).first().click();await p.waitForTimeout(500);
ok(await p.locator('[data-act=wosign]').count()===1,'wosign btn');await p.locator('[data-act=wosign]').click();await p.waitForTimeout(400);
const bb=await p.locator('#sgc').boundingBox();await p.mouse.move(bb.x+30,bb.y+60);await p.mouse.down();await p.mouse.move(bb.x+120,bb.y+100,{steps:8});await p.mouse.move(bb.x+200,bb.y+50,{steps:8});await p.mouse.up();
await p.screenshot({path:'/tmp/sign.png'});await p.click('#sgok');await p.waitForTimeout(1500);
ok((await p.locator('body').innerText()).includes('Firmada por'),'ui signed');
console.log(fails?'FAILS '+fails:'ALL OK');await b.close();await new Promise(r=>setTimeout(r,800));process.exit(fails?1:0)
