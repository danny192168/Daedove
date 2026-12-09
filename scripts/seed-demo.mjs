/**
 * Seeds the app with a small, obvious cast so screenshots and the landing page
 * have a populated chat list.
 *
 *   node scripts/seed-demo.mjs                 # seed for the most recent sign-in
 *   node scripts/seed-demo.mjs --for <email>   # seed a specific account
 *   node scripts/seed-demo.mjs --unseed        # remove every trace again
 *
 * Everything is tagged by email: accounts are `@daedove.invalid`, so `--unseed`
 * finds them without guessing. Handles read like ordinary ones (`minji`,
 * `theo`) because they show up in screenshots. Demo profiles are
 * `is_discoverable = false` so nobody can find them by search. `--unseed`
 * deletes the demo conversations first (messages reference senders without a
 * cascade) and then the accounts, so the seed is reversible.
 *
 * Needs a connection string:
 *
 *   DATABASE_URL=postgres://... node scripts/seed-demo.mjs
 *
 * or the pooler password in `DB_PASS` (the project ref is read from
 * `.env.local`). Run from the repository root.
 */
import { readFile } from "node:fs/promises";
import pg from "pg";

const args = process.argv.slice(2);
const unseed = args.includes("--unseed");
const forFlag = args.indexOf("--for");
const forUser = forFlag >= 0 ? args[forFlag + 1] : null;

const DOMAIN = "daedove.invalid";

/* ── the cast ───────────────────────────────────────────────────────
   `seed` doubles as the DiceBear seed, so avatars match the marketing
   mockups. Times are minutes before "now"; the newest chat is first. */

const PEOPLE = [
  {
    seed: "minji",
    handle: "minji",
    name: "Minji Park",
    bio: "Seongsu-dong. Film photos, mostly.",
    unread: 3,
    messages: [
      { from: "me", body: "사진 잘 받았어. 고마워!", at: 140 },
      { from: "them", body: "천천히 봐도 돼 🙂", at: 132 },
      { from: "them", body: "이번 주 금요일 저녁 어때?", at: 4 },
      { from: "them", body: "성수동에서 7시에 보자", at: 3 },
    ],
  },
  {
    seed: "theo",
    handle: "theo",
    name: "Theo Lindqvist",
    bio: "Prints, planes, and one very old bicycle.",
    unread: 1,
    messages: [
      { from: "me", body: "Did the shipment clear customs?", at: 96 },
      { from: "them", body: "Finally, yes.", at: 31 },
      { from: "them", body: "I'll send the papers tonight.", at: 27 },
    ],
  },
  {
    seed: "hana",
    handle: "hana",
    name: "Hana Kim",
    bio: "Cafés worth the walk.",
    unread: 0,
    messages: [
      { from: "them", body: "이번 주에 커피 한 잔 하자", at: 320 },
      { from: "me", body: "좋아, 내일 3시?", at: 310 },
      { from: "them", body: "ㅇㅇ 그때 봐", at: 300 },
    ],
  },
  {
    seed: "jaewon",
    handle: "jaewon",
    name: "Jaewon Seo",
    bio: "Bass, mostly.",
    unread: 0,
    messages: [
      { from: "them", body: "새 프로필 사진 마음에 든다", at: 1500 },
      { from: "me", body: "고마워, 직접 찍었어", at: 1480 },
      { from: "them", body: "다음엔 나도 찍어 줘", at: 1470, replyTo: 1 },
    ],
  },
  {
    seed: "sofia",
    handle: "sofia",
    name: "Sofia Reyes",
    bio: "Lisbon → everywhere.",
    unread: 0,
    messages: [
      { from: "me", body: "Are you still in Lisbon?", at: 2700 },
      { from: "them", body: "Until Sunday. Come over?", at: 2680 },
    ],
  },
  {
    seed: "noah",
    handle: "noah",
    name: "Noah Feld",
    bio: "Archives, archives, archives.",
    unread: 0,
    messages: [
      { from: "them", body: "That GIF was unreasonably good", at: 4300 },
      { from: "me", body: "I have a folder", at: 4290 },
    ],
  },
  {
    seed: "yuna",
    handle: "yuna",
    name: "Yuna Cho",
    bio: "Seoul in spring, Berlin in autumn.",
    unread: 0,
    messages: [
      { from: "them", body: "I'll be in Seoul next month", at: 5900 },
      { from: "me", body: "Let me know the dates", at: 5880 },
    ],
  },
];

