// ============================================================================
// [FILE]   js/modules/peta.js
// [FUNGSI] Peta interaktif Pulau Tarakan memakai Leaflet: citra satelit Esri + label, opsi peta jalan OSM, dan penanda tiap unit bubu.
// [CATATAN] Butuh internet (library & tile dimuat dari CDN). Tanpa API key.
// [MODUL]  Modul 5 (DOM), Modul 13 (SRI + escaping XSS).
// ============================================================================
// [IMPORT] esc() = pengaman HTML untuk teks yang masuk ke popup.
import { esc } from './utils.js';

// Peta Interaktif Satelit Real Pulau Tarakan (Esri World Imagery + Label Wilayah — Tanpa API Key)
// [FUNGSI] ensureLeaflet(): memuat CSS+JS Leaflet sekali saja (di-cache pada window._leafletPromise), mengembalikan Promise objek L.
function ensureLeaflet() {
  // [ALUR] Sudah dimuat? pakai ulang. Belum? buat Promise pemuatan.
  if (window.L) return Promise.resolve(window.L);
  if (window._leafletPromise) return window._leafletPromise;

  window._leafletPromise = new Promise((resolve) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';   // SRI (Modul 13: supply chain)
      link.crossOrigin = '';
      document.head.appendChild(link);
    }

    // [SECURITY] integrity (SRI) = browser menolak file bila hash-nya berbeda dari yang diharapkan (melindungi dari CDN yang dibajak).
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin = '';
    script.onload = () => resolve(window.L);
    document.head.appendChild(script);
  });

  return window._leafletPromise;
}

