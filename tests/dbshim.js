// Mini "D1" local sobre SQLite (sql.js) con archivo en la computadora.
const initSqlJs=require('sql.js'),fs=require('fs'),path=require('path');
const norm=v=>v===undefined?null:v;
async function openDb(file,schema){
  const SQL=await initSqlJs({locateFile:f=>path.join(path.dirname(require.resolve('sql.js')),f)});
  const db=fs.existsSync(file)?new SQL.Database(fs.readFileSync(file)):new SQL.Database();
  db.exec(schema);
  {const cols=n=>{const r=db.exec('pragma table_info('+n+')');return r.length?r[0].values.map(v=>v[1]):[]};const jc=cols('jobs');for(const [c,t] of [['est_value','real'],['est_unit','text'],['end_date','text']])if(!jc.includes(c))db.run('alter table jobs add column '+c+' '+t);const wc=cols('workers');for(const [c,t] of [['pay_rate','real'],['pay_type','text']])if(!wc.includes(c))db.run('alter table workers add column '+c+' '+t);const add=(tb,list)=>{const cc=cols(tb);for(const [c,t] of list)if(!cc.includes(c))db.run('alter table '+tb+' add column '+c+' '+t)};add('companies',[['pay_info','text']]);add('quotes',[['discount','real default 0'],['show_photos','integer default 0']]);add('users',[['worker_id','text']]);add('jobs',[['done_at','text'],['close_note','text']]);add('materials',[['vendor','text'],['bought_at','text']]);add('clients',[['access','text'],['equip','text'],['prev','text']]);add('companies',[['req_token','text']]);add('companies',[['pay_dow','integer default 0'],['website','text'],['insurance','text'],['tagline','text']]);add('quote_items',[['detail','text'],['optional','integer default 0'],['selected','integer default 1'],['disc','real default 0']])}
  let t=null;
  const flush=()=>{clearTimeout(t);t=null;const tmp=file+'.tmp';fs.writeFileSync(tmp,Buffer.from(db.export()));fs.renameSync(tmp,file)};
  const save=()=>{if(t)clearTimeout(t);t=setTimeout(flush,250)};
  flush();
  class Stmt{
    constructor(sql,params=[]){this.sql=sql;this.params=params}
    bind(...a){return new Stmt(this.sql,a)}
    _rows(){const s=db.prepare(this.sql);try{s.bind(this.params.map(norm));const r=[];while(s.step())r.push(s.getAsObject());return r}finally{s.free()}}
    async first(){return this._rows()[0]||null}
    async all(){return{results:this._rows()}}
    _exec(){db.run(this.sql,this.params.map(norm));return{meta:{changes:db.getRowsModified()}}}
    async run(){const r=this._exec();save();return r}
  }
  return{
    prepare:sql=>new Stmt(sql),
    async batch(stmts){db.run('begin');try{const out=stmts.map(s=>s._exec());db.run('commit');save();return out}catch(e){try{db.run('rollback')}catch(_){}throw e}},
    flush
  };
}
module.exports={openDb};
