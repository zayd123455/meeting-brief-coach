-- Meeting Brief Coach: the two tables, and the rules that keep each person's
-- rows private. Paste this whole file into the Supabase SQL editor and run it.

-- Advice the person gave the coach: an article, a video, a post, or pasted text.
create table sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  url text,
  type text check (type in ('article', 'youtube', 'instagram', 'text')),
  title text not null,
  text text not null,
  created_at timestamptz default now()
);

-- One finished brief, with the transcript it was made from.
create table briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  title text,
  origin text check (origin in ('upload', 'paste', 'granola')),
  transcript text not null,
  brief jsonb not null,
  created_at timestamptz default now()
);

-- Row Level Security: switched on for both tables.
alter table sources enable row level security;
alter table briefs enable row level security;

-- A person can read, add and delete only rows where user_id is their own id.
create policy "own sources: select" on sources
  for select to authenticated using (user_id = auth.uid());
create policy "own sources: insert" on sources
  for insert to authenticated with check (user_id = auth.uid());
create policy "own sources: delete" on sources
  for delete to authenticated using (user_id = auth.uid());

create policy "own briefs: select" on briefs
  for select to authenticated using (user_id = auth.uid());
create policy "own briefs: insert" on briefs
  for insert to authenticated with check (user_id = auth.uid());
create policy "own briefs: delete" on briefs
  for delete to authenticated using (user_id = auth.uid());

-- Permission to use the tables at all. New Supabase projects do not give this
-- automatically to tables made with SQL. Only signed-in people ("authenticated")
-- get it; a visitor who is not signed in ("anon") gets nothing. The policies
-- above still limit each person to their own rows.
grant select, insert, delete on sources to authenticated;
grant select, insert, delete on briefs to authenticated;

-- Added 2 December: prep notes
-- This block can be pasted into the Supabase SQL editor on its own. It adds
-- one table, for the notes written on the Prep tab, with the same privacy
-- rules as the two tables above.

create table preps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  about text not null,
  notes jsonb not null,
  created_at timestamptz default now()
);

alter table preps enable row level security;

create policy "own preps: select" on preps
  for select to authenticated using (user_id = auth.uid());
create policy "own preps: insert" on preps
  for insert to authenticated with check (user_id = auth.uid());
create policy "own preps: delete" on preps
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on preps to authenticated;
