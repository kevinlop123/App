// XSS en la app (admin.html): mete cargas hostiles en todos los campos de texto y recorre las pantallas.
import {seed} from './_seed.mjs';import {createRequire} from 'module';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const {s,A,sid}=await seed(47972,{});
const X='"\'><img src=x onerror=window.__x=(window.__x||0)+1>';const Y='</script><svg onload=window.__x=(window.__x||0)+1>';
const bo=await A('GET','bootstrap');
const c=await A('POST','clients',{name:'Cli'+X,phone:'7725550000',address:'Dir'+X,notes:'N'+X,access:'Acc'+X,equip:'Eq'+X,email:'a@b.co',source:X});
const w=await A('POST','workers',{name:'Obr'+X,skill:'Hab'+X,pay_type:'hour',pay_rate:20});
const j=await A('POST','jobs',{title:'Job'+X+Y,client_id:c.id,est_value:5,est_unit:'h'});await A('PUT','jobs/'+j.id,{notes:'Nota'+X,status:'agendado',date:new Date().toISOString().slice(0,10),time:'08:00',time_end:'10:00'});await A('PUT','jobs/'+j.id+'/workers',{ids:[w.id]});
await A('POST','materials',{job_id:j.id,description:'Mat'+X,cost:5});await A('POST','payments',{job_id:j.id,amount:5,method:'Efec'+X,notes:X});
const q=await A('POST','quotes',{job_id:j.id});await A('PUT','quotes/'+q.id,{items:[{description:'It'+X,detail:'Det'+X,qty:1,price:10}],notes:X});await A('POST','quotes/'+q.id+'/send',{});
await A('POST','services',{name:'Svc'+X,price:5});await A('PUT','jobs/'+j.id+'/inspection',{date:new Date().toISOString().slice(0,10),time:'09:00',worker_id:w.id,notes:'Insp'+X});
await A('POST','users',{email:'of@test.co',name:'Of'+X,password:'secret123',roles:['office']});
await A('PUT','company',{name:'Emp'+X,phone:'7725551111'});
await A('POST','support',{cat:'bug',subj:'Subj'+X,body:'Body'+X});
const b=await chromium.launch();const found=[];
for(const vp of [{width:390,height:844},{width:1280,height:800}]){
const cx=await b.newContext({viewport:vp});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await cx.newPage();p.on('dialog',d=>d.accept());
await p.goto(s.origin+'/admin',{waitUntil:'networkidle'});await p.waitForTimeout(1200);
const chk=async(w)=>{const v=await p.evaluate(()=>window.__x||0);if(v)found.push(vp.width+' '+w+' x='+v)};
await chk('inicio');const seen=await p.evaluate(()=>document.body.innerText.includes('Cli')||document.body.innerText.includes('Job'));console.log('vp',vp.width,'datos visibles en la app:',seen,'| navs',(await p.$$('#nav button,#nav a,#nav [data-t],#nav [onclick]')).length);
const navs=await p.$$eval('#nav button,#nav a,#nav [data-t],#nav [onclick]',els=>els.map((e,i)=>i));
for(const i of navs){try{const el=(await p.$$('#nav button,#nav a,#nav [data-t],#nav [onclick]'))[i];if(!el)continue;await el.click({timeout:1500});await p.waitForTimeout(500);await chk('nav '+i);
  // abrir primeras tarjetas
  const cards=await p.$$('#app .card,#app [data-id],#app [data-act]');for(let k=0;k<Math.min(cards.length,6);k++){try{await cards[k].click({timeout:800});await p.waitForTimeout(350);await chk('nav '+i+' card '+k);const cl=await p.$('#cl,#sheet .x,#sheet [data-close]');if(cl)await cl.click({timeout:500}).catch(()=>{});else await p.keyboard.press('Escape');await p.waitForTimeout(150)}catch(e){}}
}catch(e){}}
// pantallas con sheet
for(const fn of ['billingSheet','supportSheet','usersSheet','stripeSheet','settingsSheet','companySheet','workersSheet']){try{await p.evaluate(f=>{if(typeof window[f]==='function'||eval('typeof '+f)==='function')return eval(f+'()')},fn);await p.waitForTimeout(500);await chk(fn)}catch(e){}}
await cx.close()}
await b.close();console.log(found.length?'❌ XSS ejecutado en: '+found.join('; '):'sin XSS en la app');s.close();process.exit(found.length?1:0)
