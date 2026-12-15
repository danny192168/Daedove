import { readFileSync } from 'node:fs';
import pg from 'pg';
import { loadLocalEnv } from './env.mjs';

/**
 * Applies a migration file with the database password taken from the
 * environment. No credential belongs in this file: the repository is public.
 *
 *   DB_PASS=... node scripts/migrate.mjs supabase/migrations/0006_x.sql
 *   DATABASE_URL=postgres://... node scripts/migrate.mjs
 *
 * The password is in Supabase → Project Settings → Database → Reset database
 * password. Keep it in `.env.local` (gitignored); this script reads it from
 * there, or from the shell.
 */
loadLocalEnv();

const { DB_PASS, DATABASE_URL } = process.env;
const ref = 'nomusziirlsxtrutzcqs';
const region = 'us-west-1';

if (!DB_PASS && !DATABASE_URL) {
  console.error(
    'Set DB_PASS (project database password) or DATABASE_URL, then run again.'
  );
  process.exit(1);
}

const pooler = (host, port = 5432) =>
  `postgres://postgres.${ref}:${encodeURIComponent(DB_PASS)}@${host}:${port}/postgres`;

// The transaction pooler (6543) is tried first: some networks silently drop
// traffic on the session port (5432) while 6543 gets through.
const candidates = [
  DATABASE_URL,
  DB_PASS ? pooler(`aws-1-${region}.pooler.supabase.com`, 6543) : null,
  DB_PASS ? pooler(`aws-0-${region}.pooler.supabase.com`, 6543) : null,
  DB_PASS ? pooler(`aws-1-${region}.pooler.supabase.com`) : null,
  DB_PASS ? pooler(`aws-0-${region}.pooler.supabase.com`) : null,
  DB_PASS ? `postgres://postgres:${encodeURIComponent(DB_PASS)}@db.${ref}.supabase.co:5432/postgres` : null,
].filter(Boolean);

const redact = (url) => url.replace(/:[^:@/]+@/, ':***@');

for (const conn of candidates) {
  const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
  try {
    await client.connect();
    console.log('CONNECTED:', redact(conn));
    const sql = readFileSync(process.argv[2] || 'supabase/migrations/0001_init.sql', 'utf8');
    await client.query(sql);
    console.log('MIGRATION APPLIED');
    await client.end();
    process.exit(0);
  } catch (e) {
    console.log('FAIL', redact(conn), '->', e.message);
    try { await client.end(); } catch {}
  }
}
console.error('ALL CONNECTIONS FAILED');
process.exit(1);
