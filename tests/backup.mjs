import {createRequire} from 'module';import zlib from 'zlib';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';
const {s,A}=await seed(4928,{empty:true});let fails=0;const ok=(c,m,x)=>{if(!c){fails++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))}};
const c=await A('POST','clients',{name:'Cli Respaldo',address:'1 A St'});await A('POST','jobs',{title:'Trabajo R',client_id:c.id});
let r=await A('GET','support/backups');ok(r.bucket===true&&r.list.length===0&&r.last===null,'sin respaldos al inicio',r);
await s.cron();await new Promise(r=>setTimeout(r,800));
r=await A('GET','support/backups');ok(r.list.length===1&&r.last&&r.last.ok&&r.last.rows>0,'cron crea respaldo',r);
// descarga y contenido
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
const g=await fetch(s.origin+'/api/admin/support/backup-get?key='+encodeURIComponent(r.list[0].key),{headers:{cookie:'lt=t; '+ck}});ok(g.status===200&&/gzip/.test(g.headers.get('content-type')),'descarga ok',g.status);
const js=JSON.parse(zlib.gunzipSync(Buffer.from(await g.arrayBuffer())).toString());
ok(js.tables.clients.some(x=>x.name==='Cli Respaldo')&&js.tables.jobs.some(x=>x.title==='Trabajo R'),'contiene los datos');
ok(!('sessions' in js.tables)&&!('resets' in js.tables)&&!('rate' in js.tables),'sin sesiones ni resets');
const bad=await fetch(s.origin+'/api/admin/support/backup-get?key=../x',{headers:{cookie:'lt=t; '+ck}});ok(bad.status===400,'key inválida 400',bad.status);
r=await A('POST','support/backups',{});ok(r.ok===1&&r.rows>0,'respaldar ahora',r);
// signup sin código
const sg=await fetch(s.origin+'/auth/signup',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'company=Nueva&name=Ana&email=ana2@test.co&password=secret123&trade=handyman&agree=on'});ok(sg.status===302||sg.status===303,'registro abierto sin código',sg.status);
console.log(fails?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),200)
