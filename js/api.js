/**
 * ============================================================================
 * GRAND SUJIVA — LAYER API REST TURBO & SWR CACHE (js/api.js)
 * Mengikuti GAS-PRO-API, GAS Scale Turbo & GAS Instant UX PRO:
 * - CORS-safe POST (Content-Type: text/plain;charset=utf-8, redirect: 'follow')
 * - SWR localStorage Cache dengan TTL & Namespace (0ms buka layar!)
 * - Deduplikasi in-flight request + _writeEpoch + Idempotensi reqId
 * - AbortController timeout + Retry jaringan HP + Auto-drain async notif
 * - Mode Pratinjau Lokal (Demo Sandbox 42 Kamar) otomatis saat GAS_URL placeholder
 * ============================================================================
 */
(function (GS) {
  'use strict';

  const CFG = window.GRAND_SUJIVA_CONFIG || {};
  const NS = CFG.CACHE_NAMESPACE || 'grand_sujiva:v2:';
  const DEMO_PREVIEW_KEY = NS + 'demo_preview';
  const DEMO_KEY = NS + 'demo_db_v2';

  (function syncDemoUrlFlag_() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const d = params.get('demo');
      if (d === '1' || d === '0') {
        if (d === '1') localStorage.setItem(DEMO_PREVIEW_KEY, '1');
        else localStorage.removeItem(DEMO_PREVIEW_KEY);
        ['auth', 'public_boot', 'resident_boot', 'admin_boot'].forEach(function (k) {
          localStorage.removeItem(NS + k);
        });
        localStorage.removeItem(DEMO_KEY);
        params.delete('demo');
        const qs = params.toString();
        const nextUrl = window.location.pathname + (qs ? ('?' + qs) : '') + (window.location.hash || '');
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}
  })();

  GS.isDemoMode = function () {
    try {
      if (localStorage.getItem(DEMO_PREVIEW_KEY) === '1') return true;
    } catch (e) {}
    const u = String(CFG.GAS_URL || '').trim();
    return !u || u.indexOf('MASUKKAN_URL') > -1 || !/^https:\/\/script\.google\.com\//i.test(u);
  };

  GS.setDemoPreview = function (enable) {
    try {
      ['auth', 'public_boot', 'resident_boot', 'admin_boot'].forEach(function (k) {
        localStorage.removeItem(NS + k);
      });
      localStorage.removeItem(DEMO_KEY);
      if (enable) localStorage.setItem(DEMO_PREVIEW_KEY, '1');
      else localStorage.removeItem(DEMO_PREVIEW_KEY);
    } catch (e) {}
    window.location.hash = '#/';
    window.location.reload();
  };

  // ==========================================================================
  // 1. SWR LOCALSTORAGE STORE + SESSION TOKEN
  // ==========================================================================
  GS.Store = {
    get: function (key, maxAgeMs) {
      try {
        const raw = localStorage.getItem(NS + key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (maxAgeMs && (Date.now() - parsed.t) > maxAgeMs) return { stale: true, data: parsed.d, t: parsed.t };
        return { stale: false, data: parsed.d, t: parsed.t };
      } catch (e) { return null; }
    },
    set: function (key, data) {
      try {
        localStorage.setItem(NS + key, JSON.stringify({ t: Date.now(), d: data }));
      } catch (e) {}
    },
    del: function (key) {
      try { localStorage.removeItem(NS + key); } catch (e) {}
    },
    getAuth: function () {
      try { return JSON.parse(localStorage.getItem(NS + 'auth') || 'null'); } catch (e) { return null; }
    },
    setAuth: function (authObj) {
      try {
        if (!authObj) localStorage.removeItem(NS + 'auth');
        else localStorage.setItem(NS + 'auth', JSON.stringify(authObj));
      } catch (e) {}
    }
  };

  // Telemetri Performa (Prinsip 0)
  GS.Perf = {
    log: [],
    record: function (action, totalMs, serverMs, cached) {
      const rec = { action: action, totalMs: totalMs, serverMs: serverMs || 0, netMs: Math.max(0, totalMs - (serverMs || 0)), cached: !!cached, at: Date.now() };
      this.log.unshift(rec);
      if (this.log.length > 30) this.log.length = 30;
    }
  };

  // ==========================================================================
  // 2. REST API CLIENT (CORS-Safe, Deduplikasi, Idempotensi reqId, Mobile Retry)
  // ==========================================================================
  const _inflight = {};
  let _writeEpoch = 0;
  let _pendingWrites = 0;

  GS.getWriteState = function () {
    return { epoch: _writeEpoch, pending: _pendingWrites };
  };

  // Broadcast sinkronisasi instan (<1ms) antar-tab browser (Admin <-> Penghuni)
  let _bc = null;
  try { if (typeof BroadcastChannel !== 'undefined') _bc = new BroadcastChannel('grand_sujiva_rt'); } catch (e) {}
  GS.broadcastSync = function (action) {
    const msg = { type: 'SYNC_NOW', action: action || '', ts: Date.now() };
    try { if (_bc) _bc.postMessage(msg); } catch (e) {}
    try { localStorage.setItem('grand_sujiva_rt_ping', JSON.stringify(msg)); } catch (e) {}
  };

  function genReqId_() {
    return 'rq_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  async function fetchGas_(action, data, isRead, reqId) {
    const auth = GS.Store.getAuth();
    const token = auth ? auth.token : '';
    const timeoutMs = isRead ? 25000 : 60000;
    const maxRetry = isRead ? 2 : 1;

    for (let attempt = 0; attempt <= maxRetry; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
      const t0 = performance.now();
      try {
        const res = await fetch(CFG.GAS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB anti-CORS GAS
          redirect: 'follow',
          signal: ctrl.signal,
          body: JSON.stringify({ action: action, data: data || {}, token: token, reqId: reqId || '' })
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        GS.Perf.record(action, Math.round(performance.now() - t0), json.ms, json.cached);

        // Drain antrean notifikasi async di luar lock (Scale Turbo 3.4)
        if (json && json.nq > 0 && action !== 'drainNotif') {
          setTimeout(function () { GS.api('drainNotif', {}).catch(function () {}); }, 450);
        }
        return json;
      } catch (err) {
        clearTimeout(timer);
        if (attempt < maxRetry && navigator.onLine) {
          await new Promise(function (r) { setTimeout(r, 450 * (attempt + 1)); });
          continue;
        }
        return { success: false, message: err.name === 'AbortError' ? 'Koneksi ke server melebihi batas waktu. Coba lagi.' : ('Gagal terhubung ke server: ' + err.message) };
      }
    }
  }

  GS.api = async function (action, data) {
    const isRead = /^(ping|checkVersion|publicBootstrap|residentBootstrap|adminBootstrap|adminGetActivityLogs|batch|validateVoucher|validateKtp|verifyQr|getPrivateFile|migrasiScan|drainNotif)/i.test(action);
    const isSilent = /^(ping|checkVersion|drainNotif|passkeyLoginOptions)/i.test(action);
    if (GS.isDemoMode()) {
      const r = await DemoEngine.handle(action, data || {});
      if (!isRead && r && r.success) GS.broadcastSync(action);
      return r;
    }
    if (!isRead) {
      _writeEpoch++;
      _pendingWrites++;
      if (!isSilent && GS.showLoader) GS.showLoader('Menyimpan perubahan...');
      try {
        const r = await fetchGas_(action, data, false, genReqId_());
        if (r && r.success) GS.broadcastSync(action);
        return r;
      } finally {
        _pendingWrites = Math.max(0, _pendingWrites - 1);
        if (!isSilent && GS.hideLoader) GS.hideLoader();
      }
    }
    if (action === 'validateKtp') {
      if (GS.showLoader) GS.showLoader('Memindai foto e-KTP...');
      try { return await fetchGas_(action, data, true, ''); }
      finally { if (GS.hideLoader) GS.hideLoader(); }
    }
    const key = _writeEpoch + '|' + action + '|' + JSON.stringify(data || {});
    if (_inflight[key]) return _inflight[key];
    const showReadLoader = !isSilent && !(data && data._silent);
    if (showReadLoader && GS.showLoader) GS.showLoader(action === 'adminGetActivityLogs' ? 'Memuat log aktivitas...' : 'Menyinkronkan data...');
    const p = fetchGas_(action, data, true, '');
    _inflight[key] = p;
    const done_ = function () {
      delete _inflight[key];
      if (showReadLoader && GS.hideLoader) GS.hideLoader();
    };
    p.then(done_, done_);
    return p;
  };

  // ==========================================================================
  // 3. INTERACTIVE LOCAL SANDBOX (Aktif via ?demo=1, tombol Simulasi, atau GAS_URL kosong)
  // Memungkinkan uji coba penuh 42 kamar + 16 menu Admin secara instan (0ms)
  // ==========================================================================

  function seedDemoDb_() {
    const rooms = [];
    const defaultFas = 'Full Fasilitas (AC, KM Dalam, Water Heater, Bed, Lemari, Meja, WiFi, Smart TV)';
    const floors = [
      { lt: 1, start: 101, end: 108, wide: [104, 106], price: 1900000, promo: 1700000 },
      { lt: 2, start: 201, end: 217, wide: [204, 210, 215], price: 1850000, promo: 1650000 },
      { lt: 3, start: 301, end: 317, wide: [304, 310, 316], price: 1800000, promo: 1600000 }
    ];
    const occMap = {
      '101': 'Terisi', '102': 'Terisi', '103': 'Terisi', '104': 'Dipesan', '105': 'Terisi', '106': 'Terisi',
      '201': 'Terisi', '202': 'Terisi', '203': 'Terisi', '204': 'Terisi', '205': 'Dipesan', '206': 'Terisi', '207': 'Terisi', '208': 'Perbaikan', '209': 'Terisi', '210': 'Terisi', '212': 'Terisi', '214': 'Terisi',
      '301': 'Terisi', '302': 'Terisi', '303': 'Terisi', '304': 'Terisi', '305': 'Terisi', '306': 'Dipesan', '307': 'Terisi', '309': 'Terisi', '311': 'Terisi', '314': 'Terisi'
    };
    const imgs = CFG.DEFAULT_ROOM_IMGS || [];
    floors.forEach(function (fl) {
      for (let num = fl.start; num <= fl.end; num++) {
        const isWide = fl.wide.indexOf(num) > -1;
        const st = occMap[String(num)] || 'Kosong';
        rooms.push({
          id_kamar: 'KMR-' + num,
          no_kamar: String(num),
          lantai: fl.lt,
          ukuran: isWide ? '3,5 x 4 m' : '3 x 4 m',
          fasilitas: defaultFas,
          harga_asli: isWide ? fl.price + 150000 : fl.price,
          harga_promo: isWide ? fl.promo + 100000 : fl.promo,
          is_promo_aktif: true,
          status: st,
          hold_expired_at: st === 'Dipesan' ? new Date(Date.now() + 18 * 3600000).toISOString() : '',
          fotos: [imgs[num % imgs.length], imgs[(num + 1) % imgs.length], imgs[(num + 2) % imgs.length]].filter(Boolean),
          deskripsi: 'Kamar putri eksklusif Lantai ' + fl.lt + ' ukuran ' + (isWide ? '3,5 x 4 m' : '3 x 4 m') + ' dengan cahaya alami, furnitur lengkap, dan suasana tenang.'
        });
      }
    });

    const today = new Date();
    const ym = today.toISOString().slice(0, 7);
    const in3Days = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const todayStr = today.toISOString().slice(0, 10);

    return {
      rooms: rooms,
      packages: [
        { id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', durasi_bulan: 1, harga_asli: 1900000, harga_promo: 1700000, is_aktif: true, keterangan: 'Fleksibel bayar per bulan termasuk WiFi & kebersihan area umum.' },
        { id_paket: 'PKT-3B', nama_paket: 'Paket 3 Bulan', durasi_bulan: 3, harga_asli: 5700000, harga_promo: 4950000, is_aktif: true, keterangan: 'Hemat Rp 750.000 untuk pembayaran 3 bulan langsung.' },
        { id_paket: 'PKT-6B', nama_paket: 'Paket 6 Bulan', durasi_bulan: 6, harga_asli: 11400000, harga_promo: 9600000, is_aktif: true, keterangan: 'Paket semester favorit mahasiswi — hemat Rp 1.800.000.' },
        { id_paket: 'PKT-12B', nama_paket: 'Paket Tahunan', durasi_bulan: 12, harga_asli: 22800000, harga_promo: 18600000, is_aktif: true, keterangan: 'Tarif paling hemat & bebas penyesuaian harga selama 1 tahun.' }
      ],
      vouchers: [
        { kode_voucher: 'SUJIVA200', nama_promo: 'Promo Sambutan Penghuni Baru', tipe_diskon: 'Nominal', nilai_diskon: 200000, maks_diskon: 200000, min_transaksi: 1500000, kuota_total: 30, kuota_terpakai: 6, tgl_mulai: '2026-01-01', tgl_berakhir: '2027-12-31', is_aktif: true },
        { kode_voucher: 'HEMAT10', nama_promo: 'Diskon Paket Semester 10%', tipe_diskon: 'Persen', nilai_diskon: 10, maks_diskon: 500000, min_transaksi: 4500000, kuota_total: 20, kuota_terpakai: 3, tgl_mulai: '2026-01-01', tgl_berakhir: '2027-12-31', is_aktif: true }
      ],
      users: [
        { id_user: 'USR-ADMIN', nama_lengkap: 'Pengelola Grand Sujiva', username: 'admin', email: 'admin@grandsujiva.my.id', no_wa: '6281234567890', role: 'Admin', no_kamar_aktif: '', tgl_mulai_huni: '', has_ktp: true, has_doc2: true, has_complete_docs: true, url_ktp_ktm: '', nama_wali: '-', no_wa_wali: '-', hubungan_wali: '-', status_akun: 'Aktif', created_at: '2026-01-01' },
        { id_user: 'USR-001', nama_lengkap: 'Aulia Rahma Putri', username: 'aulia101', email: 'aulia@grandsujiva.my.id', no_wa: '6281299887766', role: 'Penghuni', no_kamar_aktif: '101', tgl_mulai_huni: '2026-08-01', has_ktp: true, has_doc2: true, has_complete_docs: true, url_ktp_ktm: 'demo://ktp-aulia', nama_wali: 'Bpk. Hendra Wijaya', no_wa_wali: '6281122334455', hubungan_wali: 'Ayah', status_akun: 'Aktif', created_at: '2026-07-28' },
        { id_user: 'USR-002', nama_lengkap: 'Nadia Kusuma Dewi', username: 'nadia102', email: 'nadia@grandsujiva.my.id', no_wa: '6281355667788', role: 'Penghuni', no_kamar_aktif: '102', tgl_mulai_huni: '2026-09-01', has_ktp: true, has_doc2: true, has_complete_docs: true, url_ktp_ktm: 'demo://ktp-nadia', nama_wali: 'Ibu Sri Wahyuni', no_wa_wali: '6281233445566', hubungan_wali: 'Ibu', status_akun: 'Aktif', created_at: '2026-08-29' },
        { id_user: 'USR-003', nama_lengkap: 'Salsa Bila Maharani', username: 'salsa201', email: 'salsa@grandsujiva.my.id', no_wa: '6285677889900', role: 'Penghuni', no_kamar_aktif: '201', tgl_mulai_huni: '2026-09-10', has_ktp: true, has_doc2: true, has_complete_docs: true, url_ktp_ktm: 'demo://ktp-salsa', nama_wali: 'Bpk. Bambang', no_wa_wali: '6281399881122', hubungan_wali: 'Ayah', status_akun: 'Aktif', created_at: '2026-09-05' },
        { id_user: 'USR-004', nama_lengkap: 'Dina Kartika Sari', username: 'dina', email: 'dina@example.com', no_wa: '6285711223344', role: 'Calon', no_kamar_aktif: '', tgl_mulai_huni: '', has_ktp: true, has_doc2: true, has_complete_docs: true, url_ktp_ktm: 'demo://ktp-dina', nama_wali: 'Ibu Ratna', no_wa_wali: '6281244556677', hubungan_wali: 'Ibu', status_akun: 'Aktif', created_at: todayStr }
      ],
      bookings: [
        { id_booking: 'BK-2601', id_user: 'USR-004', nama_pemesan: 'Dina Kartika Sari', no_wa_pemesan: '6285711223344', no_kamar: '104', id_paket: 'PKT-3B', nama_paket: 'Paket 3 Bulan', tgl_rencana_huni: '2026-12-15', harga_awal: 4950000, kode_voucher: 'SUJIVA200', potongan_voucher: 200000, total_bayar: 4750000, dp_nominal: 1425000, url_bukti_dp: imgs[0] || '', hold_until: new Date(Date.now() + 18 * 3600000).toISOString(), status_booking: 'Menunggu Verifikasi', catatan_admin: '', created_at: today.toISOString() },
        { id_booking: 'BK-2602', id_user: 'USR-004', nama_pemesan: 'Rania Azzahra', no_wa_pemesan: '6285899001122', no_kamar: '205', id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', tgl_rencana_huni: '2026-12-20', harga_awal: 1650000, kode_voucher: '', potongan_voucher: 0, total_bayar: 1650000, dp_nominal: 495000, url_bukti_dp: '', hold_until: new Date(Date.now() + 21 * 3600000).toISOString(), status_booking: 'Menunggu Bayar', catatan_admin: '', created_at: today.toISOString() }
      ],
      surveys: [
        { id_survey: 'SRV-101', id_user: 'USR-004', nama: 'Dina Kartika Sari', no_wa: '6285711223344', no_kamar_minat: '104', tgl_survey: in3Days, jam_survey: '10:00 WIB', status_survey: 'Menunggu', catatan: 'Ingin lihat kamar luas lantai 1', created_at: today.toISOString() },
        { id_survey: 'SRV-102', id_user: 'USR-004', nama: 'Clarissa Amelia', no_wa: '6281988776655', no_kamar_minat: '203', tgl_survey: in3Days, jam_survey: '14:00 WIB', status_survey: 'Menunggu', catatan: 'Datang bersama orang tua', created_at: today.toISOString() }
      ],
      contracts: [
        { id_kontrak: 'KTR-101', id_user: 'USR-001', nama_penghuni: 'Aulia Rahma Putri', no_kamar: '101', id_paket: 'PKT-6B', nama_paket: 'Paket 6 Bulan', tgl_mulai: '2026-08-01', tgl_selesai: '2027-02-01', status_kontrak: 'Aktif', ttd_digital_url: '', setuju_tatib_at: '', pdf_kontrak_url: '', tgl_rencana_keluar: '', catatan_pengajuan: '', created_at: '2026-08-01', qr_sig: 'GSKTR101VERIFIED9988' },
        { id_kontrak: 'KTR-102', id_user: 'USR-002', nama_penghuni: 'Nadia Kusuma Dewi', no_kamar: '102', id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', tgl_mulai: '2026-09-01', tgl_selesai: '2026-12-31', status_kontrak: 'Pengajuan Perpanjang', ttd_digital_url: 'signed', setuju_tatib_at: '2026-09-01T10:00:00Z', pdf_kontrak_url: '', tgl_rencana_keluar: '', catatan_pengajuan: 'Perpanjang ke Paket 3 Bulan | Voucher: SUJIVA200 (-Rp 200.000)', created_at: '2026-09-01', qr_sig: 'GSKTR102VERIFIED7766' },
        { id_kontrak: 'KTR-201', id_user: 'USR-003', nama_penghuni: 'Salsa Bila Maharani', no_kamar: '201', id_paket: 'PKT-3B', nama_paket: 'Paket 3 Bulan', tgl_mulai: '2026-09-10', tgl_selesai: '2026-12-10', status_kontrak: 'Aktif', ttd_digital_url: 'signed', setuju_tatib_at: '2026-09-10T09:00:00Z', pdf_kontrak_url: '', tgl_rencana_keluar: '', catatan_pengajuan: '', created_at: '2026-09-10', qr_sig: 'GSKTR201VERIFIED5544' }
      ],
      inventories: [
        { id_cek: 'INV-CHK1', id_kontrak: 'KTR-101', no_kamar: '101', jenis_cek: 'Check-in', item_checklist_json: JSON.stringify([{ item: 'AC & Remote', kondisi: 'Baik', catatan: 'Dingin normal' }, { item: 'Smart TV & Remote', kondisi: 'Baik', catatan: 'WiFi tersambung' }, { item: 'Water Heater', kondisi: 'Baik', catatan: 'Berfungsi normal' }, { item: 'Kasur, Lemari & Meja', kondisi: 'Baik', catatan: 'Baru & bersih' }, { item: 'Kunci Kamar & Gerbang', kondisi: 'Baik', catatan: '2 set lengkap' }]), catatan_kondisi: 'Serah terima kamar lengkap dalam kondisi prima.', foto_kondisi_url: '', tgl_cek: '2026-08-01', petugas: 'Pengelola Grand Sujiva' }
      ],
      bills: [
        { id_tagihan: 'INV-261201', id_kontrak: 'KTR-101', id_user: 'USR-001', nama_penghuni: 'Aulia Rahma Putri', no_kamar: '101', periode_bulan: ym, jenis_tagihan: 'Sewa Bulanan', harga_asli: 1900000, potongan_promo_voucher: 200000, nominal_tagihan: 1700000, jatuh_tempo: in3Days, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: 'Promo bulanan aktif' },
        { id_tagihan: 'INV-261202', id_kontrak: 'KTR-102', id_user: 'USR-002', nama_penghuni: 'Nadia Kusuma Dewi', no_kamar: '102', periode_bulan: ym, jenis_tagihan: 'Sewa Bulanan', harga_asli: 1900000, potongan_promo_voucher: 200000, nominal_tagihan: 1700000, jatuh_tempo: todayStr, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: '' },
        { id_tagihan: 'INV-261101', id_kontrak: 'KTR-101', id_user: 'USR-001', nama_penghuni: 'Aulia Rahma Putri', no_kamar: '101', periode_bulan: '2026-11', jenis_tagihan: 'Sewa Bulanan', harga_asli: 1900000, potongan_promo_voucher: 200000, nominal_tagihan: 1700000, jatuh_tempo: '2026-11-10', status_bayar: 'Lunas', url_bukti_bayar: '', tgl_lunas: '2026-11-08T09:15:00Z', qr_token_hmac: 'GSQR_INV261101_VALID9921', terakhir_reminder_at: '', catatan: 'Lunas tepat waktu' },
        { id_tagihan: 'INV-261102', id_kontrak: 'KTR-102', id_user: 'USR-002', nama_penghuni: 'Nadia Kusuma Dewi', no_kamar: '102', periode_bulan: '2026-11', jenis_tagihan: 'Sewa Bulanan', harga_asli: 1900000, potongan_promo_voucher: 200000, nominal_tagihan: 1700000, jatuh_tempo: '2026-11-10', status_bayar: 'Lunas', url_bukti_bayar: '', tgl_lunas: '2026-11-09T14:20:00Z', qr_token_hmac: 'GSQR_INV261102_VALID8832', terakhir_reminder_at: '', catatan: '' },
        { id_tagihan: 'INV-261103', id_kontrak: 'KTR-201', id_user: 'USR-003', nama_penghuni: 'Salsa Bila Maharani', no_kamar: '201', periode_bulan: '2026-11', jenis_tagihan: 'Paket 3 Bulan', harga_asli: 5700000, potongan_promo_voucher: 750000, nominal_tagihan: 4950000, jatuh_tempo: '2026-11-05', status_bayar: 'Lunas', url_bukti_bayar: '', tgl_lunas: '2026-11-04T11:00:00Z', qr_token_hmac: 'GSQR_INV261103_VALID7743', terakhir_reminder_at: '', catatan: '' }
      ],
      expenses: [
        { id_pengeluaran: 'EXP-001', tanggal: '2026-11-05', kategori: 'Listrik', deskripsi: 'Token Listrik Area Umum & Pompa', nominal: 850000, url_nota: '', dicatat_oleh: 'Admin' },
        { id_pengeluaran: 'EXP-002', tanggal: '2026-11-12', kategori: 'WiFi', deskripsi: 'Langganan Biznet Fiber 300 Mbps (3 Lantai)', nominal: 650000, url_nota: '', dicatat_oleh: 'Admin' },
        { id_pengeluaran: 'EXP-003', tanggal: '2026-12-01', kategori: 'Perawatan', deskripsi: 'Cuci AC berkala Lantai 1 & 2', nominal: 450000, url_nota: '', dicatat_oleh: 'Admin' }
      ],
      complaints: [
        { id_keluhan: 'KLH-301', id_user: 'USR-001', nama_penghuni: 'Aulia Rahma Putri', no_kamar: '101', kategori: 'AC', deskripsi: 'AC kurang dingin sejak kemarin malam, mohon dibantu cek filter.', url_foto_keluhan: '', status: 'Diproses', tanggapan_admin: 'Teknisi AC dijadwalkan datang hari ini pukul 14.00 WIB ya Kak.', created_at: '2026-12-03T08:30:00Z', selesai_at: '' }
      ],
      announcements: [
        { id_pengumuman: 'PNG-001', judul: 'KULKAS BARU & PROMO VOUCHER SUJIVA200', isi: 'Kulkas pantry bersama dipasang minggu ini! Gunakan kode voucher SUJIVA200 untuk potongan langsung Rp 200.000 bagi penghuni baru & perpanjangan.', tanggal: todayStr, is_aktif: true, target: 'Publik' },
        { id_pengumuman: 'PNG-002', judul: 'JADWAL CUCI AC & KEBERSIHAN AREA UMUM', isi: 'Pembersihan berkala area lounge, pantry, dan pengecekan AC lantai 1–3 dilaksanakan setiap hari Sabtu pukul 09.00–12.00 WIB.', tanggal: todayStr, is_aktif: true, target: 'Publik' }
      ],
      reviews: [
        { id_ulasan: 'ULS-101', id_user: 'USR-001', nama: 'Aulia Rahma Putri', asal: 'Mahasiswi UB • Surabaya', rating: 5, kesan: 'Kamarnya bersih banget, AC dingin, water heater & Smart TV lengkap. Lingkungan khusus putri di Dieng ini super tenang buat belajar.', is_aktif: true, created_at: '2026-11-18T08:00:00Z' },
        { id_ulasan: 'ULS-102', id_user: 'USR-002', nama: 'Nadia Kusuma Dewi', asal: 'Mahasiswi UNMER • Sidoarjo', rating: 5, kesan: 'Jarak ke kampus cuma 5 menit! Parkiran motor & mobil luas, keamanan CCTV 24 jam bikin orang tua di rumah ikut tenang.', is_aktif: true, created_at: '2026-11-22T10:15:00Z' },
        { id_ulasan: 'ULS-103', id_user: 'USR-003', nama: 'Salsa Bila Maharani', asal: 'Mahasiswi UM • Kediri', rating: 5, kesan: 'Suka banget sama sistem E-Kontrak & tagihan QR-nya, semuanya serba rapi dan transparan. Tarif flat sampai check-out benar-benar membantu!', is_aktif: true, created_at: '2026-11-28T14:30:00Z' },
        { id_ulasan: 'ULS-104', id_user: 'USR-D04', nama: 'Clarissa Amelia', asal: 'Mahasiswi UMM • Jakarta', rating: 5, kesan: 'WiFi-nya kencang banget di semua lantai, buat kuliah online dan nugas malam lancar jaya. Pengelolanya juga ramah dan fast response.', is_aktif: true, created_at: '2026-12-01T09:20:00Z' },
        { id_ulasan: 'ULS-105', id_user: 'USR-D05', nama: 'Zahra Nabila', asal: 'Karyawan Swasta • Gresik', rating: 5, kesan: 'Pantry bersih, ada kulkas bersama, dan suasananya homy seperti di rumah sendiri. Worth it banget untuk kos putri eksklusif di Malang.', is_aktif: true, created_at: '2026-12-02T16:45:00Z' },
        { id_ulasan: 'ULS-106', id_user: 'USR-D06', nama: 'Rania Azzahra', asal: 'Mahasiswi UB • Semarang', rating: 5, kesan: 'Proses survey sampai booking Auto-Lock 24 jam gampang banget, nggak takut kamar keburu diambil orang lain.', is_aktif: true, created_at: '2026-12-03T11:10:00Z' },
        { id_ulasan: 'ULS-107', id_user: 'USR-D07', nama: 'Putri Maharani', asal: 'Mahasiswi Polinema • Blitar', rating: 4, kesan: 'Lokasi sangat strategis dekat minimarket, kafe, dan jalan utama Dieng. Kamar tipe B luas dan pencahayaan alaminya bagus.', is_aktif: true, created_at: '2026-12-04T19:00:00Z' }
      ],
      places: [
        { id_tempat: 'TMP-1', nama_tempat: 'Kawasan Kampus Malang (UNMER & UB)', kategori: 'Kampus', jarak_waktu: '5 menit', deskripsi: 'Akses super cepat menuju kampus utama di kawasan Dieng & Veteran.', url_foto: (CFG.DEFAULT_PLACE_IMGS || [])[0] || '', link_maps: 'https://maps.google.com/?q=Universitas+Merdeka+Malang', urutan: 1 },
        { id_tempat: 'TMP-2', nama_tempat: 'Malang City Point & Dieng Plaza', kategori: 'Belanja', jarak_waktu: '3 menit', deskripsi: 'Pusat perbelanjaan, bioskop, dan restoran modern dekat hunian.', url_foto: (CFG.DEFAULT_PLACE_IMGS || [])[1] || '', link_maps: 'https://maps.google.com/?q=Malang+City+Point', urutan: 2 },
        { id_tempat: 'TMP-3', nama_tempat: 'Klinik & Apotek 24 Jam', kategori: 'Kesehatan', jarak_waktu: '4 menit', deskripsi: 'Akses layanan kesehatan dan apotek 24 jam di Raya Dieng.', url_foto: (CFG.DEFAULT_PLACE_IMGS || [])[2] || '', link_maps: 'https://maps.google.com/?q=Apotek+Dieng+Malang', urutan: 3 },
        { id_tempat: 'TMP-4', nama_tempat: 'Kafe & Coworking Space Dieng', kategori: 'Kuliner', jarak_waktu: '2 menit', deskripsi: 'Pilihan kafe estetik & ruang belajar nyaman sepanjang jalan Dieng.', url_foto: (CFG.DEFAULT_PLACE_IMGS || [])[1] || '', link_maps: 'https://maps.google.com/?q=Kafe+Dieng+Malang', urutan: 4 },
        { id_tempat: 'TMP-5', nama_tempat: 'Minimarket & ATM Center', kategori: 'Belanja', jarak_waktu: '2 menit', deskripsi: 'Indomaret, Alfamart, laundry ekspres, & ATM 24 jam.', url_foto: (CFG.DEFAULT_PLACE_IMGS || [])[0] || '', link_maps: 'https://maps.google.com/?q=Dieng+Malang', urutan: 5 }
      ],
      settings: {
        NAMA_KOS: 'GRAND SUJIVA',
        TAGLINE: 'Kos Putri Eksklusif Malang',
        ALAMAT: 'Jl. Indah Dieng D No. 6, Malang, Jawa Timur',
        WA_ADMIN: '6281234567890',
        EMAIL_ADMIN: 'admin@grandsujiva.my.id',
        MAPS_EMBED_URL: 'https://www.google.com/maps?q=Jl.+Indah+Dieng+D+No.+6,+Malang&output=embed',
        MAPS_LINK_URL: 'https://www.google.com/maps/search/?api=1&query=Jl.+Indah+Dieng+D+No.+6,+Malang',
        HERO_HEADLINE: 'Hunian Putri Eksklusif di Jantung Kota Malang',
        HERO_SUBTITLE: 'Jl. Indah Dieng D No. 6, Malang • 42 Unit Full Furnished • Aman, Tenang & Strategis',
        HERO_IMAGE_URL: CFG.DEFAULT_HERO_IMG || '',
        HERO_CTA_TEXT: 'Jelajahi 42 Kamar',
        PROMO_BANNER_TITLE: 'Nikmati Harga Promo & Kode Voucher Spesial',
        PROMO_BANNER_SUBTITLE: 'Masukkan kode SUJIVA200 saat booking atau perpanjangan untuk potongan Rp 200.000 langsung.',
        PROMO_BANNER_IMAGE_URL: CFG.DEFAULT_PROMO_IMG || '',
        REKENING_BANK: 'BCA 1234-567-890 a.n. Manajemen Grand Sujiva Malang',
        HOLD_JAM: 24,
        DP_MIN_PERSEN: 50,
        JAM_OPERASIONAL: 'Senin – Minggu, 08:00 – 20:00 WIB',
        IG_URL: 'https://instagram.com/grandsujiva',
        TEMPLATE_WA_H7: 'Halo Kak {nama}, pengingat ramah dari Grand Sujiva. Tagihan Kamar {kamar} periode {periode} sebesar {nominal} jatuh tempo 7 hari lagi ({jatuh_tempo}).',
        TEMPLATE_WA_H0: 'Halo Kak {nama}, hari ini ({jatuh_tempo}) jatuh tempo tagihan Kamar {kamar} sebesar {nominal}. Silakan unggah bukti transfer di Portal Penghuni.',
        TATA_TERTIB: [
          'Grand Sujiva adalah hunian khusus putri; tamu laki-laki dilarang keras masuk ke area kamar/lantai hunian.',
          'Jam bertamu di area lounge lantai 1 maksimal pukul 21.00 WIB dengan wajib melapor ke pengelola.',
          'Pembayaran sewa bulanan maksimal dilakukan sesuai tanggal jatuh tempo pada kontrak aktif.',
          'Penghuni wajib menjaga kebersihan, ketenangan, dan keutuhan seluruh inventaris kamar (AC, Smart TV, Water Heater, furnitur).',
          'Dilarang merokok, membawa minuman beralkohol, obat terlarang, atau hewan peliharaan di area kos.',
          'Pengajuan perpanjangan sewa atau rencana pindah (check-out) wajib disampaikan minimal H-14 melalui Portal Penghuni.'
        ]
      },
      secretsMasked: {
        FONNTE_TOKEN: { ada: false, tersamar: '' },
        WEBHOOK_SECRET: { ada: false, tersamar: '' },
        GOOGLE_CLIENT_ID: { ada: false, tersamar: '' }
      }
    };
  }

  function loadDemo_() {
    try {
      const s = localStorage.getItem(DEMO_KEY);
      if (s) return JSON.parse(s);
    } catch (e) {}
    const db = seedDemoDb_();
    saveDemo_(db);
    return db;
  }

  function saveDemo_(db) {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch (e) {}
  }

  function computeAdminKpi_(db) {
    const totalUnit = db.rooms.length;
    const terisi = db.rooms.filter(function (r) { return r.status === 'Terisi'; }).length;
    const pemasukan = db.bills.filter(function (b) { return b.status_bayar === 'Lunas'; }).reduce(function (a, b) { return a + Number(b.nominal_tagihan || 0); }, 0);
    const pengeluaran = db.expenses.reduce(function (a, b) { return a + Number(b.nominal || 0); }, 0);
    const tunggakan = db.bills.filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; }).reduce(function (a, b) { return a + Number(b.nominal_tagihan || 0); }, 0);
    return {
      totalUnit: totalUnit, terisi: terisi, okupansiPersen: Math.round((terisi / totalUnit) * 100),
      pemasukan: pemasukan, pengeluaran: pengeluaran, labaBersih: pemasukan - pengeluaran, tunggakan: tunggakan,
      antreanBooking: db.bookings.filter(function (b) { return b.status_booking === 'Menunggu Verifikasi' || b.status_booking === 'Menunggu Bayar'; }).length,
      antreanKontrak: db.contracts.filter(function (c) { return c.status_kontrak === 'Pengajuan Offline' || c.status_kontrak === 'Pengajuan Perpanjang' || c.status_kontrak === 'Pengajuan Pindah'; }).length,
      antreanSurvey: db.surveys.filter(function (s) { return s.status_survey === 'Menunggu'; }).length,
      antreanKeluhan: db.complaints.filter(function (c) { return c.status !== 'Selesai'; }).length,
      antreanMasukan: (db.feedbacks || []).filter(function (f) { return f.status === 'Baru'; }).length,
      antreanTagihan: db.bills.filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; }).length
    };
  }

  const DemoEngine = {
    handle: async function (action, data) {
      const db = loadDemo_();
      const auth = GS.Store.getAuth();
      const me = auth && auth.user ? (db.users.find(function (u) { return u.id_user === auth.user.id_user; }) || auth.user) : null;

      switch (action) {
        case 'publicBootstrap':
          return {
            success: true, ms: 4, cached: true,
            data: {
              rooms: db.rooms,
              paket: db.packages.filter(function (p) { return p.is_aktif; }),
              vouchersTeaser: db.vouchers.filter(function (v) { return v.is_aktif && v.kuota_terpakai < v.kuota_total; }),
              pengumuman: db.announcements.filter(function (a) { return a.is_aktif; }),
              tempat: db.places.slice().sort(function (a, b) { return (a.urutan || 9) - (b.urutan || 9); }),
              settings: db.settings,
              summary: {
                totalUnit: db.rooms.length,
                kosong: db.rooms.filter(function (r) { return r.status === 'Kosong'; }).length,
                dipesan: db.rooms.filter(function (r) { return r.status === 'Dipesan'; }).length,
                terisi: db.rooms.filter(function (r) { return r.status === 'Terisi'; }).length
              }
            }
          };

        case 'validateVoucher': {
          const code = String(data.kode_voucher || '').trim().toUpperCase();
          const v = db.vouchers.find(function (x) { return x.kode_voucher.toUpperCase() === code; });
          if (!v || !v.is_aktif) return { success: false, message: 'Kode voucher "' + code + '" tidak ditemukan atau nonaktif.' };
          if (v.kuota_terpakai >= v.kuota_total) return { success: false, message: 'Kuota voucher sudah habis.' };
          const sub = Number(data.subtotal) || 0;
          if (sub < Number(v.min_transaksi || 0)) return { success: false, message: 'Minimal transaksi ' + GS.rp(v.min_transaksi) + '.' };
          let pot = v.tipe_diskon === 'Persen' ? Math.round(sub * v.nilai_diskon / 100) : Number(v.nilai_diskon);
          if (v.tipe_diskon === 'Persen' && v.maks_diskon > 0) pot = Math.min(pot, v.maks_diskon);
          return { success: true, data: { valid: true, kode_voucher: v.kode_voucher, nama_promo: v.nama_promo, potongan: Math.min(pot, sub) } };
        }

        case 'verifyQr': {
          if (String(data.type || '').toUpperCase() === 'IDENTITAS') {
            const u = db.users.find(function (x) { return x.id_user === data.id; }) || db.users[1];
            return {
              success: true,
              data: {
                valid: true, isIdCard: true, docType: 'Kartu Identitas Penghuni Resmi',
                docId: u.id_user, no_kamar: u.no_kamar_aktif || '', nama_penghuni: (u.nama_lengkap || '').toUpperCase(),
                status: u.no_kamar_aktif ? ('Penghuni Aktif — Kamar ' + u.no_kamar_aktif) : 'Calon Penghuni Terverifikasi',
                card: { id_user: u.id_user, nama: (u.nama_lengkap || '').toUpperCase(), nik_masked: '357301 •••••• 0001', ttl: 'MALANG, 17-08-2004', domisili: 'KABUPATEN MALANG, JAWA TIMUR', plat_nomor: u.plat_nomor || 'Tidak ada', no_kamar: u.no_kamar_aktif || '', role: u.role, verified_ai: true, tgl_selesai: '', created_at: u.created_at || '' }
              }
            };
          }
          const b = db.bills.find(function (x) { return x.id_tagihan === data.id; });
          if (b) return { success: true, data: { valid: b.status_bayar === 'Lunas', docType: 'Kwitansi Pembayaran Resmi', docId: b.id_tagihan, no_kamar: b.no_kamar, nama_penghuni: b.nama_penghuni, periode_bulan: b.periode_bulan, nominal_tagihan: b.nominal_tagihan, tgl_lunas: b.tgl_lunas, status: b.status_bayar } };
          const k = db.contracts.find(function (x) { return x.id_kontrak === data.id; });
          if (k) return { success: true, data: { valid: !!k.setuju_tatib_at, docType: 'E-Kontrak Digital Grand Sujiva', docId: k.id_kontrak, no_kamar: k.no_kamar, nama_penghuni: k.nama_penghuni, tgl_mulai: k.tgl_mulai, tgl_selesai: k.tgl_selesai, status: k.status_kontrak } };
          return { success: false, message: 'Dokumen tidak ditemukan.' };
        }

        case 'authLogin': {
          const idf = String(data.identifier || '').trim().toLowerCase();
          let u = db.users.find(function (x) {
            return (x.username && x.username.toLowerCase() === idf) ||
              (x.email && x.email.toLowerCase() === idf) ||
              (x.no_wa && x.no_wa === GS.normalizeWa(idf));
          });
          if (!u && (idf === 'admin' || idf === 'admin.darurat')) u = db.users[0];
          if (!u) return { success: false, message: 'Akun demo: admin / aulia101 (atau email terdaftar).' };
          const boot = u.role === 'Admin'
            ? (await DemoEngine.handle('adminBootstrap', {})).data
            : DemoEngine.buildRes(db, u);
          return { success: true, data: { token: 'demo-token-' + u.id_user, user: u, bootstrap: boot } };
        }

        case 'authRegister': {
          const uname = String(data.username || '').trim().toLowerCase();
          if (uname && db.users.some(function (x) { return (x.username || '').toLowerCase() === uname; })) {
            return { success: false, message: 'Username "' + uname + '" sudah digunakan.' };
          }
          const nu = {
            id_user: 'USR-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
            nama_lengkap: data.nama_lengkap, username: uname, email: String(data.email || '').toLowerCase() || (uname + '@grandsujiva.local'),
            no_wa: GS.normalizeWa(data.no_wa), role: 'Calon', no_kamar_aktif: '', tgl_mulai_huni: '',
            has_ktp: false, has_doc2: false, has_complete_docs: false, nama_wali: '', no_wa_wali: '', hubungan_wali: '', status_akun: 'Aktif', created_at: new Date().toISOString()
          };
          db.users.push(nu); saveDemo_(db);
          return { success: true, message: 'Akun berhasil dibuat!', data: { token: 'demo-token-' + nu.id_user, user: nu, bootstrap: DemoEngine.buildRes(db, nu) } };
        }

        case 'authChangePassword':
          return { success: true, message: 'Kata sandi berhasil diperbarui (Mode Pratinjau).', data: { token: auth ? auth.token : '' } };

        case 'authRequestReset':
          return { success: true, message: 'Mode Pratinjau: Gunakan kode OTP 123456.', data: { masked_email: 'de***o@grandsujiva.my.id', expires_min: 10, via_wa: false } };

        case 'authConfirmReset':
          if (String(data.otp || '') !== '123456') return { success: false, message: 'Mode Pratinjau: Masukkan kode OTP 123456.' };
          return { success: true, message: 'Kata sandi berhasil direset (Mode Pratinjau)!', data: { reset: true } };

        case 'passkeyList':
          return { success: true, data: { enabled: true, list: (me && me.passkeys) || [] } };

        case 'passkeyRegOptions':
          return { success: true, data: { challengeId: 'DEMO_PKR', challenge: 'ZGVtb19jaGFsbGVuZ2VfMzJieXRlc19ncmFuZHN1aml2YQ', rp: { id: data.rpId || location.hostname, name: 'Grand Sujiva' }, user: { id: 'VVNSLTAwMg', name: (me && me.email) || 'demo', displayName: (me && me.nama_lengkap) || 'Demo User' }, excludeIds: [] } };

        case 'passkeyRegFinish':
          if (me) {
            me.passkeys = (me.passkeys || []).concat([{ id: data.credentialId || ('DEMO_' + Date.now()), label: data.label || 'Perangkat Demo', rpId: location.hostname, created_at: new Date().toISOString(), last_used_at: '' }]);
            me.passkey_count = me.passkeys.length;
            saveDemo_(db);
          }
          return { success: true, message: 'Face ID / Sidik Jari aktif (Mode Pratinjau)!', data: { registered: true, list: (me && me.passkeys) || [] } };

        case 'passkeyDelete':
          if (me) {
            me.passkeys = (me.passkeys || []).filter(function (k) { return k.id !== data.credentialId; });
            me.passkey_count = me.passkeys.length;
            saveDemo_(db);
          }
          return { success: true, message: 'Perangkat biometrik dihapus (Mode Pratinjau).', data: { deleted: true, list: (me && me.passkeys) || [] } };

        case 'passkeyLoginOptions':
          return { success: true, data: { challengeId: 'DEMO_PKA', challenge: 'ZGVtb19jaGFsbGVuZ2VfMzJieXRlc19ncmFuZHN1aml2YQ', rpId: data.rpId || location.hostname, allowIds: [] } };

        case 'passkeyLoginVerify': {
          const demoU = db.users[1] || db.users[0];
          return { success: true, data: { token: 'DEMO_BIO_' + demoU.id_user, user: demoU, bootstrap: demoU.role === 'Admin' ? Object.assign({ kpi: computeAdminKpi_(db) }, db) : DemoEngine.buildRes(db, demoU) } };
        }

        case 'residentBootstrap':
          return { success: true, data: DemoEngine.buildRes(db, me || db.users[1]) };

        case 'adminBootstrap': {
          const demoDays = [
            { offset: 6, m: 7, d: 3 }, { offset: 5, m: 9, d: 4 }, { offset: 4, m: 8, d: 5 },
            { offset: 3, m: 11, d: 4 }, { offset: 2, m: 10, d: 5 }, { offset: 1, m: 12, d: 6 }, { offset: 0, m: 13, d: 5 }
          ].map(function (it) {
            const dt = new Date(Date.now() - it.offset * 86400000).toISOString().slice(0, 10);
            return { date: dt, total: it.m + it.d, mobile: it.m, desktop: it.d };
          });
          return {
            success: true, ms: 5,
            data: Object.assign({
              kpi: computeAdminKpi_(db),
              traffic: { today: 18, last7: 102, prev7: 78, growth7Pct: 31, thisMonth: 285, prevMonth: 210, growthPct: 36, mobile30: 198, desktop30: 87, days7: demoDays },
              currentAdmin: { is_darurat: true, can_delete_user: true, id_user: 'DARURAT' }
            }, db)
          };
        }

        case 'createSurvey': {
          const row = { id_survey: 'SRV-' + Math.floor(100 + Math.random() * 900), id_user: me ? me.id_user : 'GUEST', nama: data.nama, no_wa: GS.normalizeWa(data.no_wa), no_kamar_minat: data.no_kamar_minat || 'Rekomendasi', tgl_survey: data.tgl_survey, jam_survey: data.jam_survey, status_survey: 'Menunggu', catatan: data.catatan || '', created_at: new Date().toISOString() };
          db.surveys.unshift(row); saveDemo_(db);
          return { success: true, message: 'Jadwal survey berhasil dikirim!', data: row };
        }

        case 'createBooking': {
          const rm = db.rooms.find(function (r) { return r.no_kamar === String(data.no_kamar); });
          if (!rm || rm.status !== 'Kosong') return { success: false, message: 'Kamar sedang tidak kosong.' };
          const pk = db.packages.find(function (p) { return p.id_paket === data.id_paket; }) || db.packages[0];
          const hargaAwal = pk.durasi_bulan === 1 ? (rm.is_promo_aktif ? rm.harga_promo : rm.harga_asli) : (pk.harga_promo || pk.harga_asli);
          let pot = 0, vc = '';
          if (data.kode_voucher) {
            const vr = await DemoEngine.handle('validateVoucher', { kode_voucher: data.kode_voucher, subtotal: hargaAwal });
            if (!vr.success) return vr;
            pot = vr.data.potongan; vc = vr.data.kode_voucher;
            const vObj = db.vouchers.find(function (x) { return x.kode_voucher === vc; });
            if (vObj) vObj.kuota_terpakai++;
          }
          const total = Math.max(0, hargaAwal - pot);
          const dp = Math.round(total * Math.max(50, Number(db.settings.DP_MIN_PERSEN) || 50) / 100);
          const holdUntil = new Date(Date.now() + (db.settings.HOLD_JAM || 24) * 3600000).toISOString();
          rm.status = 'Dipesan'; rm.hold_expired_at = holdUntil;
          if (me) { me.nama_wali = data.nama_wali; me.no_wa_wali = data.no_wa_wali; me.hubungan_wali = data.hubungan_wali; if (data.ktp_base64) { me.has_ktp = true; me.url_ktp_ktm = data.ktp_base64; } }
          const hasDp = !!data.bukti_dp_base64;
          const bk = { id_booking: 'BK-' + Math.floor(1000 + Math.random() * 9000), id_user: me ? me.id_user : 'USR-004', nama_pemesan: me ? me.nama_lengkap : 'Calon Penghuni', no_wa_pemesan: me ? me.no_wa : '', no_kamar: rm.no_kamar, id_paket: pk.id_paket, nama_paket: pk.nama_paket, tgl_rencana_huni: data.tgl_rencana_huni, harga_awal: hargaAwal, kode_voucher: vc, potongan_voucher: pot, total_bayar: total, dp_nominal: dp, url_bukti_dp: data.bukti_dp_base64 || '', hold_until: holdUntil, status_booking: hasDp ? 'Menunggu Verifikasi' : 'Menunggu Bayar', catatan_admin: '', created_at: new Date().toISOString() };
          db.bookings.unshift(bk);
          if (hasDp) {
            const per = String(data.tgl_rencana_huni || new Date().toISOString()).slice(0, 7);
            db.bills.unshift({ id_tagihan: 'INV-DP' + Date.now().toString().slice(-4), id_kontrak: '', id_user: bk.id_user, nama_penghuni: bk.nama_pemesan, no_kamar: bk.no_kamar, periode_bulan: per, jenis_tagihan: 'DP Booking (' + pk.nama_paket + ')', harga_asli: hargaAwal, potongan_promo_voucher: pot, nominal_tagihan: dp, jatuh_tempo: data.tgl_rencana_huni, status_bayar: 'Lunas', url_bukti_bayar: data.bukti_dp_base64, tgl_lunas: new Date().toISOString(), qr_token_hmac: 'GSQR_DEMO_DP', terakhir_reminder_at: '', catatan: 'DP Booking ' + bk.id_booking });
            if (total > dp) {
              db.bills.unshift({ id_tagihan: 'INV-PL' + Date.now().toString().slice(-4), id_kontrak: '', id_user: bk.id_user, nama_penghuni: bk.nama_pemesan, no_kamar: bk.no_kamar, periode_bulan: per, jenis_tagihan: 'Pelunasan Sewa (' + pk.nama_paket + ')', harga_asli: total - dp, potongan_promo_voucher: 0, nominal_tagihan: total - dp, jatuh_tempo: data.tgl_rencana_huni, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: 'Sisa pelunasan setelah DP Booking ' + bk.id_booking });
            }
          }
          saveDemo_(db);
          return { success: true, message: hasDp ? 'Booking & DP berhasil! DP tercatat masuk laporan & tagihan pelunasan tersedia terpisah.' : 'Kamar ' + rm.no_kamar + ' dikunci 24 jam! Silakan unggah bukti DP.', data: bk };
        }

        case 'uploadBookingProof': {
          const b = db.bookings.find(function (x) { return x.id_booking === data.id_booking; });
          if (b) {
            b.url_bukti_dp = data.bukti_base64; b.status_booking = 'Menunggu Verifikasi';
            const exists = db.bills.some(function (x) { return String(x.catatan || '').indexOf(b.id_booking) !== -1; });
            if (!exists) {
              const per = String(b.tgl_rencana_huni || new Date().toISOString()).slice(0, 7);
              db.bills.unshift({ id_tagihan: 'INV-DP' + Date.now().toString().slice(-4), id_kontrak: '', id_user: b.id_user, nama_penghuni: b.nama_pemesan, no_kamar: b.no_kamar, periode_bulan: per, jenis_tagihan: 'DP Booking (' + b.nama_paket + ')', harga_asli: b.harga_awal, potongan_promo_voucher: b.potongan_voucher, nominal_tagihan: b.dp_nominal, jatuh_tempo: b.tgl_rencana_huni, status_bayar: 'Lunas', url_bukti_bayar: data.bukti_base64, tgl_lunas: new Date().toISOString(), qr_token_hmac: 'GSQR_DEMO_DP', terakhir_reminder_at: '', catatan: 'DP Booking ' + b.id_booking });
              if (b.total_bayar > b.dp_nominal) {
                db.bills.unshift({ id_tagihan: 'INV-PL' + Date.now().toString().slice(-4), id_kontrak: '', id_user: b.id_user, nama_penghuni: b.nama_pemesan, no_kamar: b.no_kamar, periode_bulan: per, jenis_tagihan: 'Pelunasan Sewa (' + b.nama_paket + ')', harga_asli: b.total_bayar - b.dp_nominal, potongan_promo_voucher: 0, nominal_tagihan: b.total_bayar - b.dp_nominal, jatuh_tempo: b.tgl_rencana_huni, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: 'Sisa pelunasan setelah DP Booking ' + b.id_booking });
              }
            }
            saveDemo_(db);
          }
          return { success: true, message: 'Bukti DP berhasil diunggah & tercatat masuk laporan!' };
        }

        case 'signEContract': {
          const k = db.contracts.find(function (x) { return x.id_kontrak === data.id_kontrak; });
          if (k) { k.ttd_digital_url = data.ttd_base64; k.setuju_tatib_at = new Date().toISOString(); saveDemo_(db); }
          return { success: true, message: 'E-Kontrak & Tata Tertib berhasil ditandatangani!' };
        }

        case 'uploadBillProof': {
          const b = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (b) { b.url_bukti_bayar = data.bukti_base64; b.status_bayar = 'Menunggu Verifikasi'; saveDemo_(db); }
          return { success: true, message: 'Bukti pembayaran terkirim! Menunggu verifikasi Admin.' };
        }

        case 'generateReviewAi':
          return {
            success: true,
            data: {
              text: 'Tinggal di Grand Sujiva benar-benar nyaman dan tenang. Kamarnya bersih, full furnished (AC, water heater, Smart TV lengkap), WiFi kencang, dan lingkungannya aman khusus putri. Pengelolanya juga ramah dan responsif!',
              ai: false
            }
          };
        case 'createReview': {
          db.reviews = db.reviews || [];
          const uid = me ? me.id_user : 'USR-001';
          const myCount = db.reviews.filter(function (x) { return String(x.id_user || '') === String(uid); }).length;
          if (myCount >= 2) {
            return { success: false, message: 'Batas maksimal tercapai! Setiap akun hanya dapat mengisi ulasan maksimal 2 kali.' };
          }
          const rv = { id_ulasan: 'ULS-' + Math.floor(100 + Math.random() * 900), id_user: uid, nama: data.nama, asal: data.asal, rating: Number(data.rating) || 5, kesan: data.kesan, is_aktif: true, created_at: new Date().toISOString() };
          db.reviews.unshift(rv); saveDemo_(db);
          return { success: true, message: 'Terima kasih! Ulasan Anda sudah tampil di beranda Grand Sujiva.', data: Object.assign({}, rv, { my_review_count: myCount + 1 }), my_review_count: myCount + 1 };
        }
        case 'adminReviewAction': {
          db.reviews = db.reviews || [];
          if (data.mode === 'DELETE') {
            db.reviews = db.reviews.filter(function (x) { return x.id_ulasan !== data.id_ulasan; });
            saveDemo_(db);
            return { success: true, message: 'Ulasan berhasil dihapus.' };
          }
          const r = db.reviews.find(function (x) { return x.id_ulasan === data.id_ulasan; });
          if (r) { r.is_aktif = !r.is_aktif; saveDemo_(db); }
          return { success: true, message: 'Status ulasan diperbarui.' };
        }
        case 'createFeedback': {
          db.feedbacks = db.feedbacks || [];
          const fbNew = { id_masukan: 'MSK-' + Math.floor(100 + Math.random() * 900), id_user: me ? me.id_user : 'USR-001', nama_penghuni: me ? me.nama_lengkap : 'Penghuni', no_kamar: (me && me.no_kamar_aktif) || '101', kategori: data.kategori, judul: data.judul, isi: data.isi, status: 'Baru', tanggapan_admin: '', created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
          db.feedbacks.unshift(fbNew); saveDemo_(db);
          return { success: true, message: 'Terima kasih! Masukan Anda (' + fbNew.id_masukan + ') sudah diterima pengelola.', data: fbNew };
        }

        case 'createComplaint': {
          const c = { id_keluhan: 'KLH-' + Math.floor(100 + Math.random() * 900), id_user: me ? me.id_user : 'USR-001', nama_penghuni: me ? me.nama_lengkap : 'Penghuni', no_kamar: (me && me.no_kamar_aktif) || '101', kategori: data.kategori, deskripsi: data.deskripsi, url_foto_keluhan: data.foto_base64 || '', status: 'Dilaporkan', tanggapan_admin: '', created_at: new Date().toISOString(), selesai_at: '' };
          db.complaints.unshift(c); saveDemo_(db);
          return { success: true, message: 'Keluhan dilaporkan (' + c.id_keluhan + ').', data: c };
        }

        case 'updateResidentProfile':
          if (me) {
            const uname = String(data.username || '').trim().toLowerCase();
            if (uname && db.users.some(function (x) { return x.id_user !== me.id_user && (x.username || '').toLowerCase() === uname; })) {
              return { success: false, message: 'Username "' + uname + '" sudah dipakai pengguna lain.' };
            }
            Object.assign(me, {
              nama_lengkap: data.nama_lengkap,
              username: uname || me.username || '',
              no_wa: data.no_wa,
              nama_wali: data.nama_wali,
              no_wa_wali: data.no_wa_wali,
              hubungan_wali: data.hubungan_wali,
              plat_nomor: String(data.plat_nomor || '').trim().toUpperCase()
            });
            if (data.ktp_base64) { me.has_ktp = true; me.url_ktp_ktm = data.ktp_base64; }
            if (data.doc2_base64) { me.has_doc2 = true; me.url_doc2 = data.doc2_base64; }
            if (data.kendaraan_base64) { me.has_kendaraan = true; me.url_foto_kendaraan = data.kendaraan_base64; }
            me.has_complete_docs = !!me.has_ktp;
            saveDemo_(db);
          }
          return { success: true, data: { updated: true, profile: me }, message: 'Profil, dokumen & info kendaraan tersimpan!' };

        case 'requestRenewal': {
          const k = db.contracts.find(function (x) { return x.id_kontrak === data.id_kontrak; });
          if (k) { k.status_kontrak = 'Pengajuan Perpanjang'; k.catatan_pengajuan = 'Perpanjang paket ' + data.id_paket + (data.kode_voucher ? ' | Voucher: ' + data.kode_voucher : ''); saveDemo_(db); }
          return { success: true, message: 'Pengajuan perpanjangan terkirim ke Admin.' };
        }

        case 'requestMoveOut': {
          const k = db.contracts.find(function (x) { return x.id_kontrak === data.id_kontrak; });
          if (k) { k.status_kontrak = 'Pengajuan Pindah'; k.tgl_rencana_keluar = data.tgl_rencana_keluar; k.catatan_pengajuan = data.alasan || ''; saveDemo_(db); }
          return { success: true, message: 'Laporan rencana pindah berhasil dikirim.' };
        }

        case 'adminSaveRoom': {
          const r = db.rooms.find(function (x) { return x.id_kamar === data.id_kamar; });
          if (r) {
            Object.assign(r, { ukuran: data.ukuran, fasilitas: data.fasilitas, harga_asli: Number(data.harga_asli), harga_promo: Number(data.harga_promo), is_promo_aktif: !!data.is_promo_aktif, status: data.status, deskripsi: data.deskripsi });
            if (Array.isArray(data.fotos)) r.fotos = data.fotos.slice();
            if (Array.isArray(data.new_photos_base64) && data.new_photos_base64.length) r.fotos = (r.fotos || []).concat(data.new_photos_base64);
            saveDemo_(db);
          }
          return { success: true, message: 'Kamar ' + (r ? r.no_kamar : '') + ' berhasil diperbarui.' };
        }

        case 'adminBulkUpdateFloor': {
          const lt = String(data.lantai || 'all');
          const roomNums = Array.isArray(data.room_numbers) ? data.room_numbers.map(function (n) { return String(n).trim(); }).filter(Boolean) : [];
          const merged = (Array.isArray(data.fotos) ? data.fotos.slice() : []).concat(Array.isArray(data.new_photos_base64) ? data.new_photos_base64 : []);
          let cnt = 0;
          db.rooms.forEach(function (r) {
            if (roomNums.length) {
              if (roomNums.indexOf(String(r.no_kamar)) === -1) return;
            } else if (lt !== 'all' && String(r.lantai) !== lt) return;
            cnt++;
            if (lt !== 'all') r.lantai = Number(lt);
            if (data.apply_price) { r.harga_asli = Number(data.harga_asli); r.harga_promo = Number(data.harga_promo); r.is_promo_aktif = !!data.is_promo_aktif; }
            if (data.apply_size) r.ukuran = data.ukuran;
            if (data.apply_desc) { r.fasilitas = data.fasilitas; r.deskripsi = data.deskripsi; }
            if (data.apply_photos) r.fotos = merged.slice();
          });
          saveDemo_(db);
          return { success: true, data: { updatedCount: cnt, fotos: data.apply_photos ? merged : null }, message: 'Pengaturan diterapkan ke ' + cnt + ' kamar sekaligus!' };
        }

        case 'adminSaveInventory': {
          const row = { id_cek: 'INV-' + Date.now().toString().slice(-4), id_kontrak: data.id_kontrak || '', no_kamar: data.no_kamar, jenis_cek: data.jenis_cek, item_checklist_json: JSON.stringify(data.items || []), catatan_kondisi: data.catatan_kondisi || '', foto_kondisi_url: data.foto_base64 || '', tgl_cek: data.tgl_cek || new Date().toISOString().slice(0, 10), petugas: 'Admin' };
          db.inventories.unshift(row); saveDemo_(db);
          return { success: true, message: 'Checklist inventaris disimpan.', data: row };
        }

        case 'adminVerifyBooking': {
          const bk = db.bookings.find(function (x) { return x.id_booking === data.id_booking; });
          if (!bk) return { success: false, message: 'Booking tidak ditemukan.' };
          const rm = db.rooms.find(function (r) { return r.no_kamar === bk.no_kamar; });
          if (data.decision === 'REJECT') {
            bk.status_booking = 'Ditolak'; bk.catatan_admin = data.catatan_admin || 'Ditolak';
            if (rm) { rm.status = 'Kosong'; rm.hold_expired_at = ''; }
            saveDemo_(db);
            return { success: true, message: 'Booking ditolak & Kamar ' + bk.no_kamar + ' dibuka kembali.' };
          }
          bk.status_booking = 'Disetujui';
          if (rm) { rm.status = 'Terisi'; rm.hold_expired_at = ''; }
          const usr = db.users.find(function (u) { return u.id_user === bk.id_user; });
          if (usr) { usr.role = 'Penghuni'; usr.no_kamar_aktif = bk.no_kamar; usr.tgl_mulai_huni = bk.tgl_rencana_huni; }
          const kId = 'KTR-' + Math.floor(100 + Math.random() * 900);
          db.contracts.unshift({ id_kontrak: kId, id_user: bk.id_user, nama_penghuni: bk.nama_pemesan, no_kamar: bk.no_kamar, id_paket: bk.id_paket, nama_paket: bk.nama_paket, tgl_mulai: bk.tgl_rencana_huni, tgl_selesai: '2027-03-15', status_kontrak: 'Aktif', ttd_digital_url: '', setuju_tatib_at: '', pdf_kontrak_url: '', tgl_rencana_keluar: '', catatan_pengajuan: '', created_at: new Date().toISOString(), qr_sig: 'GSKTR_' + kId });
          db.bills.unshift({ id_tagihan: 'INV-' + Date.now().toString().slice(-6), id_kontrak: kId, id_user: bk.id_user, nama_penghuni: bk.nama_pemesan, no_kamar: bk.no_kamar, periode_bulan: bk.tgl_rencana_huni.slice(0, 7), jenis_tagihan: 'DP Booking (' + bk.nama_paket + ')', harga_asli: bk.harga_awal, potongan_promo_voucher: bk.potongan_voucher, nominal_tagihan: bk.dp_nominal, jatuh_tempo: bk.tgl_rencana_huni, status_bayar: 'Lunas', url_bukti_bayar: bk.url_bukti_dp, tgl_lunas: new Date().toISOString(), qr_token_hmac: 'GSQR_' + Date.now().toString(36).toUpperCase(), terakhir_reminder_at: '', catatan: 'Otomatis dari Booking ' + bk.id_booking });
          saveDemo_(db);
          return { success: true, message: 'Booking disetujui! Kamar ' + bk.no_kamar + ' kini Terisi & Kontrak aktif.' };
        }

        case 'adminGenerateBulkBills': {
          const per = data.periode_bulan || new Date().toISOString().slice(0, 7);
          const jt = data.jatuh_tempo || (per + '-10');
          let cnt = 0;
          db.contracts.filter(function (c) { return c.status_kontrak === 'Aktif' || c.status_kontrak === 'Pengajuan Perpanjang'; }).forEach(function (c) {
            const exists = db.bills.some(function (b) { return b.no_kamar === c.no_kamar && b.periode_bulan === per && b.jenis_tagihan === 'Sewa Bulanan'; });
            if (exists) return;
            const rm = db.rooms.find(function (r) { return r.no_kamar === c.no_kamar; });
            const asli = rm ? rm.harga_asli : 1900000;
            const net = rm && rm.is_promo_aktif ? rm.harga_promo : asli;
            db.bills.unshift({ id_tagihan: 'INV-' + Math.floor(100000 + Math.random() * 900000), id_kontrak: c.id_kontrak, id_user: c.id_user, nama_penghuni: c.nama_penghuni, no_kamar: c.no_kamar, periode_bulan: per, jenis_tagihan: 'Sewa Bulanan', harga_asli: asli, potongan_promo_voucher: asli - net, nominal_tagihan: net, jatuh_tempo: jt, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: 'Terbit massal 1-klik ' + per });
            cnt++;
            if (lt !== 'all') r.lantai = Number(lt);
          });
          saveDemo_(db);
          return { success: true, message: cnt ? ('Berhasil menerbitkan ' + cnt + ' tagihan periode ' + per + '!') : ('Semua penghuni aktif sudah memiliki tagihan untuk ' + per + '.') };
        }

        case 'adminCreateBill': {
          const row = { id_tagihan: 'INV-' + Date.now().toString().slice(-6), id_kontrak: '', id_user: '', nama_penghuni: data.nama_penghuni || ('Penghuni Kamar ' + data.no_kamar), no_kamar: data.no_kamar, periode_bulan: data.periode_bulan, jenis_tagihan: data.jenis_tagihan || 'Cicilan', harga_asli: Number(data.nominal_tagihan), potongan_promo_voucher: 0, nominal_tagihan: Number(data.nominal_tagihan), jatuh_tempo: data.jatuh_tempo, status_bayar: 'Belum Lunas', url_bukti_bayar: '', tgl_lunas: '', qr_token_hmac: '', terakhir_reminder_at: '', catatan: data.catatan || '' };
          db.bills.unshift(row); saveDemo_(db);
          return { success: true, message: 'Tagihan berhasil ditambahkan.' };
        }

        case 'adminMarkBillPaid': {
          const b = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (b) { b.status_bayar = 'Lunas'; b.tgl_lunas = new Date().toISOString(); b.qr_token_hmac = 'GSQR_' + b.id_tagihan + '_' + Math.random().toString(36).slice(2, 8).toUpperCase(); saveDemo_(db); }
          return { success: true, message: 'Tagihan ditandai LUNAS & Kwitansi QR diterbitkan!', data: b };
        }

        case 'adminSplitBillDp': {
          const sb = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (sb) {
            const tot = Number(sb.nominal_tagihan) || 0;
            const dp = Math.round(Number(data.nominal_dp) || 0);
            const sisa = tot - dp;
            const dpLunas = data.dp_lunas === true;
            const baseJ = String(sb.jenis_tagihan || 'Sewa').replace(/^(DP|Pelunasan)\s+/i, '');
            sb.jenis_tagihan = 'DP ' + baseJ;
            sb.nominal_tagihan = dp;
            sb.status_bayar = dpLunas ? 'Lunas' : 'Belum Lunas';
            sb.tgl_lunas = dpLunas ? new Date().toISOString() : '';
            sb.qr_token_hmac = dpLunas ? ('GSQR_' + sb.id_tagihan + '_DP') : '';
            db.bills.unshift({
              id_tagihan: 'INV-' + Date.now().toString().slice(-6),
              id_kontrak: sb.id_kontrak || '',
              id_user: sb.id_user || '',
              nama_penghuni: sb.nama_penghuni || '',
              no_kamar: sb.no_kamar || '',
              periode_bulan: sb.periode_bulan || '',
              jenis_tagihan: 'Pelunasan ' + baseJ,
              harga_asli: sisa,
              potongan_promo_voucher: 0,
              nominal_tagihan: sisa,
              jatuh_tempo: sb.jatuh_tempo || '',
              status_bayar: 'Belum Lunas',
              url_bukti_bayar: '',
              tgl_lunas: '',
              qr_token_hmac: '',
              terakhir_reminder_at: '',
              catatan: 'Sisa pelunasan dari ' + sb.id_tagihan
            });
            saveDemo_(db);
          }
          return { success: true, message: 'Mode DP tersimpan (mode demo).' };
        }

        case 'adminEditBillNominal': {
          const eb = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (eb) { eb.nominal_tagihan = Number(data.nominal_baru); saveDemo_(db); }
          return { success: true, message: 'Nominal dikoreksi (mode demo).', data: eb };
        }

        case 'adminUnmarkBillPaid': {
          const ub = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (ub) { ub.status_bayar = ub.url_bukti_bayar ? 'Menunggu Verifikasi' : 'Belum Lunas'; ub.tgl_lunas = ''; ub.qr_token_hmac = ''; saveDemo_(db); }
          return { success: true, message: 'Status Lunas dibatalkan (mode demo).', data: ub };
        }

        case 'adminCancelBill': {
          if (data.permanent) {
            db.bills = db.bills.filter(function (x) { return x.id_tagihan !== data.id_tagihan; });
          } else {
            const b = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
            if (b) { b.status_bayar = 'Dibatalkan'; b.tgl_lunas = ''; b.qr_token_hmac = ''; }
          }
          saveDemo_(db);
          return { success: true, message: data.permanent ? 'Tagihan dihapus permanen.' : 'Tagihan berhasil dibatalkan.' };
        }

        case 'adminMarkReminderSent': {
          const b = db.bills.find(function (x) { return x.id_tagihan === data.id_tagihan; });
          if (b) { b.terakhir_reminder_at = new Date().toISOString(); saveDemo_(db); }
          return { success: true, message: 'Status pengingat WA tercatat.' };
        }

        case 'adminContractAction': {
          const k = db.contracts.find(function (x) { return x.id_kontrak === data.id_kontrak; });
          if (data.mode === 'DELETE') {
            db.contracts = db.contracts.filter(function (x) { return x.id_kontrak !== data.id_kontrak; });
            saveDemo_(db);
            return { success: true, message: 'Riwayat kontrak dihapus.' };
          }
          if (k && data.mode === 'UPDATE_DATES') {
            k.tgl_mulai = data.tgl_mulai || k.tgl_mulai;
            k.tgl_selesai = data.tgl_selesai || k.tgl_selesai;
            if (data.nama_paket) k.nama_paket = data.nama_paket;
            saveDemo_(db);
            return { success: true, message: 'Masa sewa Kamar ' + k.no_kamar + ' diperbarui.' };
          }
          if (k && data.mode === 'APPROVE_RENEWAL') { k.status_kontrak = 'Aktif'; k.tgl_selesai = '2027-03-31'; k.catatan_pengajuan = 'Perpanjangan disetujui'; saveDemo_(db); return { success: true, message: 'Perpanjangan kontrak disetujui.' }; }
          if (k && data.mode === 'COMPLETE_MOVEOUT') {
            k.status_kontrak = 'Selesai';
            const r = db.rooms.find(function (x) { return x.no_kamar === k.no_kamar; });
            if (r) r.status = 'Kosong';
            saveDemo_(db);
            return { success: true, message: 'Check-out selesai! Kamar ' + k.no_kamar + ' kini Kosong.' };
          }
          return { success: false, message: 'Kontrak tidak ditemukan.' };
        }

        case 'adminSurveyAction': {
          const s = db.surveys.find(function (x) { return x.id_survey === data.id_survey; });
          if (s) { s.status_survey = data.status_survey; saveDemo_(db); }
          return { success: true, message: 'Status survey diperbarui.' };
        }

        case 'adminComplaintAction': {
          const c = db.complaints.find(function (x) { return x.id_keluhan === data.id_keluhan; });
          if (c) { c.status = data.status; c.tanggapan_admin = data.tanggapan_admin || c.tanggapan_admin; saveDemo_(db); }
          return { success: true, message: 'Keluhan diperbarui menjadi ' + data.status + '.' };
        }

        case 'adminFeedbackAction': {
          db.feedbacks = db.feedbacks || [];
          if (data.mode === 'DELETE') {
            db.feedbacks = db.feedbacks.filter(function (x) { return x.id_masukan !== data.id_masukan; });
            saveDemo_(db);
            return { success: true, message: 'Masukan berhasil dihapus.' };
          }
          const fb = db.feedbacks.find(function (x) { return x.id_masukan === data.id_masukan; });
          if (fb) { fb.status = data.status; fb.tanggapan_admin = data.tanggapan_admin || ''; fb.updated_at = new Date().toISOString(); saveDemo_(db); }
          return { success: true, message: 'Masukan diperbarui menjadi "' + data.status + '".' };
        }

        case 'adminSaveUser': {
          const uname = String(data.username || '').trim().toLowerCase();
          const roleVal = data.role || 'Penghuni';
          const platVal = roleVal === 'Admin' ? '' : String(data.plat_nomor || '').trim().toUpperCase();
          if (data.id_user) {
            const u = db.users.find(function (x) { return x.id_user === data.id_user; });
            if (u) {
              Object.assign(u, { nama_lengkap: data.nama_lengkap, username: uname, no_wa: data.no_wa, role: roleVal, can_delete_user: roleVal === 'Admin' ? (data.can_delete_user !== undefined ? !!data.can_delete_user : !!u.can_delete_user) : false, no_kamar_aktif: data.no_kamar_aktif, tgl_mulai_huni: data.tgl_mulai_huni, plat_nomor: platVal, status_akun: data.status_akun || 'Aktif' });
              if (data.kendaraan_base64 && roleVal !== 'Admin') { u.has_kendaraan = true; u.url_foto_kendaraan = data.kendaraan_base64; }
            }
          } else {
            const nu = { id_user: 'USR-' + Date.now().toString().slice(-4), nama_lengkap: data.nama_lengkap, username: uname, email: data.email || (uname ? uname + '@grandsujiva.local' : ''), no_wa: GS.normalizeWa(data.no_wa), role: roleVal, can_delete_user: roleVal === 'Admin' && !!data.can_delete_user, no_kamar_aktif: data.no_kamar_aktif || '', tgl_mulai_huni: data.tgl_mulai_huni || '', plat_nomor: platVal, has_kendaraan: !!(data.kendaraan_base64 && roleVal !== 'Admin'), url_foto_kendaraan: roleVal === 'Admin' ? '' : (data.kendaraan_base64 || ''), has_ktp: false, has_doc2: false, has_complete_docs: false, nama_wali: data.nama_wali || '', no_wa_wali: data.no_wa_wali || '', hubungan_wali: 'Orang Tua', status_akun: 'Aktif', created_at: new Date().toISOString() };
            db.users.push(nu);
            saveDemo_(db);
            return { success: true, message: 'Data akun berhasil disimpan.', data: nu };
          }
          saveDemo_(db);
          return { success: true, message: 'Data akun berhasil disimpan.' };
        }

        case 'adminDeleteUser': {
          const target = db.users.find(function (x) { return x.id_user === data.id_user; });
          db.users = db.users.filter(function (x) { return x.id_user !== data.id_user; });
          if (data.free_room && target && target.no_kamar_aktif) {
            const rm = db.rooms.find(function (r) { return r.no_kamar === String(target.no_kamar_aktif); });
            if (rm) { rm.status = 'Kosong'; rm.hold_expired_at = ''; }
          }
          saveDemo_(db);
          return { success: true, message: 'Akun berhasil dihapus.' };
        }

        case 'adminSavePackage': {
          const idx = db.packages.findIndex(function (p) { return p.id_paket === data.id_paket; });
          const obj = Object.assign({ id_paket: data.id_paket || 'PKT-' + Date.now().toString().slice(-3) }, data, { durasi_bulan: Number(data.durasi_bulan), harga_asli: Number(data.harga_asli), harga_promo: Number(data.harga_promo), is_aktif: data.is_aktif !== false });
          if (idx > -1) db.packages[idx] = obj; else db.packages.push(obj);
          saveDemo_(db);
          return { success: true, message: 'Paket sewa disimpan.' };
        }

        case 'adminDeletePackage':
          db.packages = db.packages.filter(function (p) { return p.id_paket !== data.id_paket; }); saveDemo_(db);
          return { success: true, message: 'Paket sewa dihapus.' };

        case 'adminSaveVoucher': {
          const code = String(data.kode_voucher || '').trim().toUpperCase();
          const idx = db.vouchers.findIndex(function (v) { return v.kode_voucher === code; });
          const obj = { kode_voucher: code, nama_promo: data.nama_promo, tipe_diskon: data.tipe_diskon, nilai_diskon: Number(data.nilai_diskon), maks_diskon: Number(data.maks_diskon || 0), min_transaksi: Number(data.min_transaksi || 0), kuota_total: Number(data.kuota_total || 10), kuota_terpakai: idx > -1 ? db.vouchers[idx].kuota_terpakai : 0, tgl_mulai: data.tgl_mulai, tgl_berakhir: data.tgl_berakhir, is_aktif: data.is_aktif !== false };
          if (idx > -1) db.vouchers[idx] = obj; else db.vouchers.unshift(obj);
          saveDemo_(db);
          return { success: true, message: 'Voucher ' + code + ' disimpan.' };
        }

        case 'adminDeleteVoucher':
          db.vouchers = db.vouchers.filter(function (v) { return v.kode_voucher !== data.kode_voucher; }); saveDemo_(db);
          return { success: true, message: 'Voucher dihapus.' };

        case 'adminSaveExpense':
          db.expenses.unshift({ id_pengeluaran: 'EXP-' + Date.now().toString().slice(-4), tanggal: data.tanggal, kategori: data.kategori, deskripsi: data.deskripsi, nominal: Number(data.nominal), url_nota: data.nota_base64 || '', dicatat_oleh: 'Admin' });
          saveDemo_(db);
          return { success: true, message: 'Pengeluaran tercatat.' };

        case 'adminDeleteExpense':
          db.expenses = db.expenses.filter(function (e) { return e.id_pengeluaran !== data.id_pengeluaran; }); saveDemo_(db);
          return { success: true, message: 'Pengeluaran dihapus.' };

        case 'adminSaveAnnouncement': {
          const id = data.id_pengumuman || 'PNG-' + Date.now().toString().slice(-4);
          const idx = db.announcements.findIndex(function (a) { return a.id_pengumuman === id; });
          const obj = Object.assign({ id_pengumuman: id }, data, { is_aktif: data.is_aktif !== false });
          if (idx > -1) db.announcements[idx] = obj; else db.announcements.unshift(obj);
          saveDemo_(db);
          return { success: true, message: 'Pengumuman disimpan.' };
        }

        case 'adminDeleteAnnouncement':
          db.announcements = db.announcements.filter(function (a) { return a.id_pengumuman !== data.id_pengumuman; }); saveDemo_(db);
          return { success: true, message: 'Pengumuman dihapus.' };

        case 'adminSavePlace': {
          const id = data.id_tempat || 'TMP-' + Date.now().toString().slice(-4);
          const idx = db.places.findIndex(function (p) { return p.id_tempat === id; });
          const obj = Object.assign({ id_tempat: id }, data, { url_foto: data.foto_base64 || data.url_foto || (CFG.DEFAULT_PLACE_IMGS || [])[0] || '' });
          if (idx > -1) db.places[idx] = obj; else db.places.push(obj);
          saveDemo_(db);
          return { success: true, message: 'Tempat kebutuhan disimpan.' };
        }

        case 'adminDeletePlace':
          db.places = db.places.filter(function (p) { return p.id_tempat !== data.id_tempat; }); saveDemo_(db);
          return { success: true, message: 'Tempat kebutuhan dihapus.' };

        case 'adminSaveSettings': {
          const patch = Object.assign({}, data);
          if (Array.isArray(patch.gallery_upload_items) && patch.gallery_upload_items.length) {
            const added = patch.gallery_upload_items.map(function (it, idx) {
              return { id: 'GAL-' + Date.now().toString().slice(-4) + idx, url: it.image_base64, judul: it.judul || '', kategori: it.kategori || 'Fasilitas Bersama', created_at: new Date().toISOString() };
            });
            const cur = Array.isArray(db.settings.GALERI_SUJIVA) ? db.settings.GALERI_SUJIVA : [];
            patch.GALERI_SUJIVA = added.concat(cur);
            delete patch.gallery_upload_items;
          }
          Object.assign(db.settings, patch);
          if (data.hero_image_base64) db.settings.HERO_IMAGE_URL = data.hero_image_base64;
          if (data.promo_image_base64) db.settings.PROMO_BANNER_IMAGE_URL = data.promo_image_base64;
          saveDemo_(db);
          return { success: true, data: { saved: true, GALERI_SUJIVA: db.settings.GALERI_SUJIVA }, message: 'Pengaturan situs berhasil disimpan.' };
        }

        case 'validateKtp': {
          const demoNama = (me && me.nama_lengkap ? me.nama_lengkap : 'AULIA PUTRI').toUpperCase();
          return {
            success: true,
            data: {
              valid: true,
              skipped: true,
              ktp_data: {
                nik: '3573015708040001', nama: demoNama, tempat_lahir: 'MALANG', tgl_lahir: '17-08-2004',
                jenis_kelamin: 'PEREMPUAN', alamat: 'JL. INDAH DIENG NO. 6', rt_rw: '002/005',
                kel_desa: 'KALISONGO', kecamatan: 'DAU', kab_kota: 'KABUPATEN MALANG',
                provinsi: 'JAWA TIMUR', agama: 'ISLAM', status_perkawinan: 'BELUM KAWIN', pekerjaan: 'PELAJAR/MAHASISWA'
              }
            },
            message: 'Terverifikasi e-KTP asli & data terisi otomatis (Mode Pratinjau).'
          };
        }

        case 'adminSaveSecrets':
          ['GEMINI_API_KEY', 'FONNTE_TOKEN', 'WEBHOOK_SECRET', 'GOOGLE_CLIENT_ID'].forEach(function (k) {
            if (!data[k]) return;
            if (data[k] === '__HAPUS__') db.secretsMasked[k] = { ada: false, tersamar: '' };
            else {
              const v = String(data[k]);
              db.secretsMasked[k] = { ada: true, tersamar: v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3) };
            }
          });
          saveDemo_(db);
          return { success: true, message: 'Rahasia tersimpan aman di Script Properties (Mode Pratinjau).', data: { secretsMasked: db.secretsMasked } };

        case 'getPrivateFile':
          return { success: true, data: { name: 'KTP_Privat.jpg', dataUrl: (CFG.DEFAULT_ROOM_IMGS || [])[0] || '' } };

        case 'adminGetActivityLogs':
          return {
            success: true,
            data: {
              logs: [
                { waktu: new Date().toISOString(), aktor: 'admin.darurat', nama: 'Admin Darurat', role: 'Admin', aksi: 'LOGIN_DARURAT', detail: 'Login admin darurat berhasil', meta: {} },
                { waktu: new Date(Date.now() - 1800000).toISOString(), aktor: 'admin@grandsujiva.my.id', nama: 'Anang', role: 'Admin', aksi: 'SAVE_ROOM', detail: 'KMR-101 (status: Terisi)', meta: { status: 'Terisi' } },
                { waktu: new Date(Date.now() - 3600000).toISOString(), aktor: 'aulia@gmail.com', nama: 'Aulia Rahma Putri', role: 'Penghuni', aksi: 'SIGN_ECONTRACT', detail: 'KTR-001', meta: {} }
              ],
              total: 3
            }
          };

        case 'migrasiScan':
        case 'migrasiExecute': {
          const isDry = action === 'migrasiScan';
          return {
            success: true,
            message: isDry ? 'Simulasi Dry-Run selesai (Mode Pratinjau). Tidak ada data ditulis.' : 'Simulasi Delta-Sync selesai (Mode Pratinjau).',
            data: {
              dryRun: isDry,
              sourceName: 'Spreadsheet Lama (' + String(data.sourceId || 'ID').slice(0, 14) + '...)',
              sheetsScanned: 4,
              report: [
                { target: 'Kamar', sourceCount: 42, inserted: 0, updated: 6, skipped: 36 },
                { target: 'Pengguna', sourceCount: 18, inserted: 14, updated: 2, skipped: 2 },
                { target: 'Tagihan', sourceCount: 54, inserted: 49, updated: 3, skipped: 2 },
                { target: 'Pengeluaran', sourceCount: 12, inserted: 12, updated: 0, skipped: 0 }
              ]
            }
          };
        }

        default:
          return { success: true, data: null };
      }
    },
    buildRes: function (db, u) {
      return {
        profile: u,
        room: db.rooms.find(function (r) { return r.no_kamar === u.no_kamar_aktif; }) || null,
        contract: db.contracts.find(function (c) { return c.id_user === u.id_user; }) || null,
        contracts: db.contracts.filter(function (c) { return c.id_user === u.id_user; }),
        inventories: db.inventories.filter(function (i) { return i.no_kamar === u.no_kamar_aktif; }),
        bills: db.bills.filter(function (b) { return b.id_user === u.id_user; }),
        bookings: db.bookings.filter(function (b) { return b.id_user === u.id_user; }),
        surveys: db.surveys.filter(function (s) { return s.id_user === u.id_user; }),
        complaints: db.complaints.filter(function (c) { return c.id_user === u.id_user; }),
        feedbacks: (db.feedbacks || []).filter(function (f) { return f.id_user === u.id_user; }),
        pengumuman: db.announcements.filter(function (a) { return a.is_aktif; }),
        my_review_count: (db.reviews || []).filter(function (r) { return String(r.id_user || '') === String(u.id_user || ''); }).length,
        settings: db.settings
      };
    }
  };
})(window.GS);
