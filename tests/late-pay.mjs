import {createRequire} from 'module';import fs from 'fs';
const require=createRequire('/home/claude/lee-desktop/');const {start}=require('/home/claude/lee-desktop/local-server-t.js');
const dir='/tmp/opx-l';fs.rmSync(dir,{recursive:true,force:true});const s=await start({dataDir:dir,port:47997,token:'t'});
const raw=(p,o={})=>fetch(s.origin+p,{redirect:'manual',...o,headers:{cookie:'lt=t',origin:s.origin,...(o.headers||{})}});
let r=await raw('/auth/signup',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'company=T&name=T&email=t@t.co&password=secret123&trade=handyman&agree=on'});
const sid=(r.headers.get('set-cookie')||'').split(';')[0];
const A=async(m,p,b)=>{const x=await raw('/api/admin/'+p,{method:m,headers:{'content-type':'application/json',cookie:'lt=t; '+sid},body:b?JSON.stringify(b):undefined});return x.json()};
const dstr=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(d)};
let fail=0;const ok=(n,c,x)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x));if(!c)fail++};
const c=await A('POST','clients',{name:'C'});
const W={day:await A('POST','workers',{name:'Dia',pay_type:'day',pay_rate:100}),hour:await A('POST','workers',{name:'Hora',pay_type:'hour',pay_rate:20}),job:await A('POST','workers',{name:'Fijo',pay_type:'job',pay_rate:300})};
async function mk(start,end,unit,val){const j=await A('POST','jobs',{title:'J',client_id:c.id,est_value:val,est_unit:unit});await A('PUT','jobs/'+j.id,{status:'proceso',date:dstr(start),end_date:dstr(end)});return j}
const pays=async(j,w)=>(await s.DB.prepare('select amount,note from worker_pay where job_id=? and worker_id=?').bind(j.id,w.id).all()).results;
// 5-day job started 2 days ago (days -2..+2): 3 of 5 remain
let j=await mk(-2,2,'d',5);
let res=await A('PUT','jobs/'+j.id+'/workers',{ids:[W.day.id,W.hour.id,W.job.id]});
let pd=await pays(j,W.day),ph=await pays(j,W.hour),pj=await pays(j,W.job);
ok('daily rate pays only remaining 3 days',pd[0]&&pd[0].amount===300,pd);
ok('hourly rate prorated 24h of 40',ph[0]&&ph[0].amount===480,ph);
ok('fixed rate not auto-created, flagged',pj.length===0&&res.review&&res.review.includes('Fijo'),[pj,res]);
// job starting today: full pay
let j2=await mk(0,4,'d',5);await A('PUT','jobs/'+j2.id+'/workers',{ids:[W.day.id]});
pd=await pays(j2,W.day);ok('starting today pays full 5 days',pd[0]&&pd[0].amount===500,pd);
// future job: full pay
let j3=await mk(3,5,'d',3);await A('PUT','jobs/'+j3.id+'/workers',{ids:[W.day.id,W.job.id]});
pd=await pays(j3,W.day);pj=await pays(j3,W.job);ok('future job full pay',pd[0]&&pd[0].amount===300&&pj[0]&&pj[0].amount===300,[pd,pj]);
// already on team: not re-added
await A('PUT','jobs/'+j.id+'/workers',{ids:[W.day.id,W.hour.id,W.job.id]});ok('no duplicate rows',(await pays(j,W.day)).length===1);
console.log(fail?'FAILED '+fail:'ALL OK');process.exit(fail?1:0);
