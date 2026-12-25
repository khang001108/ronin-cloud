grant usage on schema public to anon, authenticated;
grant select, update on profiles to authenticated;
grant select, insert, update, delete on vaults, shares to authenticated;
grant select, insert, delete on friends, messages to authenticated;
grant update (ok) on friends to authenticated;
grant execute on function get_share(text) to anon, authenticated;
insert into profiles (id, name) select id, coalesce(raw_user_meta_data->>'name', 'user') || '_' || left(id::text, 4) from auth.users u where not exists (select 1 from profiles p where p.id = u.id);
