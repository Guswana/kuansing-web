-- Schema PostgreSQL untuk Supabase
-- Berdasarkan sheet 'Tabel User dan Application' pada Rancangan Database.xlsx.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.users (
 user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_name VARCHAR(100) NOT NULL UNIQUE,
 user_role VARCHAR(30) NOT NULL CHECK (user_role IN ('admin_hub','admin_application','pegawai')),
 user_status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (user_status IN ('active','non_active')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.user_admin (
 user_id UUID PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
 user_admin_password TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS public.user_pegawai_pangkat (
 user_pegawai_pangkat_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_pegawai_pangkat_nama VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS public.user_pegawai_jabatan (
 user_pegawai_jabatan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_pegawai_jabatan_nama VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS public.user_pegawai_golongan (
 user_pegawai_golongan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_pegawai_golongan_nama VARCHAR(50) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS public.user_pegawai (
 user_id UUID PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
 user_pegawai_nip VARCHAR(30) NOT NULL UNIQUE,
 user_pegawai_password TEXT NOT NULL,
 user_pegawai_nama_lengkap VARCHAR(150) NOT NULL,
 user_pegawai_pangkat UUID REFERENCES public.user_pegawai_pangkat(user_pegawai_pangkat_id),
 user_pegawai_jabatan_id UUID REFERENCES public.user_pegawai_jabatan(user_pegawai_jabatan_id),
 user_pegawai_golongan_id UUID REFERENCES public.user_pegawai_golongan(user_pegawai_golongan_id)
);
CREATE TABLE IF NOT EXISTS public.user_pegawai_authenticator (
 user_pegawai_authenticator_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES public.user_pegawai(user_id) ON DELETE CASCADE,
 authenticator_secret TEXT,
 authenticator_status VARCHAR(20) NOT NULL DEFAULT 'pending'
  CHECK (authenticator_status IN ('pending','active','disabled')),
 authenticator_verified_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.applications (
 application_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 application_name VARCHAR(150) NOT NULL UNIQUE,
 application_url VARCHAR(255) NOT NULL,
 application_description TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS public.user_sessions (
 user_session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
 user_session_status VARCHAR(20) NOT NULL CHECK (user_session_status IN ('active','non_active')),
 application_id UUID NOT NULL REFERENCES public.applications(application_id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 expires_at TIMESTAMPTZ,
 last_activity_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS public.session_logs (
 user_session_log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 user_session_id UUID NOT NULL REFERENCES public.user_sessions(user_session_id) ON DELETE CASCADE,
 time_log TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 activity VARCHAR(50) NOT NULL CHECK (activity IN ('login','logout','revoked','expired'))
);
CREATE TABLE IF NOT EXISTS public.applications_permissions (
 application_permission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 application_id UUID NOT NULL REFERENCES public.applications(application_id) ON DELETE CASCADE,
 user_id UUID NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
 application_permission_admin VARCHAR(20) NOT NULL CHECK (application_permission_admin IN ('active','non_active')),
 application_permission_access VARCHAR(20) NOT NULL CHECK (application_permission_access IN ('active','non_active')),
 updated_by UUID REFERENCES public.users(user_id) ON DELETE SET NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 CONSTRAINT uq_app_permissions_user_application UNIQUE(user_id,application_id)
);
CREATE INDEX IF NOT EXISTS idx_user_pegawai_jabatan ON public.user_pegawai(user_pegawai_jabatan_id);
CREATE INDEX IF NOT EXISTS idx_user_pegawai_golongan ON public.user_pegawai(user_pegawai_golongan_id);
CREATE INDEX IF NOT EXISTS idx_user_pegawai_pangkat ON public.user_pegawai(user_pegawai_pangkat);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_status ON public.user_sessions(user_id,user_session_status);
CREATE INDEX IF NOT EXISTS idx_app_permissions_user ON public.applications_permissions(user_id);

-- Trigger validasi aturan khusus Admin Aplikasi.
CREATE OR REPLACE FUNCTION public.validate_application_permission()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE v_role VARCHAR(30);
BEGIN
 SELECT user_role INTO v_role FROM public.users WHERE user_id=NEW.user_id FOR UPDATE;
 IF v_role='admin_application' THEN
  IF NEW.application_permission_admin <> 'active' OR NEW.application_permission_access <> 'non_active' THEN
   RAISE EXCEPTION 'Admin Aplikasi wajib admin=active dan access=non_active';
  END IF;
  IF EXISTS (SELECT 1 FROM public.applications_permissions p
    WHERE p.user_id=NEW.user_id
      AND p.application_permission_id <> COALESCE(NEW.application_permission_id,'00000000-0000-0000-0000-000000000000'::uuid)) THEN
   RAISE EXCEPTION 'Admin Aplikasi hanya boleh ditugaskan pada satu aplikasi';
  END IF;
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_validate_application_permission ON public.applications_permissions;
CREATE TRIGGER trg_validate_application_permission BEFORE INSERT OR UPDATE
 ON public.applications_permissions FOR EACH ROW EXECUTE FUNCTION public.validate_application_permission();

CREATE OR REPLACE FUNCTION public.validate_admin_application_role()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.user_role='admin_application' THEN
  IF EXISTS (SELECT 1 FROM public.applications_permissions p WHERE p.user_id=NEW.user_id
   AND (p.application_permission_admin <> 'active' OR p.application_permission_access <> 'non_active')) THEN
   RAISE EXCEPTION 'Permission Admin Aplikasi tidak memenuhi aturan';
  END IF;
  IF (SELECT COUNT(*) FROM public.applications_permissions p WHERE p.user_id=NEW.user_id)>1 THEN
   RAISE EXCEPTION 'Admin Aplikasi hanya boleh memiliki satu aplikasi';
  END IF;
 END IF;
 RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_validate_admin_application_role ON public.users;
CREATE TRIGGER trg_validate_admin_application_role BEFORE UPDATE OF user_role
 ON public.users FOR EACH ROW EXECUTE FUNCTION public.validate_admin_application_role();

-- RLS belum diaktifkan; buat policies server-side sebelum aplikasi memakai database.
