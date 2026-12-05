import fs from 'fs';
const B='http://127.0.0.1:47998';
const raw=async(ck,m,p,body,hdr={})=>{const r=await fetch(B+p,{method:m,redirect:'manual',headers:{cookie:'lt=t'+(ck?'; '+ck:''),origin:B,...(body&&typeof body!=='string'?{'content-type':'application/json'}:{}),...hdr},body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});let t='';try{t=await r.text()}catch(e){}let j=null;try{j=JSON.parse(t)}catch(e){}return{s:r.status,t,j,h:r.headers}};
const A=fs.readFileSync('/tmp/sid','utf8').trim();
const api=(ck,m,p,b,h)=>raw(ck,m,'/api/admin/'+p,b,h);
const F=[];const flag=(k,d)=>{F.push(k+' :: '+d);console.log('❌',k,d)};
const login=async(em,pw)=>{const r=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`email=${em}&password=${pw}`});const ck=(r.headers.get('set-cookie')||'').split(';')[0];if(r.status===302&&ck){const pr=await fetch(B+'/api/admin/bootstrap',{headers:{cookie:'lt=t; '+ck}});if(pr.status===403){const tmp=pw+'#tmp';await fetch(B+'/auth/force-change',{method:'POST',redirect:'manual',headers:{cookie:'lt=t; '+ck,origin:B,'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({new:tmp,new2:tmp}).toString()});await fetch(B+'/api/admin/password',{method:'PUT',headers:{cookie:'lt=t; '+ck,origin:B,'content-type':'application/json'},body:JSON.stringify({current:tmp,new:pw})})}}return ck};
const bo=(await api(A,'GET','bootstrap')).j;const jid=bo.jobs[0].id,w=bo.workers[0];
// create worker & office users
await api(A,'POST','users',{email:'wk@t.co',name:'W',password:'secret123',role:'worker',worker_id:w.id});
await api(A,'POST','users',{email:'of@t.co',name:'O',password:'secret123',role:'office'});
const W=await login('wk@t.co','secret123'),O=await login('of@t.co','secret123');console.log('sessions',!!W,!!O);
// worker: forbidden everywhere except allowed
const wForbid=[['GET','export'],['GET','invoices'],['POST','invoices',{job_id:jid}],['GET','users'],['POST','users',{email:'z@z.co',name:'z',password:'secret123',role:'owner'}],['PUT','company',{name:'HACK'}],['POST','clients',{name:'x'}],['DELETE','clients/'+bo.clients[0].id],['DELETE','jobs/'+jid],['POST','payments',{job_id:jid,amount:1}],['PUT','payments/'+bo.payments[0].id,{amount:1}],['POST','materials',{job_id:jid,description:'x',cost:1}],['GET','payroll?from=2020-01-01&to=2030-01-01'],['GET','payroll/pdf?from=2020-01-01&to=2030-01-01'],['POST','ai/ask',{messages:[{role:'user',content:'who owes'}]}],['GET','ai/status'],['PUT','ai/key',{key:'sk-x'}],['POST','import/clients',{rows:[{name:'x'}]}],['GET','request-link'],['GET','jobs/'+jid+'/balance'],['PUT','jobs/'+jid+'/workers',{ids:[]}],['POST','worker_pay',{job_id:jid,worker_id:w.id,amount:1}],['POST','quotes',{job_id:jid,items:[]}],['GET','jobs/'+jid+'/invoice'],['PUT','workers/'+w.id,{pay_rate:999}],['POST','services',{name:'x',price:1}]];
for(const [m,p,b] of wForbid){const r=await api(W,m,p,b);if(r.s<400)flag('WORKER-ESC',`${m} ${p} -> ${r.s}`)}
// worker PUT job: only status; try other fields & other statuses
let r=await api(W,'PUT','jobs/'+jid,{status:'cobrado',title:'HACK',est_value:1});if(r.s<400){const j=(await api(A,'GET','bootstrap')).j.jobs.find(x=>x.id===jid);if(j.title==='HACK'||j.status==='cobrado')flag('WORKER-JOB-EDIT','changed '+j.status+' '+j.title)}
// worker bootstrap leaks
const wb=(await api(W,'GET','bootstrap')).j;for(const k of ['quotes','payments','materials','invoices','events','services'])if(wb[k]&&wb[k].length)flag('WORKER-LEAK',k+' '+wb[k].length);
if(wb.clients.some(c=>c.email||c.notes||c.access||c.equip))flag('WORKER-LEAK','client private fields');
if(wb.company&&(wb.company.pay_info||wb.company.req_token))flag('WORKER-LEAK','company fields');
// worker unassigned job
const other=bo.jobs.find(j=>!bo.jw.some(x=>x.job_id===j.id&&x.worker_id===w.id));if(other){for(const [m,p,b] of [['GET','jobs/'+other.id+'/photos'],['POST','jobs/'+other.id+'/track',{type:'start'}],['PUT','jobs/'+other.id,{status:'terminado'}],['POST','photos',{job_id:other.id,data:'data:image/jpeg;base64,AAAA'}]]){const r=await api(W,m,p,b);if(r.s<400)flag('WORKER-UNASSIGNED',`${m} ${p} ${r.s}`)}}
// office: forbidden
for(const [m,p,b] of [['GET','users'],['PUT','company',{name:'H'}],['PUT','ai/key',{key:'k'}],['GET','export'],['POST','import/clients',{rows:[]}],['GET','request-link']]){const r=await api(O,'GET'===m?'GET':m,p,b);if(r.s<400)flag('OFFICE-ESC',`${m} ${p} ${r.s}`)}
// users route: can office/worker create owner?  can owner create user w/ other company? mass-assign company_id
r=await api(A,'POST','users',{email:'m@t.co',name:'m',password:'secret123',role:'owner',company_id:'other'});
// XSS stored
const X='"><img src=x onerror=alert(1)><script>alert(2)</script>';
const c=(await api(A,'POST','clients',{name:X,address:X,email:'a@b.co',notes:X,lang:'en'})).j;
const j2=(await api(A,'POST','jobs',{client_id:c.id,title:X,notes:X,status:'agendado'})).j;
const q=(await api(A,'POST','quotes',{job_id:j2.id,terms:X,message:X,items:[{description:X,detail:X,qty:1,price:10}]})).j;
await api(A,'PUT','company',{name:X,tagline:X,website:X,insurance:X,address:X,pay_info:X});
await api(A,'POST','quotes/'+q.id+'/send',{channel:'link'});
const bo2=(await api(A,'GET','bootstrap')).j;const qq=bo2.quotes.find(x=>x.id===q.id);
let pg=await raw('','GET','/q/'+qq.token,undefined,{'user-agent':'Chrome'});if(/<script>alert|onerror=alert/.test(pg.t)&&!/&lt;script|&quot;&gt;&lt;img/.test(pg.t))flag('XSS','quote page');if(/<img src=x onerror|<script>alert\(2\)/.test(pg.t))flag('XSS','quote page raw');
const pdf=await raw('','GET','/q/'+qq.token+'/pdf');if(pdf.s!==200)flag('PDF-CRASH','quote pdf '+pdf.s);
const ivr=await api(A,'POST','invoices',{job_id:j2.id,notes:X});const ivs=(await api(A,'GET','invoices')).j;const iv=ivs.find(x=>x.job_id===j2.id);
if(iv){pg=await raw('','GET','/i/'+iv.token,undefined,{'user-agent':'Chrome'});if(/<img src=x onerror|<script>alert\(2\)/.test(pg.t))flag('XSS','invoice page');const p2=await raw('','GET','/i/'+iv.token+'/pdf');if(p2.s!==200)flag('PDF-CRASH','invoice pdf '+p2.s)}
// public request form XSS
const rl=(await api(A,'GET','request-link')).j.url;const rp=new URL(rl).pathname;
await raw('','POST',rp,`name=${encodeURIComponent(X)}&phone=1&msg=${encodeURIComponent(X)}`,{'content-type':'application/x-www-form-urlencoded'});
const bo3=(await api(A,'GET','bootstrap')).j;
// admin UI escapes? (renders client-side with esc) - check admin html uses esc for names - static
// emoji / unicode in pdf
const emoji='Pintura 🎨 – “comillas” ñ 日本語 \u0000 ‮';
const j3=(await api(A,'POST','jobs',{client_id:c.id,title:emoji,status:'agendado'})).j;const q3=(await api(A,'POST','quotes',{job_id:j3.id,terms:emoji,items:[{description:emoji,qty:1,price:5}]})).j;await api(A,'POST','quotes/'+q3.id+'/send',{channel:'link'});
const q3t=(await api(A,'GET','bootstrap')).j.quotes.find(x=>x.id===q3.id).token;const p3=await raw('','GET','/q/'+q3t+'/pdf');if(p3.s!==200)flag('PDF-CRASH-UNICODE',''+p3.s);const p3b=await raw('','GET','/q/'+q3t);if(p3b.s!==200)flag('PAGE-CRASH-UNICODE',''+p3b.s);
// fuzz types
const fz=[null,'',' ',0,-1,1e308,NaN,'NaN','Infinity',[],{},[[]],{a:{b:1}},'a'.repeat(100000),'\u0000','__proto__','${{7*7}}',"'; drop table users;--",true];
const targets=[['POST','clients','name'],['POST','jobs','title'],['POST','materials','cost'],['POST','payments','amount'],['POST','services','price'],['POST','workers','pay_rate'],['POST','worker_pay','amount'],['PUT','company','name'],['POST','quotes','items'],['POST','invoices','due_days'],['POST','import/clients','rows'],['POST','ai/ask','messages'],['PUT','ai/model','model'],['POST','jobs/'+jid+'/track','type'],['POST','users','email']];
let n5=0;for(const [m,p,k] of targets)for(const v of fz){const body={job_id:jid,client_id:bo.clients[0].id,worker_id:w.id,title:'t',name:'n',description:'d',...{[k]:v}};const r=await api(A,m,p,body);if(r.s>=500){n5++;if(n5<12)flag('FUZZ-5XX',`${m} ${p} ${k}=${String(JSON.stringify(v)).slice(0,30)} -> ${r.s} ${r.t.slice(0,80)}`)}}
// proto pollution & malformed JSON
for(const b of ['{"__proto__":{"admin":1},"name":"x"}','{"constructor":{"prototype":{"x":1}}}','not json','[1,2,3]','null','"str"','{"name":']){const r=await api(A,'POST','clients',b,{'content-type':'application/json'});if(r.s>=500)flag('MALFORMED-5XX',b.slice(0,30)+' '+r.s)}
// big body
const big=await api(A,'POST','clients',{name:'x'.repeat(5_000_000)});if(big.s>=500)flag('BIGBODY-5XX',''+big.s);
if(big.s===200)flag('BIGBODY-ACCEPTED','5MB name stored? len check');
// headers
const h=(await raw('','GET','/login')).h;for(const k of ['x-content-type-options','x-frame-options','content-security-policy'])if(!h.get(k))flag('HEADER-MISSING',k);
// SQLi in login & search params
for(const e of ["' or 1=1 --","a@b.co' or '1'='1"]){const r=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:`email=${encodeURIComponent(e)}&password=x`});if((r.headers.get('set-cookie')||'').includes('sid='))flag('SQLI-LOGIN',e)}
// login brute force limit
let blocked=false;for(let i=0;i<30;i++){const r=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:'email=l@b.co&password=wrong'+i});if(r.status===429){blocked=true;break}}if(!blocked)flag('NO-BRUTE-LIMIT','30 bad logins not throttled');
// request form flood
let fl=false;for(let i=0;i<12;i++){const r=await raw('','POST',rp,'name=Bot&phone=1&msg=spam',{'content-type':'application/x-www-form-urlencoded'});if(r.s===429){fl=true;break}}if(!fl)flag('NO-FORM-LIMIT','');
// public quote accept spam / on non-sent
const acc=await raw('','POST','/q/'+qq.token+'/accept','name=Hacker',{'content-type':'application/x-www-form-urlencoded'});
console.log('accept status',acc.s);
// path traversal / method override
for(const p of ['/api/admin/../auth/logout','/api/admin/%2e%2e/bootstrap','/admin/sw.js/../x']){const r=await raw('','GET',p);if(r.s===200&&p.includes('bootstrap'))flag('TRAVERSAL',p)}
console.log('findings',F.length);fs.writeFileSync('/tmp/atk2.txt',F.join('\n'));
