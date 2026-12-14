-- Connection-request notifications.
--
-- Two moments deserve a push, and they are mirror images of each other:
--   someone asks you  → the addressee hears about it
--   you accept one    → the requester hears about it
--
-- Both go through `deliver_push`, a small helper that sends to Expo for phones
-- and to the `web-push` relay for browsers, so a notification reaches whichever
-- device the person is actually carrying. The People screen also listens to the
-- `contacts` table over Realtime, so the request appears there without a pull.

-- Realtime for the requests list: INSERT (a new request) and UPDATE (accepted).
do $$
begin
  alter publication supabase_realtime add table public.contacts;
exception when duplicate_object then null;
end $$;

-- Send one notification to one person on every device they registered.
-- `push_relay` only exists once 0008 is applied, so the web half is optional.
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
  -- Phones: one batched request to Expo, same shape as 0007.
  select jsonb_agg(jsonb_build_object(
    'to', t.token,
    'title', push_title,
    'body', push_body,
    'sound', 'default',
    'channelId', 'messages_v2',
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

  -- Browsers: encrypted and signed by the Edge Function, so the payload goes
  -- through the relay rather than straight to a push service.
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

-- A request arrived.
create or replace function public.push_on_contact_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requester_name text;
begin
  if new.status <> 'pending' then
    return new;
  end if;

  select coalesce(nullif(p.display_name, ''), p.handle, 'Someone')
  into requester_name
  from public.profiles p
  where p.id = new.requester_id;

  perform public.deliver_push(
    new.addressee_id,
    coalesce(requester_name, 'Someone'),
    'Sent you a connection request',
    jsonb_build_object('kind', 'contact', 'route', '/people', 'userId', new.requester_id)
  );

  return new;
end;
$$;

drop trigger if exists contacts_notify_request on public.contacts;
create trigger contacts_notify_request
after insert on public.contacts
for each row execute function public.push_on_contact_request();

-- A request was answered. Only acceptance is worth telling someone about; a
-- decline is a quiet answer and should stay quiet.
create or replace function public.push_on_contact_response()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  addressee_name text;
begin
  if new.status <> 'accepted' or old.status = 'accepted' then
    return new;
  end if;

  select coalesce(nullif(p.display_name, ''), p.handle, 'Someone')
  into addressee_name
  from public.profiles p
  where p.id = new.addressee_id;

  perform public.deliver_push(
    new.requester_id,
    coalesce(addressee_name, 'Someone'),
    'Accepted your connection request',
    jsonb_build_object('kind', 'contact', 'route', '/people', 'userId', new.addressee_id)
  );

  return new;
end;
$$;

drop trigger if exists contacts_notify_response on public.contacts;
create trigger contacts_notify_response
after update of status on public.contacts
for each row execute function public.push_on_contact_response();
