-- Web Push delivery.
--
-- The phone path (`0007_push_notifications.sql`) posts straight to Expo. A
-- browser subscription cannot be used that way: the payload has to be encrypted
-- with the VAPID private key and signed per endpoint, which only the `web-push`
-- Edge Function can do. So this migration adds one trigger that hands the
-- conversation's web subscriptions to that function and returns immediately —
-- the send happens on the function's clock, never inside the insert.
--
-- After deploying the function, register it once (values are not in git):
--
--   insert into public.push_relay (url, secret)
--   values (
--     'https://<project-ref>.supabase.co/functions/v1/web-push',
--     '<the same random string you set as WEB_PUSH_SECRET>'
--   );
--
-- With no row the trigger does nothing, so this migration is safe to apply
-- before the function exists.

create table if not exists public.push_relay (
  id boolean primary key default true check (id),
  url text not null,
  secret text not null,
  created_at timestamptz not null default now()
);

-- Readable only by security definer functions and the service role: the shared
-- secret is what proves a call came from this database.
alter table public.push_relay enable row level security;

create or replace function public.web_push_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  relay record;
  conv_kind text;
  conv_title text;
  sender_name text;
  preview text;
  title text;
  subscriptions jsonb;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  select * into relay from public.push_relay limit 1;
  if relay.url is null then
    return new;
  end if;

  select c.kind, c.title into conv_kind, conv_title
  from public.conversations c
  where c.id = new.conversation_id;

  select coalesce(nullif(p.display_name, ''), p.handle, 'Someone')
  into sender_name
  from public.profiles p
  where p.id = new.sender_id;

  -- Mirrors the Expo payload in 0007 on purpose: both notifications describe
  -- the same message with the same words.
  preview := coalesce(
    nullif(btrim(coalesce(new.body, '')), ''),
    case new.kind
      when 'image' then '[Photo]'
      when 'video' then '[Video]'
      when 'gif' then '[GIF]'
      else '[Message]'
    end
  );
  if length(preview) > 180 then
    preview := left(preview, 179) || '…';
  end if;

  title := case
    when conv_kind = 'group' then coalesce(conv_title, 'Group') || ' — ' || coalesce(sender_name, 'Someone')
    else coalesce(sender_name, 'New message')
  end;

  select jsonb_agg(t.token)
  into subscriptions
  from public.push_tokens t
  join public.conversation_members cm on cm.user_id = t.user_id
  where cm.conversation_id = new.conversation_id
    and cm.left_at is null
    and t.user_id <> new.sender_id
    and t.platform = 'web';

  if subscriptions is null then
    return new;
  end if;

  begin
    perform net.http_post(
      url := relay.url,
      body := jsonb_build_object(
        'secret', relay.secret,
        'subscriptions', subscriptions,
        'notification', jsonb_build_object(
          'title', title,
          'body', preview,
          'conversationId', new.conversation_id,
          'messageId', new.id
        )
      ),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 5000
    );
  exception when others then
    -- A push outage must never roll back the message itself.
    raise warning 'web_push_on_message: %', sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists messages_web_push_notify on public.messages;
create trigger messages_web_push_notify
after insert on public.messages
for each row execute function public.web_push_on_message();
