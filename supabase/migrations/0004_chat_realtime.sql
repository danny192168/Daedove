-- 0004_chat_realtime.sql
-- Chat reliability: DB-generated message IDs, realtime publication, conversation previews.

-- 1. Let Postgres generate message IDs (Hermes on Android lacks crypto.randomUUID).
alter table public.messages alter column id set default gen_random_uuid();

-- 2. Publish chat tables so supabase-js `postgres_changes` subscriptions receive events.
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.conversations;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.conversation_members;
exception when duplicate_object then null;
end $$;

-- 3. Keep conversation list preview/timestamp up to date on new messages.
create or replace function public.touch_conversation_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
     set last_message_at = now(),
         last_preview = left(coalesce(new.body, ''), 120)
   where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();
