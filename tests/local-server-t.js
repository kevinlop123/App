// Servidor local: corre la misma app (worker) en esta computadora, solo en 127.0.0.1.
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),{pathToFileURL}=require('url');
const {openDb}=require('./dbshim');
async function start({dataDir,port=47831,token}){
  fs.mkdirSync(dataDir,{recursive:true});
  const DB=await openDb(path.join(dataDir,'operix.sqlite'),fs.readFileSync(path.join(__dirname,'..','schema.sql'),'utf8'));
  // worker.js is an ES module but the package is CommonJS: load a .mjs copy of the built file.
  const wfile=path.join(os.tmpdir(),'operix-worker-'+process.pid+'-'+Date.now()+'.mjs');fs.copyFileSync(path.join(__dirname,'..','worker.js'),wfile);
  const worker=(await import(pathToFileURL(wfile).href)).default;fs.rmSync(wfile,{force:true});
  const env={DB,DEMO_RESET:'1',ANTHROPIC_BASE:process.env.ANTHROPIC_BASE||'',OPENAI_BASE:process.env.OPENAI_BASE||'',STRIPE_SECRET_KEY:process.env.STRIPE_SECRET_KEY,STRIPE_WEBHOOK_SECRET:process.env.STRIPE_WEBHOOK_SECRET,STRIPE_BILLING_WEBHOOK_SECRET:process.env.STRIPE_BILLING_WEBHOOK_SECRET,BILLING_ENFORCE:process.env.BILLING_ENFORCE,BILLING_CHECKOUT:process.env.BILLING_CHECKOUT,GOOGLE_CLIENT_ID:process.env.GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET:process.env.GOOGLE_CLIENT_SECRET,MS_CLIENT_ID:process.env.MS_CLIENT_ID,MS_CLIENT_SECRET:process.env.MS_CLIENT_SECRET,STRIPE_PUBLISHABLE_KEY:process.env.STRIPE_PUBLISHABLE_KEY,STRIPE_WEBHOOK_SECRET:process.env.STRIPE_WEBHOOK_SECRET,RESEND_API_KEY:process.env.RESEND_API_KEY,MAIL_FROM:process.env.MAIL_FROM,TWILIO_SID:process.env.TWILIO_SID,TWILIO_TOKEN:process.env.TWILIO_TOKEN,TWILIO_FROM:process.env.TWILIO_FROM,STAFF_EMAILS:process.env.STAFF_EMAILS};
  const _bk=new Map();env.BACKUPS={put:async(k,v,o)=>{_bk.set(k,{v:Buffer.from(v),uploaded:new Date(),o})},list:async()=>({objects:[..._bk.entries()].map(([key,x])=>({key,size:x.v.length,uploaded:x.uploaded}))}),delete:async k=>{_bk.delete(k)},get:async k=>{const x=_bk.get(k);return x?{body:new Response(x.v).body}:null}};
  const ctx={waitUntil:p=>{if(p&&p.catch)p.catch(()=>{})}};
  const server=http.createServer(async(rq,rs)=>{
    try{
      const host=rq.headers.host||'',origin='http://'+host;
      if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host)){rs.writeHead(403);return rs.end('Forbidden')}
      const u=new URL(rq.url,origin);
      const priv=!(u.pathname.startsWith('/q/')||u.pathname.startsWith('/m/'));
      if(priv){
        const m=(rq.headers.cookie||'').match(/(?:^|;\s*)lt=([\w-]+)/);
        if(!token||!m||m[1]!==token){rs.writeHead(403);return rs.end('Forbidden')}
      }
      const chunks=[];for await(const c of rq)chunks.push(c);
      const body=['GET','HEAD'].includes(rq.method)?undefined:Buffer.concat(chunks);
      const headers=new Headers();for(const[k,v]of Object.entries(rq.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);
      const res=await worker.fetch(new Request(u.href,{method:rq.method,headers,body}),env,ctx);
      const h={};res.headers.forEach((v,k)=>h[k]=v);
      const sc=res.headers.getSetCookie?res.headers.getSetCookie():[];if(sc.length)h['set-cookie']=sc;
      rs.writeHead(res.status,h);rs.end(Buffer.from(await res.arrayBuffer()));
    }catch(e){rs.writeHead(500,{'content-type':'text/plain'});rs.end('Error local: '+(e&&e.message||e))}
  });
  const listen=p=>new Promise((ok,no)=>{server.once('error',no);server.listen(p,'127.0.0.1',()=>{server.removeListener('error',no);ok(server.address().port)})});
  let actual;try{actual=await listen(port)}catch(e){actual=await listen(0)}
  return{cron:()=>worker.scheduled({},env,{waitUntil:p=>p}),DB,origin:'http://127.0.0.1:'+actual,close:()=>{DB.flush();server.close()},flush:DB.flush};
}
module.exports={start};
