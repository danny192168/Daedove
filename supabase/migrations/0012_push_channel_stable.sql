-- Keep the channel name stable so older app builds still get their pushes.
--
-- 0011 moved pushes onto a brand-new channel (`messages_v2`) so the sound could
-- be set at creation time. That solved the silent-notification bug but created
-- a worse one: a phone running a build that has never heard of `messages_v2`
-- has no such channel, and Android drops a notification aimed at a channel that
-- does not exist.
--
-- The channel id is therefore reverted to `messages`, and the app now deletes
-- and rebuilds that channel once (see `ensureAndroidChannel` in
-- `src/lib/notifications.ts`) instead of relying on a new id.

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

  if payload is null then
    return new;
  end if;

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

-- Connection requests share the same channel, so they follow the same rename.
create or replace function public.deliver_push(
  target_user_id uuid,
  push_title text,
  push_body text,
  push_data jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  expo_payload jsonb;
  web_subs jsonb;
  relay record;
begin
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', push_title,
    'body', push_body,
    'sound', 'default',
    'channelId', 'messages',
    'priority', 'high',
    'data', push_data
  ))
  into expo_payload
  from public.push_tokens t
  where t.user_id = target_user_id
    and t.platform in ('ios', 'android');

  if expo_payload is not null then
    begin
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := expo_payload,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Accept', 'application/json'
        ),
        timeout_milliseconds := 5000
      );
    exception when others then
      raise warning 'deliver_push (expo): %', sqlerrm;
    end;
  end if;

  if to_regclass('public.push_relay') is null then
    return;
  end if;

  select jsonb_agg(t.token)
  into web_subs
  from public.push_tokens t
  where t.user_id = target_user_id
    and t.platform = 'web';

  if web_subs is null then
    return;
  end if;

  select * into relay from public.push_relay limit 1;
  if relay.url is null then
    return;
  end if;

  begin
    perform net.http_post(
      url := relay.url,
      body := jsonb_build_object(
        'secret', relay.secret,
        'subscriptions', web_subs,
        'notification', jsonb_build_object(
          'title', push_title,
          'body', push_body,
          'route', push_data ->> 'route'
        )
      ),
      headers := jsonb_build_object('Content-Type', 'application/json'),
      timeout_milliseconds := 5000
    );
  exception when others then
    raise warning 'deliver_push (web): %', sqlerrm;
  end;
end;
$$;
