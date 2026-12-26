-- Jalankan script ini di Supabase -> SQL Editor -> New Query

-- 1. Tabel data ID Card karyawan
create table if not exists public.idcards (
  id text primary key,
  nama text not null,
  jabatan text not null,
  departemen text not null,
  nik text not null,
  foto text default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel pengaturan template ID Card
create table if not exists public.settings (
  id integer primary key default 1,
  company_name text not null default 'PT SARANA SUKSES SEJAHTERA',
  pjo_title text not null default 'PENANGGUNG JAWAB OPERASIONAL',
  pjo_name text not null default 'DEDHI HARYONO',
  safety_text_line1 text not null default 'UTAMAKAN KESELAMATAN',
  safety_text_line2 text not null default 'DAN KESEHATAN KERJA',
  office_line1 text not null default 'Office : Ruko Galeri Niaga mediterania 1 Jl. Pantai Indah Kapuk',
  office_line2 text not null default 'Utara II Blok I-8D Jakarta 14460',
  office_line3 text not null default 'Jakarta',
  signature_image text default '',
  stamp_image text default '',
  admin_username text,
  admin_password_hash text,
  updated_at timestamptz not null default now()
);

-- 3. Berikan hak akses penuh ke service_role & matikan RLS (karena akses hanya lewat server backend)
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on table public.idcards to postgres, service_role;
grant all privileges on table public.settings to postgres, service_role;
alter table public.idcards disable row level security;
alter table public.settings disable row level security;

-- 4. Seed data awal (contoh ID Card & template default)
insert into public.settings (id)
values (1)
on conflict (id) do nothing;

insert into public.idcards (id, nama, jabatan, departemen, nik, foto, status)
values (
  'sample-001',
  'NUR AZIZAH FAUZIYAH',
  'ADMIN HCGA',
  'HCGA',
  '1261040145',
  '',
  'approved'
)
on conflict (id) do nothing;

-- 4. Bucket Storage publik untuk foto karyawan & tanda tangan
insert into storage.buckets (id, name, public)
values ('idcard-photos', 'idcard-photos', true)
on conflict (id) do update set public = true;

-- Policy agar gambar di bucket bisa dibaca publik
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Public Read idcard-photos'
  ) then
    create policy "Public Read idcard-photos"
      on storage.objects for select
      using (bucket_id = 'idcard-photos');
  end if;
end $$;
