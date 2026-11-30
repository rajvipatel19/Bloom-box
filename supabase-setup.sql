-- Bloom Box: run this once in Supabase → SQL Editor → New query → Run.
-- Makes the table that holds bouquets for short links.
create table if not exists public.bouquets (
  id text primary key,
  code text not null,
  created_at timestamptz not null default now()
);
-- Lock it: only the Bloom Box server (secret key) can read or write. No one else.
alter table public.bouquets enable row level security;
-- Newer Supabase projects don't give the server access to new tables automatically:
grant select, insert on table public.bouquets to service_role;
