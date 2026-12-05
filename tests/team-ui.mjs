import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('playwright');const {seed}=await import('./_seed.mjs');
const {s}=await seed(4964,{});const b=await chromium.launch();
const post=(ck,m,p,body)=>fetch(s.origin+'/api/admin/'+p,{method:m,headers:{cookie:'lt=t; '+ck,origin:s.origin,'content-type':'application/json'},body:body?JSON.stringify(body):undefined}).then(r=>r.json().catch(()=>null));
const lg=async(u,pw)=>(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:u,password:pw}).toString()})).headers.get('set-cookie').split(';')[0];
const ck=await lg('lee@test.co','secret123');
const bo=await post(ck,'GET','bootstrap');const w=bo.workers[0];
await post(ck,'POST','users',{email:'maria.lopez',name:'María López',password:'Temporal99',roles:['worker','inspector'],worker_id:w.id});
await post(ck,'POST','users',{email:'carlos@correo.com',name:'Carlos Ruiz',password:'Temporal99',roles:['office']});
const cc=await lg('carlos@correo.com','Temporal99');
let fails=0;const ok=(c,n)=>{if(!c){fails++;console.log('FAIL',n)}else console.log('ok',n)};
const cx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);
const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.evaluate(()=>[...document.querySelectorAll('nav button')].find(x=>/Empresa/.test(x.textContent)).click());await p.waitForTimeout(500);
await p.evaluate(()=>document.querySelector('[data-act="users"]').click());await p.waitForTimeout(900);
await p.screenshot({path:'/tmp/team1.png'});
let h=await p.evaluate(()=>document.querySelector('#app').innerText);
ok(/Usuarios y accesos/.test(await p.evaluate(()=>document.querySelector('#hd').innerText)),'titulo');
ok(/María López/.test(h)&&/Carlos Ruiz/.test(h),'lista de usuarios');
ok(/Debe cambiar su clave/.test(h),'estado pendiente');
ok(/Activo|Invitado/.test(h),'estado dueño/activo');
await p.evaluate(()=>[...document.querySelectorAll('[data-act="member"]')].find(x=>/María/.test(x.textContent)).click());await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/team2.png'});
h=await p.evaluate(()=>document.querySelector('#app').innerText);
ok(/maria\.lopez/.test(h)&&/Reiniciar clave/.test(h)&&/Desactivar acceso/.test(h),'detalle de usuario');
// desactivar
await p.evaluate(()=>document.querySelector('[data-act="usertoggle"]').click());await p.waitForTimeout(400);
await p.screenshot({path:'/tmp/team3.png'});
await p.evaluate(()=>document.querySelector('#cfok').click());await p.waitForTimeout(900);
h=await p.evaluate(()=>document.querySelector('#app').innerText);ok(/Desactivado/.test(h)&&/Reactivar acceso/.test(h),'queda desactivada');
const r=await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=maria.lopez&password=Temporal99'});ok(r.status===403,'desactivada no puede entrar');
// reactivar
await p.evaluate(()=>document.querySelector('[data-act="usertoggle"]').click());await p.waitForTimeout(900);
h=await p.evaluate(()=>document.querySelector('#app').innerText);ok(/Desactivar acceso/.test(h),'reactivada');
// reiniciar clave
await p.evaluate(()=>document.querySelector('[data-act="userpw"]').click());await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#rpok').click());await p.waitForTimeout(900);
await p.screenshot({path:'/tmp/team4.png'});
h=await p.evaluate(()=>document.querySelector('#sheet').innerText);ok(/Clave reiniciada/.test(h)&&/Usuario/.test(h)&&/maria\.lopez/.test(h),'hoja con clave temporal');
await p.evaluate(()=>document.querySelector('#cl').click());await p.waitForTimeout(700);
await p.evaluate(()=>document.querySelector('.back').click());await p.waitForTimeout(400);
h=await p.evaluate(()=>document.querySelector('#app').innerText);ok(/Carlos Ruiz/.test(h),'atrás vuelve a la lista');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'sin scroll horizontal');
// usuario desactivado ya con sesión activa queda fuera
await post(ck,'PUT','users/'+(await post(ck,'GET','users')).find(u=>u.email==='carlos@correo.com').id,{active:false});
ok((await fetch(s.origin+'/api/admin/bootstrap',{headers:{cookie:'lt=t; '+cc}})).status===401,'sesión de usuario desactivado se cae');
// permisos
ok(errs.length===0,'sin errores de consola '+errs.join('|'));
await b.close();s.close();console.log(fails?'FAILED '+fails:'ALL OK');process.exit(fails?1:0);
