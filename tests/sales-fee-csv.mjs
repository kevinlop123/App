import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s,A,sid}=await seed(4911,{empty:true});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const wI=await A('POST','workers',{name:'Ines'}),wS=await A('POST','workers',{name:'Sam'});
await A('POST','users',{email:'i@t.co',password:'secret123',role:'inspector',worker_id:wI.id});await A('POST','users',{email:'s@t.co',password:'secret123',role:'sales',worker_id:wS.id});
const c=await A('POST','clients',{name:'Cli Uno',address:'1 A St',phone:'5551112222'});const j=await A('POST','jobs',{title:'Fuga baño',client_id:c.id});
const login=async em=>{const r=await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=secret123`});return (r.headers.get('set-cookie')||'').split(';')[0]};
const b=await chromium.launch();
const open=async ck=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1300);return p};
let p=await open(await login('s@t.co'));await p.waitForTimeout(600);
let t=await p.locator('body').innerText();ok(t.includes('Mis ventas')&&t.includes('Por cotizar'),'sales funnel: '+t.slice(0,200).replace(/\n/g,'|'));
const cid=await p.evaluate(async()=>{const c=await api('POST','clients',{name:'Cli Venta',address:'2 B St'});await api('POST','jobs',{title:'Venta uno',client_id:c.id});return c.id});await p.reload();await p.waitForTimeout(900);t=await p.locator('body').innerText();ok(/Por cotizar\s*1/.test(t.replace(/\n/g,' ')),'por cotizar count '+JSON.stringify(t.slice(0,140)));
// fee_auto
await A('PUT','cfg',{fee_auto:1,fee_pct:3.5});
const q=await A('POST','quotes',{job_id:j.id,lang:'es'});const bs=await A('GET','bootstrap');const qq=bs.quotes.find(x=>x.job_id===j.id);ok(qq&&+qq.fee===3.5,'fee default '+(qq&&qq.fee));
await A('PUT','cfg',{fee_auto:0});const c2=await A('POST','jobs',{title:'Otro',client_id:c.id});await A('POST','quotes',{job_id:c2.id,lang:'es'});const b2=await A('GET','bootstrap');ok(+b2.quotes.find(x=>x.job_id===c2.id).fee===0,'fee off default');
// csv
const dm=await p.evaluate(()=>{window.__r=parseCSV('First Name,Last Name,Email,Mobile Phone\nAna,Lopez,a@x.co,555\nBen,Ruiz,b@x.co,556');return window.__r});
ok(dm.length===2&&dm[0].name==='Ana Lopez'&&dm[0].email==='a@x.co'&&dm[0].phone==='555','csv first/last '+JSON.stringify(dm));
const d2=await p.evaluate(()=>parseCSV('Name,Phone\nCarla,1\n'));ok(d2.length===1&&d2[0].name==='Carla','csv plain');
const d3=await p.evaluate(()=>parseCSV('Customer;Telefono;Correo\nDan;7;d@x.co\n'));ok(d3[0].name==='Dan'&&d3[0].email==='d@x.co','csv semicolon');
console.log(fails?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300);
