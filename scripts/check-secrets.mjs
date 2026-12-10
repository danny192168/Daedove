#!/usr/bin/env node
/**
 * Fails when a credential is about to enter the repository.
 *
 *   node scripts/check-secrets.mjs           # every tracked file
 *   node scripts/check-secrets.mjs --staged  # what `git commit` is about to take
 *
 * The pre-commit hook (`.githooks/pre-commit`) and the CI workflow run this,
 * so it has to stay dependency-free and fast. It is a safety net for the
 * obvious shapes — a connection string with a password, a cloud token, a
 * private key. It cannot tell you that a value is secret; it only stops the
 * ones that look like it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const staged = process.argv.includes("--staged");
const quiet = process.argv.includes("--quiet");
const MAX_BYTES = 512 * 1024;
const SKIP_EXT =
  /\.(png|jpe?g|gif|webp|avif|ico|pdf|zip|gz|tgz|apk|aab|jar|keystore|jks|p12|p8|ttf|otf|woff2?|mp[34]|mov|wav|hbc|map)$/i;

const RULES = [
  {
    name: "connection string with a password",
    re: /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]+@/,
  },
  {
    name: "private key",
    re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/,
  },
  { name: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{30,}/ },
  {
    name: "GitHub token",
    re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/,
  },
  { name: "OpenAI key", re: /\bsk-[A-Za-z0-9]{32,}\b/ },
  { name: "Stripe key", re: /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { name: "Slack token", re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  {
    name: "JWT",
    re: /\beyJhbGciOiJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\b/,
    jwt: true,
  },
  {
    name: "assigned secret",
    re: /\b(?:password|passwd|pwd|pw|secret|api[_-]?key|access[_-]?token|service[_-]?role[_-]?key)\b\s*[:=]\s*["'`]([^"'`\s]{12,})["'`]/i,
  },
];

/** Values that only look like secrets: env lookups, placeholders, templates. */
const ALLOW = [
  /process\.env/,
  /REPLACE_WITH|YOUR_|<[A-Z_]+>/i,
  /\$\{/,
  /example|placeholder|dummy|sample/i,
  /^\*{3,}$/,
  /^\.{3,}$/,
];

/**
 * Firebase's Android client config is not a secret — it is bundled into every
 * APK and carries only public identifiers (project number, package name, and
 * a client API key). The key still matches the generic Google shape, so the
 * rule is skipped for that one filename. The *service account* key is a real
 * secret and is still caught by the private-key rule.
 */
const PUBLIC_CLIENT_CONFIG = /(^|\/)google-services\.json$/;

function listFiles() {
  const args = staged
    ? ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"]
    : ["ls-files", "-z"];
  const out = execFileSync("git", args, { encoding: "utf8" });
  return out.split("\0").filter(Boolean);
}

function decodeJwtRole(token) {
  try {
    const payload = token.split(".")[1];
    const json = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return JSON.parse(json).role ?? null;
  } catch {
    return null;
  }
}

function allowed(value) {
  return ALLOW.some((re) => re.test(value));
}

const findings = [];

for (const file of listFiles()) {
  if (SKIP_EXT.test(file)) continue;
  let info;
  try {
    info = statSync(file);
  } catch {
    continue; // deleted in the index
  }
  if (!info.isFile() || info.size > MAX_BYTES) continue;

  const text = readFileSync(file, "utf8");
  if (text.includes("\0")) continue; // binary

  text.split(/\r?\n/).forEach((line, i) => {
    for (const rule of RULES) {
      if (rule.name === "Google API key" && PUBLIC_CLIENT_CONFIG.test(file)) continue;
      const match = line.match(rule.re);
      if (!match) continue;
      const value = match[1] ?? match[0];
      if (allowed(value) || allowed(match[0])) continue;
      if (rule.jwt && decodeJwtRole(match[0]) === "anon") continue;
      findings.push({
        file,
        line: i + 1,
        rule: rule.jwt && decodeJwtRole(match[0]) === "service_role"
          ? "Supabase service_role key"
          : rule.name,
        snippet: `${match[0].slice(0, 10)}…`,
      });
    }
  });
}

if (!findings.length) {
  if (!quiet) {
    console.log(
      staged
        ? "✓ no credentials in the staged files"
        : "✓ no credentials in the tracked files"
    );
  }
  process.exit(0);
}

console.error(`\n✗ ${findings.length} possible credential${findings.length > 1 ? "s" : ""}:\n`);
for (const f of findings) {
  console.error(`  ${f.file}:${f.line}  ${f.rule}  ${f.snippet}`);
}
console.error(
  "\nMove the value into .env.local (gitignored) or a secret store, then retry.\n" +
    "If this is a false positive, add the value to the ALLOW list in\n" +
    "scripts/check-secrets.mjs — never use `git commit --no-verify` for a real one.\n"
);
process.exit(1);
