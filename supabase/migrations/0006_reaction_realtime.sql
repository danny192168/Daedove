-- 0006_reaction_realtime.sql
-- Deliver reaction changes to open chat views.

do $$
begin
  alter publication supabase_realtime add table public.message_reactions;
exception when duplicate_object then null;
end $$;
