create table if not exists public.life_saves (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null check (revision > 0),
 payload jsonb not null
);
alter table public.life_saves enable row level security;
revoke all on public.life_saves from public, anon, authenticated;
grant select,insert,update on public.life_saves to authenticated;
drop policy if exists own_save on public.life_saves;
create policy own_save on public.life_saves for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
