import {createRequire} from 'module';import fs from 'fs';
process.env.STRIPE_SECRET_KEY='sk_test_fake';process.env.STRIPE_PUBLISHABLE_KEY='pk_test_fake';
const realFetch=globalThis.fetch;globalThis.fetch=async(url,init)=>{url=String(url);const J=o=>new Response(JSON.stringify(o),{status:200,headers:{'content-type':'application/json'}});
 if(url.startsWith('https://api.stripe.com/v2/')){const p=url.slice(26);if(p==='core/accounts')return J({id:'acct_T1'});if(p==='core/account_links')return J({url:'https://connect.stripe.com/x'});return J({id:'acct_T1',configuration:{merchant:{capabilities:{card_payments:{status:'active'}}}}})}
 if(url.startsWith('https://api.stripe.com/v1/'))return J({id:'acct_T1',charges_enabled:true});return realFetch(url,init)};
const require=createRequire('/home/claude/lee-desktop/');const {start}=require('/home/claude/lee-desktop/local-server-t.js');
let pw;try{pw=require('playwright')}catch(e){pw=require('/usr/lib/node_modules/playwright')}
const dir='/tmp/opx-ui2';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47994,token:'t'});
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
let r=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=Lee+Home+Services&name=Lee&email=lee@test.co&password=secret123&trade=handyman&agree=on'});
const sid=(r.headers.get('set-cookie')||'').split(';')[0];
const A=async(m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+sid},body:b?JSON.stringify(b):undefined});return x.json()};
await A('PUT','cfg',{tax_pct:6.5,dep_pct:30});
const c=await A('POST','clients',{name:'Lee Lopez',phone:'555-1234',email:'l@x.co',lang:'en',address:'12 Palm St'});
const w=await A('POST','workers',{name:'Pedro',pay_rate:25,pay_type:'hour'});
const today=new Date().toISOString().slice(0,10);
const j=await A('POST','jobs',{client_id:c.id,title:'Cambiar lámpara',status:'estimado',date:today,time:'09:00'});await A('PUT','jobs/'+j.id+'/workers',{ids:[w.id]});
await A('POST','jobs',{client_id:c.id,title:'Job terminado',status:'terminado'});await A('POST','jobs',{client_id:c.id,title:'Job empezado',status:'proceso'});
const q=await A('POST','quotes',{job_id:j.id,lang:'en',items:[{description:'Lámpara',qty:1,price:250,detail:'Instalación completa'}]});
await A('POST','stripe/connect',{});
const b=await pw.chromium.launch();const errs=[];const results=[];
const step=(n,ok,x)=>{results.push([n,ok,x]);};
{const x=await raw('/api/admin/export?fmt=xlsx',{headers:{cookie:'lt=t; '+sid}});const u=new Uint8Array(await x.arrayBuffer());step('export xlsx',x.status===200&&u[0]===0x50&&u[1]===0x4b&&u.length>3000,x.status+' '+u.length)}
for(const vp of [{width:430,height:900,name:'movil'},{width:1280,height:800,name:'escritorio'}]){
 const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height}});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(vp.name+': '+e.message+' | '+(e.stack||'').split('\n').slice(0,3).join(' / ')));p.on('console',m=>{if(m.type()==='error'&&!/favicon|Failed to load resource/.test(m.text()))errs.push(vp.name+' console: '+m.text())});
 await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
 await p.evaluate(()=>{const t=document.getElementById('tour');if(t)t.remove()});
 for(const t of ['hoy','clientes','trabajos','equipo','analisis','empresa']){const ok=await p.evaluate(t=>{try{tab=t;view=null;render();return document.getElementById('app').innerText.length>=8?true:'LEN '+document.getElementById('app').innerText.slice(0,80)}catch(e){return 'ERR '+e.message}},t);step(vp.name+' tab '+t,ok===true,ok);await p.screenshot({path:`/tmp/ui_${vp.name}_${t}.png`})}
 const sheets=[['settingsSheet()','configuración'],['stripeSheet()','stripe'],['showServices()','servicios']];
 for(const [fn,n] of sheets){const ok=await p.evaluate(async fn=>{try{await eval(fn);await new Promise(r=>setTimeout(r,500));return document.getElementById('sheet').innerText.length>10}catch(e){return 'ERR '+e.message}},fn);step(vp.name+' sheet '+n,ok===true,ok);await p.screenshot({path:`/tmp/ui_${vp.name}_${n}.png`});await p.evaluate(()=>document.getElementById('sheet').innerHTML='')}
 const ok1=await p.evaluate(id=>{try{view={type:'job',id};render();return document.getElementById('app').innerText}catch(e){return 'ERR '+e.message}},j.id);step(vp.name+' vista trabajo',typeof ok1==='string'&&!ok1.startsWith('ERR')&&ok1.includes('Cambiar lámpara')&&/Total/.test(ok1),String(ok1).slice(0,60));
 step(vp.name+' impuesto en cotización',/Impuesto \(6\.5%\)/.test(ok1)&&/Depósito requerido/.test(ok1));
 await p.screenshot({path:`/tmp/ui_${vp.name}_trabajo.png`,fullPage:true});
 for(const act of ['editquote','additem','aichat','cardfee','newjob']){const ok=await p.evaluate(async act=>{try{if(act==='newjob'){tab='hoy';view=null;render()}const el=document.querySelector(`[data-act=${act}]`);if(!el)return 'NO BTN';el.click();await new Promise(r=>setTimeout(r,600));return 'ok'}catch(e){return 'ERR '+e.message}},act);step(vp.name+' botón '+act,ok==='ok',ok);await p.evaluate(()=>{document.getElementById('sheet')&&(document.getElementById('sheet').innerHTML='')});}
 {const res=await p.evaluate(async()=>{const out={};tab='trabajos';view=null;render();const n=()=>[...document.querySelectorAll('#app [data-act=job]')].map(e=>e.textContent);for(const f of ['estimado','proceso','terminado','todos']){document.querySelector(`[data-act=filter][data-id=${f}]`).click();await new Promise(r=>setTimeout(r,500));out[f]=n().length+'|'+(document.querySelector('.chips .on')||{}).textContent}return out});
 step(vp.name+' filtros trabajos',res.estimado.startsWith('1|')&&res.proceso.startsWith('1|')&&res.terminado.startsWith('1|')&&res.todos.startsWith('3|'),JSON.stringify(res))}
 await ctx.close()}
await b.close();
let bad=0;results.forEach(([n,ok,x])=>{if(!ok){bad++;console.log(' ✗',n,x)}});console.log(`UI checks ${results.length-bad}/${results.length} ok`);console.log('errores de página:',errs.length?errs:'ninguno');process.exit(0)
