// ============================================================================
// [FILE]   js/pages/laporan.js
// [FUNGSI] Halaman Laporan Tangkapan: ringkasan bulanan, grafik tren (SVG), log nelayan, dan ekspor Excel (.xlsx).
// [ALUR]   Pilih periode -> load(bulan) -> GET api/laporan.php -> render() isi kartu, grafik, tabel.
// [MODUL]  Modul 5 (DOM), Modul 11 (Read dari API).
// ============================================================================
// [IMPORT] Klien API, layout, pembuat grafik, helper DOM/format, esc() untuk ekspor.
import { api } from '../modules/api.js';
import { mountShell } from '../modules/layout.js';
import { chart } from '../modules/chart.js';
import { $, h, setState, fmt, bulanLabel, tglLabel, esc } from '../modules/utils.js';

// [SECURITY] Wajib login.
await mountShell();
// [STATE] current = data laporan periode yang sedang tampil (dipakai ekspor Excel).
let current = null;

// [FUNGSI] load(bulan): ambil laporan periode (default 2026-10) dari API, tampilkan memuat/error.
async function load(bulan = '2026-10') {
  setState('Memuat laporan...');
  try {
    const { data } = await api.laporan(bulan);
    setState('');
    current = data;
    render(data);
  } catch (e) {
    setState(e.message, () => load(bulan));
  }
}

// [FUNGSI] render(d): mengisi seluruh halaman dari data laporan.
function render(d) {
  // [UI] Dropdown periode dibuat dari daftar bulan pada seri data.
  const sel = $('#periode');
  sel.replaceChildren(...d.seri.map(s => h('option', { value: s.bulan, ...(s.bulan === d.bulan ? { selected: true } : {}) }, bulanLabel(s.bulan))));
  const label = bulanLabel(d.bulan);
  $('#l-total-label').textContent = `Total tangkapan ${label}`;
  $('#l-total').textContent = `${fmt(d.total_kg)} kg`;
  // [FUNGSI] Persentase naik/turun dibanding bulan sebelumnya (null bila tidak ada pembanding).
  const pct = d.total_sebelumnya ? ((d.total_kg - d.total_sebelumnya) / d.total_sebelumnya * 100) : null;
  $('#l-total-note').textContent = pct === null ? 'Tidak ada pembanding' : `${pct >= 0 ? '↑' : '↓'} ${fmt(Math.abs(pct), 1)}% dari bulan sebelumnya · ${fmt(d.total_sebelumnya)} kg`;
  $('#l-pad').textContent = d.kepadatan;
  $('#l-pad-note').textContent = `ekor/100 m³${d.kepadatan_sebelumnya ? ` · sebelumnya ${d.kepadatan_sebelumnya}` : ''}`;
  $('#l-trip').textContent = `${d.trip} trip`;
  $('#l-trip-note').textContent = `${d.nelayan} nelayan`;

  // [UI] Dua grafik SVG: tren kepadatan ikan (garis) dan hasil tangkapan per bulan (batang).
  const labels = d.seri.map(s => bulanLabel(s.bulan).split(' ')[0]);
  chart($('#chart-pad'), 'line', labels, d.seri.map(s => s.kepadatan), 'Tren kepadatan ikan per bulan');
  chart($('#chart-kg'), 'bar', labels, d.seri.map(s => s.total_kg), 'Hasil tangkapan per bulan dalam kilogram');

  // [UI] Kalimat insight otomatis (meningkat/menurun beserta selisih kg).
  const ins = $('#insight');
  ins.hidden = pct === null;
  if (pct !== null) ins.textContent = `Hasil ${label} ${pct >= 0 ? 'meningkat' : 'menurun'} ${fmt(Math.abs(pct), 1)}%. Selisih ${fmt(Math.abs(d.total_kg - d.total_sebelumnya))} kg dibanding bulan sebelumnya. Estimasi bukan jaminan hasil tangkapan.`;

  // [UI] Tabel log tangkapan; bila kosong tampil pesan "Belum ada catatan tangkapan".
  $('#log').replaceChildren(...(d.log.length ? d.log.map(r => h('tr', {},
    h('td', {}, tglLabel(r.tanggal)),
    h('td', {}, h('b', {}, r.nelayan), h('br'), h('small', {}, r.kapal)),
    h('td', {}, `${r.kode} · ${r.lokasi}`),
    h('td', {}, r.jenis_ikan),
    h('td', { class: 'num' }, h('b', {}, fmt(r.berat_kg)))
  )) : [h('tr', {}, h('td', { colspan: 5 }, 'Belum ada catatan tangkapan pada periode ini.'))]));

  $('#log-count').textContent = `${d.log.length} catatan · ${label}`;
  $('#log-total').textContent = `Total ${fmt(d.total_kg)} kg`;
}

