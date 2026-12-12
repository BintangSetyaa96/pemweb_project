<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/lib/env.php
// [FUNGSI] Membaca file .env (kredensial/konfigurasi rahasia) dan menentukan apakah request berasal dari komputer lokal.
// [MODUL]  Modul 9 (konfigurasi environment).
// ============================================================================
// Pemuat .env sederhana (tanpa Composer). Boleh diganti vlucas/phpdotenv (Modul 9).
// [FUNGSI] loadEnv(file): baca baris KUNCI=NILAI ke $_ENV (abaikan komentar #, dukung tanda kutip). Error bila file tidak ada.
function loadEnv(string $file): void {
    if (!is_file($file)) throw new RuntimeException('File .env belum ada. Salin dari .env.example');
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) continue;
        [$k, $v] = explode('=', $line, 2);
        $v = trim($v);
        // Nilai boleh diberi tanda kutip: DB_PASS="abc#123"
        if (strlen($v) >= 2 && ($v[0] === '"' || $v[0] === "'") && $v[-1] === $v[0]) $v = substr($v, 1, -1);
        $_ENV[trim($k)] = $v;
    }
}
// [FUNGSI] envRequired(kunci): ambil nilai wajib; lempar error bila kosong.
function envRequired(string $key): string {
    $v = $_ENV[$key] ?? '';
    if ($v === '') throw new RuntimeException("Konfigurasi {$key} belum diisi pada .env");
    return $v;
}

// True bila request datang dari mesin lokal (localhost / 127.0.0.1 / *.test milik Laragon). Dipakai untuk fitur khusus development.
// [FUNGSI] true bila diakses lewat localhost / 127.0.0.1 / *.test (Laragon). Dasar fitur khusus development.
function isLocalRequest(): bool {
    $host = strtolower(preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? '')));
    return in_array($host, ['localhost', '127.0.0.1', '[::1]', '::1'], true) || str_ends_with($host, '.test') || str_ends_with($host, '.localhost');
}
// Pemuat konfigurasi: pakai .env bila ada. Bila tidak ada DAN dijalankan secara lokal (Laragon/CLI), pakai default Laragon
// supaya aplikasi langsung bisa dibuka. Di hosting (non-lokal) .env tetap wajib.
// [FUNGSI] Pakai .env bila ada; bila tidak ada dan akses lokal -> default Laragon (root tanpa password). Di hosting .env tetap wajib.
function loadEnvOrLocalDefaults(string $file): void {
    if (is_file($file)) { loadEnv($file); return; }
    if (PHP_SAPI !== 'cli' && !isLocalRequest()) throw new RuntimeException('File .env belum ada. Salin dari .env.example');
    $_ENV += ['APP_ENV' => 'local', 'DB_HOST' => '127.0.0.1', 'DB_NAME' => 'pemweb_obe', 'DB_USER' => 'root', 'DB_PASS' => ''];
}
// Setup otomatis (buat database, impor skema, isi akun demo) hanya untuk development lokal, tidak pernah di production/hosting.
// [SECURITY] Izin setup otomatis/debug: hanya bila APP_ENV bukan production DAN akses lokal. Di hosting otomatis mati.
function autoSetupAllowed(): bool {
    return ($_ENV['APP_ENV'] ?? 'local') !== 'production' && (PHP_SAPI === 'cli' || isLocalRequest());
}
