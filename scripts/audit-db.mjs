#!/usr/bin/env node
/**
 * Read-only check of the database for things a leaked superuser password could
 * have left behind: unfamiliar roles, accounts, event triggers, cron jobs,
 * replication slots, live sessions, and tables with RLS switched off.
 *
 *   node scripts/audit-db.mjs
 *
 * Reads `DB_PASS` (or `DATABASE_URL`) from `.env.local` — see scripts/env.mjs.
 * Nothing here writes; every statement is a `select`. Run it after rotating the
 * password, and again if you ever suspect the value escaped.
 */
import pg from "pg";
import { loadLocalEnv } from "./env.mjs";

loadLocalEnv();

const { DB_PASS, DATABASE_URL } = process.env;
const ref = "nomusziirlsxtrutzcqs";
const region = "us-west-1";

if (!DB_PASS && !DATABASE_URL) {
  console.error("Set DB_PASS in .env.local (or DATABASE_URL), then run again.");
  process.exit(1);
}

const candidates = [
  DATABASE_URL,
  DB_PASS && `postgres://postgres.${ref}:${encodeURIComponent(DB_PASS)}@aws-1-${region}.pooler.supabase.com:5432/postgres`,
  DB_PASS && `postgres://postgres.${ref}:${encodeURIComponent(DB_PASS)}@aws-0-${region}.pooler.supabase.com:5432/postgres`,
  DB_PASS && `postgres://postgres:${encodeURIComponent(DB_PASS)}@db.${ref}.supabase.co:5432/postgres`,
].filter(Boolean);

/* ── checks ───────────────────────────────────────────────────────── */

const EXPECTED_ROLES = new Set([
  "anon",
  "authenticated",
  "authenticator",
  "dashboard_user",
  "pgbouncer",
  "postgres",
  "service_role",
  "supabase_admin",
  "supabase_auth_admin",
  "supabase_read_only_user",
  "supabase_storage_admin",
]);

const checks = [
  {
    title: "roles",
    note: "anything here that you did not create is a red flag",
    sql: `select rolname, rolsuper, rolbypassrls, rolcanlogin, rolvaliduntil
            from pg_roles
           where rolname not like 'pg\\_%'
           order by rolname`,
    bad: (row) => !EXPECTED_ROLES.has(row.rolname),
  },
  {
    title: "recent sign-ups",
    note: "accounts you do not recognise",
    sql: `select id, email, created_at, last_sign_in_at, confirmed_at
            from auth.users
           order by created_at desc
           limit 25`,
    bad: () => false,
  },
  {
    title: "event triggers",
    note: "these fire on DDL; a superuser can install persistence here",
    sql: `select evtname, evtevent, evtfoid::regproc as function, evtenabled
            from pg_event_trigger
           order by evtname`,
    bad: () => true,
  },
  {
    title: "replication slots",
    note: "an unknown slot can stream every change off the database",
    sql: `select slot_name, plugin, slot_type, active, confirmed_flush_lsn
            from pg_replication_slots`,
    bad: () => true,
  },
  {
    title: "live sessions",
    note: "idle sessions from an unfamiliar address",
    sql: `select pid, usename, client_addr, state, backend_start, query_start,
                 left(query, 80) as query
            from pg_stat_activity
           where backend_type = 'client backend'
             and pid <> pg_backend_pid()
           order by backend_start desc`,
    bad: () => false,
  },
  {
    title: "tables without row level security",
    note: "only supabase_migrations is normally missing it",
    sql: `select n.nspname as schema, c.relname as table
            from pg_class c
            join pg_namespace n on n.oid = c.relnamespace
           where c.relkind = 'r'
             and n.nspname not in ('pg_catalog', 'information_schema')
             and n.nspname not like 'pg\\_toast%'
             and not c.relrowsecurity
           order by 1, 2`,
    bad: (row) => row.schema === "public",
  },
  {
    title: "extensions",
    note: "an unexpected one can mean someone needed new capabilities",
    sql: `select extname, extversion, n.nspname as schema
            from pg_extension e
            join pg_namespace n on n.oid = e.extnamespace
           order by extname`,
    bad: () => false,
  },
];

const optional = [
  {
    title: "scheduled jobs (pg_cron)",
    sql: `select jobid, schedule, command, nodename, database, username, active
            from cron.job order by jobid`,
    bad: () => true,
  },
  {
    title: "storage objects",
    sql: `select bucket_id, count(*) as objects, max(created_at) as newest
            from storage.objects group by bucket_id order by bucket_id`,
    bad: () => false,
  },
];

/* ── run ──────────────────────────────────────────────────────────── */

const redact = (url) => url.replace(/:[^:@/]+@/, ":***@");

let client;
for (const conn of candidates) {
  const attempt = new pg.Client({
    connectionString: conn,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  });
  try {
    await attempt.connect();
    client = attempt;
    console.log(`connected: ${redact(conn)}\n`);
    break;
  } catch (e) {
    console.log(`fail: ${redact(conn)} -> ${e.message}`);
    try { await attempt.end(); } catch {}
  }
}

if (!client) {
  console.error("\nNo connection succeeded. Is DB_PASS the current password?");
  process.exit(1);
}

let flagged = 0;

async function report({ title, note, sql, bad }, required = true) {
  let rows;
  try {
    ({ rows } = await client.query(sql));
  } catch (e) {
    if (required) console.log(`${title}: could not run (${e.message})`);
    return;
  }

  console.log(`── ${title} (${rows.length})`);
  if (note) console.log(`   ${note}`);
  if (!rows.length) {
    console.log("   none\n");
    return;
  }

  for (const row of rows) {
    const mark = bad(row) ? "!" : " ";
    if (bad(row)) flagged++;
    const cells = Object.entries(row)
      .map(([k, v]) => {
        if (v === null || v === undefined) return `${k}=null`;
        if (v instanceof Date) return `${k}=${v.toISOString()}`;
        return `${k}=${v}`;
      })
      .join("  ");
    console.log(`  ${mark} ${cells}`);
  }
  console.log("");
}

for (const check of checks) await report(check);
for (const check of optional) await report(check, false);

await client.end();

console.log(
  flagged
    ? `\n${flagged} row(s) marked "!" — look at each one before moving on.`
    : "\nNothing unexpected: roles, triggers, slots and RLS look normal."
);
