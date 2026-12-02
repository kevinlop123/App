import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A}=await seed(4923,{empty:true});
let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))}};
const login=async(em,pw='secret123')=>{const r=await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=${pw}`});return(r.headers.get('set-cookie')||'').split(';')[0]};
// second company
let r=await fetch(s.origin+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'company=Otra+Empresa&name=Ana&email=ana@test.co&password=secret123&trade=handyman&agree=on'});
const ca=await login('ana@test.co'),cl=await login('lee@test.co');ok(ca&&cl,'logins');
const get=(ck,p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t; '+ck,origin:s.origin,'content-type':'application/json',...(o.headers||{})}});
r=await get(ca,'/staff');ok(r.status===302,'no staff: /staff redirige',r.status);
r=await get(cl,'/staff');ok(r.status===200&&/Panel staff/.test(await r.text()),'staff: /staff abre',r.status);
r=await get(ca,'/api/admin/support/companies');ok(r.status===403,'no staff: companies 403',r.status);
r=await get(cl,'/api/admin/support/companies');const co=(await r.json()).companies;ok(co.length===2&&co[0].jobs!==undefined&&co[0].off===false,'lista empresas con stats',co);
const ana=co.find(x=>x.name==='Otra Empresa');
r=await get(cl,'/api/admin/support/suspend',{method:'POST',body:JSON.stringify({cid:ana.id,off:true})});ok(r.status===200,'pausa empresa',r.status);
r=await get(ca,'/api/admin/bootstrap');ok(r.status===403,'empresa pausada: API 403',r.status);
r=await get(ca,'/admin');ok(r.status===403&&/pausada/.test(await r.text()),'empresa pausada: pantalla');
r=await get(cl,'/api/admin/bootstrap');ok(r.status===200,'staff sigue entrando',r.status);
r=await get(cl,'/api/admin/support/suspend',{method:'POST',body:JSON.stringify({cid:(await (await get(cl,'/api/admin/support/companies')).json()).companies.find(x=>x.name!=='Otra Empresa').id,off:true})});ok(r.status===400,'no puede pausar su propia empresa',r.status);
r=await get(cl,'/api/admin/support/suspend',{method:'POST',body:JSON.stringify({cid:ana.id,off:false})});r=await get(ca,'/api/admin/bootstrap');ok(r.status===200,'reactivada entra',r.status);
// UI
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:cl.split('=')[0],value:cl.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await A('POST','support',{cat:'bug',subj:'No envía cotización',body:'Toco enviar y no pasa nada en el iPad.'});
await p.goto(s.origin+'/staff');await p.waitForTimeout(900);let t=await p.locator('main').innerText();ok(/Empresas/.test(t)&&/Mensajes sin responder/.test(t),'resumen',t.slice(0,100));
await p.screenshot({path:'/tmp/shots/staff-resumen.png'});
await p.click('[data-t=emp]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/shots/staff-empresas.png'});
await p.click('[data-t=sop]');await p.waitForTimeout(300);await p.fill('[data-r]','Ya lo arreglamos.');await p.click('[data-send]');await p.waitForTimeout(700);t=await p.locator('main').innerText();ok(/Tu respuesta/.test(t),'responde desde panel');
await p.screenshot({path:'/tmp/shots/staff-soporte.png'});
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200)
