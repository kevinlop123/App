import {seed} from '/tmp/seed.mjs';import {createRequire} from 'module';
const require=createRequire('/home/claude/lee-desktop/');
const {s,A,sid,dstr}=await seed(47994);const {chromium}=require('playwright');
const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:844}});await cx.addCookies([{name:'lt',value:'t',url:s.origin},{name:sid.split('=')[0],value:sid.split('=').slice(1).join('='),url:s.origin}]);
const p=await cx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{console.log('dialog',d.message());d.accept()});
const audit=()=>{const out={nolabel:[],small:[],overflow:document.documentElement.scrollWidth>innerWidth+1,noalt:0,lowc:[]};
 const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
 document.querySelectorAll('button,a,[role=button],[data-act]').forEach(e=>{if(!vis(e))return;const t=(e.innerText||'').trim(),a=e.getAttribute('aria-label')||e.title;if(!t&&!a)out.nolabel.push(e.outerHTML.slice(0,90));const r=e.getBoundingClientRect();if((r.width<40||r.height<40)&&(e.tagName==='BUTTON'||e.dataset.act))out.small.push((t||a||e.className).slice(0,25)+' '+Math.round(r.width)+'x'+Math.round(r.height))});
 document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea').forEach(e=>{if(!vis(e))return;const id=e.id,l=id&&document.querySelector('label[for="'+id+'"]');if(!(e.getAttribute('aria-label')||e.closest('label')||l||e.placeholder))out.nolabel.push(e.outerHTML.slice(0,90))});
 document.querySelectorAll('img').forEach(e=>{if(!e.hasAttribute('alt'))out.noalt++});
 // contrast sample on text nodes
 const seen=new Set();document.querySelectorAll('#app *').forEach(e=>{if(!vis(e)||!e.childNodes.length)return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const cs=getComputedStyle(e);let bg=null,p=e;while(p){const b=getComputedStyle(p).backgroundColor;if(b&&!/rgba\(.*, 0\)|transparent/.test(b)){bg=b;break}p=p.parentElement}if(!bg)bg=getComputedStyle(document.body).backgroundColor;const L1=lum(cs.color),L2=lum(bg),r=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05),fs=parseFloat(cs.fontSize);if(r<(fs>=18?3:4.5)){const k=e.className+'|'+cs.color+'|'+bg;if(!seen.has(k)){seen.add(k);out.lowc.push((e.innerText||'').slice(0,22)+' '+r.toFixed(1)+' '+cs.color+' on '+bg)}}});
 return out};
await p.goto(s.origin+'/admin');await p.waitForTimeout(800);
for(const theme of ['light','dark']){await p.evaluate(t=>{localStorage.setItem('opx_theme',t);document.documentElement.dataset.theme=t},theme);await p.reload();await p.waitForTimeout(900);
 for(const id of await p.evaluate(()=>[...document.querySelectorAll('nav button[data-id]')].map(x=>x.dataset.id))){await p.click('nav button[data-id='+id+']');await p.waitForTimeout(450);const r=await p.evaluate(audit);console.log(theme,id,JSON.stringify(r).slice(0,900))}}
console.log('errs',errs);await b.close();process.exit(0);
