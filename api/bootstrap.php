<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/bootstrap.php
// [FUNGSI] "Pintu masuk bersama" semua endpoint (di-require paling awal): pengaturan error, header keamanan, .env, dan session.
// [MODUL]  Modul 9 (struktur backend), Modul 12 (session), Modul 13 (keamanan).
// ============================================================================
// Error tidak boleh tampil ke client (merusak JSON & membocorkan path/stack trace); dicatat di log server saja.
// [SECURITY] Error PHP TIDAK ditampilkan ke browser (bisa membocorkan path/stack trace dan merusak JSON); dicatat di log server.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

// [IMPORT] Muat pustaka kecil: env (baca .env), db (koneksi PDO), http (helper respons, auth, CSRF).
require __DIR__ . '/lib/env.php';
require __DIR__ . '/lib/db.php';
require __DIR__ . '/lib/http.php';

// [API] Header respons standar JSON + header keamanan: nosniff, anti-iframe (clickjacking), referrer terbatas, tanpa cache.
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

// Boundary error: detail dicatat di log server, client hanya menerima pesan generik (500).
// Didaftarkan SEBELUM loadEnv() supaya kegagalan konfigurasi pun tidak membocorkan detail.
// [ERROR] Penangkap semua error tak terduga: detail ke log server, client hanya dapat pesan generik 500 (detail "debug" hanya saat localhost).
set_exception_handler(function (Throwable $e): void {
    error_log($e::class . ': ' . $e->getMessage());
    $body = ['code' => 500, 'message' => 'Terjadi kesalahan pada server', 'fields' => (object)[]];
    // Hanya saat dibuka dari komputer lokal (bukan production): tampilkan penyebab agar mudah di-debug
    if (($_ENV['APP_ENV'] ?? '') !== 'production' && isLocalRequest()) $body['debug'] = $e->getMessage();
    send(500, ['error' => $body]);
});

// [KONFIGURASI] Baca kredensial database dari .env (atau default Laragon bila lokal & .env tidak ada).
loadEnvOrLocalDefaults(dirname(__DIR__) . '/.env');

// Session aman (Modul 12): HttpOnly, SameSite=Lax, Secure otomatis saat HTTPS, strict mode
// [SECURITY] Deteksi HTTPS agar cookie session otomatis berflag Secure di hosting.
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
// [SECURITY] strict mode: PHP menolak session-id buatan penyerang yang belum pernah dikeluarkan server.
ini_set('session.use_strict_mode', '1');
// [SECURITY] Cookie session: HttpOnly (tak terbaca JavaScript), SameSite=Lax (mengurangi CSRF), Secure bila HTTPS.
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
// [ALUR] Mulai/lanjutkan session. Data login ada di $_SESSION["user"].
session_start();

// Sesi kedaluwarsa bila tidak aktif > 2 jam
// [KONSTANTA] Batas tidak aktif 2 jam; lewat itu session dibuang dan user harus login ulang.
const SESSION_IDLE_SECONDS = 7200;
if (isset($_SESSION['last_seen']) && time() - (int)$_SESSION['last_seen'] > SESSION_IDLE_SECONDS) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['last_seen'] = time();
