<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/lib/install.php
// [FUNGSI] Instalasi database otomatis untuk development lokal: buat DB -> impor database/schema.sql -> isi akun demo.
// [MODUL]  Modul 10 (database).
// ============================================================================
// Instalasi database otomatis untuk development lokal: buat database -> impor database/schema.sql -> isi akun demo.
// Dipanggil otomatis oleh db() pada akses lokal, dan manual lewat `php database/install.php`.
// [KONSTANTA] Akun demo: [nama, email, password, role]. Ganti/hapus di production.
function demoAccounts(): array {
    return [
        ['Muhammad Bintang Prasetya', 'operator@pesisirtarakan.id', 'operator123', 'petugas'],   // lihat + tambah/ubah/hapus
        ['Admin Demo',                'admin@pesisirtarakan.id',    'admin12345',  'admin'],     // lihat + tambah/ubah/hapus
        ['Pengamat Demo',             'viewer@pesisirtarakan.id',   'viewer123',   'viewer'],    // hanya lihat
    ];
}
// [SQL] Simpan akun demo; password disimpan sebagai HASH (password_hash), tidak pernah teks asli. ON DUPLICATE KEY = aman dijalankan berulang.
function seedDemoUsers(PDO $pdo): void {
    $st = $pdo->prepare('INSERT INTO users (nama, email, password_hash, role) VALUES (:n, :e, :p, :r)
        ON DUPLICATE KEY UPDATE nama = VALUES(nama), password_hash = VALUES(password_hash), role = VALUES(role)');
    foreach (demoAccounts() as [$nama, $email, $pass, $role]) {
        $st->execute(['n' => $nama, 'e' => $email, 'p' => password_hash($pass, PASSWORD_DEFAULT), 'r' => $role]);
    }
}
// [FUNGSI] Baca schema.sql, buang komentar, pecah per perintah (;) lalu jalankan satu per satu.
function importSchema(PDO $pdo): void {
    $sql = (string)file_get_contents(dirname(__DIR__, 2) . '/database/schema.sql');
    $sql = preg_replace('/^\s*--.*$/m', '', $sql);                 // buang baris komentar
    foreach (preg_split('/;\s*(?:\r?\n|$)/', $sql) as $stmt) {
        if (trim($stmt) !== '') $pdo->exec($stmt);
    }
}
/** Pastikan database + tabel + akun demo ada. Tidak menyentuh data bila semua sudah lengkap. */
// [FUNGSI] Impor skema hanya pada database kosong; skema parsial ditolak agar data yang ada tidak terhapus.
// Bila tabel users kosong setelah skema lengkap, isi akun demo.
function ensureInstalled(PDO $pdo): void {
    $need = ['users', 'bubu', 'pembacaan_sensor', 'tangkapan', 'statistik_bulanan'];
    $have = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    $missing = array_diff($need, $have);
    if ($missing) {
        if ($have) {
            throw new RuntimeException('Skema database tidak lengkap; tabel yang hilang: ' . implode(', ', $missing) . '. Perbaiki skema tanpa mengimpor ulang database.');
        }
        importSchema($pdo);
    }
    if ((int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() === 0) seedDemoUsers($pdo);
}
// [SQL] CREATE DATABASE IF NOT EXISTS. Nama database divalidasi huruf/angka/underscore (anti injeksi).
function createDatabaseIfMissing(array $cfg): void {
    $name = $cfg['name'];
    if (!preg_match('/^[A-Za-z0-9_]+$/', $name)) throw new RuntimeException('DB_NAME hanya boleh huruf/angka/underscore');
    $pdo = new PDO(sprintf('mysql:host=%s;port=%d;charset=utf8mb4', $cfg['host'], $cfg['port']), $cfg['user'], $cfg['pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 3]);
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
}
