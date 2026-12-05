import fs from 'fs';
const B='http://127.0.0.1:47998';
const raw=async(ck,m,p,body,hdr={})=>{const r=await fetch(B+p,{method:m,redirect:'manual',headers:{cookie:'lt=t'+(ck?'; '+ck:''),origin:B,...(body&&typeof body!=='string'?{'content-type':'application/json'}:{}),...hdr},body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});let t='';try{t=await r.text()}catch(e){}let j=null;try{j=JSON.parse(t)}catch(e){}return{s:r.status,t,j,h:r.headers}};
const A=fs.readFileSync('/tmp/sid','utf8').trim();const api=(ck,m,p,b,h)=>raw(ck,m,'/api/admin/'+p,b,h);
const F=[];const flag=(k,d)=>{F.push(k+' :: '+d);console.log('❌',k,d)};
const bo=(await api(A,'GET','bootstrap')).j;const q=bo.quotes.find(x=>x.status==='sent');console.log('sent quote',!!q);
// concurrent accept+decline race
const rs=await Promise.all([1,2,3,4,5].map(i=>raw('','POST','/q/'+q.token+'/respond',{action:i%2?'accept':'decline',name:'Race Tester',reason:'x'})));
const ok=rs.filter(r=>r.s===200).length;if(ok!==1)flag('RACE','responses 200: '+ok+' '+rs.map(r=>r.s).join(','));
const st=(await api(A,'GET','bootstrap')).j.quotes.find(x=>x.id===q.id).status;if(!['accepted','declined'].includes(st))flag('STATE',st);
// malformed respond bodies
for(const b of ['null','[1]','"x"','{']){const r=await raw('','POST','/q/'+q.token+'/respond',b,{'content-type':'application/json'});if(r.s>=500)flag('RESPOND-5XX',b+' '+r.s)}
// spam respond rate-limit
let lim=false;for(let i=0;i<30;i++){const r=await raw('','POST','/q/'+q.token+'/respond',{action:'accept',name:'ab'});if(r.s===429){lim=true;break}}if(!lim)flag('NO-RESPOND-LIMIT','');
// view event throttle
const q2=bo.quotes.find(x=>x.status==='sent'&&x.id!==q.id)||q;for(let i=0;i<15;i++)await raw('','GET','/q/'+q2.token,undefined,{'user-agent':'Mozilla/5.0 Chrome'});
const ev=(await api(A,'GET','bootstrap')).j.events.filter(e=>e.quote_id===q2.id&&e.type==='view').length;if(ev>3)flag('VIEW-FLOOD',ev+' events from 15 GETs');
// csv formula
await api(A,'POST','clients',{name:'=HYPERLINK("http://evil","x")',notes:'+cmd|calc'});
const csv=(await raw(A,'GET','/api/admin/export?fmt=csv&t=clients')).t;if(/(^|\n|,)=HYPERLINK/.test(csv))flag('CSV-INJECTION','formula not neutralized');
// session: logout kills cookie server-side?
const lg=await fetch(B+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t','content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'});const sc=(lg.headers.get('set-cookie')||'');console.log('cookie flags',sc.replace(/sid=[^;]+/,'sid=…'));
const s2=sc.split(';')[0];let r=await api(s2,'GET','bootstrap');if(r.s!==200)flag('LOGIN',''+r.s);
await raw(s2,'GET','/auth/logout');r=await api(s2,'GET','bootstrap');if(r.s===200)flag('SESSION-STILL-VALID','after logout');
// fake / tampered session
for(const c of ['sid=abc','sid='+A.split('=')[1]+'x','sid=','sid=\' or 1=1--']){const r=await api(c,'GET','bootstrap');if(r.s===200)flag('FAKE-SESSION',c)}
// cors
const co=await raw(A,'GET','/api/admin/bootstrap',undefined,{origin:'https://evil.com'});if((co.h.get('access-control-allow-origin')||'')!=='')flag('CORS',co.h.get('access-control-allow-origin'));
const cs=await raw(A,'POST','/api/admin/clients',{name:'csrf'},{origin:'https://evil.com'});if(cs.s<400)flag('CSRF','cross-origin POST accepted');
const cs2=await raw(A,'POST','/api/admin/clients',{name:'csrf2'},{origin:'','sec-fetch-site':'cross-site'});if(cs2.s<400)flag('CSRF2','sec-fetch-site cross-site accepted');
console.log('findings',F.length);
