-- ============================================================================
-- MIGRASI & INTEGRASI DATABASE SIJALUR KE SIKUANSING
-- BPS Kabupaten Kuantan Singingi
-- Database: PostgreSQL / Supabase
--
-- PRASYARAT:
-- 1. schema_supabase.sql sudah dijalankan.
-- 2. seed_supabase.sql sudah dijalankan.
-- 3. grant_service_role.sql sudah dijalankan.
--
-- YANG DILAKUKAN SKRIP INI (DALAM 1 TRANSAKSI AMAN & IDEMPOTEN):
-- 1. Melengkapi baris user_pegawai untuk akun pegawai yang sudah ada di users
--    namun belum memiliki detail (mis. nursal.mahdi), serta membersihkan baris
--    header nyasar pada user_pegawai_golongan.
-- 2. Memastikan aplikasi 'sijalur' terdaftar di applications dengan URL '/sijalur'.
-- 3. Memastikan tabel transaksi SIJALUR (permintaan_lembur, laporan_lembur,
--    sptpl_arsip) tersedia lengkap dengan kolom tambahan yang diperlukan.
-- 4. Memigrasikan seluruh pegawai_id pada permintaan_lembur & laporan_lembur
--    dari tabel lama public.pegawai(id) ke public.user_pegawai(user_id)
--    berdasarkan kecocokan NIP (dengan validasi 0 data hilang).
-- 5. Memigrasikan seluruh secret Google Authenticator dari public.pegawai_mfa
--    ke public.user_pegawai_authenticator agar pegawai tidak perlu scan ulang QR.
-- 6. Memasang Foreign Key baru ke public.user_pegawai(user_id) + indeks performa.
-- 7. Menghapus fungsi RPC lama SIJALUR dan tabel lama (pegawai_mfa & pegawai).
-- 8. Mengamankan RLS + Storage Bucket 'dokumentasi-lembur' + GRANT service_role.
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PERBAIKAN MINOR MASTER DATA SIKUANSING (IDEMPOTEN)
-- ----------------------------------------------------------------------------

-- Hapus baris header nyasar pada user_pegawai_golongan jika tidak dipakai FK.
DELETE FROM public.user_pegawai_golongan g
WHERE g.user_pegawai_golongan_nama = 'user_pegawai_golongan_nama'
  AND NOT EXISTS (
    SELECT 1
    FROM public.user_pegawai up
    WHERE up.user_pegawai_golongan_id = g.user_pegawai_golongan_id
  );

-- Lengkapi detail user_pegawai untuk akun 'nursal.mahdi' jika ada di users
-- tetapi belum ada barisnya di user_pegawai.
DO $$
DECLARE
  v_user_id UUID;
  v_pangkat_id UUID;
  v_jabatan_id UUID;
  v_golongan_id UUID;
