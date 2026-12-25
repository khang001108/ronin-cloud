create policy m_del on messages for delete using (from_id = auth.uid());
create function delete_me() returns void language sql security definer set search_path = public as $$ delete from auth.users where id = auth.uid() $$;
revoke execute on function delete_me() from public, anon;
grant execute on function delete_me() to authenticated;
