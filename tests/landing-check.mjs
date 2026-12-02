import {createRequire} from 'module';const require=createRequire('/home/claude/lee-desktop/');
import {seed} from '/tmp/seed.mjs';const {chromium}=require('playwright');
const {s}=await seed(4927,{empty:true});let fails=0;
const b=await chromium.launch();
for(const [w,h,n] of [[390,844,'m'],[1280,900,'d']]){const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:n==='m'?2:1});await ctx.addCookies([{name:'lt',value:'t',url:s.origin}]);const p=await ctx.newPage();p.on('pageerror',e=>{fails++;console.log('PE',e.message)});
 await p.goto(s.origin+'/');await p.waitForTimeout(800);
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(ov){fails++;console.log('FAIL overflow horizontal',n)}
 let t=await p.locator('body').innerText();if(/Online payments are planned|Todavía no\. Hoy/.test(t)){fails++;console.log('FAIL texto viejo')}
 await p.evaluate(()=>document.getElementById('features').scrollIntoView());await p.waitForTimeout(500);await p.screenshot({path:`/tmp/shots/landing-${n}-en.png`});
 await p.click('#lg');await p.waitForTimeout(400);t=await p.locator('body').innerText();if(!/Roles y permisos/.test(t)||!/Inspecciones/.test(t)||/Online payments/.test(t)){fails++;console.log('FAIL es toggle')}
 await p.evaluate(()=>document.getElementById('features').scrollIntoView());await p.waitForTimeout(300);await p.screenshot({path:`/tmp/shots/landing-${n}-es.png`});
 await p.evaluate(()=>document.getElementById('faq').scrollIntoView());await p.waitForTimeout(200);await p.locator('#faq details').nth(5).locator('summary').click().catch(()=>{});await p.screenshot({path:`/tmp/shots/landing-${n}-faq.png`});await ctx.close()}
console.log(fails?'FAILS':'ALL OK');await b.close();setTimeout(()=>process.exit(0),200)
