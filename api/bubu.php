<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/bubu.php
// [FUNGSI] Endpoint utama CRUD unit bubu: GET (daftar/detail), POST (tambah), PATCH/PUT (ubah), DELETE (hapus).
// [AKSES]  Lihat = semua role login. Tambah/ubah/hapus = petugas & admin + token CSRF. Viewer -> 403.
// [MODUL]  Modul 9, 11, 12, 13.
// ============================================================================
// Resource utama CRUD: unit bubu LACUBA (Modul 11). Hak akses (Modul 12): lihat = semua role login;
// tambah/ubah/hapus = petugas & admin (viewer -> 403) + token CSRF.
// [IMPORT] Bootstrap + validasi + repository bubu.
require __DIR__ . '/bootstrap.php';
require __DIR__ . '/lib/validate_bubu.php';
require __DIR__ . '/repo/bubu_repo.php';

// [API] Method yang didukung; selain itu 405.
$m = allow(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
// [SECURITY] Hak akses: GET cukup login; selain GET wajib role petugas/admin DAN token CSRF valid.
if ($m === 'GET') requireRole(ROLES_READ);
else { requireRole(ROLES_WRITE); requireCsrf(); }
// [VALIDASI] ?id= opsional (dipakai detail/ubah/hapus).
$id = idParam();

// [READ] Tanpa id = daftar dengan ?q (cari), ?aktif (filter), ?page, ?limit (maks 50) + meta pagination. Dengan id = satu data (404 bila tidak ada).
if ($m === 'GET') {
    if ($id !== null) send(200, ['data' => bubuFind($id) ?? fail(404, 'Bubu tidak ditemukan')]);
    $limit = min(50, max(1, (int)($_GET['limit'] ?? 5)));
    $page = max(1, (int)($_GET['page'] ?? 1));
    $aktif = null;
    if (($_GET['aktif'] ?? '') !== '') {
        if (!in_array($_GET['aktif'], ['0', '1'], true)) fail(400, 'Parameter aktif harus 0 atau 1');
        $aktif = (int)$_GET['aktif'];
    }
    $q = $_GET['q'] ?? '';
    if (!is_string($q)) fail(400, 'Parameter q tidak valid');
    [$data, $total] = bubuList(trim($q), $aktif, $page, $limit);
    // [UPDATE] PATCH/PUT -> validasi sebagian -> UPDATE -> 200 + data terbaru.
    send(200, ['data' => $data, 'meta' => ['page' => $page, 'limit' => $limit, 'total' => $total, 'pages' => max(1, (int)ceil($total / $limit))]]);
}
// [ALUR] Bagian mengubah data. Validasi dilakukan validateBubu() sebelum menyentuh database.
try {
    // [CREATE] POST -> validasi lengkap -> INSERT -> 201 Created + data baru.
    if ($m === 'POST') send(201, ['data' => bubuCreate(validateBubu(jsonBody(), false))]);
    // [VALIDASI] Ubah/hapus wajib ber-id dan datanya harus ada (404).
    if ($id === null) fail(400, 'Parameter id wajib diisi');
    if (bubuFind($id) === null) fail(404, 'Bubu tidak ditemukan');
    // [DELETE] DELETE -> 204 No Content.
    if ($m === 'DELETE') { bubuDelete($id); send(204); }
    send(200, ['data' => bubuUpdate($id, validateBubu(jsonBody(), true))]);   // PATCH/PUT
// [ERROR] Kode SQLSTATE 23000 = pelanggaran constraint: kode duplikat (UNIQUE) -> 422; hapus bubu yang punya tangkapan (FK) -> 409. Lainnya dilempar ke penangkap 500.
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {            // pelanggaran constraint (UNIQUE kode / FK tangkapan)
        if ($m === 'DELETE') fail(409, 'Bubu masih memiliki data tangkapan');
        fail(422, 'Data tidak valid', ['kode' => 'Kode sudah digunakan.']);
    }
    throw $e;
}
