<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/sensor.php
// [FUNGSI] GET ?id= -> data satu bubu + 3 pembacaan sensor ESP32 terbaru (baterai, suhu air, kedalaman, tegangan, arus).
// [MODUL]  Modul 11.
// ============================================================================
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/repo/bubu_repo.php';
// [SECURITY] Hanya untuk user yang sudah login (semua role boleh melihat).
requireRole(ROLES_READ); allow(['GET']);
// [VALIDASI] id wajib; bubu harus ada (404).
$id = idParam() ?? fail(400, 'Parameter id wajib diisi');
$r = bubuFind($id) ?? fail(404, 'Bubu tidak ditemukan');
// [SQL] 3 pembacaan terbaru (ORDER BY waktu DESC LIMIT 3) memakai prepared statement.
$s = db()->prepare('SELECT waktu, baterai, suhu_air, kedalaman, tegangan, arus_masuk, kualitas FROM pembacaan_sensor WHERE bubu_id = :id ORDER BY waktu DESC LIMIT 3');
$s->execute(['id' => $id]);
// [FUNGSI] Ubah tipe angka dari string ke int/float agar JSON bertipe benar.
$rows = array_map(fn($x) => [
    'baterai' => (int)$x['baterai'], 'suhu_air' => (float)$x['suhu_air'], 'kedalaman' => (float)$x['kedalaman'],
    'tegangan' => (float)$x['tegangan'], 'arus_masuk' => (float)$x['arus_masuk'],
] + $x, $s->fetchAll());
// [API] Respons: {data:{bubu, pembacaan:[...]}}.
send(200, ['data' => ['bubu' => $r, 'pembacaan' => $rows]]);
