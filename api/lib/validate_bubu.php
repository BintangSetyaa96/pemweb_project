<?php
declare(strict_types=1);
// ============================================================================
// [FILE]   api/lib/validate_bubu.php
// [FUNGSI] Validasi data bubu di SERVER (wajib: jangan percaya validasi browser). Gagal -> 422 + pesan per field.
// [CATATAN] Aturan harus sama dengan js/modules/validators.js.
// [MODUL]  Modul 6, 9, 11.
// ============================================================================
// Validasi server-side resource "bubu" (Modul 6 + 9 + 11). Frontend juga memvalidasi, tetapi
// server TIDAK boleh percaya validasi client. Gagal -> 422 {error:{fields:{...}}}.
// [KONSTANTA] Daftar penanggung jawab yang sah (whitelist).
const PENANGGUNG_JAWAB = ['Febryano Putra', 'Reza Randika', 'Ainur Rofiq', 'Ahmad Fauzan'];

// [FUNGSI] validateBubu(input, partial): partial=false untuk POST (field wajib harus ada); true untuk PATCH (hanya field yang dikirim dicek).
function validateBubu(array $in, bool $partial): array {
    // [FUNGSI] Pembantu: lempar exception berisi pesan error field.
    $bad = fn(string $msg) => throw new InvalidArgumentException($msg);
    // [VALIDASI] Pembantu tipe: text = harus string (di-trim); int = bilangan bulat rentang; num = angka rentang.
    $text = fn($v) => is_string($v) ? trim($v) : $bad('Harus berupa teks.');
    $int = fn($v, int $min, int $max, string $msg) =>
        (is_int($v) || (is_string($v) && trim($v) !== '') || is_float($v)) && ($i = filter_var($v, FILTER_VALIDATE_INT)) !== false && $i >= $min && $i <= $max ? $i : $bad($msg);
    $num = fn($v, float $min, float $max, string $msg) =>
        (is_int($v) || is_float($v) || (is_string($v) && is_numeric($v))) && (float)$v >= $min && (float)$v <= $max ? (float)$v : $bad($msg);

    // [VALIDASI] Aturan tiap field (nama field => fungsi pemeriksa yang mengembalikan nilai bersih).
    $rules = [
        // [VALIDASI] kode: TRK-01 s/d TRK-999.
        'kode' => fn($v) => preg_match('/^TRK-\d{2,3}$/', $text($v)) ? $text($v) : $bad('Kode harus berformat TRK-01.'),
        // [VALIDASI] lokasi: 3-100 karakter.
        'lokasi' => fn($v) => mb_strlen($text($v)) >= 3 && mb_strlen($text($v)) <= 100 ? $text($v) : $bad('Lokasi 3-100 karakter.'),
        // [VALIDASI] koordinat: lintang -90..90, bujur -180..180.
        'lintang' => fn($v) => $num($v, -90, 90, 'Lintang -90 sampai 90.'),
        'bujur' => fn($v) => $num($v, -180, 180, 'Bujur -180 sampai 180.'),
        // [VALIDASI] baterai: bulat 0-100.
        'baterai' => fn($v) => $int($v, 0, 100, 'Baterai 0-100.'),
        // Jadwal timer RTC DS3231, mis. "18:00–06:00" (en dash atau hyphen biasa)
        // [VALIDASI] jadwal_lampu: HH:MM–HH:MM.
        'jadwal_lampu' => fn($v) => preg_match('/^([01]\d|2[0-3]):[0-5]\d\s*[–-]\s*([01]\d|2[0-3]):[0-5]\d$/u', $text($v)) ? $text($v) : $bad('Format jadwal HH:MM–HH:MM, contoh 18:00–06:00.'),
        // Durasi nyala LED dalam jam, kelipatan desimal (mis. 10.5)
        // [VALIDASI] siklus: 1-24 jam (dibulatkan 1 desimal).
        'siklus' => fn($v) => round($num($v, 1, 24, 'Durasi nyala LED 1-24 jam.'), 1),
        // [VALIDASI] penanggung_jawab: harus ada di whitelist.
        'penanggung_jawab' => fn($v) => is_string($v) && in_array($v, PENANGGUNG_JAWAB, true) ? $v : $bad('Pilih penanggung jawab yang tersedia.'),
        // [VALIDASI] tanggal YYYY-MM-DD yang benar-benar ada di kalender, atau kosong.
        'pemeliharaan_berikutnya' => function ($v) use ($bad) {
            if ($v === null || $v === '') return null;
            $d = is_string($v) ? DateTime::createFromFormat('Y-m-d', $v) : false;
            return $d && $d->format('Y-m-d') === $v ? $v : $bad('Tanggal tidak valid (YYYY-MM-DD).');
        },
        // [VALIDASI] catatan: maksimal 500 karakter atau kosong.
        'catatan' => fn($v) => $v === null || $v === '' ? null : (is_string($v) && mb_strlen($v) <= 500 ? trim($v) : $bad('Catatan maksimal 500 karakter.')),
        // [VALIDASI] aktif: harus boolean; disimpan 1/0.
        'aktif' => fn($v) => is_bool($v) ? (int)$v : $bad('Aktif harus true/false.'),
    ];
    // [VALIDASI] Field wajib saat membuat data baru.
    $required = ['kode', 'lokasi', 'lintang', 'bujur', 'penanggung_jawab'];
    $out = []; $err = [];
    // [ALUR] Jalankan semua aturan, kumpulkan error. Hanya field yang dikenal yang lolos -> nama kolom SQL berasal dari whitelist ini (aman).
    foreach ($rules as $f => $rule) {
        if (!array_key_exists($f, $in)) { if (!$partial && in_array($f, $required, true)) $err[$f] = 'Wajib diisi.'; continue; }
        try { $out[$f] = $rule($in[$f]); } catch (InvalidArgumentException $e) { $err[$f] = $e->getMessage(); }
    }
    // [ERROR] Ada error -> 422 Unprocessable Entity beserta daftar field bermasalah.
    if ($err) fail(422, 'Data tidak valid', $err);
    return $out;
}
