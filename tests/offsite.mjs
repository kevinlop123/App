import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/home/claude/lee-desktop/');const {start}=require('/home/claude/lee-desktop/local-server-t.js');
const realFetch=globalThis.fetch;let geoCalls=0,geoMode='ok';
globalThis.fetch=async(u,o)=>{if(String(u).includes('nominatim.openstreetmap.org')){geoCalls++;if(geoMode==='fail')throw new Error('down');return new Response(JSON.stringify([{lat:'27.1975',lon:'-80.2528'}]),{status:200})}return realFetch(u,o)};
const dir='/tmp/opx-o';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47996,token:'t'});
const raw=(p,o={})=>realFetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
let r=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=T&name=T&email=t@t.co&password=secret123&trade=handyman&agree=on'});
const sid=(r.headers.get('set-cookie')||'').split(';')[0];
const mk=sd=>async(m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+sd},body:b?JSON.stringify(b):undefined});return x.json()};
const A=mk(sid);
const w=await A('POST','workers',{name:'Carlos'});
await A('POST','users',{email:'c@t.co',password:'secret123',role:'worker',worker_id:w.id,name:'Carlos'});
const lg=await raw('/auth/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'email=c@t.co&password=secret123'});
const W=mk((lg.headers.get('set-cookie')||'').split(';')[0]);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(new Date());
async function job(client){const j=await A('POST','jobs',{title:'Job '+Math.random().toString(36).slice(2,6),client_id:client.id});await A('PUT','jobs/'+j.id,{status:'agendado',date:today});await A('PUT','jobs/'+j.id+'/workers',{ids:[w.id]});return j}
const last=async()=>(await s.DB.prepare('select title,body from notifications order by at desc, rowid desc limit 1').first());
let fail=0;const ok=(n,c,x)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));if(!c)fail++};
const near={lat:27.1975,lng:-80.2528,acc:20},far={lat:27.25,lng:-80.2528,acc:20};
// A: confirmed pin
const cA=await A('POST','clients',{name:'A',address:'1 Main St Stuart FL',lat:27.1975,lng:-80.2528});
let j=await job(cA);await W('POST','jobs/'+j.id+'/track',{type:'start',...near});let n=await last();
ok('inside range: normal entry notice',/🟢/.test(n.title)&&!/⚠️/.test(n.title)&&/en el sitio/.test(n.body),n);
await W('POST','jobs/'+j.id+'/track',{type:'out',...far});n=await last();
ok('exit far away: boss alert with distance',/^⚠️ Carlos marcó salida lejos del trabajo \(\d/.test(n.title),n);
let j2=await job(cA);await W('POST','jobs/'+j2.id+'/track',{type:'start',...far});n=await last();
ok('entry far away: alert',/marcó entrada lejos del trabajo/.test(n.title),n);
// poor GPS accuracy should not trigger false alarm just beyond radius
let j3=await job(cA);await W('POST','jobs/'+j3.id+'/track',{type:'start',lat:27.1975,lng:-80.2528+0.0038,acc:150});n=await last();
ok('~380 m with 150 m GPS error: not an alert',!/⚠️ Carlos/.test(n.title),n);
// B: no pin, address lookup
const cB=await A('POST','clients',{name:'B',address:'500 Ocean Blvd Stuart FL'});
geoCalls=0;let jb=await job(cB);await W('POST','jobs/'+jb.id+'/track',{type:'start',...far});n=await last();
ok('no pin: address looked up and far entry alerts',/lejos del trabajo/.test(n.title)&&/aproximada/.test(n.body)&&geoCalls===1,[n,geoCalls]);
let jb2=await job(cB);await W('POST','jobs/'+jb2.id+'/track',{type:'start',...near});n=await last();
ok('lookup cached (no 2nd call) and near entry is fine',geoCalls===1&&!/⚠️ Carlos/.test(n.title),[n,geoCalls]);
// C: no location sent
let jc=await job(cA);await W('POST','jobs/'+jc.id+'/track',{type:'start'});n=await last();
ok('no location: alert',/marcó entrada sin ubicación/.test(n.title),n);
// D: lookup failure
const cD=await A('POST','clients',{name:'D',address:'999 Nowhere Rd Stuart FL'});geoMode='fail';
let jd=await job(cD);const rr=await W('POST','jobs/'+jd.id+'/track',{type:'start',...far});n=await last();
ok('lookup down: no crash, no false alert',rr.ok===1&&!/⚠️ Carlos/.test(n.title),[rr,n]);
// E: alerts bypass the "worker marks" switch
await A('PUT','cfg',{notif_work:0});geoMode='ok';
let je=await job(cA);const before=(await s.DB.prepare('select count(*) n from notifications').first()).n;
await W('POST','jobs/'+je.id+'/track',{type:'start',...far});const after=(await s.DB.prepare('select count(*) n from notifications').first()).n;
ok('alert still sent when normal worker notices are off',after===before+1,[before,after]);
let jf=await job(cA);const b2=after;await W('POST','jobs/'+jf.id+'/track',{type:'start',...near});
ok('normal notice suppressed when off',(await s.DB.prepare('select count(*) n from notifications').first()).n===b2);
console.log(fail?'FAILED '+fail:'ALL OK');process.exit(fail?1:0);
