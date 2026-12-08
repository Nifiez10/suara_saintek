-- ============================================================================
-- SKEMA DATABASE SUARA SAINTEK (PostgreSQL / Supabase)
-- Platform Aspirasi Anonim Mahasiswa Fakultas Sains dan Teknologi UIN SAIZU
--
-- PRINSIP PRIVASI BY DESIGN:
-- Tabel `aspirations` TIDAK memiliki kolom student_name, nim, email,
-- phone_number, sender_identity, maupun sender_ip.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. TABEL KATEGORI FASILITAS
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  items text[] not null default '{}',
  icon text not null default 'building-2',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. TABEL ASPIRASI ANONIM (TANPA KOLOM IDENTITAS PENGIRIM)
create table if not exists public.aspirations (
  id uuid primary key default gen_random_uuid(),
  aspiration_code text not null unique check (aspiration_code ~ '^SS-[A-Z2-9]{8}$'),
  study_program text null,
  generation text null,
  category text not null,
  location text not null,
  aspiration_type text not null check (
    aspiration_type in (
      'Kritik',
      'Saran',
      'Laporan Kerusakan',
      'Permintaan Perbaikan',
      'Apresiasi'
    )
  ),
  title text not null,
  description text not null,
  image_url text null,
  is_image_approved boolean not null default false,
  status text not null default 'Menunggu Verifikasi' check (
    status in (
      'Menunggu Verifikasi',
      'Terverifikasi',
      'Sedang Ditindaklanjuti',
      'Selesai',
      'Ditolak'
    )
  ),
  admin_response text null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_aspirations_code on public.aspirations (aspiration_code);
create index if not exists idx_aspirations_status on public.aspirations (status);
create index if not exists idx_aspirations_category on public.aspirations (category);
create index if not exists idx_aspirations_published_created
  on public.aspirations (is_published, created_at desc);

-- 3. TABEL RIWAYAT PERUBAHAN STATUS (TIMELINE TINDAK LANJUT)
create table if not exists public.aspiration_status_history (
  id uuid primary key default gen_random_uuid(),
  aspiration_id uuid not null references public.aspirations(id) on delete cascade,
  status text not null check (
    status in (
      'Menunggu Verifikasi',
      'Terverifikasi',
      'Sedang Ditindaklanjuti',
      'Selesai',
      'Ditolak'
    )
  ),
  note text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_history_aspiration_created
  on public.aspiration_status_history (aspiration_id, created_at asc);

-- 4. TABEL PROFIL ADMIN (TERHUBUNG KE SUPABASE AUTH)
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. TRIGGER UPDATED_AT OTOMATIS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_aspirations_updated_at on public.aspirations;
create trigger trg_aspirations_updated_at
  before update on public.aspirations
  for each row execute function public.set_updated_at();

-- 6. VIEW PUBLIK AMAN (TANPA KODE PELACAKAN RAHASIA!)
-- Hanya menampilkan aspirasi yang sudah disetujui untuk publikasi dan tidak berstatus
-- 'Menunggu Verifikasi' atau 'Ditolak'. Kolom aspiration_code TIDAK disertakan.
create or replace view public.public_aspirations as
select
  id,
  study_program,
  generation,
  category,
  location,
  aspiration_type,
  title,
  description,
  case when is_image_approved then image_url else null end as image_url,
  status,
  admin_response,
  created_at,
  updated_at
from public.aspirations
where is_published = true
  and status in ('Terverifikasi', 'Sedang Ditindaklanjuti', 'Selesai');

-- 7. FUNGSI BANTU CEK ADMIN AKTIF
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = auth.uid()
      and is_active = true
  );
$$;

-- 8. ROW LEVEL SECURITY (RLS)
alter table public.categories enable row level security;
alter table public.aspirations enable row level security;
alter table public.aspiration_status_history enable row level security;
alter table public.admin_profiles enable row level security;

-- Policies: categories
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or public.is_active_admin());

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Policies: aspirations
-- Pengunjung anonim TIDAK diizinkan membaca tabel aspirations secara langsung melalui PostgREST
-- agar aspiration_code dan aspirasi yang belum dipublikasikan terlindungi penuh.
-- Pengiriman & pelacakan dijalankan melalui Next.js Route Handlers (server-side).
drop policy if exists "aspirations_admin_select" on public.aspirations;
create policy "aspirations_admin_select"
  on public.aspirations for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "aspirations_admin_update" on public.aspirations;
create policy "aspirations_admin_update"
  on public.aspirations for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "aspirations_admin_delete" on public.aspirations;
create policy "aspirations_admin_delete"
  on public.aspirations for delete
  to authenticated
  using (public.is_active_admin());

