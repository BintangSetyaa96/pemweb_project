# Panduan Pengguna Singkat

Aplikasi: **Sistem Pemantauan & Manajemen Alat Pemanggil Ikan (bubu LACUBA) – Pesisir Tarakan**.

| Peran | Akun demo | Hak |
|---|---|---|
| Petugas | `operator@pesisirtarakan.id` / `operator123` | lihat + tambah/ubah/hapus alat |
| Admin | `admin@pesisirtarakan.id` / `admin12345` | sama seperti petugas |
| Viewer | `viewer@pesisirtarakan.id` / `viewer123` | hanya melihat |

1. **Masuk.** Buka halaman utama, isi email & password, tekan *Log-In ke Pusat Kendali*. Tombol *Tampilkan* memperlihatkan password.
2. **Ringkasan** (menu *Ringkasan*): jumlah unit aktif, rerata baterai, timer LED, dan unit yang perlu perhatian; peta sebaran; daftar unit.
3. **Pemantauan Alat:** pilih unit pada tab (atau klik penanda di peta) untuk melihat baterai, status relay/LED, posisi, servis berikutnya, dan 3 pembacaan sensor terakhir. *Segarkan data* memuat ulang.
4. **Manajemen Alat:**
   - *Cari* berdasarkan kode/lokasi, *Status* untuk menyaring aktif/nonaktif, *Prev/Next* untuk halaman.
   - *Tambah unit bubu* atau *Edit*: isi form (kode format `TRK-05`, lokasi, koordinat, jadwal `18:00–06:00`, durasi nyala jam, baterai %, penanggung jawab). Kolom bermasalah ditandai pesan merah di bawah kolom.
   - Saklar pada kolom *Aktivasi* menyalakan/mematikan unit. *Hapus* meminta konfirmasi; unit yang sudah punya catatan tangkapan tidak dapat dihapus.
5. **Laporan Tangkapan:** pilih *Periode*; lihat total, kepadatan, grafik tren, dan log nelayan. *Ekspor Excel* mengunduh log periode itu.
6. **Keluar:** tombol *Keluar* di sidebar. Ganti tema dengan *Ganti tema*.

**Masalah umum**
| Gejala | Solusi |
|---|---|
| "Email atau password salah" | cek akun demo di atas |
| Halaman kembali ke login sendiri | sesi habis (2 jam tidak aktif) → login ulang |
| "Akses ditolak" saat menyimpan | akun Anda *viewer* |
| "Token CSRF tidak valid" | muat ulang halaman |
| "Bubu masih memiliki data tangkapan" | alat punya riwayat laporan; nonaktifkan saja lewat saklar |
| Peta kosong | butuh internet (Leaflet/Esri) |
| "Terjadi kesalahan pada server" di localhost | pesan akan diikuti penyebabnya dalam kurung `[...]`; pastikan MySQL Laragon menyala (*Start All*) |
