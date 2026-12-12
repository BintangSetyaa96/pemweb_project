// ============================================================================
// [FILE]   js/modules/utils.js
// [FUNGSI] Kumpulan fungsi bantu (helper) yang dipakai semua halaman: pembuat elemen DOM, format angka/tanggal, komponen kecil.
// [MODUL]  Modul 4 (fungsi & modul ES6) dan Modul 5 (DOM).
// ============================================================================
// Modul 4-5: helper DOM aman (tanpa innerHTML), format angka/tanggal
// [DOM] $("#id") = singkatan querySelector (cari satu elemen).
export const $ = (s, r = document) => r.querySelector(s);
// [DOM] h(tag, atribut, ...isi) = membuat elemen HTML dengan aman tanpa innerHTML (teks dipasang lewat append, bukan diparse sebagai HTML).
// [SECURITY] Inilah alasan UI aman dari XSS: isi dari database tidak pernah dianggap sebagai kode HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(x => x != null && x !== false));
  return el;
}
// [DOM] svg(tag, atribut, ...isi) = pembuat elemen SVG (namespace SVG) untuk grafik.
export const svg = (tag, props = {}, ...kids) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
};
// [SECURITY] esc() dipakai bila terpaksa menyusun string HTML (popup peta, ekspor .xls) agar < > & " ' tidak dieksekusi.
// Escape HTML untuk teks tak tepercaya yang terpaksa disisipkan ke string HTML (popup peta, ekspor .xls). Modul 13: XSS
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// [FUNGSI] fmt(angka, desimal) = format angka gaya Indonesia (1.234,5).
export const fmt = (n, d = 0) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
// [KONSTANTA] Singkatan nama bulan untuk label tanggal.
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
// [FUNGSI] "2026-10" -> "Okt 2026".
export const bulanLabel = ym => { const [y, m] = ym.split('-'); return `${BULAN[+m - 1]} ${y}`; };
// [FUNGSI] "2026-11-22" -> "22 Nov 2026" ("-" bila kosong).
export const tglLabel = iso => { if (!iso) return '-'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d} ${BULAN[+m - 1]} ${y}`; };
// [UI] Lencana status: hijau "Aktif" / abu-abu "Nonaktif".
export const badge = aktif => h('span', { class: 'badge' + (aktif ? '' : ' off') }, aktif ? 'Aktif' : 'Nonaktif');
// [UI] Bar progres baterai (merah bila < 30%). role=progressbar agar terbaca screen reader.
export const bar = pct => h('div', { class: 'bar' + (pct < 30 ? ' low' : ''), role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: `width:${pct}%` }));
// [UI] setState(pesan, ulang): menampilkan status memuat/error di kotak #state; tombol "Coba lagi" bila ada fungsi ulang.
// Kotak status/error + tombol "Coba lagi" (Modul 11: feedback & retry)
export function setState(msg, retry) {
  const box = $('#state');
  box.replaceChildren(); box.hidden = !msg;
  if (!msg) return;
  box.append(h('span', {}, msg));
  if (retry) box.append(h('button', { class: 'btn small', type: 'button', onclick: retry }, 'Coba lagi'));
}
// [FUNGSI] debounce = tunda eksekusi sampai user berhenti mengetik (dipakai kolom pencarian agar tidak spam request).
export const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
