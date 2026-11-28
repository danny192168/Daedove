-- 0005_media_previews.sql
-- Show media placeholders in conversation previews when a message has no body.

create or replace function public.touch_conversation_on_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
     set last_message_at = now(),
         last_preview = case
           when new.kind = 'image' then 'Photo'
           when new.kind = 'video' then 'Video'
           when new.kind = 'gif' then 'GIF'
           else left(coalesce(new.body, ''), 120)
         end
   where id = new.conversation_id;
  return new;
end;
$$;
