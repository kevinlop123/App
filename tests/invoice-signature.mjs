import {seed} from '/tmp/seed.mjs';
const {s,A,sid}=await seed(4897,{});
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
const bs=await A('GET','bootstrap');const j=bs.jobs.find(x=>x.title==='Instalar azulejo en baño');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const r=await A('POST','jobs/'+j.id+'/sign',{name:'Maria Gomez',sig:png});ok(r.ok&&r.invoice,'signed '+JSON.stringify(r));
const raw=(p,o={})=>fetch(s.origin+p,{headers:{cookie:'lt=t; '+sid},...o});
const inv=(await A('GET','invoices')).arr||await A('GET','invoices');
const L=Array.isArray(inv)?inv:inv.arr;const id=(L[0]||{}).id;ok(id,'invoice id');
const pdf=await raw('/api/admin/invoices/'+id+'/pdf');const b=Buffer.from(await pdf.arrayBuffer());ok(pdf.status===200&&b.slice(0,4).toString()==='%PDF','pdf ok '+b.length);
const tk=(await s.DB.prepare('select token from invoices where id=?').bind(id).first()).token;
const h=await (await fetch(s.origin+'/i/'+tk,{headers:{cookie:'lt=t','user-agent':'Mozilla/5.0'}})).text();ok(h.includes('Maria Gomez')&&h.includes('data:image/png'),'invoice page shows signature');
console.log(f?'FAILS':'ALL OK');setTimeout(()=>process.exit(0),300)
