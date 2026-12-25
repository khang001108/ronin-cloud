create table profiles (id uuid primary key references auth.users on delete cascade, name text unique not null check (length(name) between 3 and 40), avatar text check (avatar like 'data:image/%' and length(avatar) < 60000));
create table vaults (user_id uuid primary key references auth.users on delete cascade, data text not null);
create table friends (from_id uuid references profiles on delete cascade, to_id uuid references profiles on delete cascade, ok boolean not null default false, primary key (from_id, to_id), check (from_id <> to_id));
create table messages (id bigint generated always as identity primary key, from_id uuid not null references profiles on delete cascade, to_id uuid not null references profiles on delete cascade, body text check (length(body) < 4000), file jsonb, created_at timestamptz default now());

alter table profiles enable row level security;
alter table vaults enable row level security;
alter table friends enable row level security;
alter table messages enable row level security;

create policy p_read on profiles for select to authenticated using (true);
create policy p_edit on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy v_own on vaults for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy f_read on friends for select using (auth.uid() in (from_id, to_id));
create policy f_add on friends for insert with check (from_id = auth.uid() and not ok);
create policy f_accept on friends for update using (to_id = auth.uid()) with check (to_id = auth.uid());
create policy f_del on friends for delete using (auth.uid() in (from_id, to_id));
revoke update on friends from anon, authenticated;
grant update (ok) on friends to authenticated;
create policy m_read on messages for select using (auth.uid() in (from_id, to_id));
create policy m_send on messages for insert with check (from_id = auth.uid() and exists (select 1 from friends f where f.ok and ((f.from_id = auth.uid() and f.to_id = messages.to_id) or (f.to_id = auth.uid() and f.from_id = messages.to_id))));

create function new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id, name) values (new.id, left(split_part(new.email, '@', 1), 30) || '_' || left(new.id::text, 6)); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

alter publication supabase_realtime add table messages, friends;
