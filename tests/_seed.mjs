import {createRequire} from 'module';import fs from 'fs';
const require=createRequire(import.meta.url);const {start}=require('./local-server-t.js');
export async function seed(port,{empty=false}={}){
const dir=require('os').tmpdir()+'/opx-s'+port;fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port,token:'t'});
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
let r=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=Lee+Home+Services&name=Lee&email=lee@test.co&password=secret123&trade=handyman&agree=on'});
const sid=(r.headers.get('set-cookie')||'').split(';')[0];
const A=async(m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+sid},body:b?JSON.stringify(b):undefined});let j={};try{j=await x.json()}catch(e){}return Object.assign(j,{_s:x.status})};
await A('POST','tour',{});
const dstr=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(d)};
if(!empty){
const W=[];for(const [n,sk,t,rt] of [['Carlos Mendez','Plomería','hour',22],['Pedro Ruiz','Electricidad','day',180],['Ana Torres','Pintura','job',300]])W.push(await A('POST','workers',{name:n,skill:sk,pay_type:t,pay_rate:rt}));
const C=[];for(const [n,a] of [['Maria Gomez','45 Ocean Ave Stuart FL'],['John Smith','12 Palm St Jensen Beach FL'],['Laura Perez','8 River Rd Port St Lucie FL'],['Mike Brown','301 Dixie Hwy Stuart FL']])C.push(await A('POST','clients',{name:n,address:a,phone:'7725550'+Math.floor(100+Math.random()*800),source:'Referido',equip:''}));
const mk=async(t,ci,st,day,time,end,u,v)=>{const j=await A('POST','jobs',{title:t,client_id:C[ci].id,est_value:v,est_unit:u});await A('PUT','jobs/'+j.id,{status:st,date:dstr(day),time,time_end:end});return j};
const j1=await mk('Instalar azulejo en baño',0,'agendado',0,'07:00','14:00','h',7);
const j2=await mk('Cambiar lámpara',1,'agendado',0,'15:00','17:00','h',2);
const j3=await mk('Pintar sala',2,'proceso',0,'09:00','12:00','h',3);
const j4=await mk('Arreglar fuga cocina',3,'agendado',1,'08:00','10:00','h',2);
await A('PUT','jobs/'+j1.id+'/workers',{ids:[W[0].id]});await A('PUT','jobs/'+j3.id+'/workers',{ids:[W[2].id]});
const q=await A('POST','quotes',{job_id:j1.id});await A('PUT','quotes/'+q.id,{items:[{description:'Azulejo piso baño',qty:12,price:45},{description:'Mano de obra',qty:1,price:400}]});
}
return {s,A,sid,dstr}}
