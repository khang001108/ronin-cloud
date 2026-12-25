create table shares (id text primary key default replace(gen_random_uuid()::text,'-',''), owner uuid not null default auth.uid() references auth.users on delete cascade, name text not null, data text not null, locked boolean not null default false, expires_at timestamptz, max_views int, views int not null default 0);
alter table shares enable row level security;
create policy s_own on shares for all using (owner = auth.uid()) with check (owner = auth.uid());
create function get_share(sid text) returns table (name text, data text, locked boolean) language sql security definer set search_path = public as $$
  update shares s set views = s.views + 1 where s.id = sid and (s.expires_at is null or s.expires_at > now()) and (s.max_views is null or s.views < s.max_views) returning s.name, s.data, s.locked $$;
grant execute on function get_share(text) to anon, authenticated;
