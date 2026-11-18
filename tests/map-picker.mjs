import {seed} from '/tmp/seed.mjs';import {createRequire} from 'module';
const require=createRequire('/home/claude/lee-desktop/');
const {s,A,sid,dstr}=await seed(47994);const {chromium}=require('playwright');
import fs from 'fs';
const pts=[[27.2730,-80.3582],[27.2000,-80.2500],[27.1960,-80.2530],[27.2980,-80.3200],[27.1500,-80.2100],[27.2750,-80.3600]];
const names=['Maria Gomez','John Smith','Laura Perez','Mike Brown','Carmen Diaz','Scott Young'];
const st=['agendado','proceso','estimado','agendado','agendado','terminado'];
for(let i=0;i<6;i++){const c=await A('POST','clients',{name:names[i],address:(100+i)+' SW Gatlin Blvd, Port St. Lucie, FL',lat:pts[i][0],lng:pts[i][1]});const j=await A('POST','jobs',{title:'Trabajo '+(i+1)+' de prueba',client_id:c.id,est_value:3,est_unit:'h'});await A('PUT','jobs/'+j.id,{status:st[i],date:dstr(i%3),time:'09:00',time_end:'12:00'})}
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const cx=await b.newContext({viewport:{width:390,height:844}});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{console.log('dialog',d.message());d.accept()});
const ML='/tmp/ml/node_modules/maplibre-gl/dist/';
await p.addInitScript(()=>{let v;Object.defineProperty(window,'maplibregl',{configurable:true,get:()=>v,set:x=>{const O=x.Map;x.Map=class extends O{constructor(o){super(o);window.__m=this}};v=x}})});
await p.route(/unpkg\.com\/maplibre-gl@/,r=>{const u=r.request().url();const css=u.endsWith('.css');let body=fs.readFileSync(ML+(css?'maplibre-gl.css':'maplibre-gl.js'),'utf8');if(!css)body+='';r.fulfill({body,contentType:css?'text/css':'application/javascript'})});
await p.route(/tiles\.openfreemap\.org\/styles/,r=>{const dk=r.request().url().endsWith('/dark');r.fulfill({json:{version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':dk?'#0f1218':'#e8edf3'}}]}})});
await p.route(/nominatim/,r=>r.fulfill({body:'[]',contentType:'application/json'}));
await p.goto(s.origin+'/admin');await p.waitForTimeout(1200);
await p.click('nav button[data-id=clientes]');await p.waitForTimeout(500);
const btn=p.locator('[data-act=newclient],[data-act=addclient],[data-act=cnew]').first();console.log('btn',await btn.count());
if(await btn.count())await btn.click();else{await p.locator('.card.tap').first().click();await p.waitForTimeout(500);await p.locator('[data-act=editclient],[data-act=cedit]').first().click().catch(()=>{})}
await p.waitForTimeout(2500);
console.log('mapfld canvas',await p.locator('#mp canvas').count(),'marker',await p.locator('#mp .maplibregl-marker .pn2').count(),await p.locator('#mps').innerText().catch(()=>''));
if(await p.locator('#mp canvas').count()){const bb=await p.locator('#mp canvas').boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(800);console.log('after click marker',await p.locator('#mp .maplibregl-marker').count(),await p.locator('#mps').innerText(),'confirm visible',await p.locator('#mpc').isVisible());await p.screenshot({path:'/tmp/map-job.png'})}
console.log('errs',errs);await b.close();process.exit(0);