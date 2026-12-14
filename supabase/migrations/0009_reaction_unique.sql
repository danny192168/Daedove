-- One reaction per person per message.
--
-- The original key was (message_id, user_id, emoji), which allowed the same
-- person to stack ❤️ + 😂 + 🎉 on one message. A reaction is a single answer,
-- not a collection: the client now switches between emojis instead of adding
-- another one. This migration makes the database agree, so two devices cannot
-- produce a state the UI is unable to render.
--
-- Existing duplicates are collapsed first: the newest reaction per person is the
-- one they meant, and the older ones are dropped.

delete from public.message_reactions r
using public.message_reactions keep
where r.message_id = keep.message_id
  and r.user_id = keep.user_id
  and (r.created_at, r.emoji) < (keep.created_at, keep.emoji);

alter table public.message_reactions
  add constraint message_reactions_one_per_user
  unique (message_id, user_id);