/* ── connection ───────────────────────────────────────────────────── */

async function envFile() {
  const text = await readFile(".env.local", "utf8").catch(() => "");
  const ref = text.match(/^EXPO_PUBLIC_SUPABASE_URL=https:\/\/([a-z0-9]+)\./m)?.[1];
  return { ref };
}

async function connect() {
  if (process.env.DATABASE_URL) {
    const client = new pg.Client({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    await client.connect();
    return client;
  }

  const { ref } = await envFile();
  const password = process.env.DB_PASS;
  if (!ref || !password) {
    throw new Error(
      "Set DATABASE_URL, or DB_PASS with a readable .env.local — see the header of this file."
    );
  }

  const hosts = [
    `aws-1-us-west-1.pooler.supabase.com`,
    `aws-0-us-west-1.pooler.supabase.com`,
    `db.${ref}.supabase.co`,
  ];
  const urls = hosts.map(
    (host) =>
      `postgres://postgres.${ref}:${encodeURIComponent(password)}@${host}:5432/postgres`
  );

  for (const connectionString of urls) {
    const client = new pg.Client({
      connectionString,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
    });
    try {
      await client.connect();
      console.log(`connected · ${connectionString.split("@")[1]}\n`);
      return client;
    } catch (error) {
      await client.end().catch(() => {});
      if (connectionString === urls.at(-1)) throw error;
    }
  }
  throw new Error("no route to the database");
}

/* ── who is looking at the app ────────────────────────────────────── */

async function resolveUser(client) {
  const { rows } = await client.query(
    `select u.id, u.email, p.handle, p.display_name
       from auth.users u
       join public.profiles p on p.id = u.id
      where u.deleted_at is null
        and ($1::text is null or u.email = $1 or p.handle = $1)
      order by u.last_sign_in_at desc nulls last
      limit 1`,
    [forUser]
  );
  if (!rows.length) {
    throw new Error(
      forUser
        ? `no profile for ${forUser}`
        : "no signed-in profile found — pass --for <email>"
    );
  }
  return rows[0];
}

/* ── unseed ───────────────────────────────────────────────────────── */

const DEMO_IDS = `
  select p.id
    from public.profiles p
    join auth.users u on u.id = p.id
   where u.email like '%@${DOMAIN}'
`;

async function removeDemo(client) {
  // Messages reference their sender without a cascade, so the conversations
  // have to go first. Removing the accounts then cascades profile + contacts.
  const conv = await client.query(
    `delete from public.conversations c
      where exists (
        select 1 from public.conversation_members m
         where m.conversation_id = c.id
           and m.user_id in (${DEMO_IDS})
      )
      returning c.id`
  );
  const users = await client.query(
    `delete from auth.users where id in (${DEMO_IDS}) returning id`
  );
  const profiles = await client.query(`select count(*)::int as n from profiles`);
  console.log(
    `removed ${conv.rowCount} conversations and ${users.rowCount} demo accounts · ${profiles.rows[0].n} profiles left`
  );
}

/* ── seed ─────────────────────────────────────────────────────────── */

const PASSWORD = `extensions.crypt(encode(extensions.gen_random_bytes(24), 'hex'), extensions.gen_salt('bf'))`;

async function addAccount(client, person) {
  const email = `${person.handle}@${DOMAIN}`;
  const { rows } = await client.query(
    `insert into auth.users
       (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
     values
       ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
        $1, ${PASSWORD}, now(),
        '{"provider":"email","providers":["email"]}'::jsonb, $2::jsonb, now(), now())
     returning id`,
    [email, JSON.stringify({ full_name: person.name, demo: true })]
  );
  const id = rows[0].id;

  await client.query(
    `update public.profiles
        set handle = $2, display_name = $3, bio = $4,
            avatar_seed = $5, avatar_style = 'cats',
            is_discoverable = false, last_seen_at = now() - interval '2 hours'
      where id = $1`,
    [id, person.handle, person.name, person.bio, person.seed]
  );

  await client.query(
    `insert into public.contacts (requester_id, addressee_id, status, responded_at)
     values ($1, $2, 'accepted', now())`,
    [id, person.friendId]
  );

  return id;
}

async function addConversation(client, person, demoId, meId) {
  const { rows } = await client.query(
    `insert into public.conversations (kind, created_by, last_message_at)
     values ('direct', $1, now())
     returning id`,
    [meId]
  );
  const conversationId = rows[0].id;

  const member = (userId, role) =>
    client.query(
      `insert into public.conversation_members (conversation_id, user_id, role, last_read_seq)
       values ($1, $2, $3, 0)`,
      [conversationId, userId, role]
    );
  await member(meId, "owner");
  await member(demoId, "member");

  const ids = [];
  const seqs = [];
  let lastAt = new Date(0);

  for (const message of person.messages) {
    const at = new Date(Date.now() - message.at * 60_000);
    lastAt = at;
    const replyTo = message.replyTo != null ? ids[message.replyTo] : null;
    const inserted = await client.query(
      `insert into public.messages
         (id, conversation_id, sender_id, kind, body, reply_to_id, client_created_at, created_at)
       values (gen_random_uuid(), $1, $2, 'text', $3, $4, $5, $5)
       returning id, seq, body`,
      [
        conversationId,
        message.from === "me" ? meId : demoId,
        message.body,
        replyTo,
        at,
      ]
    );
    ids.push(inserted.rows[0].id);
    seqs.push(inserted.rows[0].seq);
  }

  const last = person.messages.at(-1);
  const unread = person.unread ?? 0;
  const readSeq = unread > 0 ? (seqs.at(-unread - 1) ?? 0) : seqs.at(-1);
  await client.query(
    `update public.conversation_members set last_read_seq = $3
      where conversation_id = $1 and user_id = $2`,
    [conversationId, meId, readSeq]
  );

  // The trigger stamps `now()` on every insert, which would flatten the list
  // into one timestamp; put the intended recency back.
  await client.query(
    `update public.conversations set last_message_at = $2, last_preview = $3 where id = $1`,
    [
      conversationId,
      lastAt,
      last.body.length > 120 ? `${last.body.slice(0, 119)}…` : last.body,
    ]
  );
}

/* ── main ─────────────────────────────────────────────────────────── */

const client = await connect();

try {
  await client.query("begin");

  if (unseed) {
    await removeDemo(client);
    await client.query("commit");
  } else {
    await removeDemo(client); // idempotent: seed replaces an earlier seed
    const me = await resolveUser(client);
    console.log(`seeding for ${me.display_name} (@${me.handle}, ${me.email})\n`);

    for (const person of PEOPLE) {
      const demoId = await addAccount(client, { ...person, friendId: me.id });
      await addConversation(client, person, demoId, me.id);
      console.log(
        `  ${person.handle.padEnd(13)} ${String(person.messages.length).padStart(2)} messages · ${person.unread ?? 0} unread`
      );
    }

    // One reaction, so the thread view has something that is not a bubble —
    // left by Minji on the user's message, not the other way round.
    const reaction = await client.query(
      `insert into public.message_reactions (message_id, user_id, emoji)
       select m.id, p.id, '👍'
         from public.messages m
         join public.profiles p on p.handle = 'minji'
        where m.sender_id = $1
          and m.conversation_id in (
            select conversation_id from public.conversation_members where user_id = p.id
          )
        order by m.seq
        limit 1
       on conflict do nothing
       returning message_id`,
      [me.id]
    );
    console.log(`\n${reaction.rowCount} reaction`);

    await client.query("commit");
    console.log("\nseeded. open the app and pull to refresh the chat list.");
  }
} catch (error) {
  await client.query("rollback").catch(() => {});
  await client.end();
  console.error(`\n${unseed ? "unseed" : "seed"} failed: ${error.message}`);
  process.exit(1);
}

await client.end();
