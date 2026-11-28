-- Daedove initial schema
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";
create extension if not exists "unaccent";
create extension if not exists "citext";

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle citext not null unique,
  display_name text not null,
  bio text,
  avatar_url text,
  avatar_seed text not null,
  avatar_style text not null default 'cats',
  is_discoverable boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index profiles_handle_trgm on public.profiles using gin (handle gin_trgm_ops);
create index profiles_name_trgm on public.profiles using gin (display_name gin_trgm_ops);

-- ---------- blocks ----------
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ---------- contacts ----------
create table public.contacts (
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
create index contacts_addressee on public.contacts (addressee_id, status);

-- ---------- conversations ----------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct','group')),
  title text,
  avatar_url text,
  created_by uuid references public.profiles(id),
  disappearing_seconds int,
  last_message_at timestamptz,
  last_preview text,
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  last_read_seq bigint not null default 0,
  last_delivered_seq bigint not null default 0,
  muted_until timestamptz,
  active_until timestamptz,
  primary key (conversation_id, user_id)
);
create index conv_members_user on public.conversation_members (user_id) where left_at is null;

-- ---------- messages ----------
create table public.messages (
  id uuid primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  seq bigserial not null,
  kind text not null default 'text' check (kind in ('text','image','video','file','gif','voice','system','poll')),
  body text,
  reply_to_id uuid references public.messages(id),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_for_all boolean not null default false,
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  client_created_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index messages_conv_seq on public.messages (conversation_id, seq desc);
create index messages_fts on public.messages using gin (to_tsvector('simple', coalesce(body,'')));
create index messages_expires on public.messages (expires_at) where expires_at is not null;

create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  storage_path text not null,
  thumb_path text,
  mime text not null,
  width int,
  height int,
  duration_ms int,
  size_bytes bigint,
  blurhash text,
  created_at timestamptz not null default now()
);

create table public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create table public.pinned_messages (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid not null references public.messages(id) on delete cascade,
  pinned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (conversation_id, message_id)
);

-- ---------- reports / push / translation ----------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  target_user_id uuid references public.profiles(id),
  message_id uuid references public.messages(id),
  reason text not null,
  notes text,
  status text not null default 'open' check (status in ('open','reviewed','actioned','dismissed')),
  created_at timestamptz not null default now()
);

create table public.push_tokens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null,
  platform text not null check (platform in ('ios','android','web')),
  device_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, token)
);

create table public.translation_cache (
  key text primary key,
  translated_text text not null,
  provider text not null,
  created_at timestamptz not null default now()
);

-- ---------- helper functions ----------
create or replace function public.is_member(cid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = cid and user_id = (select auth.uid()) and left_at is null
  );
$$;

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.contacts enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_attachments enable row level security;
alter table public.message_reactions enable row level security;
alter table public.pinned_messages enable row level security;
alter table public.reports enable row level security;
alter table public.push_tokens enable row level security;
alter table public.translation_cache enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (is_discoverable or id = (select auth.uid()) or exists (
    select 1 from public.conversation_members cm1
    join public.conversation_members cm2 on cm1.conversation_id = cm2.conversation_id
    where cm1.user_id = (select auth.uid()) and cm2.user_id = profiles.id and cm1.left_at is null and cm2.left_at is null
  ));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

-- blocks
create policy blocks_own on public.blocks for all to authenticated
  using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));

-- contacts
create policy contacts_parties on public.contacts for select to authenticated
  using (requester_id = (select auth.uid()) or addressee_id = (select auth.uid()));
create policy contacts_insert on public.contacts for insert to authenticated
  with check (requester_id = (select auth.uid()));
create policy contacts_update on public.contacts for update to authenticated
  using (addressee_id = (select auth.uid())) with check (addressee_id = (select auth.uid()));

-- conversations
create policy conv_select on public.conversations for select to authenticated
  using (public.is_member(id));
create policy conv_insert on public.conversations for insert to authenticated
  with check (created_by = (select auth.uid()));

-- conversation_members
create policy cm_select on public.conversation_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_member(conversation_id));
create policy cm_insert on public.conversation_members for insert to authenticated
  with check (public.is_member(conversation_id) or user_id = (select auth.uid()));
create policy cm_update_self on public.conversation_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- messages
create policy msg_select on public.messages for select to authenticated
  using (public.is_member(conversation_id)
    and not public.is_blocked(sender_id, (select auth.uid()))
    and (expires_at is null or expires_at > now()));
create policy msg_insert on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_member(conversation_id)
    and not exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = messages.conversation_id
        and cm.user_id <> (select auth.uid())
        and public.is_blocked((select auth.uid()), cm.user_id)
    )
  );
create policy msg_update on public.messages for update to authenticated
  using (sender_id = (select auth.uid()) and deleted_at is null)
  with check (sender_id = (select auth.uid()));
create policy msg_delete on public.messages for delete to authenticated
  using (sender_id = (select auth.uid()));

-- attachments
create policy att_select on public.message_attachments for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and public.is_member(m.conversation_id)));
create policy att_insert on public.message_attachments for insert to authenticated
  with check (exists (select 1 from public.messages m where m.id = message_id and m.sender_id = (select auth.uid())));

-- reactions
create policy react_all on public.message_reactions for all to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and public.is_member(m.conversation_id)))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.messages m where m.id = message_id and public.is_member(m.conversation_id)));

-- pinned
create policy pinned_all on public.pinned_messages for all to authenticated
  using (public.is_member(conversation_id))
  with check (public.is_member(conversation_id));

-- reports
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy reports_select_own on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));

-- push_tokens
create policy pt_own on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- translation_cache: readable by all authenticated, writable by all (cache is global, non-sensitive)
create policy tc_read on public.translation_cache for select to authenticated using (true);
create policy tc_write on public.translation_cache for insert to authenticated with check (true);

-- ---------- trigger: set expires_at from conversation disappearing_seconds ----------
create or replace function public.set_message_expiry()
returns trigger language plpgsql as $$
begin
  if new.expires_at is null then
    select c.disappearing_seconds into new.expires_at
    from public.conversations c where c.id = new.conversation_id;
    if new.expires_at is not null then
      -- convert seconds to interval via created_at
      new.expires_at := new.created_at + (select disappearing_seconds from public.conversations where id = new.conversation_id) * interval '1 second';
    end if;
  end if;
  return new;
end;
$$;
create trigger messages_set_expiry before insert on public.messages
  for each row execute function public.set_message_expiry();

-- ---------- profile auto-create on signup ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, handle, display_name, avatar_seed)
  values (
    new.id,
    'user_' || substr(replace(new.id::text, '-', ''), 1, 8),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'New user'),
    new.id::text
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();