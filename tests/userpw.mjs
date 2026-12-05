// Panel de usuarios: clave temporal, cambio obligatorio en el primer ingreso, reinicio por el jefe, usuario sin correo.
import {createRequire} from 'module';import fs from 'fs';
const require=createRequire(import.meta.url);const {start}=require('./local-server-t.js');
const dir='/tmp/opx-userpw';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47994,token:'t'});
let pass=0,fail=0;const fails=[];const ok=(c,n,x)=>{if(c)pass++;else{fail++;fails.push(n+(x!==undefined?' -> '+String(JSON.stringify(x)).slice(0,200):''))}};
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
const form=b=>({method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(b).toString()});
const sidOf=r=>((r.headers.get('set-cookie')||'').match(/sid=[\w-]+/)||[''])[0];
const su=await raw('/auth/signup',form({company:'Co',name:'Jefe',email:'jefe@co.com',password:'secret123',trade:'plomeria',agree:'on'}));const boss=sidOf(su);
const api=async(ck,m,p,b)=>{const r=await fetch(s.origin+'/api/admin/'+p,{method:m,headers:{cookie:'lt=t; '+ck,origin:s.origin,'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return{s:r.status,b:await r.json().catch(()=>null)}};
const wk=(await api(boss,'POST','workers',{name:'Juan',rate:20})).b;const wid=wk&&wk.id;
ok(!!wid,'worker creado',wk);
// usuario sin correo
let r=await api(boss,'POST','users',{email:'juan.perez',name:'Juan',password:'Temporal99',roles:['worker'],worker_id:wid});ok(r.s===200,'crea usuario sin correo',r);
r=await api(boss,'POST','users',{email:'a b',name:'x',password:'Temporal99',roles:['worker'],worker_id:wid});ok(r.s===400,'usuario con espacio rechazado',r);
r=await api(boss,'POST','users',{email:'juan.perez',name:'x',password:'Temporal99',roles:['worker'],worker_id:wid});ok(r.s===409,'usuario repetido 409',r);
let us=(await api(boss,'GET','users')).b;const ju=us.find(x=>x.email==='juan.perez');ok(ju&&ju.must_change===true,'marcado como pendiente de cambio',ju);
// login con usuario
const login=async(u,p)=>raw('/auth/login',form({email:u,password:p}));
r=await login('juan.perez','mala');ok(r.status===401,'clave mala 401');
r=await login('JUAN.PEREZ','Temporal99');ok(r.status===302,'login con usuario (mayúsculas) ok',r.status);const jsid=sidOf(r);
// bloqueado hasta cambiar
r=await fetch(s.origin+'/admin',{headers:{cookie:'lt=t; '+jsid}});let h=await r.text();ok(r.status===200&&/Crea tu contraseña/.test(h),'/admin pide cambiar clave');
r=await api(jsid,'GET','bootstrap');ok(r.s===403&&r.b.error==='must_change','API bloqueada',r);
// validaciones del cambio
const fc=(a,b)=>raw('/auth/force-change',{...form({new:a,new2:b}),headers:{cookie:'lt=t; '+jsid,origin:s.origin,'content-type':'application/x-www-form-urlencoded'}});
ok(/al menos 8/.test(await (await fc('corta','corta')).text()),'clave corta rechazada');
ok(/no coinciden/.test(await (await fc('NuevaClave1','Otra12345')).text()),'no coinciden');
ok(/distinta/.test(await (await fc('Temporal99','Temporal99')).text()),'igual a la temporal rechazada');
r=await fc('NuevaClave1','NuevaClave1');ok(r.status===302,'cambio ok',r.status);
r=await api(jsid,'GET','bootstrap');ok(r.s===200,'API abierta tras cambiar',r.s);
us=(await api(boss,'GET','users')).b;ok(us.find(x=>x.email==='juan.perez').must_change===false,'ya no pendiente');
ok((await login('juan.perez','Temporal99')).status===401,'clave temporal ya no sirve');ok((await login('juan.perez','NuevaClave1')).status===302,'clave nueva sirve');
// reinicio por el jefe
r=await api(boss,'PUT','users/'+ju.id,{password:'Reinicio77x'});ok(r.s===200,'jefe reinicia',r);
ok((await api(jsid,'GET','bootstrap')).s===401,'sesiones del empleado cerradas');
r=await login('juan.perez','Reinicio77x');const j2=sidOf(r);r=await api(j2,'GET','bootstrap');ok(r.s===403&&r.b.error==='must_change','tras reinicio vuelve a pedir cambio',r);
// sin sesión
r=await raw('/auth/force-change',form({new:'AAAAAAAA1',new2:'AAAAAAAA1'}));ok(r.status===302&&/login/.test(r.headers.get('location')),'sin sesión redirige a login');
// el jefe no queda marcado
ok((await api(boss,'GET','bootstrap')).s===200,'jefe sin bloqueo');
// olvidé mi clave con un usuario sin correo no genera enlace
r=await raw('/auth/forgot',form({email:'juan.perez'}));ok(r.status===200,'forgot no falla con usuario');
console.log(`userpw: pass ${pass} FAIL ${fail}`);if(fail){console.log(fails.join('\n'));process.exit(1)}
s.close();process.exit(0);
