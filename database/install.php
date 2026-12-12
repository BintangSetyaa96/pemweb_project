<?php
// Instal database lokal sekali jalan (CLI): php database/install.php
// Membuat database (jika belum ada), mengimpor schema.sql bila tabel belum lengkap, dan mengisi akun demo.
declare(strict_types=1);
// ============================================================================
// [FILE]   database/install.php
// [FUNGSI] (CLI) Instal database lokal sekali jalan: php database/install.php
// ============================================================================
// [SECURITY] Hanya CLI.
if (PHP_SAPI !== 'cli') { http_response_code(403); exit('CLI only'); }
require dirname(__DIR__) . '/api/lib/env.php';
require dirname(__DIR__) . '/api/lib/db.php';
loadEnvOrLocalDefaults(dirname(__DIR__) . '/.env');
// [SECURITY] Di production instalasi otomatis dinonaktifkan (impor schema.sql manual lewat phpMyAdmin).
if (($_ENV['APP_ENV'] ?? 'local') === 'production') exit("APP_ENV=production: instalasi otomatis dinonaktifkan. Impor schema.sql lewat phpMyAdmin.\n");
// [ALUR] db() membuat database + tabel + akun demo bila belum ada.
db();   // db() membuat database + tabel + akun demo bila belum ada
echo "Database '{$_ENV['DB_NAME']}' siap. Akun demo: operator@pesisirtarakan.id / operator123\n";
