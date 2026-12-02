import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4931,{});
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
const br=await chromium.launch();const c=await br.newContext({viewport:{width:430,height:900}});await c.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(s.origin+'/admin');await p.waitForTimeout(1500);
const seen=await p.evaluate(()=>{const t=document.getElementById('tour');return t?t.innerText:''});
const titles=await p.evaluate(()=>TOUR_OWNER.map(x=>x.t));
for(const t of ['Tus textos editables','Términos y condiciones','Instrucciones de pago','Mensaje al cliente y pie de página','Datos de tu empresa e instrucciones para la IA'])ok(titles.includes(t),'step '+t);
await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove();tourOn=false;startTour(false)});await p.waitForTimeout(500);
const seenT=[];for(let i=0;i<30;i++){const h=await p.locator('#tour .tb h3').first().innerText().catch(()=>null);if(!h)break;seenT.push(h);const b=p.locator('#tnext');if(!await b.count())break;const last=await b.innerText();await b.click();await p.waitForTimeout(200);if(/Empezar/.test(last))break}
let n=seenT.filter(x=>/Términos y condiciones/.test(x)).length;ok(seenT.length>=14,'walked '+seenT.length);
ok(n>=1,'terms step shown while walking');ok(!errs.length,'no errors '+errs);await br.close();console.log(f?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300)