// [FUNGSI] renderPeta(elemen, daftarBubu, {selectedId, onSelect}): menggambar peta + penanda. Dipakai Dashboard & Pemantauan.
export async function renderPeta(el, list = [], opts = {}) {
  if (!el) return;
  // [ALUR] Tunggu Leaflet siap sebelum menggambar.
  const L = await ensureLeaflet();

  // [DOM] Bila wadah awal berupa <svg> (placeholder), diganti <div> agar bisa dipakai Leaflet.
  let box = el;
  if (el.tagName.toLowerCase() === 'svg') {
    box = document.createElement('div');
    box.id = el.id || 'peta';
    box.className = 'peta-real';
    el.replaceWith(box);
  } else {
    box.classList.add('peta-real');
  }

  // [ALUR] Peta lama dihapus dulu supaya tidak dobel saat dirender ulang.
  if (box._leafletMap) {
    box._leafletMap.remove();
    box._leafletMap = null;
  }

  // Koordinat pusat Pulau Tarakan, Kalimantan Utara
  const centerTarakan = [3.3250, 117.6150];
  // [UI] Inisialisasi peta berpusat di Pulau Tarakan (zoom 11), scroll-wheel zoom aktif.
  const map = L.map(box, {
    center: centerTarakan,
    zoom: 11,
    scrollWheelZoom: true,
  });
  box._leafletMap = map;

  // Layer 1: Citra Satelit Real (Esri World Imagery — Gratis tanpa API Key)
  const satelitLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri &mdash; Citra Satelit Perairan Tarakan',
      maxZoom: 18,
    }
  );

  // Layer 2: Label Nama Wilayah, Pulau & Jalan di atas Satelit
  const labelLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 18,
    }
  );

  // Layer Alternatif: Peta Jalan OpenStreetMap Standar
  const jalanLayer = L.tileLayer(
    'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      attribution: '&copy; OpenStreetMap contributors · Perairan Tarakan',
      maxZoom: 18,
    }
  );

  // Tampilkan Satelit + Label sebagai default (mirip Google Maps Satellite)
  // [UI] Layer default: satelit + label. Kontrol layer di kanan atas untuk ganti ke Peta Jalan.
  const satelitDenganLabel = L.layerGroup([satelitLayer, labelLayer]).addTo(map);

  // Tambahkan tombol pemilih mode peta (Satelit / Peta Jalan) di pojok kanan atas peta
  L.control.layers(
    {
      'Satelit Real': satelitDenganLabel,
      'Peta Jalan': jalanLayer,
    },
    null,
    { position: 'topright' }
  ).addTo(map);

  // [STATE] Kumpulan koordinat semua penanda, dipakai untuk fitBounds (zoom otomatis agar semua titik terlihat).
  const bounds = [];

  // [ALUR] Untuk tiap bubu: buat ikon bulat bernomor -> pasang marker -> isi popup -> daftarkan klik.
  list.forEach((r) => {
    // [FUNGSI] Ambil koordinat (mendukung nama field lintang/bujur maupun lat/lng); data tanpa koordinat dilewati.
    const lat = Number(r.lintang ?? r.lat);
    const lng = Number(r.bujur ?? r.lng);
    if (!lat || !lng) return;

    // [UI] Nomor di ikon = angka pada kode (TRK-03 -> 3).
    const num = r.kode.replace(/\D/g, '') || r.id;
    const isSelected = opts.selectedId === r.id;
    const bgColor = r.aktif ? '#0d9488' : '#64748b';
    const ringStyle = isSelected
      ? 'box-shadow: 0 0 0 4px #f59e0b, 0 4px 14px rgba(0,0,0,0.6);'
      : 'box-shadow: 0 4px 12px rgba(0,0,0,0.5);';

    // [UI] Ikon bulat: hijau-tosca = aktif, abu = nonaktif, cincin kuning = bubu yang sedang dipilih.
    const icon = L.divIcon({
      className: 'custom-bubu-pin',
      html: `<div style="
        width: 34px; height: 34px; border-radius: 50%;
        background: ${bgColor}; color: #fff;
        border: 3px solid #ffffff;
        display: flex; align-items: center; justify-content: center;
        font-weight: 700; font-size: 12px; cursor: pointer;
        ${ringStyle}
      ">${num}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });

    // [DOM] Pasang marker ke peta.
    const marker = L.marker([lat, lng], { icon }).addTo(map);
    // [SECURITY] Popup berisi teks dari database -> wajib esc() agar nama lokasi berisi <script>/<img> tampil sebagai teks biasa.
    marker.bindPopup(`
      <div style="font-family: Inter, sans-serif; color: #0f2a3a; min-width: 155px;">
        <strong style="font-size: 13px;">${esc(r.kode)} · ${esc(r.lokasi)}</strong><br/>
        <span style="font-size: 12px; color: ${r.aktif ? '#0f766e' : '#64748b'}; font-weight: 600;">
          ● ${r.aktif ? 'Aktif' : 'Nonaktif'}
        </span> · Baterai <b>${esc(r.baterai)}%</b><br/>
        <small style="color: #64748b;">${lat.toFixed(4)}° LU, ${lng.toFixed(4)}° BT</small>
      </div>
    `);

    if (isSelected) marker.openPopup();

    // [EVENT] Klik marker memanggil onSelect(id) (Pemantauan: pindah ke bubu itu).
    marker.on('click', () => {
      if (typeof opts.onSelect === 'function') opts.onSelect(r.id);
    });

    bounds.push([lat, lng]);
  });

  // [UI] Tanpa bubu terpilih: zoom agar semua titik terlihat. Ada bubu terpilih: fokus ke titik itu (zoom 12).
  if (bounds.length > 1 && !opts.selectedId) {
    map.fitBounds(bounds, { padding: [35, 35], maxZoom: 12 });
  } else if (opts.selectedId) {
    const sel = list.find((x) => x.id === opts.selectedId);
    if (sel) map.setView([Number(sel.lintang ?? sel.lat), Number(sel.bujur ?? sel.lng)], 12);
  }

  // [FUNGSI] Hitung ulang ukuran peta setelah layout selesai (mencegah peta "kepotong").
  setTimeout(() => map.invalidateSize(), 150);
}