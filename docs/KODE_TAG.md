# Legenda Tag Penanda di Dalam Kode

Setiap file kode diberi **komentar bertag** `[TAG]` agar mudah dibaca dan dijelaskan saat presentasi/demo.
Komentar **tidak memengaruhi cara kerja program** (diabaikan oleh PHP, JavaScript, CSS, SQL, dan browser).

## 1. Bentuk komentar per bahasa
| Bahasa | Bentuk komentar | Contoh |
|---|---|---|
| PHP, JavaScript | `// teks` | `// [VALIDASI] Kode: format TRK-01.` |
| CSS | `/* teks */` | `/* [LAYOUT] CSS Grid: kerangka halaman */` |
| HTML | `<!-- teks -->` | `<!-- [UI] Kartu daftar unit bubu -->` |
| SQL | `-- teks` | `-- [TABEL] users = akun login` |
| `.env`, `.gitignore`, `.htaccess`, `.yml` | `# teks` | `# [SECURITY] .env jangan di-commit` |
| `.bat` | `REM teks` | `REM [TAG] ...` |

## 2. Kamus tag
| Tag | Artinya | Dipakai di |
|---|---|---|
| `[FILE]` | Nama file (kotak header di baris paling atas) | semua file |
| `[FUNGSI]` | Penjelasan fungsi/tujuan sebuah file, fungsi, atau baris | semua |
| `[ALUR]` | Urutan langkah proses (apa yang terjadi lalu apa) | semua |
| `[MODUL]` | Modul/pertemuan kuliah yang menjadi dasar kode itu | header |
| `[IMPORT]` | Memuat file/pustaka lain | JS, PHP |
| `[KONSTANTA]` | Nilai tetap/daftar tetap | JS, PHP |
| `[STATE]` | Variabel penyimpan kondisi tampilan/data sementara | JS |
| `[DOM]` | Membaca/mengubah elemen halaman | JS |
| `[UI]` | Bagian tampilan (apa yang dilihat pengguna) | JS, HTML |
| `[EVENT]` | Reaksi terhadap aksi pengguna (klik, ketik, submit) | JS |
| `[API]` | Komunikasi ke/dari server (request, respons, status code) | JS, PHP |
| `[CREATE]` `[READ]` `[UPDATE]` `[DELETE]` | Operasi CRUD | JS, PHP |
| `[VALIDASI]` | Pemeriksaan kebenaran data masukan | JS, PHP |
| `[ERROR]` | Penanganan kesalahan | JS, PHP |
| `[SECURITY]` | Pengaman: login, hak akses, CSRF, XSS, SQL injection, SRI, dst. | semua |
| `[SQL]` | Perintah/query database | PHP, SQL |
| `[TABEL]` `[DATA DEMO]` | Definisi tabel / isi data contoh | SQL |
| `[KONFIGURASI]` | Pengaturan lingkungan (.env) | PHP |
| `[HEAD]` `[BODY]` `[SCRIPT]` `[SEMANTIK]` `[FORM]` `[AKSESIBILITAS]` | Bagian struktur HTML dan alasan pemilihannya | HTML |
| `[VARIABEL]` `[TEMA]` `[RESET]` `[DASAR]` `[LAYOUT]` `[KOMPONEN]` `[RESPONSIF]` `[LOGIN]` | Kelompok aturan CSS | CSS |
| `[TEST]` `[BAGIAN]` `[CARA]` `[HASIL]` | Bagian skrip pengujian | tests/ |
| `[TAG]` | Penjelasan istilah/singkatan (mis. PK, FK, `role="alert"`) | semua |
| `[CATATAN]` `[PARAM]` | Catatan tambahan / penjelasan parameter | semua |

## 3. Cara membaca satu file (contoh `js/pages/manajemen.js`)
1. Baca kotak header `[FILE]` → tahu fungsi file dan alurnya.
2. Telusuri tag `[READ]` → `[CREATE/UPDATE]` → `[DELETE]` untuk mengikuti operasi CRUD.
3. Cari `[SECURITY]` untuk melihat semua pengaman di file itu.

## 4. Peta alur CRUD (untuk presentasi)
```
Form (manajemen.html)
  -> manajemen.js      [EVENT submit] -> validators.js [VALIDASI client]
  -> api.js            [API fetch + token CSRF]
  -> api/bubu.php      [SECURITY login/role/CSRF] -> validate_bubu.php [VALIDASI server]
  -> api/repo/bubu_repo.php [SQL prepared statement]
  -> MySQL (tabel bubu, database/schema.sql)
  -> JSON balik -> manajemen.js [UI render tabel]
```
