import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s}=await seed(4924,{empty:true});let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
const ck=(await fetch(s.origin+'/auth/login',{method:'POST',redirect:'manual',headers:{cookie:'lt=t',origin:s.origin,'content-type':'application/x-www-form-urlencoded'},body:'email=lee@test.co&password=secret123'})).headers.get('set-cookie').split(';')[0];
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addCookies([{name:'lt',value:'t',url:s.origin},{name:ck.split('=')[0],value:ck.split('=')[1],url:s.origin}]);
const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});await p.goto(s.origin+'/admin');await p.waitForTimeout(1500);
const has=await p.locator('[data-act=staffp]').count();
if(process.env.STAFF_EMAILS)ok(has>=1,'staff ve escudo en header');else ok(has===0,'no staff no ve escudo');
if(process.env.STAFF_EMAILS){await p.evaluate(()=>go&&0).catch(()=>{});await p.screenshot({path:'/tmp/shots/staff-home.png'})}
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200)
