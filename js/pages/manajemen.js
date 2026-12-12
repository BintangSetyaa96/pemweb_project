// ============================================================================
// [FILE]   js/pages/manajemen.js
// [FUNGSI] Halaman Manajemen Alat = CRUD unit bubu: tabel (Read) + form Tambah (Create) / Edit (Update) + tombol Hapus (Delete) + cari, filter, pagination.
// [ALUR]   Aksi user -> validateBubu() -> api.bubu.* -> PHP -> MySQL -> load() memuat ulang tabel.
// [MODUL]  Modul 6 (form), Modul 11 (CRUD full-stack), Modul 12 (UI sesuai hak akses).
// ============================================================================
// Modul 11: CRUD full-stack (UI -> API -> DB) + search/filter/pagination + validasi
// [IMPORT] Klien API, layout, validator, dan helper DOM.
import { api } from '../modules/api.js';
import { mountShell } from '../modules/layout.js';
import { PJ, validateBubu, showErrors } from '../modules/validators.js';
import { $, h, setState, badge, debounce, tglLabel } from '../modules/utils.js';

// [SECURITY] Wajib login; mountShell mengembalikan user (nama, role).
const user = await mountShell();
// [SECURITY] Role viewer = hanya lihat. UI disesuaikan, tetapi penegak aturan yang sebenarnya adalah server (balas 403).
const readOnly = user.role === 'viewer';   // UI mengikuti hak akses; penegakan sebenarnya di server (403)
// [DOM] Elemen form dan area status pesan.
const form = $('#form-bubu'), status = $('#form-status');
// [STATE] Kondisi tampilan: halaman aktif, kata kunci cari, filter status, jumlah halaman.
const state = { page: 1, q: '', aktif: '', pages: 1 };
// [UI] Isi dropdown penanggung jawab dari daftar PJ.
$('#penanggung_jawab').replaceChildren(...PJ.map(n => h('option', { value: n }, n)));
// [SECURITY] Viewer: semua kolom form dinonaktifkan, tombol Tambah disembunyikan.
if (readOnly) {
  form.querySelectorAll('input, select, textarea, button').forEach(el => { el.disabled = true; });
  $('#btn-tambah').hidden = true;
  status.textContent = 'Akun Anda hanya dapat melihat data (peran: viewer).';
}

