-- Roles enum + table
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

create policy "Users see own roles"
  on public.user_roles for select
  to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Admins manage roles"
  on public.user_roles for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Updated-at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Indikator
create table public.indikator (
  indikator_id integer primary key,
  nama text not null,
  bobot numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.indikator enable row level security;

create policy "Public read indikator" on public.indikator
  for select using (true);
create policy "Admins write indikator" on public.indikator
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create trigger trg_indikator_updated
  before update on public.indikator
  for each row execute function public.set_updated_at();

-- Inovasi
create table public.inovasi (
  inovasi_id integer primary key,
  nama text not null,
  opd text not null default '',
  tahun integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.inovasi enable row level security;

create policy "Public read inovasi" on public.inovasi
  for select using (true);
create policy "Admins write inovasi" on public.inovasi
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create trigger trg_inovasi_updated
  before update on public.inovasi
  for each row execute function public.set_updated_at();

-- Nilai inovasi
create table public.nilai_inovasi (
  inovasi_id integer not null references public.inovasi(inovasi_id) on delete cascade,
  indikator_id integer not null references public.indikator(indikator_id) on delete cascade,
  nilai numeric not null default 0,
  bukti text not null default '',
  catatan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (inovasi_id, indikator_id)
);
alter table public.nilai_inovasi enable row level security;

create policy "Public read nilai" on public.nilai_inovasi
  for select using (true);
create policy "Admins write nilai" on public.nilai_inovasi
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create trigger trg_nilai_updated
  before update on public.nilai_inovasi
  for each row execute function public.set_updated_at();