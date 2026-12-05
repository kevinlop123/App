import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('playwright');const {seed}=await import('./_seed.mjs');
const {s}=await seed(4963,{});const b=await chromium.launch();
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
const cx=await b.newContext({viewport:{width:375,height:500}});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);
const p=await cx.newPage();await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.evaluate(()=>[...document.querySelectorAll('nav button')][2].click());await p.waitForTimeout(600);
const st=()=>p.evaluate(()=>{const f=document.querySelector('.fab');return{hide:document.body.classList.contains('fabhide'),y:Math.round(f.getBoundingClientRect().top),sh:document.documentElement.scrollHeight}});
console.log('top',await st(),await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.scrollHeight>e.clientHeight+20&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>e.tagName+'#'+e.id+'.'+e.className)));
await p.mouse.move(100,300);await p.mouse.wheel(0,300);await p.waitForTimeout(600);console.log('down',await st());
await p.mouse.wheel(0,-120);await p.waitForTimeout(600);console.log('up',await st());
await b.close();process.exit(0)
