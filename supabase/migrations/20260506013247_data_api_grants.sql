-- Explicit permissions for projects without automatic Data API grants.
-- The row policies in the supplied migrations still restrict writes to admins.
grant usage on schema public to anon, authenticated;
grant select on public.indikator, public.inovasi, public.nilai_inovasi to anon;
grant select, insert, update, delete on public.indikator, public.inovasi,
  public.nilai_inovasi, public.user_roles to authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