// [FUNGSI] [READ] load(): ambil 5 data per halaman sesuai cari/filter/halaman, lalu gambar tabel; terakhir ambil semua data untuk agenda servis.
async function load() {
  setState('Memuat data...');
  try {
    const { data, meta } = await api.bubu.list({ q: state.q, aktif: state.aktif, page: state.page, limit: 5 });
    setState(''); state.pages = meta.pages;
    if (state.page > meta.pages) { state.page = meta.pages; return load(); }
    renderTable(data, meta);
    const all = await api.bubu.listAll();                                 // agenda dari seluruh data
    renderAgenda(all);
  } catch (e) { setState(e.message, load); }
}
// [UI] Gambar tabel: kode, lokasi, baterai, saklar aktivasi, tombol Edit/Hapus. Info total & nomor halaman + status tombol Prev/Next.
function renderTable(rows, meta) {
  $('#total-info').textContent = `${meta.total} perangkat`;
  $('#page-info').textContent = `Halaman ${meta.page} dari ${meta.pages}`;
  $('#btn-prev').disabled = meta.page <= 1; $('#btn-next').disabled = meta.page >= meta.pages;
  $('#tabel').replaceChildren(...(rows.length ? rows.map(r => {
    // [UI] Saklar aktivasi (checkbox) pada tiap baris.
    const sw = h('input', { type: 'checkbox', 'aria-label': `Aktivasi ${r.kode}`, ...(r.aktif ? { checked: true } : {}) });
    sw.disabled = readOnly;
    // [EVENT] [UPDATE] Ubah saklar -> PATCH {aktif}. Gagal? saklar dikembalikan ke posisi semula + tampilkan pesan.
    sw.addEventListener('change', async () => {
      try { await api.bubu.update(r.id, { aktif: sw.checked }); load(); }
      catch (e) { sw.checked = !sw.checked; setState(e.message); }
    });
    return h('tr', {}, h('td', {}, h('b', {}, r.kode)), h('td', {}, r.lokasi),
      h('td', { class: 'num', style: r.baterai < 30 ? 'color:var(--warn)' : '' }, `${r.baterai}%`),
      h('td', {}, sw, ' ', badge(r.aktif)),
      h('td', {}, ...(readOnly ? [h('small', { class: 'muted' }, 'Hanya lihat')] : [
        h('button', { class: 'btn small', type: 'button', onclick: () => edit(r) }, 'Edit'), ' ',
        h('button', { class: 'btn small danger', type: 'button', onclick: () => hapus(r) }, 'Hapus')])));
  }) : [h('tr', {}, h('td', { colspan: 5 }, 'Tidak ada perangkat yang cocok. Ubah kata kunci atau reset filter.'))]));
}
// [UI] Agenda servis: bubu diurutkan berdasarkan tanggal pemeliharaan terdekat.
function renderAgenda(all) {
  const items = all.filter(r => r.pemeliharaan_berikutnya).sort((a, b) => a.pemeliharaan_berikutnya.localeCompare(b.pemeliharaan_berikutnya));
  $('#agenda').replaceChildren(...(items.length ? items.map(r => h('li', {},
    h('div', { class: 'row' }, h('b', {}, `${r.kode} · ${r.lokasi}`), h('small', {}, tglLabel(r.pemeliharaan_berikutnya))),
    h('small', {}, `${r.catatan ?? 'Pemeliharaan rutin'} · ${r.penanggung_jawab}`))) : [h('li', {}, 'Belum ada jadwal.')]));
}
// [FUNGSI] Kembalikan form ke mode "Tambah" (kosongkan id tersembunyi, error, dan judul).
function resetForm() {
  form.reset(); $('#bubu-id').value = ''; showErrors(form, {}); status.textContent = '';
  $('#form-title').textContent = 'Tambah perangkat'; $('#btn-simpan').textContent = 'Simpan alat baru'; $('#btn-batal').hidden = true;
}
// [FUNGSI] [UPDATE] Isi form dengan data baris terpilih dan ubah ke mode "Edit" (id tersimpan di input tersembunyi #bubu-id).
function edit(r) {
  status.textContent = '';
  for (const k of ['kode', 'lokasi', 'lintang', 'bujur', 'jadwal_lampu', 'siklus', 'baterai', 'penanggung_jawab', 'pemeliharaan_berikutnya', 'catatan']) form.elements[k].value = r[k] ?? '';
  form.elements.aktif.checked = r.aktif; $('#bubu-id').value = r.id; showErrors(form, {});
  $('#form-title').textContent = `Edit konfigurasi ${r.kode} · ${r.lokasi}`; $('#btn-simpan').textContent = 'Simpan perubahan'; $('#btn-batal').hidden = false;
  form.scrollIntoView({ behavior: 'smooth' }); form.elements.kode.focus();
}
// [FUNGSI] [DELETE] Konfirmasi lalu DELETE. Server membalas 409 bila bubu masih punya riwayat tangkapan.
async function hapus(r) {
  if (!confirm(`Hapus ${r.kode} · ${r.lokasi}?`)) return;
  try { await api.bubu.remove(r.id); if ($('#bubu-id').value === String(r.id)) resetForm(); status.textContent = `${r.kode} dihapus.`; load(); }
  catch (e) { setState(e.message); }
}
// [EVENT] [CREATE/UPDATE] Submit form: validasi client -> kirim POST (id kosong) atau PATCH (id terisi).
form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const btn = $('#btn-simpan');
  if (btn.disabled) return;
  // [VALIDASI] Validasi di browser dulu; bila ada error, tampilkan di kolom dan batalkan pengiriman.
  const d = new FormData(form), errors = validateBubu(d);
  showErrors(form, errors);
  if (Object.keys(errors).length) { status.textContent = 'Periksa kembali data yang belum valid.'; return; }
  // [API] Susun body JSON sesuai kontrak API (angka diubah ke number, kosong -> null, aktif -> boolean).
  const body = {
    kode: d.get('kode').trim(), lokasi: d.get('lokasi').trim(), lintang: +d.get('lintang'), bujur: +d.get('bujur'),
    jadwal_lampu: d.get('jadwal_lampu').trim(), siklus: +d.get('siklus'), baterai: +d.get('baterai'), penanggung_jawab: d.get('penanggung_jawab'),
    pemeliharaan_berikutnya: d.get('pemeliharaan_berikutnya') || null, catatan: d.get('catatan').trim() || null, aktif: form.elements.aktif.checked,
  };
  // [ALUR] Ada id = Update (PATCH); tidak ada = Create (POST). Tombol dikunci selama request.
  const id = $('#bubu-id').value; btn.disabled = true;
  try {
    await (id ? api.bubu.update(id, body) : api.bubu.create(body));
    resetForm();
    if (!id) state.page = 1;
    status.textContent = id ? 'Perubahan berhasil disimpan.' : 'Alat baru berhasil disimpan.';
    load();
  } catch (e) {
    // [ERROR] 422 = validasi server gagal: tampilkan pesan per kolom dari server (mis. "Kode sudah digunakan").
    if (e.status === 422) { showErrors(form, e.fields); status.textContent = 'Server menolak data. Periksa kolom yang ditandai.'; }
    else status.textContent = e.message;
  } finally { btn.disabled = false; }
});
// [EVENT] Tombol-tombol: Batal edit, Tambah baru, Cari (debounce), Filter status, Reset, Prev/Next halaman.
$('#btn-batal').addEventListener('click', resetForm);
$('#btn-tambah').addEventListener('click', () => { resetForm(); form.scrollIntoView({ behavior: 'smooth' }); form.elements.kode.focus(); });
// [EVENT] Ketik di kotak cari -> tunggu berhenti mengetik (debounce) lalu muat ulang dari halaman 1.
$('#search').addEventListener('input', debounce(e => { state.q = e.target.value.trim(); state.page = 1; load(); }));
$('#filter-status').addEventListener('change', e => { state.aktif = e.target.value; state.page = 1; load(); });
$('#btn-reset').addEventListener('click', () => { Object.assign(state, { q: '', aktif: '', page: 1 }); $('#search').value = ''; $('#filter-status').value = ''; load(); });
$('#btn-prev').addEventListener('click', () => { state.page--; load(); });
$('#btn-next').addEventListener('click', () => { state.page++; load(); });
// [ALUR] Mulai: muat tabel saat halaman dibuka.
load();
