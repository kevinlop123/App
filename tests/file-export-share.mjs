import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4921,{});
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
const br=await chromium.launch();const c=await br.newContext({viewport:{width:430,height:900},acceptDownloads:true});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);
const url0=p.url();
// 1) share path
await p.evaluate(()=>{window.__sh=null;navigator.canShare=()=>true;navigator.share=async d=>{window.__sh=d.files.map(f=>f.name+':'+f.size)}});
await p.evaluate(()=>getFile('/api/admin/export?fmt=xlsx','x.xlsx'));
const sh=await p.evaluate(()=>window.__sh);ok(sh&&/operix.*\.xlsx:\d{3,}/.test(sh[0]),'share xlsx '+sh);ok(p.url()===url0,'no navigation');
// 2) cancel share
await p.evaluate(()=>{navigator.share=async()=>{const e=new Error('x');e.name='AbortError';throw e}});
await p.evaluate(()=>getFile('/api/admin/export','r.json'));ok(p.url()===url0,'abort ok');
// 3) fallback download
await p.evaluate(()=>{navigator.canShare=undefined});
const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>getFile('/api/admin/export?fmt=csv&t=clients','d.csv'))]);ok(/\.csv$/.test(d.suggestedFilename()),'download '+d.suggestedFilename());
// 4) pdf viewer non-standalone -> new tab
const [pg]=await Promise.all([c.waitForEvent('page'),p.evaluate(async()=>{const j=D.jobs[0];const q=D.quotes[0];openPdf('/api/admin/quotes/'+q.id+'/pdf')})]);ok(!!pg,'pdf opens tab');
ok(!errs.length,'no errors '+errs);await br.close();console.log(f?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300)