BEGIN
  SELECT u.user_id
    INTO v_user_id
    FROM public.users u
   WHERE u.user_name = 'nursal.mahdi'
     AND u.user_role = 'pegawai'
     AND NOT EXISTS (
       SELECT 1 FROM public.user_pegawai up WHERE up.user_id = u.user_id
     );

  IF v_user_id IS NOT NULL THEN
    SELECT user_pegawai_pangkat_id INTO v_pangkat_id
      FROM public.user_pegawai_pangkat
     WHERE lower(user_pegawai_pangkat_nama) = 'penata'
     LIMIT 1;

    SELECT user_pegawai_jabatan_id INTO v_jabatan_id
      FROM public.user_pegawai_jabatan
     WHERE lower(user_pegawai_jabatan_nama) = 'pengolah data'
     LIMIT 1;

    SELECT user_pegawai_golongan_id INTO v_golongan_id
      FROM public.user_pegawai_golongan
     WHERE lower(user_pegawai_golongan_nama) = 'iii.c'
     LIMIT 1;

    INSERT INTO public.user_pegawai (
      user_id,
      user_pegawai_nip,
      user_pegawai_password,
      user_pegawai_nama_lengkap,
      user_pegawai_pangkat,
      user_pegawai_jabatan_id,
      user_pegawai_golongan_id
    ) VALUES (
      v_user_id,
      '19680528 200312 1 003',
      crypt('kuansing1401', gen_salt('bf', 12)),
      'Nursal Mahdi, S.Sos',
      v_pangkat_id,
      v_jabatan_id,
      v_golongan_id
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. PASTIKAN APLIKASI SIJALUR TERDAFTAR DI TABEL APPLICATIONS
-- ----------------------------------------------------------------------------
INSERT INTO public.applications (
  application_id,
  application_name,
  application_url,
  application_description,
  created_at,
  updated_at
) VALUES (
  '5b6993d1-7fb7-4080-b021-45a66307e843',
  'sijalur',
  '/sijalur',
  'Aplikasi Dokumentasi Lembur',
  NOW(),
  NOW()
)
ON CONFLICT (application_name) DO UPDATE SET
  application_url = '/sijalur',
  updated_at = NOW();

-- Pastikan seluruh pegawai aktif yang belum punya baris izin untuk SIJALUR
-- mendapat izin akses default (tanpa mengubah izin yang sudah diatur Admin Hub).
INSERT INTO public.applications_permissions (
  application_permission_id,
  application_id,
  user_id,
  application_permission_admin,
  application_permission_access,
  updated_by,
  updated_at
)
SELECT
  gen_random_uuid(),
  a.application_id,
  up.user_id,
  'non_active',
  'active',
  NULL,
  NOW()
FROM public.user_pegawai up
JOIN public.users u ON u.user_id = up.user_id AND u.user_status = 'active'
JOIN public.applications a ON lower(trim(a.application_name)) = 'sijalur'
ON CONFLICT (user_id, application_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. PASTIKAN 3 TABEL TRANSAKSI SIJALUR TERSEDIA (AMAN UNTUK FRESH / EXISTING)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.permintaan_lembur (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dari_jabatan TEXT NOT NULL,
  nama_pengaju TEXT NOT NULL DEFAULT 'Fitri Mulyani, SST, M.E',
  nip_pengaju TEXT NOT NULL DEFAULT '19910410 201410 2 001',
  pegawai_id UUID,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  tanggal_list JSONB,
  kegiatan TEXT NOT NULL,
  alasan TEXT NOT NULL,
  tanggal_form DATE NOT NULL DEFAULT CURRENT_DATE,
  kode_akun TEXT NOT NULL DEFAULT 'WA.2886.EBA.994.001.A.512211',
  status TEXT NOT NULL DEFAULT 'menunggu',
  catatan_admin TEXT,
  nomor_spkl TEXT,
  tanggal_spkl DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.permintaan_lembur
  ADD COLUMN IF NOT EXISTS tanggal_list JSONB,
  ADD COLUMN IF NOT EXISTS kode_akun TEXT NOT NULL DEFAULT 'WA.2886.EBA.994.001.A.512211',
  ADD COLUMN IF NOT EXISTS catatan_admin TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS public.laporan_lembur (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permintaan_id UUID REFERENCES public.permintaan_lembur(id) ON DELETE SET NULL,
  pegawai_id UUID,
  tanggal_lembur DATE NOT NULL DEFAULT CURRENT_DATE,
  jam_datang TIMESTAMPTZ NOT NULL,
  jam_pulang TIMESTAMPTZ,
  potongan_istirahat_jam NUMERIC(4,2) NOT NULL DEFAULT 0,
  total_jam_efektif NUMERIC(4,2) NOT NULL DEFAULT 0,
  kode_akun TEXT NOT NULL DEFAULT 'WA.2886.EBA.994.001.A.512211',
  uraian_kegiatan TEXT NOT NULL DEFAULT '',
  output_dicapai TEXT NOT NULL DEFAULT '',
  foto_dokumentasi TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.laporan_lembur
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS public.sptpl_arsip (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_surat TEXT NOT NULL,
  tanggal_surat DATE NOT NULL,
  tanggal_lembur DATE NOT NULL,
  kategori TEXT NOT NULL,
  daftar_pegawai JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_pegawai INTEGER NOT NULL DEFAULT 0,
  total_jam NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.sptpl_arsip
  ADD COLUMN IF NOT EXISTS daftar_pegawai JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS total_pegawai INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_jam NUMERIC(6,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_by TEXT;

-- ----------------------------------------------------------------------------
-- 4. MIGRASI DATA DARI TABEL LAMA (pegawai & pegawai_mfa) KE SIKUANSING
--    (Hanya dijalankan jika tabel lama public.pegawai masih ada.)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_has_old_pegawai BOOLEAN;
  v_has_old_mfa BOOLEAN;
  v_unmapped_permintaan INTEGER := 0;
  v_unmapped_laporan INTEGER := 0;
  v_unmapped_mfa INTEGER := 0;
  v_fk RECORD;
BEGIN
  SELECT to_regclass('public.pegawai') IS NOT NULL INTO v_has_old_pegawai;
  SELECT to_regclass('public.pegawai_mfa') IS NOT NULL INTO v_has_old_mfa;

  IF v_has_old_pegawai THEN
    -- 4A. Lepas semua FK pada permintaan_lembur & laporan_lembur yang menunjuk ke public.pegawai.
    FOR v_fk IN
      SELECT c.conname, c.conrelid::regclass AS tbl
      FROM pg_constraint c
      WHERE c.contype = 'f'
        AND c.confrelid = 'public.pegawai'::regclass
        AND c.conrelid IN ('public.permintaan_lembur'::regclass, 'public.laporan_lembur'::regclass)
    LOOP
      EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS %I', v_fk.tbl, v_fk.conname);
    END LOOP;

    -- 4B. Validasi 100% pemetaan sebelum mengubah UUID agar tidak ada data yatim.
    SELECT COUNT(*) INTO v_unmapped_permintaan
    FROM public.permintaan_lembur pl
    JOIN public.pegawai p ON p.id = pl.pegawai_id
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.user_pegawai up
      WHERE regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
          = regexp_replace(p.nip, '\D', '', 'g')
    );

    SELECT COUNT(*) INTO v_unmapped_laporan
    FROM public.laporan_lembur ll
    JOIN public.pegawai p ON p.id = ll.pegawai_id
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.user_pegawai up
      WHERE regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
          = regexp_replace(p.nip, '\D', '', 'g')
    );

    IF v_has_old_mfa THEN
      SELECT COUNT(*) INTO v_unmapped_mfa
      FROM public.pegawai_mfa m
      JOIN public.pegawai p ON p.id = m.pegawai_id
      WHERE NOT EXISTS (
        SELECT 1
        FROM public.user_pegawai up
        WHERE regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
            = regexp_replace(p.nip, '\D', '', 'g')
      );
    END IF;

    IF v_unmapped_permintaan > 0 OR v_unmapped_laporan > 0 OR v_unmapped_mfa > 0 THEN
      RAISE EXCEPTION
        'Migrasi dibatalkan karena ada data tanpa pasangan NIP di user_pegawai (permintaan=%, laporan=%, mfa=%).',
        v_unmapped_permintaan, v_unmapped_laporan, v_unmapped_mfa;
    END IF;

    -- 4C. Update permintaan_lembur.pegawai_id -> user_pegawai.user_id
    UPDATE public.permintaan_lembur pl
       SET pegawai_id = up.user_id
      FROM public.pegawai p
      JOIN public.user_pegawai up
        ON regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
         = regexp_replace(p.nip, '\D', '', 'g')
     WHERE pl.pegawai_id = p.id;

    -- 4D. Update laporan_lembur.pegawai_id -> user_pegawai.user_id
    UPDATE public.laporan_lembur ll
       SET pegawai_id = up.user_id
      FROM public.pegawai p
      JOIN public.user_pegawai up
        ON regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
         = regexp_replace(p.nip, '\D', '', 'g')
     WHERE ll.pegawai_id = p.id;

    -- 4E. Migrasikan secret TOTP pegawai_mfa -> user_pegawai_authenticator
    IF v_has_old_mfa THEN
      INSERT INTO public.user_pegawai_authenticator (
        user_id,
        authenticator_secret,
        authenticator_status,
        authenticator_verified_at,
        created_at,
        updated_at
      )
      SELECT
        up.user_id,
        m.secret_base32,
        CASE WHEN m.enabled THEN 'active' ELSE 'pending' END,
        COALESCE(m.last_verified_at, m.enrolled_at),
        COALESCE(m.created_at, NOW()),
        COALESCE(m.updated_at, NOW())
      FROM public.pegawai_mfa m
      JOIN public.pegawai p ON p.id = m.pegawai_id
      JOIN public.user_pegawai up
        ON regexp_replace(up.user_pegawai_nip, '\D', '', 'g')
         = regexp_replace(p.nip, '\D', '', 'g')
      WHERE NOT EXISTS (
        SELECT 1
        FROM public.user_pegawai_authenticator existing
        WHERE existing.user_id = up.user_id
          AND existing.authenticator_status IN ('active', 'pending')
      );
    END IF;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. PASANG FOREIGN KEY BARU KE public.user_pegawai(user_id) & INDEKS
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_permintaan_lembur_user_pegawai'
      AND conrelid = 'public.permintaan_lembur'::regclass
  ) THEN
    ALTER TABLE public.permintaan_lembur
      ADD CONSTRAINT fk_permintaan_lembur_user_pegawai
      FOREIGN KEY (pegawai_id)
      REFERENCES public.user_pegawai (user_id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_laporan_lembur_user_pegawai'
      AND conrelid = 'public.laporan_lembur'::regclass
  ) THEN
    ALTER TABLE public.laporan_lembur
      ADD CONSTRAINT fk_laporan_lembur_user_pegawai
      FOREIGN KEY (pegawai_id)
      REFERENCES public.user_pegawai (user_id)
      ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_permintaan_lembur_pegawai
  ON public.permintaan_lembur (pegawai_id);

CREATE INDEX IF NOT EXISTS idx_permintaan_lembur_status
  ON public.permintaan_lembur (status);

CREATE INDEX IF NOT EXISTS idx_permintaan_lembur_tanggal
  ON public.permintaan_lembur (tanggal_mulai DESC);

CREATE INDEX IF NOT EXISTS idx_laporan_lembur_pegawai
  ON public.laporan_lembur (pegawai_id);

CREATE INDEX IF NOT EXISTS idx_laporan_lembur_permintaan
  ON public.laporan_lembur (permintaan_id);

CREATE INDEX IF NOT EXISTS idx_laporan_lembur_tanggal
  ON public.laporan_lembur (tanggal_lembur DESC);

CREATE INDEX IF NOT EXISTS idx_sptpl_arsip_tanggal
  ON public.sptpl_arsip (tanggal_lembur DESC, kategori);

-- Trigger updated_at otomatis untuk permintaan_lembur & laporan_lembur
CREATE OR REPLACE FUNCTION public.handle_sijalur_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_updated_at_permintaan ON public.permintaan_lembur;
CREATE TRIGGER set_updated_at_permintaan
  BEFORE UPDATE ON public.permintaan_lembur
  FOR EACH ROW EXECUTE FUNCTION public.handle_sijalur_updated_at();

DROP TRIGGER IF EXISTS set_updated_at_laporan ON public.laporan_lembur;
CREATE TRIGGER set_updated_at_laporan
  BEFORE UPDATE ON public.laporan_lembur
  FOR EACH ROW EXECUTE FUNCTION public.handle_sijalur_updated_at();

-- ----------------------------------------------------------------------------
-- 6. HAPUS FUNGSI RPC LAMA & TABEL LAMA SIJALUR (pegawai_mfa & pegawai)
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.begin_pegawai_totp(UUID, TEXT);
DROP FUNCTION IF EXISTS public.verify_pegawai_totp(UUID, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.list_pegawai_mfa_status();
DROP FUNCTION IF EXISTS public.reset_pegawai_totp(UUID);
DROP FUNCTION IF EXISTS public.superadmin_list_admins();
DROP FUNCTION IF EXISTS public.superadmin_reset_admin_mfa(UUID);
DROP FUNCTION IF EXISTS public.superadmin_reset_all_pegawai_totp();
DROP FUNCTION IF EXISTS public._sijalur_encode_base32(BYTEA);
DROP FUNCTION IF EXISTS public._sijalur_totp_code(BYTEA, BIGINT);

DROP TABLE IF EXISTS public.pegawai_mfa;
DROP TABLE IF EXISTS public.pegawai;

-- ----------------------------------------------------------------------------
-- 7. KEAMANAN RLS, HAK AKSES SERVICE_ROLE & STORAGE BUCKET
--    Seluruh operasi data SIJALUR kini melewati API Server Next.js (service_role)
--    dengan validasi sesi SIKUANSING, sehingga akses langsung browser dicabut.
-- ----------------------------------------------------------------------------
ALTER TABLE public.permintaan_lembur ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laporan_lembur ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sptpl_arsip ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "permintaan_read_all" ON public.permintaan_lembur;
DROP POLICY IF EXISTS "permintaan_insert_public" ON public.permintaan_lembur;
DROP POLICY IF EXISTS "permintaan_admin_update" ON public.permintaan_lembur;
DROP POLICY IF EXISTS "permintaan_admin_delete" ON public.permintaan_lembur;

DROP POLICY IF EXISTS "laporan_read_all" ON public.laporan_lembur;
DROP POLICY IF EXISTS "laporan_insert_public" ON public.laporan_lembur;
DROP POLICY IF EXISTS "laporan_update_public" ON public.laporan_lembur;
DROP POLICY IF EXISTS "laporan_admin_delete" ON public.laporan_lembur;

DROP POLICY IF EXISTS "sptpl_read_all" ON public.sptpl_arsip;
DROP POLICY IF EXISTS "sptpl_admin_write" ON public.sptpl_arsip;

REVOKE ALL ON TABLE public.permintaan_lembur FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.laporan_lembur FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.sptpl_arsip FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Storage Bucket dokumentasi-lembur:
-- Publik hanya boleh MEMBACA gambar untuk ditampilkan di laporan & cetak PDF;
-- Unggah & hapus gambar dijalankan melalui server Next.js (service_role).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dokumentasi-lembur',
  'dokumentasi-lembur',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dokumentasi_public_read" ON storage.objects;
CREATE POLICY "dokumentasi_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'dokumentasi-lembur');

DROP POLICY IF EXISTS "dokumentasi_public_upload" ON storage.objects;
DROP POLICY IF EXISTS "dokumentasi_public_update" ON storage.objects;
DROP POLICY IF EXISTS "dokumentasi_admin_delete" ON storage.objects;

COMMIT;

-- ----------------------------------------------------------------------------
-- 8. VERIFIKASI OTOMATIS HASIL MIGRASI (TAMPIL DI OUTPUT SQL EDITOR)
-- ----------------------------------------------------------------------------
SELECT
  (SELECT COUNT(*) FROM public.user_pegawai) AS total_user_pegawai,
  (SELECT COUNT(*) FROM public.user_pegawai_authenticator WHERE authenticator_status = 'active') AS total_2fa_aktif,
  (SELECT COUNT(*) FROM public.permintaan_lembur) AS total_permintaan_lembur,
  (SELECT COUNT(*) FROM public.laporan_lembur) AS total_laporan_lembur,
  (SELECT COUNT(*) FROM public.sptpl_arsip) AS total_sptpl_arsip,
  (to_regclass('public.pegawai') IS NULL) AS tabel_pegawai_lama_dihapus,
  (to_regclass('public.pegawai_mfa') IS NULL) AS tabel_pegawai_mfa_lama_dihapus;
