-- Seed Supabase PostgreSQL; jalankan schema_supabase.sql lebih dahulu.

BEGIN;

INSERT INTO user_pegawai_jabatan (user_pegawai_jabatan_id, user_pegawai_jabatan_nama) VALUES
    ('b15facab-3322-4642-a7cd-73b1df8d7465', 'APK APBN Ahli Muda'),
    ('10a2fefe-6b05-4b8a-8c4f-2dd209b184a5', 'Kepala BPS'),
    ('edbbbcc0-26e0-4b43-be4b-6dd798f7d42a', 'Kepala Subbagian Umum'),
    ('2f8f70dc-720d-4c9c-8c80-07a0e400c86d', 'Operator Layanan Operasional'),
    ('f174cb77-4104-42ac-846f-f98552c5f929', 'Penata Layanan Operasional'),
    ('c496c0a1-8277-4589-a619-4c24ae8aeac1', 'Pengelola Umum Operasional'),
    ('5ba4c8ca-d702-4799-8b30-2bb9f103dadf', 'Pengolah Data'),
    ('6ea079ce-5046-4cf3-8138-1a4dfc253db4', 'Pranata Komputer Ahli Pertama'),
    ('befefbad-47b7-4d22-bc1d-1acd0221b5cb', 'Pranata Komputer Muda'),
    ('068cc5c5-46c8-4035-b822-d15db5c05e4a', 'Pranata Komputer Terampil'),
    ('e7e4ff17-5325-4c28-a473-d81942e8db48', 'Staf Subbagian Umum'),
    ('8a4717fd-5f4d-4786-9233-a251448f2419', 'Statistisi Ahli Madya'),
    ('584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'Statistisi Muda'),
    ('036c73cb-2d48-4328-880b-624866b19400', 'Statistisi Pelaksana Lanjutan'),
    ('29584a6a-8136-447e-85cb-20275ea9b713', 'Statistisi Penyelia'),
    ('80ad5cc5-baa5-4872-974c-62795dace253', 'Statistisi Pertama'),
    ('b70cddce-cd1d-452b-aaa7-1d258a6b3f34', 'Statistisi Terampil')
ON CONFLICT DO NOTHING;


INSERT INTO user_pegawai_golongan (user_pegawai_golongan_id, user_pegawai_golongan_nama) VALUES
    ('cb33e2e3-2d4d-4e5e-87a1-b5c14578df63', 'user_pegawai_golongan_nama'),
    ('975b48c3-4468-4da0-8d75-89f05e1022a7', 'II.c'),
    ('825d22b8-680d-4f12-935a-42abcb4c1214', 'II.d'),
    ('5f59e8f5-0a77-432b-a44a-eb349c4d5190', 'III'),
    ('8129065d-cfb6-4f1f-9504-c33c97e5b3da', 'III.a'),
    ('ecb6c9a5-984d-4883-a8d4-8e6175263dcb', 'III.b'),
    ('94e6b582-f178-4f92-a239-912eb2905622', 'III.c'),
    ('bcd78747-de51-4414-8d68-9c2016a1e4b9', 'III.d'),
    ('ad7b5202-9fe6-402f-bb0b-295863baca1f', 'IV.a'),
    ('265b9cee-998d-44eb-b724-01c391799ac4', 'IV.b'),
    ('274ad838-fff6-4a67-991f-64bb7911e7cb', 'IX'),
    ('fbc5d2fd-7569-4305-9edb-4dc451056aec', 'V'),
    ('815e88ef-4f01-4faf-b893-693ae7d958ba', 'VII')
ON CONFLICT DO NOTHING;


INSERT INTO user_pegawai_pangkat (user_pegawai_pangkat_id, user_pegawai_pangkat_nama) VALUES
    ('4e0df5fa-3629-4229-86f6-bcd326cc37f3', 'Pembina'),
    ('45ad819d-be24-4554-8941-3cbf9ac26856', 'Pembina Tingkat I'),
    ('038a7487-6324-4a70-a93c-4fe45d0aeb12', 'Penata'),
    ('7f77e8fd-12bf-43c4-945e-65ce1f177a46', 'Penata Muda'),
    ('dfc0a998-f1b9-4ae5-adcd-d43667667330', 'Penata Muda Tingkat I'),
    ('95e4b745-1ca5-42da-96a3-88a173661774', 'Penata Tingkat I'),
    ('bec6ceb0-b61f-408c-829c-bdf48ce83b7c', 'Pengatur'),
    ('f0b334ab-c15a-4935-ae85-8283f999b8cb', 'Pengatur Muda Tingkat I'),
    ('e30e3c6f-b5a7-4617-8eff-30f23bf7255d', 'Pengatur Tingkat I'),
    ('33480ac4-81ef-4afe-846e-0c526ef33671', 'PPPK')
ON CONFLICT DO NOTHING;


INSERT INTO users (user_id, user_name, user_role, user_status, created_at, updated_at) VALUES
    ('db634940-d8c2-49d5-9a07-d675aa8a6408', 'admin.hub', 'admin_hub', 'active', NOW(), NOW()),
    ('efb04252-97a8-46ab-90a9-08a416502cd5', 'admin.sijalur', 'admin_application', 'active', NOW(), NOW()),
    ('3f664256-32ce-4c93-b72a-5dac15180fbc', 'adhitya.nugraha', 'pegawai', 'active', NOW(), NOW()),
    ('9c014fc2-4eb3-4365-9a26-515f7eb9377c', 'ahsin.istighfari', 'pegawai', 'active', NOW(), NOW()),
    ('8544953f-d08b-45d9-9efc-99962596c0e7', 'aprianto.manurung', 'pegawai', 'active', NOW(), NOW()),
    ('2e45a8aa-5825-4b9a-8434-9a82eb6719f7', 'aprilia.ld', 'pegawai', 'active', NOW(), NOW()),
    ('fa0647c5-de20-4dd0-b58f-c792d71fb10c', 'novisda', 'pegawai', 'active', NOW(), NOW()),
    ('43f186a7-87db-4291-8fe8-b9bf37e6d5d2', 'asmi.husin', 'pegawai', 'active', NOW(), NOW()),
    ('2013d640-5ecc-4aa0-bb68-459bf63099fb', 'debi.tomika', 'pegawai', 'active', NOW(), NOW()),
    ('60770447-9d4f-45cb-a91b-c8913b8140fc', 'dekis', 'pegawai', 'active', NOW(), NOW()),
    ('b646521c-cc38-4e73-8ff4-5563cd540c94', 'dodi.firmansyah', 'pegawai', 'active', NOW(), NOW()),
    ('ef92b550-d5ed-488b-8028-d226bc070e72', 'edisman', 'pegawai', 'active', NOW(), NOW()),
    ('3a7910b8-514a-4906-bb1c-98c7e6a9b017', 'eka.fitriyanti', 'pegawai', 'active', NOW(), NOW()),
    ('2425c07a-5cde-4f68-b6cf-749ff16b7857', 'fajari.ramadhan', 'pegawai', 'active', NOW(), NOW()),
    ('05bfcc4e-38c1-4b4e-9fac-f359e5b91f5a', 'fmulyani', 'pegawai', 'active', NOW(), NOW()),
    ('c746b5ae-e6fe-4457-8dbd-496a7efab69e', 'irhasri', 'pegawai', 'active', NOW(), NOW()),
    ('8773c5e6-8b30-424d-9ee5-6123ec56f2a1', 'khairulr-pppk', 'pegawai', 'active', NOW(), NOW()),
    ('1eb49647-1469-4d44-afb9-2bce76879645', 'maisyarah', 'pegawai', 'active', NOW(), NOW()),
    ('52d94316-8f34-427d-8e1a-e79acecbe6a7', 'meidiana.pairuz', 'pegawai', 'active', NOW(), NOW()),
    ('971441a2-5bd9-47cb-87af-6039c08dc816', 'mhdfath', 'pegawai', 'active', NOW(), NOW()),
    ('8c8b01da-3856-41d9-b20a-70fc3a5244d9', 'mujahidin', 'pegawai', 'active', NOW(), NOW()),
    ('ad56234b-dd76-486a-9dbe-0f4672c03fd1', 'novitri.sari', 'pegawai', 'active', NOW(), NOW()),
    ('76165d4b-56e3-4496-b185-9c7f162a4c81', 'nufaisa.munia', 'pegawai', 'active', NOW(), NOW()),
    ('a66158de-8b03-45ed-bb81-6c66b9613873', 'nursal.mahdi', 'pegawai', 'active', NOW(), NOW()),
    ('daedff0e-7c2f-4b4b-bd00-5f83f55bda58', 'ova.irwanti', 'pegawai', 'active', NOW(), NOW()),
    ('f8eae308-f59b-401d-b550-b6a1d1ee6a96', 'robby.junius', 'pegawai', 'active', NOW(), NOW()),
    ('db9e3638-b792-4af8-9356-d4eb00ba0e1f', 'sabriella.hafifah', 'pegawai', 'active', NOW(), NOW()),
    ('25f8e9e9-23c9-4437-82b3-459346e4800a', 'syamsi.hasan', 'pegawai', 'active', NOW(), NOW()),
    ('a6626aa0-9374-4cb9-a077-038a5b1c138d', 'wahyuadhiputra', 'pegawai', 'active', NOW(), NOW()),
    ('7968dbbc-8892-4f7e-9611-42e2497169cc', 'zulkendri.nopen', 'pegawai', 'active', NOW(), NOW()),
    ('7e1bcc4a-df71-4859-aea2-5c7117a8b5d0', 'badrironaldi-pppk', 'pegawai', 'active', NOW(), NOW()),
    ('2ccee231-7149-46f3-b56d-833b46e8d801', 'erlangga-pppk', 'pegawai', 'active', NOW(), NOW()),
    ('00b7aea3-fc29-4735-96cd-780e6a9717e6', 'herisuprianto-pppk', 'pegawai', 'active', NOW(), NOW()),
    ('9f3b01fb-701c-4985-abbb-94557c075c58', 'ispatoni-pppk', 'pegawai', 'active', NOW(), NOW()),
    ('cf9d13d3-f4b5-4260-83a1-6522f3b49c07', 'harton', 'pegawai', 'active', NOW(), NOW()),
    ('8980f878-0c09-4206-9c93-9f1c8768fd2c', 'guswanaadventus', 'pegawai', 'active', NOW(), NOW()),
    ('71480dcf-8f7f-4b86-b498-002bacf5a3b5', 'manroe', 'pegawai', 'active', NOW(), NOW()),
    ('e9054a8d-dbb4-4a77-8e3c-8cebb710297e', 'masrida', 'pegawai', 'active', NOW(), NOW())
ON CONFLICT DO NOTHING;


INSERT INTO user_admin (user_id, user_admin_password) VALUES
    ('efb04252-97a8-46ab-90a9-08a416502cd5', crypt('kuansing1401', gen_salt('bf', 12))),
    ('db634940-d8c2-49d5-9a07-d675aa8a6408', crypt('kuansing1401', gen_salt('bf', 12)))
ON CONFLICT (user_id) DO NOTHING;


INSERT INTO user_pegawai (user_id, user_pegawai_nip, user_pegawai_password, user_pegawai_nama_lengkap, user_pegawai_pangkat, user_pegawai_jabatan_id, user_pegawai_golongan_id) VALUES
    ('3f664256-32ce-4c93-b72a-5dac15180fbc', '19930121 201412 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Adhitya Nugraha, SST', '95e4b745-1ca5-42da-96a3-88a173661774', 'b15facab-3322-4642-a7cd-73b1df8d7465', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('9c014fc2-4eb3-4365-9a26-515f7eb9377c', '19910213 201903 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Ahsin Istighfari, S.Si', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('8544953f-d08b-45d9-9efc-99962596c0e7', '20010303 202302 1 004', crypt('kuansing1401',gen_salt('bf',12)), 'Aprianto Manurung, A.Md.Stat.', 'bec6ceb0-b61f-408c-829c-bdf48ce83b7c', 'b70cddce-cd1d-452b-aaa7-1d258a6b3f34', '975b48c3-4468-4da0-8d75-89f05e1022a7'),
    ('2e45a8aa-5825-4b9a-8434-9a82eb6719f7', '19990415 202201 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Aprilia Lutviana Dewi, S.Tr.Stat.', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('fa0647c5-de20-4dd0-b58f-c792d71fb10c', '19881103 201211 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Arni Juwita Novisda, SST', '95e4b745-1ca5-42da-96a3-88a173661774', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('43f186a7-87db-4291-8fe8-b9bf37e6d5d2', '19730709 199803 1 004', crypt('kuansing1401',gen_salt('bf',12)), 'Asmi Husin, SE', '95e4b745-1ca5-42da-96a3-88a173661774', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('2013d640-5ecc-4aa0-bb68-459bf63099fb', '19921205 201412 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Debi Tomika, SST', '95e4b745-1ca5-42da-96a3-88a173661774', 'befefbad-47b7-4d22-bc1d-1acd0221b5cb', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('60770447-9d4f-45cb-a91b-c8913b8140fc', '19860308 200902 1 007', crypt('kuansing1401',gen_salt('bf',12)), 'Deki Sukmaringga, S.Si, M.E', '038a7487-6324-4a70-a93c-4fe45d0aeb12', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', '94e6b582-f178-4f92-a239-912eb2905622'),
    ('b646521c-cc38-4e73-8ff4-5563cd540c94', '19850818 200911 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Dodi Firmansyah, S.Sos', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '80ad5cc5-baa5-4872-974c-62795dace253', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('ef92b550-d5ed-488b-8028-d226bc070e72', '19700104 200312 1 005', crypt('kuansing1401',gen_salt('bf',12)), 'Edisman, SE', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('3a7910b8-514a-4906-bb1c-98c7e6a9b017', '19860707 200911 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Eka Fitri Yanti', 'f0b334ab-c15a-4935-ae85-8283f999b8cb', '5ba4c8ca-d702-4799-8b30-2bb9f103dadf', '975b48c3-4468-4da0-8d75-89f05e1022a7'),
    ('2425c07a-5cde-4f68-b6cf-749ff16b7857', '19981231 202104 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Fajari Ramadhan, S.Tr.Stat.', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('05bfcc4e-38c1-4b4e-9fac-f359e5b91f5a', '19910410 201410 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Fitri Mulyani, SST, M.E', '95e4b745-1ca5-42da-96a3-88a173661774', 'edbbbcc0-26e0-4b43-be4b-6dd798f7d42a', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('c746b5ae-e6fe-4457-8dbd-496a7efab69e', '19860126 201003 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Irhasri, S.M.', '038a7487-6324-4a70-a93c-4fe45d0aeb12', '29584a6a-8136-447e-85cb-20275ea9b713', '94e6b582-f178-4f92-a239-912eb2905622'),
    ('8773c5e6-8b30-424d-9ee5-6123ec56f2a1', '19880731 202421 1 002', crypt('kuansing1401',gen_salt('bf',12)), 'Khairul Rahman, A.Md', '33480ac4-81ef-4afe-846e-0c526ef33671', '068cc5c5-46c8-4035-b822-d15db5c05e4a', '815e88ef-4f01-4faf-b893-693ae7d958ba'),
    ('1eb49647-1469-4d44-afb9-2bce76879645', '19821118 200604 2 003', crypt('kuansing1401',gen_salt('bf',12)), 'Maisyarah Noverina NM', 'e30e3c6f-b5a7-4617-8eff-30f23bf7255d', 'e7e4ff17-5325-4c28-a473-d81942e8db48', '825d22b8-680d-4f12-935a-42abcb4c1214'),
    ('e9054a8d-dbb4-4a77-8e3c-8cebb710297e', '19670726 200604 1 006', crypt('kuansing1401',gen_salt('bf',12)), 'Masrida', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '036c73cb-2d48-4328-880b-624866b19400', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('52d94316-8f34-427d-8e1a-e79acecbe6a7', '19930501 201412 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Meidiana Pairuz, SST', '038a7487-6324-4a70-a93c-4fe45d0aeb12', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', '94e6b582-f178-4f92-a239-912eb2905622'),
    ('971441a2-5bd9-47cb-87af-6039c08dc816', '20010707 202310 1 004', crypt('kuansing1401',gen_salt('bf',12)), 'Muhammad Al Fath Fisabilillah, S.Tr.Stat.', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '6ea079ce-5046-4cf3-8138-1a4dfc253db4', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('8c8b01da-3856-41d9-b20a-70fc3a5244d9', '19800402 200901 1 014', crypt('kuansing1401',gen_salt('bf',12)), 'Mujahidin', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '5ba4c8ca-d702-4799-8b30-2bb9f103dadf', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('ad56234b-dd76-486a-9dbe-0f4672c03fd1', '19911124 201903 2 001', crypt('kuansing1401',gen_salt('bf',12)), 'Novitri Kumala Sari, S.Si', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('76165d4b-56e3-4496-b185-9c7f162a4c81', '19990810 202201 2 004', crypt('kuansing1401',gen_salt('bf',12)), 'Nufaisa Munia, S.Tr.Stat.', 'dfc0a998-f1b9-4ae5-adcd-d43667667330', '80ad5cc5-baa5-4872-974c-62795dace253', 'ecb6c9a5-984d-4883-a8d4-8e6175263dcb'),
    ('daedff0e-7c2f-4b4b-bd00-5f83f55bda58', '19881027 201403 2 003', crypt('kuansing1401',gen_salt('bf',12)), 'Ova Irwanti, S.Si', '95e4b745-1ca5-42da-96a3-88a173661774', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('f8eae308-f59b-401d-b550-b6a1d1ee6a96', '19870616 201003 1 002', crypt('kuansing1401',gen_salt('bf',12)), 'Robby Junius, SE', '95e4b745-1ca5-42da-96a3-88a173661774', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('db9e3638-b792-4af8-9356-d4eb00ba0e1f', '20000806 202302 2 003', crypt('kuansing1401',gen_salt('bf',12)), 'Sabriella Hafifah, S.Tr.Stat.', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '6ea079ce-5046-4cf3-8138-1a4dfc253db4', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('25f8e9e9-23c9-4437-82b3-459346e4800a', '19800106 200701 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Syamsi Hasan, SE', '038a7487-6324-4a70-a93c-4fe45d0aeb12', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', '94e6b582-f178-4f92-a239-912eb2905622'),
    ('a6626aa0-9374-4cb9-a077-038a5b1c138d', '19861109 201012 1 008', crypt('kuansing1401',gen_salt('bf',12)), 'Wahyu Adhiputra, SST', '95e4b745-1ca5-42da-96a3-88a173661774', '584b8c83-f3cc-4fda-bb88-fe22099a15dc', 'bcd78747-de51-4414-8d68-9c2016a1e4b9'),
    ('7968dbbc-8892-4f7e-9611-42e2497169cc', '19741127 200901 1 004', crypt('kuansing1401',gen_salt('bf',12)), 'Zulkendri Nopen', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '5ba4c8ca-d702-4799-8b30-2bb9f103dadf', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('7e1bcc4a-df71-4859-aea2-5c7117a8b5d0', '19910310 202521 1 052', crypt('kuansing1401',gen_salt('bf',12)), 'Badri Rori Ronaldi, S.K.M.', '33480ac4-81ef-4afe-846e-0c526ef33671', 'f174cb77-4104-42ac-846f-f98552c5f929', '274ad838-fff6-4a67-991f-64bb7911e7cb'),
    ('2ccee231-7149-46f3-b56d-833b46e8d801', '19851106 202521 1 039', crypt('kuansing1401',gen_salt('bf',12)), 'Erlangga', '33480ac4-81ef-4afe-846e-0c526ef33671', '2f8f70dc-720d-4c9c-8c80-07a0e400c86d', 'fbc5d2fd-7569-4305-9edb-4dc451056aec'),
    ('00b7aea3-fc29-4735-96cd-780e6a9717e6', '19780310 202521 1 030', crypt('kuansing1401',gen_salt('bf',12)), 'Heri Suprianto', '33480ac4-81ef-4afe-846e-0c526ef33671', '2f8f70dc-720d-4c9c-8c80-07a0e400c86d', 'fbc5d2fd-7569-4305-9edb-4dc451056aec'),
    ('9f3b01fb-701c-4985-abbb-94557c075c58', '19750706 202521 1 043', crypt('kuansing1401',gen_salt('bf',12)), 'Ispatoni', '33480ac4-81ef-4afe-846e-0c526ef33671', 'c496c0a1-8277-4589-a619-4c24ae8aeac1', '5f59e8f5-0a77-432b-a44a-eb349c4d5190'),
    ('cf9d13d3-f4b5-4260-83a1-6522f3b49c07', '19730518 199512 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Hartono S.Si', '45ad819d-be24-4554-8941-3cbf9ac26856', '10a2fefe-6b05-4b8a-8c4f-2dd209b184a5', '265b9cee-998d-44eb-b724-01c391799ac4'),
    ('8980f878-0c09-4206-9c93-9f1c8768fd2c', '20011202 202603 1 001', crypt('kuansing1401',gen_salt('bf',12)), 'Guswana Adventus, S.Tr.Stat.', '7f77e8fd-12bf-43c4-945e-65ce1f177a46', '6ea079ce-5046-4cf3-8138-1a4dfc253db4', '8129065d-cfb6-4f1f-9504-c33c97e5b3da'),
    ('71480dcf-8f7f-4b86-b498-002bacf5a3b5', '19720221 200212 1 002', crypt('kuansing1401',gen_salt('bf',12)), 'Mangatur Manurung, S.Si, M.Si', '4e0df5fa-3629-4229-86f6-bcd326cc37f3', '8a4717fd-5f4d-4786-9233-a251448f2419', 'ad7b5202-9fe6-402f-bb0b-295863baca1f')
ON CONFLICT DO NOTHING;


INSERT INTO applications (application_id, application_name, application_url, application_description, created_at, updated_at) VALUES
    -- Aplikasi pusat: SIKUANSING dimiliki khusus oleh admin.hub.
    ('a1401401-0000-4000-8000-000000000001', 'sikuansing', '/sikuansing/login', 'Pusat Administrasi dan Pengelolaan Aplikasi BPS Kabupaten Kuantan Singingi', NOW(), NOW()),
    -- Aplikasi operasional: Sijalur.
    ('5b6993d1-7fb7-4080-b021-45a66307e843', 'sijalur', 'sikuansin.vercel.app/sijalur', 'Aplikasi Dokumentasi Lembur', NOW(), NOW())
ON CONFLICT DO NOTHING;


INSERT INTO applications_permissions (application_permission_id, application_id, user_id, application_permission_admin, application_permission_access, updated_by, updated_at) VALUES
    -- SIKUANSING: hanya admin.hub, dengan hak admin dan akses aktif.
    ('a1401401-0000-4000-8000-000000000002', 'a1401401-0000-4000-8000-000000000001', 'db634940-d8c2-49d5-9a07-d675aa8a6408', 'active', 'active', NULL, NOW()),
    -- Sijalur: Admin Aplikasi.
    ('7df17d6b-1a94-42a3-a40c-2528032e4912', '5b6993d1-7fb7-4080-b021-45a66307e843', 'efb04252-97a8-46ab-90a9-08a416502cd5', 'active', 'non_active', NULL, NOW()),
    ('ab72a249-aa27-43cb-81ef-33a42948f9e0', '5b6993d1-7fb7-4080-b021-45a66307e843', '3f664256-32ce-4c93-b72a-5dac15180fbc', 'non_active', 'active', NULL, NOW()),
    ('d0337e40-8350-40de-893a-da34d0dfc7ae', '5b6993d1-7fb7-4080-b021-45a66307e843', '9c014fc2-4eb3-4365-9a26-515f7eb9377c', 'non_active', 'active', NULL, NOW()),
    ('187228ee-c763-4931-9ab4-2a14c6faaf5a', '5b6993d1-7fb7-4080-b021-45a66307e843', '8544953f-d08b-45d9-9efc-99962596c0e7', 'non_active', 'active', NULL, NOW()),
    ('ba98e905-93fb-4155-a147-fec060e47dfd', '5b6993d1-7fb7-4080-b021-45a66307e843', '2e45a8aa-5825-4b9a-8434-9a82eb6719f7', 'non_active', 'active', NULL, NOW()),
    ('41c932ce-93c1-41dd-8958-129d3648f1ae', '5b6993d1-7fb7-4080-b021-45a66307e843', 'fa0647c5-de20-4dd0-b58f-c792d71fb10c', 'non_active', 'active', NULL, NOW()),
    ('99f89c83-c656-44db-adb6-3a1c6b3bbafd', '5b6993d1-7fb7-4080-b021-45a66307e843', '43f186a7-87db-4291-8fe8-b9bf37e6d5d2', 'non_active', 'active', NULL, NOW()),
    ('2c76fc41-1c25-48f4-bd10-3ac3de1b6437', '5b6993d1-7fb7-4080-b021-45a66307e843', '2013d640-5ecc-4aa0-bb68-459bf63099fb', 'non_active', 'active', NULL, NOW()),
    ('d211d5be-3a68-4ae7-aff5-1ff09a67788b', '5b6993d1-7fb7-4080-b021-45a66307e843', '60770447-9d4f-45cb-a91b-c8913b8140fc', 'non_active', 'active', NULL, NOW()),
    ('2a10867e-c438-41b4-8650-43266476ae61', '5b6993d1-7fb7-4080-b021-45a66307e843', 'b646521c-cc38-4e73-8ff4-5563cd540c94', 'non_active', 'active', NULL, NOW()),
    ('590553ca-b0f9-4f4f-9ad5-4c80e08ef0b6', '5b6993d1-7fb7-4080-b021-45a66307e843', 'ef92b550-d5ed-488b-8028-d226bc070e72', 'non_active', 'active', NULL, NOW()),
    ('ef9770ba-c5ef-400b-b18b-18e6bdb37dd9', '5b6993d1-7fb7-4080-b021-45a66307e843', '3a7910b8-514a-4906-bb1c-98c7e6a9b017', 'non_active', 'active', NULL, NOW()),
    ('2461557c-cc4f-45a8-a54c-65a24afb43d0', '5b6993d1-7fb7-4080-b021-45a66307e843', '2425c07a-5cde-4f68-b6cf-749ff16b7857', 'non_active', 'active', NULL, NOW()),
    ('99c55d61-0097-468f-b68b-f49c8dda34f1', '5b6993d1-7fb7-4080-b021-45a66307e843', '05bfcc4e-38c1-4b4e-9fac-f359e5b91f5a', 'active', 'active', NULL, NOW()),
    ('c4d9eeb9-dc58-4315-a53e-973d708f7983', '5b6993d1-7fb7-4080-b021-45a66307e843', 'c746b5ae-e6fe-4457-8dbd-496a7efab69e', 'non_active', 'active', NULL, NOW()),
    ('960fab8c-89f6-4022-8ff4-5e7083fb4cb7', '5b6993d1-7fb7-4080-b021-45a66307e843', '8773c5e6-8b30-424d-9ee5-6123ec56f2a1', 'non_active', 'active', NULL, NOW()),
    ('4f2bfb29-f69c-46f7-b13d-a658c87a1a09', '5b6993d1-7fb7-4080-b021-45a66307e843', '1eb49647-1469-4d44-afb9-2bce76879645', 'non_active', 'active', NULL, NOW()),
    ('99044204-3524-46cb-9a54-35842eea280d', '5b6993d1-7fb7-4080-b021-45a66307e843', '52d94316-8f34-427d-8e1a-e79acecbe6a7', 'non_active', 'active', NULL, NOW()),
    ('39cc0ab6-1142-4ebf-9339-a6e6b26f179d', '5b6993d1-7fb7-4080-b021-45a66307e843', '971441a2-5bd9-47cb-87af-6039c08dc816', 'non_active', 'active', NULL, NOW()),
    ('868637ef-bd0d-4852-8cd3-f888b87654a4', '5b6993d1-7fb7-4080-b021-45a66307e843', '8c8b01da-3856-41d9-b20a-70fc3a5244d9', 'non_active', 'active', NULL, NOW()),
    ('4bb07ec2-a034-4c02-b66e-e9ae721fa257', '5b6993d1-7fb7-4080-b021-45a66307e843', 'ad56234b-dd76-486a-9dbe-0f4672c03fd1', 'non_active', 'active', NULL, NOW()),
    ('f3420b4a-5611-45ee-93ae-f1a398780ac9', '5b6993d1-7fb7-4080-b021-45a66307e843', '76165d4b-56e3-4496-b185-9c7f162a4c81', 'non_active', 'active', NULL, NOW()),
    ('568d766c-25d4-497b-873c-1b44140a5233', '5b6993d1-7fb7-4080-b021-45a66307e843', 'a66158de-8b03-45ed-bb81-6c66b9613873', 'non_active', 'active', NULL, NOW()),
    ('f2bc286b-0f89-4008-bcbc-cea58e62e929', '5b6993d1-7fb7-4080-b021-45a66307e843', 'daedff0e-7c2f-4b4b-bd00-5f83f55bda58', 'non_active', 'active', NULL, NOW()),
    ('978ecf76-7cd7-4325-8888-766bb75be494', '5b6993d1-7fb7-4080-b021-45a66307e843', 'f8eae308-f59b-401d-b550-b6a1d1ee6a96', 'non_active', 'active', NULL, NOW()),
    ('d1088693-33d4-4afe-9837-ac84dbbe0ab1', '5b6993d1-7fb7-4080-b021-45a66307e843', 'db9e3638-b792-4af8-9356-d4eb00ba0e1f', 'non_active', 'active', NULL, NOW()),
    ('10350a89-88da-4eb0-88c0-0212a5e94ac8', '5b6993d1-7fb7-4080-b021-45a66307e843', '25f8e9e9-23c9-4437-82b3-459346e4800a', 'non_active', 'active', NULL, NOW()),
    ('6d165467-f927-43ea-b8d2-ffc4d8759f5b', '5b6993d1-7fb7-4080-b021-45a66307e843', 'a6626aa0-9374-4cb9-a077-038a5b1c138d', 'non_active', 'active', NULL, NOW()),
    ('3886c88d-e8fb-4b27-a248-246cc0512785', '5b6993d1-7fb7-4080-b021-45a66307e843', '7968dbbc-8892-4f7e-9611-42e2497169cc', 'non_active', 'active', NULL, NOW()),
    ('99025c20-18ec-46e9-8ccd-c23913260f2f', '5b6993d1-7fb7-4080-b021-45a66307e843', '7e1bcc4a-df71-4859-aea2-5c7117a8b5d0', 'non_active', 'active', NULL, NOW()),
    ('30952dda-a5fe-4cf5-932f-6034f3c852f5', '5b6993d1-7fb7-4080-b021-45a66307e843', '2ccee231-7149-46f3-b56d-833b46e8d801', 'non_active', 'active', NULL, NOW()),
    ('03a8d641-71d9-419f-b545-f2a681369508', '5b6993d1-7fb7-4080-b021-45a66307e843', '00b7aea3-fc29-4735-96cd-780e6a9717e6', 'non_active', 'active', NULL, NOW()),
    ('0c5e546f-523b-48b4-888f-ebbf4f294926', '5b6993d1-7fb7-4080-b021-45a66307e843', '9f3b01fb-701c-4985-abbb-94557c075c58', 'non_active', 'active', NULL, NOW()),
    ('9ce703e3-e22c-4262-94b3-5af3c91f270f', '5b6993d1-7fb7-4080-b021-45a66307e843', 'cf9d13d3-f4b5-4260-83a1-6522f3b49c07', 'non_active', 'active', NULL, NOW()),
    ('276e8c93-5787-4fcc-9afa-1c97e17f0810', '5b6993d1-7fb7-4080-b021-45a66307e843', '8980f878-0c09-4206-9c93-9f1c8768fd2c', 'non_active', 'active', NULL, NOW()),
    ('77815bcb-b81b-4d44-a7c5-97f6ed124ced', '5b6993d1-7fb7-4080-b021-45a66307e843', '71480dcf-8f7f-4b86-b498-002bacf5a3b5', 'non_active', 'active', NULL, NOW())
ON CONFLICT DO NOTHING;


-- Validasi akhir: SIKUANSING hanya dimiliki admin.hub.
-- Trigger pada schema.sql akan menolak permission pengguna lain.
-- Sesi Admin Hub nantinya wajib menggunakan application_id SIKUANSING.

COMMIT;