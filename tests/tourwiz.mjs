import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A}=await seed(4925,{empty:true});let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))}};
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1500);
await p.evaluate(()=>{document.getElementById('tour')?.remove();window.tourOn=false});
await p.evaluate(()=>{tourOn=false;startTour(false)});await p.waitForTimeout(500);
const tabs=new Set(),titles=[];let n=0;
for(;n<40;n++){const h=await p.locator('#tour h3').innerText().catch(()=>null);if(!h)break;titles.push(h);tabs.add(await p.evaluate(()=>tab));
 const sp=await p.evaluate(()=>{const e=document.querySelector('#tour .sp');return e?e.getBoundingClientRect().width:0});
 if(/Tu logo|Términos y condiciones|Usuarios y permisos/.test(h))ok(sp>10,'resalta elemento en: '+h,sp);
 const last=await p.locator('#tnext').innerText();await p.click('#tnext');await p.waitForTimeout(450);if(last==='Empezar')break}
console.log('pasos',n+1);
for(const t of ['clientes','trabajos','equipo','analisis','empresa'])ok(tabs.has(t),'visita pantalla '+t,[...tabs]);
ok(titles.some(t=>/Tu logo/.test(t))&&titles.some(t=>/Color y datos/.test(t))&&titles.some(t=>/Términos/.test(t)),'explica logo, color y términos',titles);
// wizard
await p.waitForTimeout(400);let t=await p.locator('#sheet').innerText();ok(/Tu logo/.test(t),'wizard abre en logo',t.slice(0,80));
await p.click('#wsk');await p.waitForTimeout(300);t=await p.locator('#sheet').innerText();ok(/color de marca/.test(t),'omitir logo -> color');
await p.evaluate(()=>{const i=document.getElementById('wcol');i.value='#16a34a';i.dispatchEvent(new Event('input'))});await p.click('#wgo');await p.waitForTimeout(700);
t=await p.locator('#sheet').innerText();ok(/Términos y depósito/.test(t),'color guardado -> términos');
await p.click('#wt1');const v=await p.inputValue('#wte');ok(/50%/.test(v),'plantilla con 50%',v.slice(0,60));ok(await p.inputValue('#wdp')==='50','depósito 50 por defecto');
await p.click('#wgo');await p.waitForTimeout(900);
const bs=await A('GET','bootstrap');ok((bs.company.color||'').toLowerCase()==='#16a34a','color en servidor',bs.company.color);ok(/depósito del 50%/.test(bs.company.terms_es||''),'términos es guardados');ok(+(bs.cfg||{}).dep_pct===50,'dep_pct 50',bs.cfg&&bs.cfg.dep_pct);
// skip all flow: reopen from Empresa
await p.evaluate(()=>startWizard());await p.waitForTimeout(300);await p.click('#wsk');await p.click('#wsk');await p.waitForTimeout(200);await p.click('#wsk');await p.waitForTimeout(300);ok(!(await p.locator('#sheet .sheet').count()),'omitir todo cierra');
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200)
