-- ============================================================================
-- [FILE]   database/schema.sql
-- [FUNGSI] DDL (struktur tabel) + data demo. Dijalankan otomatis oleh aplikasi di localhost bila tabel belum ada (api/lib/install.php).
-- [TAG]    PK = Primary Key (kunci unik baris). FK = Foreign Key (penghubung antar tabel). UNIQUE = nilai tidak boleh kembar. DEFAULT = nilai bawaan.
-- [TAG]    ON DELETE CASCADE = data anak ikut terhapus. ON DELETE RESTRICT = hapus induk DITOLAK selama masih ada data anak.
-- [MODUL]  Modul 10 (database, relasi, index). Diagram relasi: docs/ERD.png
-- ============================================================================
-- =====================================================================
-- Skema basis data: Sistem Pemantauan & Manajemen Alat Pemanggil Ikan (LACUBA) - Pesisir Tarakan
-- Mata kuliah Pemrograman Web 26TJ453127 (Modul 10). MySQL 8 / MariaDB 10.4+, charset utf8mb4.
--
-- Cara impor (Laragon 5, Terminal Laragon):
--   mysql -u root -e "CREATE DATABASE IF NOT EXISTS pemweb_obe CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
--   mysql -u root pemweb_obe < database/schema.sql
--   php database/seed_user.php          (membuat akun demo dengan password_hash)
-- Hosting (phpMyAdmin): pilih database hosting terlebih dahulu, lalu Import file ini.
-- PERINGATAN: baris DROP TABLE menghapus data lama. Jangan diimpor ulang ke database yang berisi data asli.
-- =====================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
-- [SQL] Hapus tabel lama (urutan aman) agar impor ulang bersih. HATI-HATI: menghapus data!
DROP TABLE IF EXISTS tangkapan, pembacaan_sensor, statistik_bulanan, bubu, users;
SET FOREIGN_KEY_CHECKS = 1;

-- Akun pengguna. role = hak akses: viewer (hanya lihat), petugas & admin (lihat + tambah/ubah/hapus).
-- [TABEL] users = akun login. role menentukan hak akses (RBAC). password_hash = hasil password_hash(), BUKAN password asli.
CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','petugas','viewer') NOT NULL DEFAULT 'petugas',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Unit bubu LACUBA (ESP32 + RTC DS3231 + Relay 3V + Baterai 18650 + LED Underwater). Resource utama CRUD.
-- [TABEL] bubu = unit alat LACUBA, resource utama CRUD. kode UNIQUE (TRK-01). aktif 1/0 = status Switch/Relay. INDEX lokasi mempercepat pencarian.
CREATE TABLE bubu (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kode VARCHAR(10) NOT NULL UNIQUE,                       -- format TRK-01
  lokasi VARCHAR(100) NOT NULL,
  lintang DECIMAL(7,4) NOT NULL,                          -- derajat Lintang Utara
  bujur DECIMAL(8,4) NOT NULL,                            -- derajat Bujur Timur
  baterai TINYINT UNSIGNED NOT NULL DEFAULT 100,          -- persen
  aktif TINYINT(1) NOT NULL DEFAULT 1,                    -- status Switch/Relay
  jadwal_lampu VARCHAR(20) NOT NULL DEFAULT '18:00–06:00', -- jadwal timer RTC DS3231
  siklus DECIMAL(4,1) NOT NULL DEFAULT 11.0,              -- durasi nyala LED (jam/malam)
  penanggung_jawab VARCHAR(80) NOT NULL,
  pemeliharaan_berikutnya DATE NULL,
  catatan VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_bubu_lokasi (lokasi)
);

-- Riwayat telemetri ESP32 (1 bubu : N pembacaan). Ikut terhapus bila bubu dihapus.
-- [TABEL] pembacaan_sensor = telemetri ESP32. Relasi 1 bubu : N pembacaan (FK bubu_id, CASCADE). INDEX (bubu_id, waktu) mempercepat "3 pembacaan terakhir".
CREATE TABLE pembacaan_sensor (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bubu_id BIGINT UNSIGNED NOT NULL,
  waktu DATETIME NOT NULL,
  baterai TINYINT UNSIGNED NOT NULL,
  suhu_air DECIMAL(4,1) NOT NULL,
  kedalaman DECIMAL(4,1) NOT NULL,
  tegangan DECIMAL(4,2) NOT NULL,
  arus_masuk DECIMAL(4,2) NOT NULL,
  kualitas ENUM('Valid','Perlu Cek') NOT NULL DEFAULT 'Valid',
  CONSTRAINT fk_sensor_bubu FOREIGN KEY (bubu_id) REFERENCES bubu(id) ON DELETE CASCADE,
  INDEX idx_sensor_waktu (bubu_id, waktu)
);

