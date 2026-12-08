# SUARA SAINTEK

**Tagline:** *"Satu Suara, Sejuta Perubahan untuk Kampus Kita."*

Platform aspirasi digital anonim untuk mahasiswa **Fakultas Sains dan Teknologi UIN Prof. K.H. Saifuddin Zuhri Purwokerto (UIN SAIZU)** — produk Project UAS Mata Kuliah Pancasila dengan tema *"Pancasila, Demokrasi, dan Partisipasi Warga Negara."*

## Fitur Utama

- **100% Anonim Tanpa Login Mahasiswa:** Tidak meminta nama, NIM, email, nomor HP, akun mahasiswa, maupun menyimpan alamat IP di database.
- **Formulir Aspirasi + Sanitasi Foto EXIF:** Mendukung upload bukti JPG/JPEG/PNG (maks. 5 MB) yang otomatis dibersihkan metadata EXIF/GPS-nya menggunakan `sharp`.
- **Kode Pelacakan Unik Kriptografis:** Setiap aspirasi menghasilkan kode acak sulit ditebak (contoh: `SS-8KX29M7Q`) untuk melacak progres dan timeline tindak lanjut.
- **Daftar Aspirasi Publik & Detail:** Hanya menampilkan aspirasi yang telah diverifikasi & disetujui admin untuk publikasi (tanpa membocorkan kode pelacakan rahasia).
- **Dashboard Admin Moderator:** Autentikasi terpisah, moderasi status (`Menunggu Verifikasi`, `Terverifikasi`, `Sedang Ditindaklanjuti`, `Selesai`, `Ditolak`), tanggapan tindak lanjut, grafik Recharts, manajemen kategori, rekomendasi perbaikan, dan ekspor laporan CSV.
- **Halaman Nilai Pancasila:** Menjelaskan implementasi 5 sila Pancasila dalam platform.

## Menjalankan Secara Lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Secara bawaan, jika variabel Supabase pada `.env.local` belum diisi, aplikasi otomatis berjalan menggunakan **Local SQLite Mode** (`data/suara-saintek.db`) sehingga seluruh fitur (kirim aspirasi, upload foto, lacak kode, daftar publik, login admin, grafik, dan ekspor CSV) langsung berfungsi penuh.

Login admin Local Mode memakai `ADMIN_LOCAL_EMAIL` dan `ADMIN_LOCAL_PASSWORD` dari `.env.local`. Saat pengembangan (`npm run dev`) ada nilai bawaan agar mudah dicoba, tetapi di produksi (`npm run start`) nilai bawaan **tidak berlaku**: `ADMIN_SESSION_SECRET` (min. 32 karakter) serta email dan password admin (min. 12 karakter) wajib diisi sendiri.

## Alur Aspirasi Masuk dan Tampil

1. Mahasiswa mengirim aspirasi. Status awalnya **Menunggu Verifikasi** dan belum dipublikasikan.
2. Admin login, membuka aspirasi, mengubah status ke **Terverifikasi** (atau Sedang Ditindaklanjuti / Selesai), lalu mencentang **Publikasikan di halaman Daftar Aspirasi**.
3. Setelah itu aspirasi muncul di `/aspirasi`. Sebelum dipublikasikan, pengirim hanya bisa memantaunya di `/lacak` dengan kode aspirasi.

## Menghubungkan ke Supabase (Produksi)

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file [`supabase/schema.sql`](supabase/schema.sql). Termasuk bagian 9 (tabel dan fungsi `rate_limits`); tanpa itu, pembatasan spam hanya berlaku di memori satu server dan akan tercatat sebagai peringatan di log.
3. Buat akun admin melalui **Authentication -> Users -> Add user**, lalu salin `User UID`-nya dan daftarkan ke tabel `admin_profiles`:
   ```sql
   insert into public.admin_profiles (id, full_name, role, is_active)
   values ('<USER_UID_DARI_SUPABASE_AUTH>', 'Moderator FST', 'super_admin', true);
   ```
4. Salin `.env.example` menjadi `.env.local` dan isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (khusus server, jangan diawali `NEXT_PUBLIC_`)
   - `ADMIN_SESSION_SECRET` (string acak minimal 32 karakter)
5. Restart server (`npm run dev` atau deploy ke Vercel).

## Pengujian Build Produksi

```bash
npm run lint
npm run build
npm run start
```