// [EVENT] Ganti periode -> muat laporan bulan itu.
$('#periode').addEventListener('change', e => load(e.target.value));

// [EVENT] [EKSPOR] Tombol Ekspor Excel: bila library XLSX termuat dibuat .xlsx berformat; bila offline, fallback ke .xls (tabel HTML).
$('#btn-excel').addEventListener('click', () => {
  if (!current?.log.length) return setState('Tidak ada data untuk diekspor.');

  const label = bulanLabel(current.bulan);

  // [KONSTANTA] Gaya sel Excel (border, judul, header, angka, baris total) agar laporan rapi.
  const borderAll = {
    top: { style: 'thin', color: { rgb: '334155' } },
    bottom: { style: 'thin', color: { rgb: '334155' } },
    left: { style: 'thin', color: { rgb: '334155' } },
    right: { style: 'thin', color: { rgb: '334155' } }
  };

  const styleTitle = {
    font: { bold: true, sz: 13, color: { rgb: '0F172A' } },
    alignment: { vertical: 'center' }
  };

  const styleSubTitle = {
    font: { italic: true, sz: 10, color: { rgb: '475569' } },
    alignment: { vertical: 'center' }
  };

  const styleHeader = {
    font: { bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '0F766E' } },
    border: borderAll,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true }
  };

  const styleLabelInfo = {
    font: { bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F1F5F9' } },
    border: borderAll,
    alignment: { vertical: 'center' }
  };

  const styleCellText = {
    border: borderAll,
    alignment: { vertical: 'center', wrapText: true }
  };

  const styleCellCenter = {
    border: borderAll,
    alignment: { horizontal: 'center', vertical: 'center' }
  };

  const styleCellNum = {
    border: borderAll,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0'
  };

  const styleTotalRow = {
    font: { bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'CCFBF1' } },
    border: borderAll,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0'
  };

  // [ALUR] Jalur utama: susun lembar kerja (judul, ringkasan periode, tabel log, baris total) -> tulis file .xlsx.
  if (window.XLSX) {
    const wb = XLSX.utils.book_new();

    // [FUNGSI] wsData = array baris sheet: judul, ringkasan, header kolom, lalu tiap catatan.
    const wsData = [
      [{ v: 'LAPORAN HASIL TANGKAPAN NELAYAN — BUBU LACUBA PESISIR TARAKAN', s: styleTitle }],
      [{ v: 'Sistem Informasi Pemantauan dan Manajemen Alat Pemanggil Ikan Berbasis Web di Perairan Pesisir Tarakan', s: styleSubTitle }],
      [],
      [{ v: 'RINGKASAN PERIODE', s: styleHeader }, { v: 'KETERANGAN', s: styleHeader }],
      [{ v: 'Periode Laporan', s: styleLabelInfo }, { v: label, s: styleCellText }],
      [{ v: 'Teknologi Perangkat', s: styleLabelInfo }, { v: 'Bubu LACUBA (ESP32, RTC DS3231, Relay 3V, Baterai 18650 4 Slot, LED Underwater)', s: styleCellText }],
      [{ v: 'Total Tangkapan (kg)', s: styleLabelInfo }, { v: current.total_kg, s: styleCellNum }],
      [{ v: 'Estimasi Kepadatan (ekor/100 m³)', s: styleLabelInfo }, { v: current.kepadatan, s: styleCellNum }],
      [{ v: 'Jumlah Trip / Nelayan', s: styleLabelInfo }, { v: `${current.trip} trip (${current.nelayan} nelayan)`, s: styleCellText }],
      [],
      [
        { v: 'No', s: styleHeader },
        { v: 'Tanggal', s: styleHeader },
        { v: 'Nama Nelayan', s: styleHeader },
        { v: 'Perahu / Armada', s: styleHeader },
        { v: 'Kode Unit', s: styleHeader },
        { v: 'Lokasi Bubu', s: styleHeader },
        { v: 'Jenis Ikan', s: styleHeader },
        { v: 'Berat (kg)', s: styleHeader }
      ]
    ];

    current.log.forEach((r, i) => {
      wsData.push([
        { v: i + 1, s: styleCellCenter },
        { v: r.tanggal, s: styleCellCenter },
        { v: r.nelayan, s: styleCellText },
        { v: r.kapal, s: styleCellText },
        { v: r.kode, s: styleCellCenter },
        { v: r.lokasi, s: styleCellText },
        { v: r.jenis_ikan, s: styleCellText },
        { v: r.berat_kg, s: styleCellNum }
      ]);
    });

    wsData.push([
      { v: '', s: styleTotalRow },
      { v: '', s: styleTotalRow },
      { v: '', s: styleTotalRow },
      { v: '', s: styleTotalRow },
      { v: '', s: styleTotalRow },
      { v: '', s: styleTotalRow },
      { v: 'TOTAL TANGKAPAN (KG)', s: styleTotalRow },
      { v: current.total_kg, s: styleTotalRow }
    ]);

    // [FUNGSI] Pasang sel gabungan (merge), lebar kolom, dan tinggi baris, lalu simpan file.
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    const lastRowIdx = wsData.length - 1;
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
      { s: { r: lastRowIdx, c: 0 }, e: { r: lastRowIdx, c: 6 } }
    ];

    ws['!cols'] = [
      { wch: 32 },
      { wch: 24 },
      { wch: 22 },
      { wch: 20 },
      { wch: 13 },
      { wch: 24 },
      { wch: 18 },
      { wch: 16 }
    ];

    ws['!rows'] = [
      { hpt: 24 },
      { hpt: 18 },
      { hpt: 10 },
      { hpt: 22 },
      { hpt: 20 },
      { hpt: 20 },
      { hpt: 20 },
      { hpt: 20 },
      { hpt: 20 },
      { hpt: 12 },
      { hpt: 24 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Laporan Tangkapan');
    XLSX.writeFile(wb, `Laporan-Tangkapan-Bubu-LACUBA-${current.bulan}.xlsx`);
  } else {
    // [SECURITY] Pada fallback ini data disisipkan ke string HTML, maka semua nilai di-esc() agar tidak ada injeksi.
    // Fallback otomatis ke .xls jika offline
    let html = '<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;">';
    html += '<tr style="background:#0F766E;color:#FFFFFF;font-weight:bold;"><th>No</th><th>Tanggal</th><th>Nama Nelayan</th><th>Perahu / Armada</th><th>Kode Unit</th><th>Lokasi Bubu</th><th>Jenis Ikan</th><th>Berat (kg)</th></tr>';
    current.log.forEach((r, i) => {
      html += `<tr><td align="center">${i + 1}</td><td align="center">${esc(r.tanggal)}</td><td>${esc(r.nelayan)}</td><td>${esc(r.kapal)}</td><td align="center">${esc(r.kode)}</td><td>${esc(r.lokasi)}</td><td>${esc(r.jenis_ikan)}</td><td align="right">${esc(r.berat_kg)}</td></tr>`;
    });
    html += `<tr style="background:#CCFBF1;font-weight:bold;"><td colspan="7" align="right">TOTAL TANGKAPAN (KG)</td><td align="right">${current.total_kg}</td></tr></table>`;

    const a = h('a', {
      href: URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel' })),
      download: `Laporan-Tangkapan-Bubu-LACUBA-${current.bulan}.xls`
    });
    a.click();
    URL.revokeObjectURL(a.href);
  }
});

// [ALUR] Mulai: muat laporan periode default.
load();