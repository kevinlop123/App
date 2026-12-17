// Runs the whole suite: node tests/run.mjs   (or: npm test)
// 1) self-contained suites start their own server; 2) "shared server" suites run against one seeded server.
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const SELF=['e2e','oauth','invoice-race','userpw','billing','paywall','atk4','atk5','xss-spa'],SHARED=['atk','atk2','atk3','t15','t16'];
const run=(file,env={})=>new Promise(ok=>{let out='';const p=spawn(process.execPath,[path.join(dir,file+'.mjs')],{env:{...process.env,STAFF_EMAILS:'lee@test.co',...env},cwd:dir});p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>out+=d);const t=setTimeout(()=>p.kill(),240000);p.on('close',code=>{clearTimeout(t);ok({file,code,out})})});
const results=[];
for(const f of SELF)results.push(await run(f));
const {seed}=await import('./_seed.mjs');
const {s,sid}=await seed(47998,{});
fs.writeFileSync(path.join(os.tmpdir(),'sid'),sid);
{const H={cookie:'lt=t; '+sid,origin:s.origin,'content-type':'application/json'},call=async(m,p,b)=>{const r=await fetch(s.origin+'/api/admin/'+p,{method:m,headers:H,body:b?JSON.stringify(b):undefined});try{return await r.json()}catch(e){return {}}};
const bo=await call('GET','bootstrap'),j=bo.jobs[0];await call('POST','payments',{job_id:j.id,amount:50,method:'cash'});await call('POST','materials',{job_id:j.id,description:'Tubo',cost:12});await call('POST','quotes/'+bo.quotes[0].id+'/send',{})}
for(const f of SHARED)results.push(await run(f));
s.close();
let bad=0;for(const r of results){const flagged=/FAIL [1-9]|findings [1-9]|❌|TypeError|ECONNREFUSED/.test(r.out);const ok=r.code===0&&!flagged;if(!ok)bad++;console.log((ok?'ok   ':'FAIL ')+r.file+(ok?'':'\n'+r.out.split('\n').slice(-12).join('\n')))}
console.log(bad?`\n${bad} suite(s) failed`:`\nAll ${results.length} suites passed`);process.exit(bad?1:0);
