-- Tidy access rules without changing who can do what.

-- has_role stays usable inside policies, which refer to it by identity, but it
-- can no longer be called through the Data API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
alter function public.has_role(uuid, public.app_role) set schema private;
revoke execute on function private.has_role(uuid, public.app_role) from public, anon;
grant execute on function private.has_role(uuid, public.app_role) to authenticated;

-- Public read policies already cover select, so admin policies only cover writes.
-- "select" around the check makes the database evaluate it once per statement.

drop policy "Admins write indikator" on public.indikator;
create policy "Admins insert indikator" on public.indikator
  for insert to authenticated
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins update indikator" on public.indikator
  for update to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')))
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins delete indikator" on public.indikator
  for delete to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')));

drop policy "Admins write inovasi" on public.inovasi;
create policy "Admins insert inovasi" on public.inovasi
  for insert to authenticated
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins update inovasi" on public.inovasi
  for update to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')))
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins delete inovasi" on public.inovasi
  for delete to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')));

drop policy "Admins write nilai" on public.nilai_inovasi;
create policy "Admins insert nilai" on public.nilai_inovasi
  for insert to authenticated
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins update nilai" on public.nilai_inovasi
  for update to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')))
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins delete nilai" on public.nilai_inovasi
  for delete to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')));

drop policy "Admins manage roles" on public.user_roles;
create policy "Admins insert roles" on public.user_roles
  for insert to authenticated
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins update roles" on public.user_roles
  for update to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')))
  with check ((select private.has_role((select auth.uid()), 'admin')));
create policy "Admins delete roles" on public.user_roles
  for delete to authenticated
  using ((select private.has_role((select auth.uid()), 'admin')));

alter policy "Users see own roles" on public.user_roles
  using (user_id = (select auth.uid()) or (select private.has_role((select auth.uid()), 'admin')));
