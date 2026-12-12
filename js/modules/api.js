// ============================================================================
// [FILE]   js/modules/api.js
// [FUNGSI] Satu-satunya pintu komunikasi frontend -> backend PHP (REST API) memakai fetch().
// [ALUR]   Halaman JS -> api.js -> api/*.php -> MySQL -> JSON balik ke halaman.
// [MODUL]  Modul 7 (Fetch/JSON/async-await) dan Modul 11 (CRUD full-stack).
// ============================================================================
// Modul 7 & 11: klien REST API (Fetch + JSON + async/await) ke backend PHP di folder api/.
// UI -> api.js -> api/*.php -> MySQL. Bentuk hasil tetap { data, meta } seperti sebelumnya.
// [FUNGSI] Kelas error khusus API: membawa status HTTP (mis. 422/403) dan daftar error per field.
export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// Token CSRF dari server (dikirim saat login / GET auth.php). Hanya di memori, tidak disimpan di storage.
// [SECURITY] Token CSRF dari server. Disimpan di memori saja (bukan localStorage) dan dikirim tiap request pengubah data.
let csrf = '';

// [FUNGSI] request(): fungsi dasar semua panggilan API (membuat URL, header, fetch, membaca JSON, menangani error).
// [PARAM]  path = nama endpoint di folder api/, method = GET/POST/PATCH/DELETE, body = data JSON, params = query string.
export async function request(path, { method = 'GET', body, params } = {}) {
  // [API] Membangun URL absolut ke api/<path> dan menambahkan query string (nilai kosong diabaikan).
  const url = new URL(`api/${path}`, document.baseURI);
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  // [API] Header standar: minta JSON; Content-Type JSON hanya bila ada body.
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  // [SECURITY] Request pengubah data wajib membawa token CSRF; server menolak (403) bila token salah/kosong.
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;

  // [ERROR] Bila server tidak terjangkau (offline/mati), ditangkap dan diubah menjadi pesan ramah (status 0).
  let res;
  try {
    res = await fetch(url, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.');
  }
  // [API] 204 No Content (hasil hapus/logout): tidak ada body JSON untuk dibaca.
  if (res.status === 204) return null;

  // [API] Membaca body JSON dari server; bila bukan JSON valid, dianggap objek kosong.
  const payload = await res.json().catch(() => ({}));
  // [ERROR] Status 4xx/5xx: lempar ApiError agar halaman menampilkan pesan (mis. 422 -> error per kolom form).
  if (!res.ok) {
    const e = payload.error ?? {};
    // Sesi habis / belum login -> kembali ke halaman login (kecuali saat memang sedang mencoba login)
    if (res.status === 401 && !(path === 'auth.php' && method === 'POST')) {
      location.replace('index.html');
      return new Promise(() => {});   // hentikan alur halaman sampai browser berpindah
    }
    const msg = e.message ?? `Permintaan gagal (HTTP ${res.status}).`;
    throw new ApiError(res.status, e.debug ? `${msg} [${e.debug}]` : msg, e.fields ?? {});   // e.debug hanya dikirim server saat lokal
  }
  // [SECURITY] Simpan token CSRF terbaru yang dikirim server saat login / GET auth.php.
  if (payload.csrf) csrf = payload.csrf;
  return payload;
}

// [API] Daftar fungsi siap pakai untuk halaman. Contoh: api.bubu.list({q:"amal"}), api.bubu.create(data).
export const api = {
  // [API] POST auth.php -> login, server membuat session cookie.
  login: body => request('auth.php', { method: 'POST', body }),
  // [API] GET auth.php -> profil user yang sedang login (sekaligus mengambil token CSRF). 401 bila belum login.
  me: () => request('auth.php'),
  // [API] POST auth.php?action=logout -> menghancurkan session di server.
  logout: () => request('auth.php', { method: 'POST', params: { action: 'logout' } }),
  // [API] CRUD resource bubu: list (Read), create (Create), update (Update, PATCH), remove (Delete).
  bubu: {
    list: params => request('bubu.php', { params }),
    listAll: async (params = {}) => {
      const first = await request('bubu.php', { params: { ...params, page: 1, limit: 50 } });
      const rows = [...first.data];
      for (let page = 2; page <= first.meta.pages; page++) {
        const { data } = await request('bubu.php', { params: { ...params, page, limit: 50 } });
        rows.push(...data);
      }
      return rows;
    },
    create: body => request('bubu.php', { method: 'POST', body }),
    update: (id, body) => request('bubu.php', { method: 'PATCH', params: { id }, body }),
    remove: id => request('bubu.php', { method: 'DELETE', params: { id } }),
  },
  // [API] GET sensor.php?id= -> data bubu + 3 pembacaan sensor terakhir.
  sensor: id => request('sensor.php', { params: { id } }),
  // [API] GET laporan.php?bulan=YYYY-MM -> ringkasan, seri grafik, dan log tangkapan bulan itu.
  laporan: bulan => request('laporan.php', { params: { bulan } }),
};
