import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
const {chromium}=require('playwright');const {seed}=await import('/tmp/seed.mjs');
const {s}=await seed(4933,{empty:true});const b=await chromium.launch();let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
for(const rm of ['no-preference','reduce']){const cx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm});await cx.addCookies([{name:'lt',value:'t',url:s.origin}]);const p=await cx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(s.origin+'/');await p.waitForTimeout(600);
await p.evaluate(()=>scrollTo(0,document.querySelector('#pricing').offsetTop));await p.waitForTimeout(2200);
const o=await p.evaluate(()=>({li:[...document.querySelectorAll('.plan li')].every(l=>+getComputedStyle(l).opacity===1),pg:document.getElementById('prog').style.transform,sh:document.querySelector('nav').classList.contains('sh'),cards:[...document.querySelectorAll('.plan')].every(c=>+getComputedStyle(c).opacity===1)}));
ok(o.li,rm+' li visibles');ok(o.cards,rm+' cards visibles');ok(o.sh,'nav sombra');ok(/scaleX\(0\.\d/.test(o.pg)||/scaleX\(1/.test(o.pg),'progreso '+o.pg);
await p.evaluate(()=>scrollTo(0,document.querySelector('.chat').getBoundingClientRect().top+scrollY-200));await p.waitForTimeout(3500);
ok(await p.evaluate(()=>[...document.querySelectorAll('.chat .msg')].every(m=>+getComputedStyle(m).opacity===1)),rm+' chat visible');
await p.evaluate(()=>scrollTo(0,document.querySelector('.stage').offsetTop+document.querySelector('#how').offsetTop-100));await p.waitForTimeout(1500);
ok(await p.evaluate(()=>+getComputedStyle(document.querySelector('.stage .snip')).opacity===1),rm+' snip visible');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),rm+' sin scroll horizontal');ok(er.length===0,'errores '+er);}
await b.close();console.log(f?'FAILS':'ALL OK');process.exit(0)
