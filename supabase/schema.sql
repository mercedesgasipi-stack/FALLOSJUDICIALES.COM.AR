create table if not exists public.fallos (
  id uuid primary key,
  folder text not null check (
    folder in (
      'Extradición',
      'Extradición/Jurisprudencia',
      'Medidas',
      'Medidas/Jurisprudencia',
      'Autos de mérito',
      'Autos de mérito/Jurisprudencia'
    )
  ),
  title text not null,
  court text not null,
  date date not null,
  summary text not null default '',
  file_name text not null,
  file_type text not null,
  file_path text not null unique,
  legacy_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fallos enable row level security;
revoke all on public.fallos from anon, authenticated;
grant all on public.fallos to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fallos-judiciales',
  'fallos-judiciales',
  false,
  4194304,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
