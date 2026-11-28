import { readFileSync } from 'node:fs';
import pg from 'pg';

const password = process.env.DB_PASS || 'dd_d4tA2tbnTuRFcihTSsRWRGyT';
const ref = 'nomusziirlsxtrutzcqs';
const region = 'us-west-1';

const candidates = [
  `postgres://postgres.${ref}:${password}@aws-0-${region}.pooler.supabase.com:5432/postgres`,
  `postgres://postgres.${ref}:${password}@aws-1-${region}.pooler.supabase.com:5432/postgres`,
  `postgres://postgres:${password}@db.${ref}.supabase.co:5432/postgres`,
];

for (const conn of candidates) {
  const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
  try {
    await client.connect();
    console.log('CONNECTED:', conn.replace(password, '***'));
    const sql = readFileSync(process.argv[2] || 'supabase/migrations/0001_init.sql', 'utf8');
    await client.query(sql);
    console.log('MIGRATION APPLIED');
    await client.end();
    process.exit(0);
  } catch (e) {
    console.log('FAIL', conn.replace(password, '***'), '->', e.message);
    try { await client.end(); } catch {}
  }
}
console.error('ALL CONNECTIONS FAILED');
process.exit(1);