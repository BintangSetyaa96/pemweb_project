<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/health.php
// [FUNGSI] Endpoint cek kesehatan: memastikan PHP berjalan. Tanpa login & tanpa database. Dipakai untuk uji cepat setelah deploy.
// [MODUL]  Modul 9.
// ============================================================================
// Endpoint cek kesehatan (Modul 9): tidak butuh login, tidak membuka koneksi database.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
// [API] Hanya GET (selain itu 405).
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { header('Allow: GET'); http_response_code(405); echo json_encode(['error' => ['code' => 405, 'message' => 'Method tidak diizinkan']]); exit; }
echo json_encode(['status' => 'ok', 'time' => date('c')]);
