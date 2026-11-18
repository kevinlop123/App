create table if not exists settings(k text primary key,v text);
create table if not exists companies(id text primary key,name text not null,phone text,email text,address text,license text,color text default '#2563EB',logo text,terms_en text,terms_es text,pay_info text,pay_dow integer default 0,website text,insurance text,tagline text,req_token text,created_at text default (datetime('now')));
create table if not exists users(id text primary key,company_id text not null,email text unique not null,name text,pw_hash text not null,salt text not null,role text default 'owner',worker_id text,created_at text default (datetime('now')));
create table if not exists sessions(id text primary key,user_id text not null,company_id text not null,expires integer not null);
create table if not exists clients(id text primary key,company_id text not null,name text not null,phone text,email text,address text,source text,notes text,lang text default 'en',access text,equip text,prev text,lat real,lng real,created_at text default (datetime('now')));
create table if not exists workers(id text primary key,company_id text not null,name text not null,phone text,skill text,pay_rate real,pay_type text,created_at text default (datetime('now')));
create table if not exists jobs(id text primary key,company_id text not null,client_id text,title text not null,status text default 'estimado',date text,time text,time_end text,notes text,est_value real,est_unit text,end_date text,done_at text,close_note text,permit text,permit_no text,permit_agency text,permit_cost real,permit_insp text,permit_notes text,created_at text default (datetime('now')));
create table if not exists job_workers(job_id text,worker_id text,primary key(job_id,worker_id));
create table if not exists quotes(id text primary key,company_id text not null,job_id text not null,version integer default 1,token text unique not null,status text default 'draft',lang text default 'en',terms text,message text,valid_until text,discount real default 0,show_photos integer default 0,sent_at text,viewed_at text,responded_at text,signed_name text,decline_reason text,created_at text default (datetime('now')));
create table if not exists quote_items(id text primary key,quote_id text not null,description text not null,qty real default 1,price real default 0,sort integer default 0,detail text,optional integer default 0,selected integer default 1,disc real default 0);
create table if not exists materials(id text primary key,job_id text not null,description text,cost real default 0,vendor text,bought_at text,created_at text default (datetime('now')));
create table if not exists payments(id text primary key,job_id text not null,amount real,method text,paid_at text,created_at text default (datetime('now')));
create table if not exists events(id text primary key,quote_id text,type text,at text,ip text,ua text);
create table if not exists push_subs(endpoint text primary key,company_id text,p256dh text,auth text,email text);
create table if not exists notifications(id text primary key,company_id text,title text,body text,path text,at text,read integer default 0);
create index if not exists idx_clients_co on clients(company_id);
create index if not exists idx_jobs_co on jobs(company_id);
create index if not exists idx_quotes_co on quotes(company_id);
create index if not exists idx_quotes_job on quotes(job_id);
create index if not exists idx_items_q on quote_items(quote_id);
create index if not exists idx_sess_user on sessions(user_id);
create table if not exists resets(token_hash text primary key,user_id text not null,expires integer not null);
create table if not exists services(id text primary key,company_id text not null,name text not null,price real default 0,created_at text default (datetime('now')));
create table if not exists job_photos(id text primary key,job_id text not null,company_id text not null,data text not null,caption text,created_at text default (datetime('now')));
create index if not exists i_services_co on services(company_id);
create index if not exists i_photos_job on job_photos(job_id);
create table if not exists worker_pay(id text primary key,company_id text not null,job_id text not null,worker_id text not null,amount real default 0,note text,paid integer default 0,paid_at text,method text,created_at text default (datetime('now')));
create index if not exists i_wp_co on worker_pay(company_id);

create table if not exists rate(k text primary key,n integer,t integer);
create table if not exists mat_receipts(id text primary key,material_id text not null,job_id text not null,company_id text not null,data text not null,created_at text default (datetime('now')));
create index if not exists idx_mr_m on mat_receipts(material_id);

create table if not exists invoices(id text primary key,company_id text not null,job_id text not null,quote_id text,number integer not null,token text unique not null,status text default 'open',issued_at text,due_at text,notes text,snap text,total real default 0,sent_at text,viewed_at text,created_at text default (datetime('now')));
create index if not exists inv_co on invoices(company_id,number);

create table if not exists job_events(id text primary key,company_id text not null,job_id text not null,worker_id text,type text,at text,by_name text,detail text,lat real,lng real,acc real,dist integer);
create index if not exists ix_jev_job on job_events(job_id);

create table if not exists week_closes(id text primary key,company_id text not null,worker_id text not null,week_start text not null,week_end text not null,hours real default 0,rows text,status text default 'pending',note text,claim_hours real,adj_hours real,boss_note text,approved_at text,resolved_at text,created_at text default (datetime('now')));
create unique index if not exists ux_wc on week_closes(company_id,worker_id,week_start);
