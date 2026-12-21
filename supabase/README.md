PAKET MIGRASI SUPABASE

URUTAN:
1. Jalankan schema_supabase.sql pada Supabase SQL Editor.
2. Jalankan seed_supabase.sql.
3. Jalankan grant_service_role.sql.
4. Jalankan migrate_sijalur_to_sikuansing.sql untuk menyatukan database SIJALUR ke tabel SIKUANSING (user_pegawai & user_pegawai_authenticator) serta menghapus tabel lama (pegawai & pegawai_mfa).

DATA:
- Jabatan: 17
- Golongan: 13
- Pangkat: 10
- User pegawai: 35
- User admin: 2
- Users dari sheet + tambahan hasil pencocokan: 38
- Applications: 1
- Application permissions: 36
- User admin: 0 (sheet sumber kosong)

CATATAN PENTING:
- Nama username untuk pegawai Masrida tidak ditemukan pada sheet Data. Untuk menjaga FK user_id, seed menambahkan username 'masrida' dengan role pegawai berdasarkan nama. Periksa dan koreksi jika username sebenarnya berbeda.
- Sheet user_admin kosong. Akun admin.hub dan admin.sijalur ada pada users, tetapi belum ada password hash di user_admin. Tambahkan hash password admin sebelum login.
- Password awal pegawai diubah menjadi bcrypt hash saat SQL dijalankan menggunakan pgcrypto. Setelah login pertama, ganti password awal.
- updated_by pada semua baris permission kosong di sumber, sehingga diisi NULL.
- Authenticator, sessions, session_logs tidak di-seed karena tidak diminta dan tidak memiliki data seed.
- RLS belum diaktifkan dan policy belum dibuat. Jangan gunakan database dari browser tanpa RLS yang sesuai. Simpan kredensial service role hanya di server.
- Schema mencakup 11 tabel sesuai rincian kolom pada sheet, meskipun salah satu catatan dalam sheet menyebut 10 tabel.
- Constraint khusus Admin Aplikasi dibuat melalui trigger.
