-- Make message pushes audible.
--
-- Android decides a notification's sound from its channel, and a channel's
-- configuration can never be changed after it is created — only its name and
-- description. The `messages` channel was created without a sound, so every
-- push since then has been silent no matter what the payload asked for.
--
-- Rather than fight an immutable channel, this moves the payload onto a fresh
-- one (`messages_v2`) that `src/lib/notifications.ts` creates with the default
-- sound. Everything else about the push is unchanged.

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
    'channelId', 'messages_v2',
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
