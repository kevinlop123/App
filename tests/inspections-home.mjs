import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid,dstr}=await seed(4893,{});
const bs=await A('GET','bootstrap');const W=bs.workers;
await A('PUT','jobs/'+bs.jobs[0].id+'/inspection',{worker_id:W[0].id,date:dstr(0),time:'10:00'});
const b=await chromium.launch();const c=await b.newContext({viewport:{width:430,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});
const t=await p.innerText('#app');console.log(/Inspecciones esta semana/i.test(t)?'ok isoon':'FAIL isoon',errs.length?errs:'');
await p.click('#isoon [data-act=job]');await p.waitForTimeout(600);console.log((await p.innerText('#app')).includes('Instalar azulejo')?'ok opens job':'FAIL open');
await b.close();setTimeout(()=>process.exit(0),300)
