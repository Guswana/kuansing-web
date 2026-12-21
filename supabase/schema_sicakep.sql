-- SIKUANSING / SICakep module schema
-- Target: PostgreSQL / Supabase
-- Only the 7 new tables from sheet "Tabel Kegiatan dan CKP" are created here.
-- Existing tables users and user_pegawai are referenced, not recreated.
-- DATETIME in the spreadsheet is represented as TIMESTAMPTZ in PostgreSQL.

BEGIN;

CREATE TABLE IF NOT EXISTS sicakep_butir_kegiatan (
    sicakep_butir_kegiatan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jenis_fungsional VARCHAR(10) NOT NULL
        CHECK (jenis_fungsional IN ('PR', 'ST', 'U')),
    unsur_umum VARCHAR(10),
    sub_unsur_umum VARCHAR(10),
    butir_kegiatan_umum INTEGER,
    kode_butir_kegiatan VARCHAR(100) NOT NULL UNIQUE,
    angka_kredit REAL
);

CREATE TABLE IF NOT EXISTS subject_matter (
    subject_matter_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_matter_nama VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS sicakep_kegiatan (
    sicakep_kegiatan_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uraian_kegiatan TEXT,
    sicakep_butir_kegiatan_id UUID
        REFERENCES sicakep_butir_kegiatan(sicakep_butir_kegiatan_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    user_id UUID
        REFERENCES user_pegawai(user_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    subject_matter VARCHAR,
    satuan VARCHAR
);

CREATE TABLE IF NOT EXISTS sicakep_butir_ckp (
    sicakep_butir_ckp_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jenis_butir_ckp VARCHAR,
    target REAL,
    realisasi REAL,
    tingkat_kualitas REAL,
    keterangan TEXT,
    sicakep_kegiatan_id UUID
        REFERENCES sicakep_kegiatan(sicakep_kegiatan_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sicakep_dokumen (
    sicakep_dokumen_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    periode TIMESTAMPTZ,
    user_id UUID
        REFERENCES user_pegawai(user_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sicakep_dokumen_butir_ckp (
    sicakep__dokumen_butir_ckp_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sicakep_butir_ckp_id UUID
        REFERENCES sicakep_butir_ckp(sicakep_butir_ckp_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    sicakep_dokumen_id UUID
        REFERENCES sicakep_dokumen(sicakep_dokumen_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS user_subject_matter (
    user_subject_matter_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL
        REFERENCES user_pegawai(user_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    subject_matter_id UUID
        REFERENCES subject_matter(subject_matter_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT uq_user_subject_matter_user UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_sicakep_kegiatan_butir
    ON sicakep_kegiatan(sicakep_butir_kegiatan_id);
CREATE INDEX IF NOT EXISTS idx_sicakep_kegiatan_user
    ON sicakep_kegiatan(user_id);
CREATE INDEX IF NOT EXISTS idx_sicakep_butir_ckp_kegiatan
    ON sicakep_butir_ckp(sicakep_kegiatan_id);
CREATE INDEX IF NOT EXISTS idx_sicakep_dokumen_user
    ON sicakep_dokumen(user_id);
CREATE INDEX IF NOT EXISTS idx_sicakep_dokumen_butir_ckp_butir
    ON sicakep_dokumen_butir_ckp(sicakep_butir_ckp_id);
CREATE INDEX IF NOT EXISTS idx_sicakep_dokumen_butir_ckp_dokumen
    ON sicakep_dokumen_butir_ckp(sicakep_dokumen_id);
CREATE INDEX IF NOT EXISTS idx_user_subject_matter_subject
    ON user_subject_matter(subject_matter_id);

COMMIT;