-- Catatan hasil tangkapan nelayan (1 bubu : N tangkapan). RESTRICT: bubu yang punya riwayat tangkapan
-- tidak boleh dihapus, agar data laporan tidak hilang (API membalas 409).
-- [TABEL] tangkapan = catatan hasil tangkapan nelayan. Relasi 1 bubu : N tangkapan (FK bubu_id, RESTRICT).
CREATE TABLE tangkapan (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  nelayan VARCHAR(80) NOT NULL,
  kapal VARCHAR(80) NOT NULL,
  bubu_id BIGINT UNSIGNED NOT NULL,
  jenis_ikan VARCHAR(60) NOT NULL,
  berat_kg DECIMAL(8,1) NOT NULL,
  CONSTRAINT fk_tangkapan_bubu FOREIGN KEY (bubu_id) REFERENCES bubu(id) ON DELETE RESTRICT,
  INDEX idx_tangkapan_tanggal (tanggal)
);

-- Rekap bulanan untuk grafik laporan (agregat; sengaja tidak punya FK)
-- [TABEL] statistik_bulanan = rekap per bulan untuk grafik (agregat, tanpa FK).
CREATE TABLE statistik_bulanan (
  bulan CHAR(7) PRIMARY KEY,                              -- YYYY-MM
  kepadatan INT UNSIGNED NOT NULL,                        -- estimasi ekor/100 m3
  total_kg INT UNSIGNED NOT NULL
);

-- ------------------------------ Data demo ------------------------------
-- [DATA DEMO] 4 unit bubu: Pantai Amal, Mamburungan, Juata Laut, Binalatung.
INSERT INTO bubu (kode,lokasi,lintang,bujur,baterai,aktif,jadwal_lampu,siklus,penanggung_jawab,pemeliharaan_berikutnya,catatan) VALUES
('TRK-01','Bubu Pantai Amal',3.3000,117.6800,88,1,'18:00–06:00',11.0,'Febryano Putra','2026-11-22','Unit bubu aktif. ESP32, RTC DS3231, Relay 3V, dan LED Underwater beroperasi normal.'),
('TRK-02','Bubu Mamburungan',3.2550,117.6200,76,1,'18:00–06:00',11.0,'Reza Randika','2026-11-24','Pengecekan seal wadah PCB, kabel jumper, dan dudukan tempat baterai 4 slot aman.'),
('TRK-03','Bubu Juata Laut',3.3900,117.5500,82,1,'18:30–05:00',10.5,'Febryano Putra','2026-11-26','Timer RTC DS3231 tersinkronisasi dan LED Underwater menyala sesuai jadwal.'),
('TRK-04','Bubu Binalatung',3.3500,117.6900,24,0,'18:00–06:00',11.0,'Reza Randika','2026-11-20','Matikan Switch On/Off untuk mengganti 4 sel Baterai 18650 dan cek koneksi Relay 3V.');

-- [DATA DEMO] Pembacaan sensor per unit (bubu_id merujuk ke urutan id di atas).
INSERT INTO pembacaan_sensor (bubu_id,waktu,baterai,suhu_air,kedalaman,tegangan,arus_masuk,kualitas) VALUES
(1,'2026-11-18 08:30:00',88,29.2,8.5,4.05,0.45,'Valid'),(1,'2026-11-18 08:25:00',88,29.1,8.4,4.05,0.44,'Valid'),(1,'2026-11-18 08:20:00',87,29.1,8.5,4.03,0.45,'Valid'),
(2,'2026-11-18 08:30:00',76,28.9,7.0,3.92,0.42,'Valid'),(2,'2026-11-18 08:25:00',76,28.9,7.1,3.92,0.42,'Valid'),(2,'2026-11-18 08:20:00',75,28.8,7.0,3.90,0.41,'Valid'),
(3,'2026-11-18 08:30:00',82,29.0,6.5,3.98,0.44,'Valid'),(3,'2026-11-18 08:25:00',82,29.0,6.5,3.98,0.43,'Valid'),(3,'2026-11-18 08:20:00',81,28.9,6.4,3.97,0.43,'Valid'),
(4,'2026-11-18 08:30:00',24,29.4,9.0,3.42,0.00,'Valid'),(4,'2026-11-18 08:25:00',24,29.4,9.0,3.42,0.00,'Valid');

-- [DATA DEMO] Log tangkapan Sep-Okt 2026 per nelayan.
INSERT INTO tangkapan (tanggal,nelayan,kapal,bubu_id,jenis_ikan,berat_kg) VALUES
('2026-10-28','Ahmad Fauzan','Perahu Bubu 01',1,'Kakap Merah',195),
('2026-10-24','Reza Randika','Perahu Bubu 02',2,'Kerapu',180),
('2026-10-17','Ainur Rofiq','Perahu Bubu 03',3,'Baronang',165),
('2026-10-10','Ahmad Fauzan','Perahu Bubu 01',1,'Kakap Putih',150),
('2026-09-25','Ahmad Fauzan','Perahu Bubu 01',1,'Kakap Merah',210),
('2026-09-18','Reza Randika','Perahu Bubu 02',2,'Kerapu',205),
('2026-09-09','Ainur Rofiq','Perahu Bubu 03',3,'Baronang',195);

-- [DATA DEMO] Rekap Mei-Okt 2026.
INSERT INTO statistik_bulanan (bulan,kepadatan,total_kg) VALUES
('2026-05',32,420),('2026-06',36,490),('2026-07',42,560),('2026-08',40,530),('2026-09',46,610),('2026-10',52,690);
