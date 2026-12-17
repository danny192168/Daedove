-- 0014_link_previews.sql
-- Cached Open Graph metadata for links sent in chat. Rows are written only by
-- the link-preview Edge Function (service role); clients never talk to linked
-- sites directly. Images are copied into the public link-previews bucket.

create table if not exists public.link_previews (
  url text primary key,
  title text,
  description text,
  site_name text,
  image_url text,
  image_source text,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.link_previews enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('link-previews', 'link-previews', true, 3145728, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read link preview images" on storage.objects;
create policy "Public read link preview images" on storage.objects
  for select using (bucket_id = 'link-previews');
