alter table profiles drop constraint if exists profiles_name_check;
create or replace function new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare n text := coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1));
begin
  if exists (select 1 from profiles where name = n) then n := n || '_' || left(new.id::text, 4); end if;
  insert into profiles (id, name) values (new.id, n); return new;
end $$;
