// Applies new files in supabase/migrations, each in one transaction, and records them in
// supabase_migrations.schema_migrations (the Supabase CLI format). Reads .env.local.
// Usage (from nest-foods/): npm run db:migrate   or   npm run db:migrate -- --dry
import pg from 'pg'; import fs from 'fs'; import path from 'path';
const dir = process.cwd(); const dry = process.argv.includes("--dry");
const env = Object.fromEntries(fs.readFileSync(path.join(dir,'.env.local'),'utf8').split('\n').filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
const ref = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
const c = new pg.Client({host:env.SUPABASE_DB_POOLER_HOST,port:5432,user:`postgres.${ref}`,password:env.SUPABASE_DB_PASSWORD,database:'postgres',ssl:{rejectUnauthorized:false}});
await c.connect();
await c.query(`create schema if not exists supabase_migrations;
  create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text)`);
const done = new Set((await c.query('select version from supabase_migrations.schema_migrations')).rows.map(r=>r.version));
const mdir = path.join(dir,'supabase/migrations');
for (const f of fs.readdirSync(mdir).filter(f=>f.endsWith('.sql')).sort()) {
  const [version, ...rest] = f.replace(/\.sql$/,'').split('_'); const name = rest.join('_');
  if (done.has(version)) { console.log('already applied', f); continue; }
  const sql = fs.readFileSync(path.join(mdir,f),'utf8');
  try {
    await c.query('begin'); await c.query(sql);
    await c.query('insert into supabase_migrations.schema_migrations(version,name,statements) values ($1,$2,$3)',[version,name,[sql]]);
    await c.query(dry ? 'rollback' : 'commit'); console.log(dry ? 'OK (dry run, rolled back)' : 'applied', f);
  } catch (e) { await c.query('rollback'); console.error('FAILED', f, '\n', e.message, e.position ? `at char ${e.position}: ...${sql.slice(Math.max(0,e.position-80), e.position+40)}...` : ''); process.exit(1); }
  if (dry) break;
}
await c.end();
