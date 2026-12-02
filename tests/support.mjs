import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A}=await seed(4921,{empty:true});
let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))}};
let r=await A('GET','support');ok(r.tickets&&r.tickets.length===0,'lista vacía',r);
ok(r.staff===false||r.staff===true,'flag staff presente',r);
r=await A('POST','support',{subj:'a',body:'x'});ok(r.error==='short'||r.s===400,'corto rechazado',r);
r=await A('POST','support',{cat:'bug',subj:'No envía cotización',body:'Toco enviar y no pasa nada en el iPad.'});ok(r.ok===1,'crea ticket',r);
r=await A('GET','support');ok(r.tickets.length===1&&r.tickets[0].subj==='No envía cotización'&&!r.tickets[0].reply,'ticket listado',r);
const ik=await A('GET','support/inbox');
console.log('staff?',r.staff,'inbox',JSON.stringify(ik).slice(0,160));
if(r.staff){const key=ik.tickets[0].key;
 let x=await A('POST','support/reply',{key,reply:'Ya lo revisamos, prueba de nuevo.'});ok(x.ok===1,'responde',x);
 x=await A('GET','support');ok(x.tickets[0].reply&&x.unread===1,'cliente ve respuesta sin leer',x);
 await A('POST','support/seen',{});x=await A('GET','support');ok(x.unread===0,'marcado leído',x);
 x=await A('POST','support/reply',{key:'tk:zz:1',reply:'x'});ok(x.s===400||x.error==='bad_key','key inválida',x);
 x=await A('GET','support/companies');ok(x.companies&&x.companies.length>=1,'empresas',x);
 x=await A('POST','support/reply',{key,close:true});x=await A('GET','support/inbox');ok(x.tickets[0].st==='closed','cierra',x)}
else ok(ik.s===403||ik.error==='forbidden','no staff = 403',ik);
// UI
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844}});const sid=(await A('GET','bootstrap'))&&null;
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200);
