// ============================================================================
// [FILE]   js/pages/pemantauan.js
// [FUNGSI] Halaman Pemantauan Alat: pilih unit bubu (tab/peta) lalu lihat baterai, relay, timer RTC, posisi, servis, dan riwayat sensor ESP32.
// [MODUL]  Modul 5 (DOM, event) dan Modul 11 (Read dari API).
// ============================================================================
// [IMPORT] Klien API, layout, peta, helper DOM/format.
import { api } from '../modules/api.js';
import { mountShell } from '../modules/layout.js';
import { renderPeta } from '../modules/peta.js';
import { $, h, setState, badge, bar, fmt, tglLabel } from '../modules/utils.js';

// [SECURITY] Wajib login; bila tidak, diarahkan ke halaman login.
await mountShell();
// [STATE] list = semua bubu, selected = id bubu yang sedang ditampilkan.
let list = [], selected = null;

// [FUNGSI] init(): ambil daftar bubu; pilih bubu dari hash URL (#TRK-02) atau yang pertama.
async function init() {
  setState('Memuat daftar unit bubu LACUBA...');
  try {
    ({ data: list } = await api.bubu.list({ limit: 50 }));
    selected = list.find(r => '#' + r.kode === location.hash)?.id ?? list[0]?.id;
    if (selected) await show(selected);
    else setState('Belum ada unit bubu terdaftar. Tambahkan lewat Manajemen Alat.');
  } catch (e) {
    setState(e.message, init);
  }
}

// [UI] Tab pemilih unit. aria-selected menandai tab aktif. Klik tab mengubah hash URL (bisa di-bookmark).
function renderTabs() {
  $('#tabs').replaceChildren(...list.map(r => h('button', {
    type: 'button', role: 'tab', 'aria-selected': String(r.id === selected),
    onclick: () => { location.hash = r.kode; show(r.id); },
  }, h('b', {}, r.kode), h('br'), h('small', {}, `${r.lokasi} · ${r.aktif ? 'Aktif' : 'Nonaktif'}`))));
}

// [FUNGSI] show(id): ambil telemetri bubu (GET api/sensor.php) lalu isi seluruh panel.
async function show(id) {
  selected = id;
  renderTabs();
  setState('Memuat telemetri ESP32...');
  try {
    const { data } = await api.sensor(id);
    setState('');
    // [STATE] r = data bubu, s = pembacaan sensor terbaru.
    const r = data.bubu, s = data.pembacaan[0];

    $('#judul-bubu').textContent = `${r.kode} · ${r.lokasi}`;
    $('#status-bubu').replaceChildren(badge(r.aktif));

    // [FUNGSI] metrik(): membuat kartu angka kecil (judul, nilai, catatan).
    const metrik = (label, nilai, note) => h('article', { class: 'card stat' },
      h('span', { class: 'muted' }, label),
      h('b', {}, nilai),
      h('small', {}, note)
    );

    // [UI] 4 kartu: baterai, status relay 3V, timer RTC DS3231, LED underwater.
    $('#metrik').replaceChildren(
      metrik('Baterai 18650 (4 slot)', `${r.baterai}%`, s ? `Tegangan ${fmt(s.tegangan, 2)} V` : 'Belum ada pembacaan'),
      metrik('Status Relay 3V', r.aktif ? 'ON (Tertutup)' : 'OFF (Terbuka)', 'Switch On/Off & PCB aktif'),
      metrik('Timer RTC DS3231', r.jadwal_lampu ?? '18:00–06:00', `Siklus nyala ${r.siklus ?? 11} jam/malam`),
      metrik('LED Underwater', r.aktif ? 'Menyala' : 'Padam', 'Kontrol mikrokontroler ESP32')
    );

    // [UI] Teks koordinat + peta dengan bubu terpilih disorot; klik titik lain berpindah unit.
    $('#gps-teks').textContent = `Titik Bubu · Lintang ${r.lintang.toFixed(4)}° LU · Bujur ${r.bujur.toFixed(4)}° BT`;
    renderPeta($('#peta'), list, {
      selectedId: id,
      onSelect: i => {
        const t = list.find(x => x.id === i);
        location.hash = t.kode;
        show(i);
      }
    });

    // [UI] Panel daya: persen baterai, tegangan pack, arus beban LED.
    $('#daya').replaceChildren(
      h('h2', {}, 'Daya Baterai & Kontrol LACUBA'),
      h('b', { style: 'font-size:1.8rem;display:block' }, `${r.baterai}%`),
      bar(r.baterai),
      h('p', { class: 'row', style: 'margin-top:.75rem' },
        h('span', {}, `Tegangan Pack: ${s ? fmt(s.tegangan, 2) : '-'} V`),
        h('span', {}, `Arus Beban LED: ${s ? fmt(s.arus_masuk, 2) : '-'} A`)
      ),
      h('p', { class: 'muted' }, `Modul: ESP32, RTC DS3231 (${r.jadwal_lampu ?? '18:00–06:00'} WITA), Relay 3V, Baterai 18650 (4 slot), LED Underwater, Switch On/Off, PCB & Kabel Jumper.`)
    );

    // [UI] Panel jadwal servis berikutnya + catatan pemeliharaan.
    $('#servis').replaceChildren(
      h('h2', {}, `Servis berikutnya · ${tglLabel(r.pemeliharaan_berikutnya)}`),
      h('p', { class: 'muted' }, r.catatan ?? 'Belum ada catatan pemeliharaan.'),
      h('a', { href: 'manajemen.html' }, 'Buka Manajemen Alat')
    );

    // [UI] Tabel riwayat pembacaan sensor (3 terbaru); pesan khusus bila belum ada log.
    $('#riwayat-note').textContent = `${r.kode} · log pengiriman data ESP32 tiap 5 menit`;
    $('#riwayat').replaceChildren(...(data.pembacaan.length ? data.pembacaan.map(p => h('tr', {},
      h('td', {}, p.waktu.slice(0, 16).replace(' ', ' · ')),
      h('td', { class: 'num' }, `${p.baterai}%`),
      h('td', { class: 'num' }, `${fmt(p.suhu_air, 1)} °C`),
      h('td', { class: 'num' }, `${fmt(p.kedalaman, 1)} m`),
      h('td', {}, h('span', { class: 'badge' }, p.kualitas))
    )) : [h('tr', {}, h('td', { colspan: 5 }, 'Belum ada log telemetri ESP32.'))]));
  } catch (e) {
    // [ERROR] Gagal memuat telemetri: tampilkan pesan + tombol coba lagi.
    setState(e.message, () => show(id));
  }
}

// [EVENT] Tombol "Segarkan data" memuat ulang unit terpilih.
$('#btn-refresh').addEventListener('click', () => selected && show(selected));
// [ALUR] Mulai: muat daftar unit saat halaman dibuka.
init();