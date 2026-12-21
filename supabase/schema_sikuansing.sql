-- ============================================================
-- SIKUANSING DATABASE SCHEMA
-- Sumber struktur: Rancangan Database(7).xlsx
-- Sheet: Tabel User dan Application
-- Database: PostgreSQL / Supabase
--
-- Catatan:
-- 1. Mempertahankan 11 tabel dan nama kolom dari sheet sumber.
-- 2. application_status TIDAK ditambahkan karena tidak tercantum
--    pada sheet sumber.
-- 3. user_sessions.application_id wajib diisi sesuai rancangan.
-- 4. Aturan bisnis tambahan ditandai pada bagian CONSTRAINT.
-- ============================================================

BEGIN;

-- ============================================================
-- 1. USERS
-- ============================================================

CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_name VARCHAR(100) NOT NULL UNIQUE,
    user_role VARCHAR(30) NOT NULL
        CHECK (user_role IN ('admin_hub', 'admin_application', 'pegawai')),
    user_status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (user_status IN ('active', 'non_active')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hanya boleh ada satu akun Admin Hub.
CREATE UNIQUE INDEX uq_users_single_admin_hub
    ON users (user_role)
    WHERE user_role = 'admin_hub';


-- ============================================================
-- 2. USER_ADMIN
-- ============================================================

CREATE TABLE user_admin (
    user_id UUID PRIMARY KEY,
    user_admin_password TEXT NOT NULL,
    CONSTRAINT fk_user_admin_users
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE
);


-- ============================================================
-- 3. MASTER DATA PEGAWAI
-- ============================================================

CREATE TABLE user_pegawai_pangkat (
    user_pegawai_pangkat_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_pegawai_pangkat_nama VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE user_pegawai_jabatan (
    user_pegawai_jabatan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_pegawai_jabatan_nama VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE user_pegawai_golongan (
    user_pegawai_golongan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_pegawai_golongan_nama VARCHAR(50) NOT NULL UNIQUE
);


-- ============================================================
-- 4. USER_PEGAWAI
-- Nama kolom user_pegawai_pangkat dipertahankan sesuai Excel.
-- ============================================================

CREATE TABLE user_pegawai (
    user_id UUID PRIMARY KEY,
    user_pegawai_nip VARCHAR(30) NOT NULL,
    user_pegawai_password TEXT NOT NULL,
    user_pegawai_nama_lengkap VARCHAR(150) NOT NULL,
    user_pegawai_pangkat UUID,
    user_pegawai_jabatan_id UUID,
    user_pegawai_golongan_id UUID,

    CONSTRAINT fk_user_pegawai_users
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_pegawai_pangkat
        FOREIGN KEY (user_pegawai_pangkat)
        REFERENCES user_pegawai_pangkat (user_pegawai_pangkat_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_pegawai_jabatan
        FOREIGN KEY (user_pegawai_jabatan_id)
        REFERENCES user_pegawai_jabatan (user_pegawai_jabatan_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_user_pegawai_golongan
        FOREIGN KEY (user_pegawai_golongan_id)
        REFERENCES user_pegawai_golongan (user_pegawai_golongan_id)
        ON DELETE RESTRICT
);

CREATE UNIQUE INDEX uq_user_pegawai_nip
    ON user_pegawai (user_pegawai_nip);


-- ============================================================
-- 5. USER_PEGAWAI_AUTHENTICATOR
-- Relasi ke user_pegawai, sesuai keterangan pada Excel.
-- Relasi memungkinkan lebih dari satu record authenticator
-- untuk satu pegawai, sesuai kardinalitas ERD.
-- ============================================================

CREATE TABLE user_pegawai_authenticator (
    user_pegawai_authenticator_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    authenticator_secret TEXT NOT NULL,
    authenticator_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (authenticator_status IN ('pending', 'active', 'disabled')),
    authenticator_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_authenticator_user_pegawai
        FOREIGN KEY (user_id)
        REFERENCES user_pegawai (user_id)
        ON DELETE CASCADE
);


-- ============================================================
-- 6. APPLICATIONS
-- application_status tidak ditambahkan karena tidak ada di Excel.
-- ============================================================

CREATE TABLE applications (
    application_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_name VARCHAR(150) NOT NULL UNIQUE,
    application_url VARCHAR(255) NOT NULL,
    application_description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- 7. USER_SESSIONS
-- application_id NOT NULL sesuai sheet sumber.
-- ============================================================

CREATE TABLE user_sessions (
    user_session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    user_session_status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (user_session_status IN ('active', 'non_active')),
    application_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_user_sessions_users
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_sessions_applications
        FOREIGN KEY (application_id)
        REFERENCES applications (application_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_user_sessions_expiry
        CHECK (expires_at > created_at)
);

-- Aturan proses bisnis pada sheet: satu sesi aktif per user secara global.
CREATE UNIQUE INDEX uq_user_sessions_one_active_per_user
    ON user_sessions (user_id)
    WHERE user_session_status = 'active';


-- ============================================================
-- 8. SESSION_LOGS
-- ============================================================

CREATE TABLE session_logs (
    user_session_log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_session_id UUID NOT NULL,
    time_log TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activity VARCHAR(50) NOT NULL
        CHECK (activity IN ('login', 'logout', 'revoked', 'expired')),

    CONSTRAINT fk_session_logs_user_sessions
        FOREIGN KEY (user_session_id)
        REFERENCES user_sessions (user_session_id)
        ON DELETE CASCADE
);


-- ============================================================
-- 9. APPLICATIONS_PERMISSIONS
-- UNIQUE (user_id, application_id) sesuai Excel.
-- updated_by mengacu ke users.
-- ============================================================

CREATE TABLE applications_permissions (
    application_permission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL,
    user_id UUID NOT NULL,
    application_permission_admin VARCHAR(20) NOT NULL DEFAULT 'non_active'
        CHECK (application_permission_admin IN ('active', 'non_active')),
    application_permission_access VARCHAR(20) NOT NULL DEFAULT 'non_active'
        CHECK (application_permission_access IN ('active', 'non_active')),
    updated_by UUID,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_applications_permissions_user_application
        UNIQUE (user_id, application_id),

    CONSTRAINT fk_app_permissions_applications
        FOREIGN KEY (application_id)
        REFERENCES applications (application_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_app_permissions_users
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_app_permissions_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users (user_id)
        ON DELETE SET NULL
);


-- ============================================================
-- 10. CONSTRAINT ADMIN APLIKASI
-- C-01:
-- - Maksimal satu aplikasi per admin_application.
-- - admin permission harus active.
-- - access permission harus non_active.
-- ============================================================

CREATE OR REPLACE FUNCTION validate_admin_application_permission()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_role VARCHAR(30);
    v_application_count INTEGER;
BEGIN
    SELECT user_role
      INTO v_role
      FROM users
     WHERE user_id = NEW.user_id;

    IF v_role = 'admin_application' THEN

        -- Mengunci proses per user agar dua transaksi bersamaan
        -- tidak dapat menugaskan dua aplikasi kepada admin yang sama.
        PERFORM pg_advisory_xact_lock(
            hashtextextended(NEW.user_id::TEXT, 0)
        );

        IF NEW.application_permission_admin <> 'active'
           OR NEW.application_permission_access <> 'non_active' THEN
            RAISE EXCEPTION
                'Admin Aplikasi wajib memiliki admin permission active dan access permission non_active.';
        END IF;

        SELECT COUNT(*)
          INTO v_application_count
          FROM applications_permissions
         WHERE user_id = NEW.user_id
           AND application_permission_id
               <> COALESCE(NEW.application_permission_id, '00000000-0000-0000-0000-000000000000'::UUID);

        IF v_application_count >= 1 THEN
            RAISE EXCEPTION
                'Admin Aplikasi hanya boleh ditugaskan pada satu aplikasi.';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_admin_application_permission
BEFORE INSERT OR UPDATE
ON applications_permissions
FOR EACH ROW
EXECUTE FUNCTION validate_admin_application_permission();


-- ============================================================
-- 11. CONSTRAINT KHUSUS SIKUANSING
-- C-03:
-- - Hanya admin.hub (role admin_hub) yang boleh memiliki
--   permission ke aplikasi bernama sikuansing.
-- - Kedua permission wajib active.
-- - Permission SIKUANSING milik Admin Hub tidak boleh dihapus.
-- ============================================================

CREATE OR REPLACE FUNCTION validate_sikuansing_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_application_name VARCHAR(150);
    v_user_name VARCHAR(100);
    v_user_role VARCHAR(30);
    v_admin_exists BOOLEAN;
BEGIN
    SELECT application_name
      INTO v_application_name
      FROM applications
     WHERE application_id = NEW.application_id;

    IF LOWER(TRIM(v_application_name)) = 'sikuansing' THEN

        SELECT user_name, user_role
          INTO v_user_name, v_user_role
          FROM users
         WHERE user_id = NEW.user_id;

        IF v_user_name IS DISTINCT FROM 'admin.hub'
           OR v_user_role IS DISTINCT FROM 'admin_hub' THEN
            RAISE EXCEPTION
                'Aplikasi SIKUANSING hanya boleh dimiliki oleh admin.hub dengan role admin_hub.';
        END IF;

        SELECT EXISTS (
            SELECT 1
              FROM user_admin
             WHERE user_id = NEW.user_id
        ) INTO v_admin_exists;

        IF NOT v_admin_exists THEN
            RAISE EXCEPTION
                'Akun admin.hub harus memiliki record pada user_admin.';
        END IF;

        IF NEW.application_permission_admin <> 'active'
           OR NEW.application_permission_access <> 'active' THEN
            RAISE EXCEPTION
                'Permission Admin dan Access untuk SIKUANSING wajib active.';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_sikuansing_owner
BEFORE INSERT OR UPDATE
ON applications_permissions
FOR EACH ROW
EXECUTE FUNCTION validate_sikuansing_owner();


-- C-03B: Lindungi identitas akun admin.hub selama menjadi pemilik SIKUANSING.
CREATE OR REPLACE FUNCTION protect_sikuansing_owner_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM applications_permissions p
          JOIN applications a
            ON a.application_id = p.application_id
         WHERE p.user_id = OLD.user_id
           AND LOWER(TRIM(a.application_name)) = 'sikuansing'
    ) THEN

        IF NEW.user_name IS DISTINCT FROM 'admin.hub'
           OR NEW.user_role IS DISTINCT FROM 'admin_hub' THEN
            RAISE EXCEPTION
                'Identitas pemilik SIKUANSING harus tetap admin.hub dengan role admin_hub.';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_sikuansing_owner_identity
BEFORE UPDATE OF user_name, user_role
ON users
FOR EACH ROW
EXECUTE FUNCTION protect_sikuansing_owner_identity();


-- C-03C: Nama aplikasi sikuansing tidak boleh diubah selama
-- permission Admin Hub masih terhubung.
CREATE OR REPLACE FUNCTION protect_sikuansing_application_name()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF LOWER(TRIM(OLD.application_name)) = 'sikuansing'
       AND LOWER(TRIM(NEW.application_name)) <> 'sikuansing'
       AND EXISTS (
            SELECT 1
              FROM applications_permissions
             WHERE application_id = OLD.application_id
       ) THEN
        RAISE EXCEPTION
            'Nama aplikasi SIKUANSING tidak boleh diubah selama masih memiliki permission.';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_sikuansing_application_name
BEFORE UPDATE OF application_name
ON applications
FOR EACH ROW
EXECUTE FUNCTION protect_sikuansing_application_name();


-- ============================================================
-- 12. VALIDASI KESESUAIAN ROLE DENGAN TABEL TURUNAN
-- users adalah tabel induk; user_admin dan user_pegawai
-- adalah tabel detail akun.
-- ============================================================

CREATE OR REPLACE FUNCTION validate_user_subtype()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_role VARCHAR(30);
BEGIN
    SELECT user_role
      INTO v_role
      FROM users
     WHERE user_id = NEW.user_id;

    IF TG_TABLE_NAME = 'user_admin' AND v_role NOT IN ('admin_hub', 'admin_application') THEN
        RAISE EXCEPTION
            'Record user_admin hanya boleh dimiliki admin_hub atau admin_application.';
    END IF;

    IF TG_TABLE_NAME = 'user_pegawai' AND v_role <> 'pegawai' THEN
        RAISE EXCEPTION
            'Record user_pegawai hanya boleh dimiliki pengguna dengan role pegawai.';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_user_admin_subtype
BEFORE INSERT OR UPDATE
ON user_admin
FOR EACH ROW
EXECUTE FUNCTION validate_user_subtype();

CREATE TRIGGER trg_validate_user_pegawai_subtype
BEFORE INSERT OR UPDATE
ON user_pegawai
FOR EACH ROW
EXECUTE FUNCTION validate_user_subtype();


-- ============================================================
-- 13. INDEX UNTUK FOREIGN KEY DAN AKSES DATA
-- ============================================================

CREATE INDEX idx_user_pegawai_pangkat
    ON user_pegawai (user_pegawai_pangkat);

CREATE INDEX idx_user_pegawai_jabatan
    ON user_pegawai (user_pegawai_jabatan_id);

CREATE INDEX idx_user_pegawai_golongan
    ON user_pegawai (user_pegawai_golongan_id);

CREATE INDEX idx_authenticator_user
    ON user_pegawai_authenticator (user_id);

CREATE INDEX idx_user_sessions_application
    ON user_sessions (application_id);

CREATE INDEX idx_user_sessions_user_status
    ON user_sessions (user_id, user_session_status);

CREATE INDEX idx_session_logs_session
    ON session_logs (user_session_id);

CREATE INDEX idx_app_permissions_application
    ON applications_permissions (application_id);

CREATE INDEX idx_app_permissions_user
    ON applications_permissions (user_id);

CREATE INDEX idx_app_permissions_updated_by
    ON applications_permissions (updated_by);


COMMIT;

-- ============================================================
-- SELESAI
--
-- CATATAN IMPLEMENTASI:
-- - Seed harus membuat users admin.hub, user_admin, applications
--   (sikuansing), lalu applications_permissions untuk Admin Hub.
-- - user_sessions Admin Hub harus menggunakan application_id
--   milik aplikasi sikuansing, bukan NULL.
-- - Password tetap disimpan sebagai hash oleh aplikasi.
-- - Kolom application_status belum ada pada sheet sumber.
-- ============================================================
