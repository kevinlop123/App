import {seed} from '/tmp/seed.mjs';import {createRequire} from 'module';
const require=createRequire('/home/claude/lee-desktop/');
const {s,A,sid,dstr}=await seed(47994);const {chromium}=require('playwright');
import fs from 'fs';
const pts=[[27.2730,-80.3582],[27.2000,-80.2500],[27.1960,-80.2530],[27.2980,-80.3200],[27.1500,-80.2100],[27.2750,-80.3600]];
const names=['Maria Gomez','John Smith','Laura Perez','Mike Brown','Carmen Diaz','Scott Young'];
const st=['agendado','proceso','estimado','agendado','agendado','terminado'];
for(let i=0;i<6;i++){const c=await A('POST','clients',{name:names[i],address:(100+i)+' SW Gatlin Blvd, Port St. Lucie, FL',lat:pts[i][0],lng:pts[i][1]});const j=await A('POST','jobs',{title:'Trabajo '+(i+1)+' de prueba',client_id:c.id,est_value:3,est_unit:'h'});await A('PUT','jobs/'+j.id,{status:st[i],date:dstr(i%3),time:'09:00',time_end:'12:00'})}
const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:844}});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{console.log('dialog',d.message());d.accept()});
const L='/tmp/lf/node_modules/';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==','base64');
await p.route(/unpkg\.com\/leaflet@/,r=>{const u=r.request().url();const f=u.endsWith('.css')?L+'leaflet/dist/leaflet.css':L+'leaflet/dist/leaflet.js';r.fulfill({body:fs.readFileSync(f),contentType:u.endsWith('.css')?'text/css':'application/javascript'})});
await p.route(/unpkg\.com\/leaflet\.markercluster/,r=>{const u=r.request().url();const f=u.endsWith('.css')?(u.includes('Default')?L+'leaflet.markercluster/dist/MarkerCluster.Default.css':L+'leaflet.markercluster/dist/MarkerCluster.css'):L+'leaflet.markercluster/dist/leaflet.markercluster.js';r.fulfill({body:fs.readFileSync(f),contentType:u.endsWith('.css')?'text/css':'application/javascript'})});
await p.route(/basemaps\.cartocdn\.com/,r=>r.fulfill({body:png,contentType:'image/png'}));
await p.route(/nominatim/,r=>r.fulfill({body:'[]',contentType:'application/json'}));
await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
for(const th of ['light','dark']){await p.evaluate(t=>{localStorage.setItem('opx_theme',t)},th);await p.reload();await p.waitForTimeout(900);
 await p.click('nav button[data-id=equipo]');await p.waitForTimeout(400);await p.click('[data-act=bmapall]');await p.waitForTimeout(2500);
 console.log(th,'pins',await p.locator('.pn2').count(),'clusters',await p.locator('.clu').count(),'status',await p.locator('#bms').innerText());
 await p.screenshot({path:'/tmp/map-'+th+'.png'});
 const pin=p.locator('.pn2').first();if(await pin.count()){await pin.click({force:true});await p.waitForTimeout(500);console.log('popup',await p.locator('.mpp').count(),(await p.locator('.mpp').first().innerText().catch(()=>'')).replace(/\n/g,' | '));await p.screenshot({path:'/tmp/map-pop-'+th+'.png'})}
 if(th==='light'&&await p.locator('[data-act=mapjob]').count()){await p.click('[data-act=mapjob]');await p.waitForTimeout(600);console.log('abre trabajo:',await p.locator('header h1').innerText(),'sheet vacío:',(await p.locator('#sheet').innerHTML()).length===0)}
 else await p.click('#fc').catch(()=>{});
}
console.log('errs',errs);await b.close();process.exit(0);