-- Policies: aspiration_status_history
drop policy if exists "history_public_published_read" on public.aspiration_status_history;
create policy "history_public_published_read"
  on public.aspiration_status_history for select
  to anon, authenticated
  using (
    public.is_active_admin()
    or exists (
      select 1 from public.aspirations a
      where a.id = aspiration_id
        and a.is_published = true
        and a.status in ('Terverifikasi', 'Sedang Ditindaklanjuti', 'Selesai')
    )
  );

drop policy if exists "history_admin_insert" on public.aspiration_status_history;
create policy "history_admin_insert"
  on public.aspiration_status_history for insert
  to authenticated
  with check (public.is_active_admin());

-- Policies: admin_profiles
drop policy if exists "admin_profiles_self_read" on public.admin_profiles;
create policy "admin_profiles_self_read"
  on public.admin_profiles for select
  to authenticated
  using (id = auth.uid() or public.is_active_admin());

-- 9. SEED KATEGORI FASILITAS BAWAAN (KONFIGURASI SISTEM, BUKAN DATA DUMMY ASPIRASI)
insert into public.categories (slug, name, description, items, icon, sort_order)
values
  (
    'ruang-kelas',
    'Ruang Kelas',
    'Kenyamanan dan kelengkapan fasilitas ruang perkuliahan.',
    array['AC', 'Kursi', 'Meja', 'Papan tulis', 'Proyektor'],
    'presentation',
    1
  ),
  (
    'laboratorium',
    'Laboratorium',
    'Kesiapan alat praktikum, perangkat keras, dan infrastruktur lab.',
    array['Peralatan praktikum', 'Komputer', 'Jaringan', 'Perlengkapan laboratorium'],
    'flask-conical',
    2
  ),
  (
    'toilet-sanitasi',
    'Toilet dan Sanitasi',
    'Kebersihan, ketersediaan air bersih, dan sanitasi lingkungan gedung.',
    array['Kebersihan toilet', 'Air', 'Wastafel', 'Fasilitas sanitasi'],
    'droplets',
    3
  ),
  (
    'wifi-jaringan',
    'WiFi dan Jaringan Internet',
    'Kualitas koneksi internet, stabilitas jaringan, dan jangkauan hotspot.',
    array['Koneksi internet lambat', 'Jaringan tidak stabil', 'Akses WiFi'],
    'wifi',
    4
  ),
  (
    'kebersihan-lingkungan',
    'Kebersihan dan Lingkungan',
    'Kebersihan area kampus, pengelolaan sampah, dan kenyamanan ruang terbuka.',
    array['Kebersihan lingkungan', 'Tempat sampah', 'Kenyamanan kampus'],
    'leaf',
    5
  ),
  (
    'fasilitas-umum',
    'Fasilitas Umum',
    'Sarana pendukung aktivitas mahasiswa sehari-hari di area fakultas.',
    array['Tempat parkir', 'Tempat ibadah', 'Ruang diskusi', 'Fasilitas umum lainnya'],
    'building-2',
    6
  ),
  (
    'lainnya',
    'Lainnya',
    'Aspirasi fasilitas lain yang belum tercakup dalam kategori di atas.',
    array['Fasilitas lainnya', 'Aksesibilitas', 'Keamanan kampus'],
    'layers',
    7
  )
on conflict (slug) do nothing;

-- 10. SUPABASE STORAGE BUCKET UNTUK FOTO BUKTI (PRIVAT / TERKONTROL)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'aspiration-evidence',
  'aspiration-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Catatan: Upload & pengambilan gambar dilakukan melalui server (Route Handler)
-- setelah proses sanitasi EXIF dan pengecekan persetujuan publikasi / autentikasi admin.

-- 9. RATE LIMIT (anti-spam yang tetap berlaku di server serverless)
-- Kunci berupa hash (HMAC) yang kedaluwarsa dalam hitungan menit, bukan alamat IP.
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;
-- Sengaja tanpa policy: hanya service role (server) yang dapat mengakses tabel ini.

create or replace function public.hit_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, remaining integer, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
  v_reset timestamptz;
begin
  delete from public.rate_limits where reset_at < v_now - interval '1 hour';

  insert into public.rate_limits as r (key, count, reset_at)
  values (p_key, 1, v_now + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count = case when r.reset_at <= v_now then 1 else r.count + 1 end,
        reset_at = case
          when r.reset_at <= v_now then v_now + make_interval(secs => p_window_seconds)
          else r.reset_at
        end
  returning r.count, r.reset_at into v_count, v_reset;

  allowed := v_count <= p_limit;
  remaining := greatest(p_limit - v_count, 0);
  retry_after := greatest(1, ceil(extract(epoch from (v_reset - v_now)))::integer);
  return next;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
