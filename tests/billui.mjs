import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
const {chromium}=require('playwright');const {seed}=await import('/tmp/seed.mjs');
const {s}=await seed(4935,{empty:true});const b=await chromium.launch();let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}};
const cx=await b.newContext({viewport:{width:390,height:844}});await cx.addCookies([{name:'lt',value:'t',url:s.origin}]);const p=await cx.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
await cx.addCookies([{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{try{await billingSheet();return document.querySelector('#sheet').innerText}catch(e){return 'ERR '+e.message}});
ok(/Plan y facturación/.test(r)&&/Acceso anticipado/.test(r)&&/Solo/.test(r)&&/\$50/.test(r),'hoja plan: '+r.slice(0,120));ok(!er.length,'errores '+er);
await b.close();console.log(f?'FAILS':'ALL OK');process.exit(0)
