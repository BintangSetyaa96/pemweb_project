# ERD dan Kamus Data (Modul 10)

![ERD](ERD.png)

File sumber: `ERD.dot` (Graphviz) · vektor: `ERD.svg` · DDL: `../database/schema.sql`.

**Relasi:** `bubu 1—N pembacaan_sensor` (ON DELETE CASCADE: telemetri ikut hilang bersama alatnya) dan `bubu 1—N tangkapan`
(ON DELETE RESTRICT: alat yang punya riwayat tangkapan tidak bisa dihapus → API 409, agar laporan tidak rusak).
`users` berdiri sendiri (autentikasi/otorisasi). `statistik_bulanan` adalah tabel agregat untuk grafik (sengaja tanpa FK).

| Tabel | Kolom penting | Keterangan |
|---|---|---|
| users | id PK, email UNIQUE, password_hash, role | role: admin / petugas / viewer; password disimpan dengan `password_hash()` |
| bubu | id PK, kode UNIQUE, lokasi, lintang, bujur, baterai, aktif, jadwal_lampu, siklus, penanggung_jawab, pemeliharaan_berikutnya, catatan | unit LACUBA; **resource CRUD utama**; index `idx_bubu_lokasi` untuk pencarian |
| pembacaan_sensor | id PK, bubu_id FK, waktu, baterai, suhu_air, kedalaman, tegangan, arus_masuk, kualitas | telemetri ESP32; index `(bubu_id, waktu)` untuk "3 pembacaan terakhir" |
| tangkapan | id PK, bubu_id FK, tanggal, nelayan, kapal, jenis_ikan, berat_kg | log hasil tangkapan; index `tanggal` |
| statistik_bulanan | bulan PK, kepadatan, total_kg | rekap 6 bulan untuk grafik |
