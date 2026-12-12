<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/lib/db.php
// [FUNGSI] Koneksi database memakai PDO (satu koneksi dipakai bersama) + setup otomatis khusus lokal.
// [MODUL]  Modul 10 (PDO & database).
// ============================================================================
// [IMPORT] Pustaka instalasi otomatis (buat database, tabel, akun demo).
require_once __DIR__ . '/install.php';

// [FUNGSI] dbConnect(config): buat koneksi PDO. Opsi: error sebagai exception, hasil array asosiatif, prepared statement NATIVE (anti SQL injection), timeout 3 detik.
function dbConnect(array $c): PDO {
    $opt = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_TIMEOUT => 3];
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['host'], $c['port'], $c['name']);
    try {
        return new PDO($dsn, $c['user'], $c['pass'], $opt);
    } catch (PDOException $e) {
        // [ALUR] Error 1049 (database belum ada) -> hanya di lokal: buat database lalu sambung ulang.
        if (!(autoSetupAllowed() && (int)($e->errorInfo[1] ?? 0) === 1049)) throw $e;   // 1049 = database belum ada
        createDatabaseIfMissing($c);
        return new PDO($dsn, $c['user'], $c['pass'], $opt);
    }
}
// [FUNGSI] db(): kembalikan koneksi PDO tunggal (static). Dipanggil semua repository.
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    // [KONFIGURASI] Ambil host/nama/user/password dari .env.
    if (!array_key_exists('DB_PASS', $_ENV)) throw new RuntimeException('DB_PASS belum didefinisikan pada .env');
    $port = filter_var($_ENV['DB_PORT'] ?? '3306', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]);
    if ($port === false) throw new RuntimeException('DB_PORT harus berupa angka antara 1 dan 65535');
    $cfg = ['host' => envRequired('DB_HOST'), 'port' => $port, 'name' => envRequired('DB_NAME'), 'user' => envRequired('DB_USER'), 'pass' => (string)$_ENV['DB_PASS']];
    try {
        $pdo = dbConnect($cfg);
    } catch (PDOException $first) {
        // Khusus development lokal: bila .env tidak cocok (mis. .env bawaan hosting), coba pengaturan standar Laragon.
        // [ALUR] Khusus lokal: bila .env tidak cocok (mis. .env hosting), coba default Laragon; bila tetap gagal, lempar error aslinya.
        $laragon = ['host' => '127.0.0.1', 'port' => 3306, 'name' => 'pemweb_obe', 'user' => 'root', 'pass' => ''];
        if (!autoSetupAllowed() || $laragon === $cfg) throw $first;
        try { $pdo = dbConnect($laragon); } catch (PDOException) { throw $first; }
        error_log('db(): .env tidak cocok untuk lokal, memakai default Laragon. Penyebab: ' . $first->getMessage());
    }
    // [ALUR] Lokal saja: pastikan tabel & akun demo ada (tidak menyentuh data yang sudah lengkap).
    if (autoSetupAllowed()) ensureInstalled($pdo);                                       // hanya development lokal
    return $pdo;
}
