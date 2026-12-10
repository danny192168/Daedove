-- Push notifications sent straight from the database.
--
-- A trigger on `messages` fans a message out to the Expo push service for
-- every other member's registered device. There is no middleman function to
-- deploy and no service key in the app: `pg_net` queues the HTTP call in the
-- background, so a slow push service never delays the insert that produced it.
--
-- The app is responsible for uploading its Expo token to `push_tokens`
-- (src/lib/notifications.ts); this migration only consumes those rows.

create extension if not exists pg_net with schema extensions;

create or replace function public.push_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv_kind text;
  conv_title text;
  sender_name text;
  preview text;
  title text;
  payload jsonb;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  select c.kind, c.title into conv_kind, conv_title
  from public.conversations c
  where c.id = new.conversation_id;

  select coalesce(nullif(p.display_name, ''), p.handle, 'Someone')
  into sender_name
  from public.profiles p
  where p.id = new.sender_id;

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

  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', title,
    'body', preview,
    'sound', 'default',
    'channelId', 'messages',
    'priority', 'high',
    'data', jsonb_build_object(
      'conversationId', new.conversation_id,
      'messageId', new.id
    )
  ))
  into payload
  from public.push_tokens t
  join public.conversation_members cm on cm.user_id = t.user_id
  where cm.conversation_id = new.conversation_id
    and cm.left_at is null
    and t.user_id <> new.sender_id
    and t.platform in ('ios', 'android');

  -- Nobody else is in the chat (or nobody has a device registered yet).
  if payload is null then
    return new;
  end if;

  -- A push outage must never roll back the message itself.
  begin
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := payload,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Accept', 'application/json'
      ),
      timeout_milliseconds := 5000
    );
  exception when others then
    raise warning 'push_on_message: %', sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists messages_push_notify on public.messages;
create trigger messages_push_notify
after insert on public.messages
for each row execute function public.push_on_message();

-- When the newest message is unsent, the list preview must not keep showing
-- text that no longer exists in the thread.
create or replace function public.touch_conversation_on_unsend()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.deleted_at is null or old.deleted_at is not null then
    return new;
  end if;

  if exists (
    select 1 from public.messages m
    where m.conversation_id = new.conversation_id
      and m.seq > new.seq
      and m.deleted_at is null
  ) then
    return new;
  end if;

  update public.conversations c
     set last_preview = coalesce((
       select left(coalesce(m.body, ''), 120)
       from public.messages m
       where m.conversation_id = new.conversation_id
         and m.deleted_at is null
       order by m.seq desc
       limit 1
     ), '')
   where c.id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists messages_touch_conversation_unsend on public.messages;
create trigger messages_touch_conversation_unsend
after update of deleted_at on public.messages
for each row execute function public.touch_conversation_on_unsend();
