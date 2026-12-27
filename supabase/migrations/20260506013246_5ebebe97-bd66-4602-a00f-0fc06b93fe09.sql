
insert into storage.buckets (id, name, public)
values ('bukti', 'bukti', true)
on conflict (id) do nothing;

create policy "Public read bukti"
on storage.objects for select
using (bucket_id = 'bukti');

create policy "Admins upload bukti"
on storage.objects for insert
to authenticated
with check (bucket_id = 'bukti' and public.has_role(auth.uid(), 'admin'));

create policy "Admins update bukti"
on storage.objects for update
to authenticated
using (bucket_id = 'bukti' and public.has_role(auth.uid(), 'admin'));

create policy "Admins delete bukti"
on storage.objects for delete
to authenticated
using (bucket_id = 'bukti' and public.has_role(auth.uid(), 'admin'));
