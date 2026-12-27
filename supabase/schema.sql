-- Run this once in Supabase: SQL Editor > New query.
-- Then add people:  insert into public.allowed_emails (email) values ('you@gmail.com');

create table if not exists public.allowed_emails (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);

create table if not exists public.channels (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  channel_id text not null check (char_length(channel_id) <= 64),
  name text not null check (char_length(name) <= 200),
  picture_url text check (char_length(picture_url) <= 1000),
  created_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);

alter table public.allowed_emails enable row level security;
alter table public.channels enable row level security;

-- A signed-in Google user can see only their own approval row. Nobody can edit the list from the app.
drop policy if exists "read own approval" on public.allowed_emails;
create policy "read own approval" on public.allowed_emails for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') and auth.jwt() -> 'app_metadata' ->> 'provider' = 'google');

drop policy if exists "own channels while approved" on public.channels;
create policy "own channels while approved" on public.channels for all to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.allowed_emails))
  with check (user_id = auth.uid() and exists (select 1 from public.allowed_emails));
