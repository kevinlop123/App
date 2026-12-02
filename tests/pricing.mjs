import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
const {chromium}=require('playwright');const {seed}=await import('/tmp/seed.mjs');
const {s}=await seed(4931,{empty:true});const b=await chromium.launch();let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
for(const [w,h,n] of [[390,844,'m'],[1280,900,'d']]){const cx=await b.newContext({viewport:{width:w,height:h},locale:'es-US'});await cx.addCookies([{name:'lt',value:'t',url:s.origin}]);const p=await cx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));
await p.goto(s.origin+'/');await p.waitForSelector('#pricing');await p.evaluate(()=>document.querySelectorAll('.rv').forEach(e=>e.classList.add('in')));
ok(await p.locator('.plan').count()===3,'3 planes');
const t=await p.locator('.plan .price.mo').allInnerTexts();ok(t.join('|').includes('$25')&&t.join('|').includes('$39')&&t.join('|').includes('$50'),'precios '+t);
await p.click('#by');const y=await p.locator('.plan .price.yr:visible').allInnerTexts();ok(y.length===3&&y[0].includes('$21')&&y[1].includes('$33')&&y[2].includes('$42'),'anual '+y);
ok(await p.locator('.plan .fine.yr:visible').first().innerText().then(x=>/250/.test(x)),'texto anual');
const sw=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);ok(sw,'sin scroll horizontal '+n);
await p.locator('#pricing').scrollIntoViewIfNeeded();await p.locator('#pricing').screenshot({path:`/tmp/pricing-${n}.png`});ok(er.length===0,'errores '+er.join(';'));}
await b.close();console.log(f?'FAILS':'ALL OK');process.exit(0)
