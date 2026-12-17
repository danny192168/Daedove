-- 0013_media_albums.sql
-- Batched media (2–4 photos/videos) is one message of kind "album" whose
-- metadata.items array carries the individual Cloudinary objects. Keeping one
-- row means replies, reactions, unsend and read receipts stay anchored to the
-- whole group instead of leaking across loose bubbles.

alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages
  add constraint messages_kind_check
  check (kind in ('text','image','video','file','gif','voice','system','poll','album'));

create or replace function public.touch_conversation_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
     set last_message_at = now(),
         last_preview = case
           when new.kind = 'image' then 'Photo'
           when new.kind = 'video' then 'Video'
           when new.kind = 'gif' then 'GIF'
           when new.kind = 'album' then 'Album'
           else left(coalesce(new.body, ''), 120)
         end
   where id = new.conversation_id;
  return new;
end;
$$;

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
      when 'album' then '[Album]'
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
      when 'album' then '[Album]'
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
