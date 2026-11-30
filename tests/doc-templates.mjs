import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4901,{});
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
const raw=(p,o={})=>fetch(s.origin+p,{headers:{cookie:'lt=t; '+sid},...o});
const bs=await A('GET','bootstrap');ok(bs.cfg.doc_tpl==='classic'&&bs.cfg.doc_lic===1,'defaults');
for(const tpl of ['classic','modern','minimal'])for(const font of ['sans','serif'])for(const kind of ['q','inv']){
 const r=await raw(`/api/admin/docpreview?kind=${kind}&tpl=${tpl}&font=${font}&footer=${encodeURIComponent('Gracias por confiar en nosotros ñ á')}&lic=0`);const b=Buffer.from(await r.arrayBuffer());ok(r.status===200&&b.slice(0,4).toString()==='%PDF'&&b.length>1500,`pdf ${tpl}/${font}/${kind} ${b.length}`)}
let r=await A('PUT','cfg',{doc_tpl:'modern',doc_font:'serif',doc_footer:'Pie de prueba',doc_lic:0});ok(r.cfg.doc_tpl==='modern'&&r.cfg.doc_font==='serif'&&r.cfg.doc_footer==='Pie de prueba'&&r.cfg.doc_lic===0,'saved');
r=await A('PUT','cfg',{doc_tpl:'evil',doc_font:'comic'});ok(r.cfg.doc_tpl==='modern'&&r.cfg.doc_font==='serif','invalid ignored');
// public pages use it
const j=bs.jobs.find(x=>x.title==='Instalar azulejo en baño');
await A('POST','jobs/'+j.id+'/sign',{name:'Maria Gomez',sig:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='});
const L=await A('GET','invoices');const arr=Array.isArray(L)?L:L.arr;const tk=(await s.DB.prepare('select token from invoices where id=?').bind(arr[0].id).first()).token;
const h=await (await fetch(s.origin+'/i/'+tk,{headers:{cookie:'lt=t','user-agent':'Mozilla/5.0'}})).text();ok(h.includes('Georgia')&&h.includes('Pie de prueba'),'invoice page font+footer');
const pdf=await raw('/api/admin/invoices/'+arr[0].id+'/pdf');ok(pdf.status===200,'real invoice pdf');
await s.DB.prepare("update quotes set status='sent'").run();const qs=(await s.DB.prepare('select token from quotes limit 1').first()).token;const qh=await (await fetch(s.origin+'/q/'+qs,{headers:{cookie:'lt=t','user-agent':'Mozilla/5.0'}})).text();ok(qh.includes('Georgia')&&qh.includes('Pie de prueba'),'quote page font+footer');
const br=await chromium.launch();const c=await br.newContext({viewport:{width:430,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});
await p.evaluate(()=>settingsSheet());await p.waitForTimeout(300);await p.evaluate(()=>{document.querySelectorAll('details.acc').forEach(d=>d.open=true)});
ok(await p.locator('#c_doc_tpl').count()===1&&await p.locator('#pv_q').count()===1,'settings ui');
await p.selectOption('#c_doc_tpl','minimal');await p.fill('#c_doc_footer','UI pie');await p.click('#fs');await p.waitForTimeout(900);
const cfg=await A('GET','bootstrap');ok(cfg.cfg.doc_tpl==='minimal'&&cfg.cfg.doc_footer==='UI pie','ui saved');ok(!errs.length,'no errors '+errs);
await br.close();console.log(f?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300)
