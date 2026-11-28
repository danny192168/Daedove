-- Helper to create a direct conversation (bypasses RLS via security definer)
create or replace function public.create_direct_conversation(other_user_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  conv_id uuid;
  existing_id uuid;
begin
  if me is null then raise exception 'not authenticated'; end if;
  if other_user_id is null or other_user_id = me then raise exception 'invalid other user'; end if;

  -- check for existing direct conversation
  select c.id into existing_id
  from public.conversations c
  where c.kind = 'direct'
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = me and m.left_at is null)
    and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = other_user_id and m.left_at is null)
  limit 1;

  if existing_id is not null then
    return existing_id;
  end if;

  insert into public.conversations (kind, created_by) values ('direct', me) returning id into conv_id;
  insert into public.conversation_members (conversation_id, user_id, role) values (conv_id, me, 'owner');
  insert into public.conversation_members (conversation_id, user_id, role) values (conv_id, other_user_id, 'member');
  return conv_id;
end;
$$;

grant execute on function public.create_direct_conversation(uuid) to authenticated;
