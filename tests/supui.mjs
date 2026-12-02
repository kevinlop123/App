import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4922,{empty:true});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.evaluate(()=>supportSheet());await p.waitForTimeout(500);
await p.fill('#ss1','No me deja enviar la cotización');await p.fill('#sb1','Toco enviar en el iPad y no pasa nada.');await p.click('#sx1');await p.waitForTimeout(800);
let t=await p.locator('#sheet').innerText();ok(/En espera/.test(t)&&/No me deja enviar/.test(t),'ticket visible: '+t.slice(0,120));
ok(/Bandeja/.test(t),'staff ve bandeja');
await p.click('#sst');await p.waitForTimeout(700);await p.fill('[data-r]','Ya lo arreglamos, prueba otra vez.');await p.click('[data-send]');await p.waitForTimeout(800);
t=await p.locator('#sheet').innerText();ok(/Respuesta:/.test(t),'respuesta en bandeja');
await p.screenshot({path:'/tmp/shots/soporte-bandeja.png'});
await p.evaluate(()=>supportSheet());await p.waitForTimeout(500);await p.screenshot({path:'/tmp/shots/soporte.png'});
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200)
