-- Chirp schema. Run this in the Supabase SQL Editor (SQL Editor -> New query -> Run).
-- Safe to re-run.

-- 1. Posts table
create table if not exists public.posts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  username   text not null,
  content    text not null check (char_length(content) between 1 and 280),
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);

-- 2. Row Level Security
-- The anon key is public, so RLS is what actually protects the data.
alter table public.posts enable row level security;

-- Anyone (even logged-out) can read the timeline.
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select
  using (true);

-- Only a logged-in user can insert, and only as themselves.
drop policy if exists "Users can insert their own posts" on public.posts;
create policy "Users can insert their own posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = user_id);

-- A user can delete only their own posts.
drop policy if exists "Users can delete their own posts" on public.posts;
create policy "Users can delete their own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Realtime (optional, powers live timeline updates).
-- Adds the posts table to the realtime publication if not already present.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'posts'
  ) then
    alter publication supabase_realtime add table public.posts;
  end if;
end $$;
