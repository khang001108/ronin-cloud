create table activity (id bigint generated always as identity primary key, user_id uuid not null default auth.uid() references auth.users on delete cascade, at timestamptz not null default now(), device text not null, action text not null, detail text not null);
alter table activity enable row level security;
create policy a_own on activity for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on activity to authenticated;
alter publication supabase_realtime add table activity;
