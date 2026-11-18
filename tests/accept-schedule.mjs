import {seed} from '/tmp/seed.mjs';import {createRequire} from 'module';
const require=createRequire('/home/claude/lee-desktop/');
const {s,A,sid,dstr}=await seed(47994);const {chromium}=require('playwright');
// cliente nuevo + trabajo en propuesta + cotización enviada y aceptada por el link público
const c=await A('POST','clients',{name:'Cliente Acepta',phone:'555',address:'1 Main St'});
const j=await A('POST','jobs',{title:'Trabajo aceptado',client_id:c.id,est_value:3,est_unit:'h'});
const q=await A('POST','quotes',{job_id:j.id});await A('PUT','quotes/'+q.id,{items:[{description:'Mano de obra',qty:1,price:300}]});
const sd=await A('POST','quotes/'+q.id+'/send',{});const tok=sd.url.split('/').pop();
if(tok){const r=await fetch(s.origin+'/q/'+tok+'/respond',{method:'POST',headers:{'content-type':'application/json',cookie:'lt=t',origin:s.origin},body:JSON.stringify({action:'accept',name:'Cliente Acepta'})});console.log('respond',r.status,(await r.text()).slice(0,120))}
const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:844}});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{console.log('dialog',d.message());d.accept()});
await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.click('nav button[data-id=trabajos]');await p.waitForTimeout(400);
await p.locator('.card.jc',{hasText:'Trabajo aceptado'}).click();await p.waitForTimeout(600);
console.log('has agendar btn',await p.locator('[data-act=sched]').count());
await p.locator('[data-act=sched]').first().click();await p.waitForTimeout(400);
console.log('form open',await p.locator('#fs').count());
await p.fill('#f_date',dstr(3));await p.click('#fs');await p.waitForTimeout(1000);
console.log('toast/err:',await p.locator('.toast, #toast').allInnerTexts());
const bs=await A('GET','bootstrap');const jj=(bs.jobs||[]).find(x=>x.id===j.id);console.log('job',jj&&jj.status,jj&&jj.date);
console.log('errs',errs);await p.screenshot({path:'/tmp/acc.png'});await b.close();process.exit(0);
