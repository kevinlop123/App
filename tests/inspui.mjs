import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
const {chromium}=require('playwright');const {seed}=await import('/tmp/seed.mjs');
const {s,A}=await seed(4936,{empty:true});let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
const w=await A('POST','workers',{name:'Ines Insp',skill:'Inspector'});
let r=await A('POST','users',{email:'insp@test.co',name:'Ines',password:'secret123',roles:['inspector'],worker_id:w.id});ok(!r.error,'crear inspector',r);
const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:844}});const p=await cx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await cx.addCookies([{name:'lt',value:'t',url:s.origin}]);
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=insp@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
await cx.addCookies([{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);await p.goto(s.origin+'/admin');await p.waitForTimeout(1500);
let t=await p.locator('body').innerText();
ok(/mis inspecciones/i.test(t)&&!/mi cuenta/i.test(t)&&!/cerrar sesión/i.test(t),'lista sin cuenta: '+t.slice(0,160));
ok(await p.locator('#nav button').count()===2&&/Yo/.test(await p.locator('#nav').innerText()),'barra Inspecciones/Yo');
await p.click('#nav button[data-id=yo]');await p.waitForTimeout(500);t=await p.locator('body').innerText();
ok(/cerrar sesión/i.test(t)&&/cambiar contraseña/i.test(t)&&/guía de uso/i.test(t)&&/Inspector/.test(t)&&!/mis inspecciones/i.test(t),'tab Yo: '+t.slice(0,200));
await p.click('#nav button[data-id=hoy]');await p.waitForTimeout(400);ok(/mis inspecciones/i.test(await p.locator('body').innerText()),'volver a Inspecciones');
await p.screenshot({path:'/tmp/insp.png'});ok(!er.length,'errores '+er);await b.close();console.log(f?'FAILS':'ALL OK');process.exit(0)
