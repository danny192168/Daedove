#!/usr/bin/env node
/**
 * Creates the VAPID key pair that Web Push needs, once per project.
 *
 * The public key goes into `.env.local` (it is shipped to the browser, which
 * uses it to open the subscription). The private key signs and encrypts each
 * push, so it belongs in Supabase Edge Function secrets and nowhere near git —
 * it is written to `~/.secrets/daedove-vapid.json`, the same out-of-repo place
 * the FCM service account lives.
 *
 *   node scripts/vapid-keys.mjs           # create, or print the existing key
 *   node scripts/vapid-keys.mjs --force   # replace it (invalidates browsers
 *                                         # that already subscribed)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const file = path.join(os.homedir(), '.secrets', 'daedove-vapid.json');
const force = process.argv.includes('--force');

const base64url = (buffer) =>
  Buffer.from(buffer).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function create() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const pub = publicKey.export({ format: 'jwk' });
  const priv = privateKey.export({ format: 'jwk' });
  return {
    // The browser wants the uncompressed point: x and y, 32 bytes each.
    publicKey: base64url(Buffer.concat([Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')])),
    privateKey: priv.d,
    subject: 'mailto:hello@daedove.citcs.site',
  };
}

if (!fs.existsSync(file) || force) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(create(), null, 2) + '\n', { mode: 0o600 });
  console.log(force ? 'Replaced the VAPID pair.' : 'Created the VAPID pair.');
} else {
  console.log('Keeping the existing VAPID pair (pass --force to replace it).');
}

const keys = JSON.parse(fs.readFileSync(file, 'utf8'));
console.log(`\nSaved to ${file}\n`);
console.log('1. .env.local\n   EXPO_PUBLIC_VAPID_PUBLIC_KEY=' + keys.publicKey + '\n');
console.log('2. Supabase secrets\n   npx supabase secrets set \\\n' +
  '     VAPID_PUBLIC_KEY=' + keys.publicKey + ' \\\n' +
  `     VAPID_PRIVATE_KEY="$(node -p "require('${file}').privateKey")" \\\n` +
  '     VAPID_SUBJECT=' + keys.subject + ' \\\n' +
  '     WEB_PUSH_SECRET="$(openssl rand -hex 24)"');
