/**
 * ============================================================================
 * GRAND SUJIVA — SPA ROUTER 0ms, SWR BACKGROUND SYNC & ADAPTIVE POLLING
 * (js/app.js) — Mengikuti Prinsip GAS Scale Turbo & GAS Instant UX PRO
 * ============================================================================
 */
(function (GS) {
  'use strict';

  GS.state = {
    publicData: null,
    residentData: null,
    adminData: null
  };

  // ==========================================================================
  // 1. STATUS BANNER (MODE PRATINJAU / OFFLINE) & SIDEBAR MOBILE TOGGLE
  // ==========================================================================
  function updateStatusBanner_() {
    const el = document.getElementById('top-status-banner');
    if (!el) return;
    if (!navigator.onLine) {
      el.className = 'offline';
      el.innerHTML = '<span>Koneksi internet terputus. Menampilkan data tersimpan terakhir (mode offline).</span>';
      return;
    }
    if (GS.isDemoMode()) {
      el.className = '';
      el.innerHTML =
        '<span class="banner-chip">MODE PRATINJAU LOKAL</span>' +
        '<span>Seluruh 42 kamar &amp; 16 menu Admin aktif interaktif. Isi <code>GAS_URL</code> di <code>js/config.js</code> untuk menghubungkan Google Sheets produksi.</span>';
      return;
    }
    el.className = 'hidden';
  }

  GS.toggleSidebar = function (open) {
    const sb = document.getElementById('portal-sidebar');
    const bg = document.getElementById('res-sb-bg');
    if (sb) sb.classList.toggle('open', !!open);
    if (bg) bg.classList.toggle('open', !!open);
  };

  // ==========================================================================
  // 2. SWR LOADERS + OPTIMISTIC KPI RECOMPUTE
  // ==========================================================================
  GS.recomputeAdminKpi = function () {
    const adm = GS.state.adminData;
    if (!adm) return;
    const rooms = adm.rooms || [];
    const bills = adm.bills || [];
    const expenses = adm.expenses || [];
    const bookings = adm.bookings || [];
    const contracts = adm.contracts || [];
    const surveys = adm.surveys || [];
    const complaints = adm.complaints || [];
    const totalUnit = rooms.length || 42;
    const terisi = rooms.filter(function (r) { return r.status === 'Terisi'; }).length;
    const pemasukan = bills.filter(function (b) { return b.status_bayar === 'Lunas'; }).reduce(function (a, b) { return a + Number(b.nominal_tagihan || 0); }, 0);
    const pengeluaran = expenses.reduce(function (a, b) { return a + Number(b.nominal || 0); }, 0);
    const tunggakan = bills.filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; }).reduce(function (a, b) { return a + Number(b.nominal_tagihan || 0); }, 0);
    adm.kpi = {
      totalUnit: totalUnit,
      terisi: terisi,
      okupansiPersen: Math.round((terisi / totalUnit) * 100),
      pemasukan: pemasukan,
      pengeluaran: pengeluaran,
      labaBersih: pemasukan - pengeluaran,
      tunggakan: tunggakan,
      antreanBooking: bookings.filter(function (b) { return b.status_booking === 'Menunggu Verifikasi' || b.status_booking === 'Menunggu Bayar'; }).length,
      antreanKontrak: contracts.filter(function (c) { return c.status_kontrak === 'Pengajuan Perpanjang' || c.status_kontrak === 'Pengajuan Pindah'; }).length,
      antreanSurvey: surveys.filter(function (s) { return s.status_survey === 'Menunggu'; }).length,
      antreanKeluhan: complaints.filter(function (c) { return c.status !== 'Selesai'; }).length,
      antreanTagihan: bills.filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; }).length
    };
    GS.Store.set('admin_boot', adm);
  };

  function isModalOpen_() {
    const m = document.getElementById('modal-root');
    const d = document.getElementById('drawer-root');
    const c = document.getElementById('camera-root');
    return (m && m.innerHTML.trim() !== '') || (d && d.innerHTML.trim() !== '') || (c && c.innerHTML.trim() !== '');
  }

  function isFormBusy_() {
    if (isModalOpen_()) return true;
    const hash = location.hash || '#/';
    // Halaman form murni (upload dokumen profil / booking / survey / login / pengaturan CMS)
    if (/^#\/(penghuni\/profil|admin\/(banner|tatib|promo|migrasi)|kamar\/|survey|masuk)/i.test(hash)) {
      return true;
    }
    // Lindungi jika pengguna sedang mengetik di input, sudah memilih foto/file yang belum disimpan, atau sedang menggambar TTD
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName)) return true;
    if (document.querySelector('.media-thumb-box.show')) return true;
    if (document.querySelector('#sig-pad[data-dirty="1"]')) return true;
    const files = document.querySelectorAll('input[type="file"]');
    for (let i = 0; i < files.length; i++) {
      if (files[i].files && files[i].files.length > 0) return true;
    }
    return false;
  }

  let _lastVer = { vg: '', vr: '', va: '' };

  GS.refreshPublic = async function (showToast) {
    const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
    const res = await GS.api('publicBootstrap', { force: !!showToast });
    if (!showToast && GS.getWriteState && (GS.getWriteState().pending > 0 || GS.getWriteState().epoch !== ep)) return;
    if (res && res.success && res.data) {
      GS.state.publicData = res.data;
      if (res.data._ver) { _lastVer.vg = res.data._ver.vg; _lastVer.vr = res.data._ver.vr; }
      GS.Store.set('public_boot', res.data);
      if (showToast) GS.toast('Data 42 kamar disinkronkan (' + (res.ms || 0) + ' ms).', 'success');
      if (!isFormBusy_() && (location.hash === '' || location.hash === '#/' || location.hash === '#')) {
        GS.renderPublicHome();
      }
    }
  };

  GS.refreshResident = async function (showToast) {
    const auth = GS.Store.getAuth();
    if (!auth) return;
    const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
    const res = await GS.api('residentBootstrap', { force: !!showToast });
    if (!showToast && GS.getWriteState && (GS.getWriteState().pending > 0 || GS.getWriteState().epoch !== ep)) return;
    if (res && res.success && res.data) {
      GS.state.residentData = res.data;
      if (res.data._ver) { _lastVer = Object.assign({}, _lastVer, res.data._ver); }
      if (res.data.profile) {
        auth.user = Object.assign({}, auth.user, res.data.profile);
        GS.Store.setAuth(auth);
      }
      GS.Store.set('res_boot_' + auth.user.id_user, res.data);
      if (showToast) {
        GS.toast('Data portal penghuni disinkronkan.', 'success');
        if (location.hash.startsWith('#/penghuni')) GS.renderResidentPortal(location.hash.split('/')[2] || 'beranda');
      } else if (!isFormBusy_() && location.hash.startsWith('#/penghuni')) {
        GS.renderResidentPortal(location.hash.split('/')[2] || 'beranda');
      }
    }
  };

  GS.refreshAdmin = async function (showToast) {
    const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
    const res = await GS.api('adminBootstrap', { force: !!showToast });
    if (!showToast && GS.getWriteState && (GS.getWriteState().pending > 0 || GS.getWriteState().epoch !== ep)) return;
    if (res && res.success && res.data) {
      GS.state.adminData = res.data;
      if (res.data._ver) { _lastVer = Object.assign({}, res.data._ver); }
      GS.Store.set('admin_boot', res.data);
      if (showToast) {
        GS.toast('Data manajemen disinkronkan (' + (res.ms || 0) + ' ms).', 'success');
        if (location.hash.startsWith('#/admin')) GS.renderAdminPanel(location.hash.split('/')[2] || 'pantauan');
      } else if (!isFormBusy_() && location.hash.startsWith('#/admin')) {
        GS.renderAdminPanel(location.hash.split('/')[2] || 'pantauan');
      }
    }
  };

  // ==========================================================================
  // 3. MODAL UBAH SANDI & LOGOUT
  // ==========================================================================
  GS.openChangePassModal = function () {
    GS.openModal('Ubah Kata Sandi Akun',
      '<form id="form-chpass">' +
        '<div class="field"><label>Kata Sandi Lama</label><input id="cp-old" type="password" class="input" required></div>' +
        '<div class="field"><label>Kata Sandi Baru (Min. 6 Karakter)</label><input id="cp-new" type="password" class="input" required minlength="6"></div>' +
      '</form>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-cp-sv">Simpan Sandi Baru</button>'
    );
    document.getElementById('btn-cp-sv').onclick = async function () {
      const res = await GS.api('authChangePassword', { old_password: document.getElementById('cp-old').value, new_password: document.getElementById('cp-new').value });
      if (res.success) {
        const auth = GS.Store.getAuth();
        if (auth && res.data && res.data.token) { auth.token = res.data.token; GS.Store.setAuth(auth); }
        GS.closeModal(); GS.toast(res.message, 'success');
      } else GS.toast(res.message, 'error');
    };
  };

  GS.logout = async function () {
    GS.api('authLogout', {}).catch(function () {});
    GS.Store.setAuth(null);
    GS.state.adminData = null;
    GS.state.residentData = null;
    GS.toast('Anda telah keluar dari akun.', 'info');
    location.hash = '#/';
  };

  // ==========================================================================
  // 4. ZERO-DELAY HASH ROUTER
  // ==========================================================================
  async function route_() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    const qIdx = raw.indexOf('?');
    const path = (qIdx > -1 ? raw.slice(0, qIdx) : raw) || '/';
    const query = qIdx > -1 ? raw.slice(qIdx + 1) : '';
    const segs = path.split('/').filter(Boolean);
    const root = segs[0] || '';
    const auth = GS.Store.getAuth();

    // Pastikan data publik tersedia (dari SWR cache 0ms atau fetch sekali)
    if (!GS.state.publicData) {
      const cachedPub = GS.Store.get('public_boot', 60000);
      if (cachedPub && cachedPub.data) {
        GS.state.publicData = cachedPub.data;
        if (cachedPub.stale) GS.refreshPublic(false); // Revalidasi diam-diam di latar belakang
      } else {
        await GS.refreshPublic(false);
      }
    }

    if (root === '' || root === 'beranda') {
      GS.renderPublicHome();
      return;
    }

    if (root === 'kamar' && segs[1]) {
      GS.renderRoomDetail(segs[1]);
      window.scrollTo({ top: 0 });
      return;
    }

    if (root === 'survey') {
      GS.renderSurveyRules();
      window.scrollTo({ top: 0 });
      return;
    }

    if (root === 'masuk') {
      GS.renderAuthPage();
      window.scrollTo({ top: 0 });
      return;
    }

    if (root === 'verifikasi') {
      GS.renderQrVerify(query);
      window.scrollTo({ top: 0 });
      return;
    }

    if (root === 'penghuni') {
      if (!auth) { location.hash = '#/masuk'; return; }
      const sub = segs[1] || 'beranda';
      if (!GS.state.residentData) {
        const c = GS.Store.get('res_boot_' + auth.user.id_user, 60000);
        if (c && c.data) {
          GS.state.residentData = c.data;
          GS.renderResidentPortal(sub);
          if (c.stale) GS.refreshResident(false).then(function () { if (location.hash.startsWith('#/penghuni')) GS.renderResidentPortal(sub); });
          return;
        }
        await GS.refreshResident(false);
      }
      GS.renderResidentPortal(sub);
      return;
    }

    if (root === 'admin') {
      if (!auth || auth.user.role !== 'Admin') {
        GS.toast('Halaman ini khusus Pengelola / Admin Grand Sujiva.', 'warning');
        location.hash = '#/masuk';
        return;
      }
      const sub = segs[1] || 'pantauan';
      if (!GS.state.adminData) {
        const c = GS.Store.get('admin_boot', 60000);
        if (c && c.data) {
          GS.state.adminData = c.data;
          GS.renderAdminPanel(sub);
          if (c.stale) GS.refreshAdmin(false);
          return;
        }
        await GS.refreshAdmin(false);
      }
      GS.renderAdminPanel(sub);
      return;
    }

    GS.renderPublicHome();
  }

  // ==========================================================================
  // 5. REAL-TIME AUTO-SYNC TURBO (<1ms Lintas-Tab + 3 Detik Lintas-Perangkat)
  // ==========================================================================
  let _lastInteraction = Date.now();
  let _lastCheckAt = 0;
  let _syncBusy = false;
  ['click', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, function () { _lastInteraction = Date.now(); }, { passive: true });
  });

  // Langsung tarik pembaruan tanpa lewat checkVersion saat tab lain mengirim sinyal perubahan!
  async function syncCurrentViewDirect_() {
    if (_syncBusy || !navigator.onLine) return;
    if (GS.getWriteState && GS.getWriteState().pending > 0) return;
    if (isFormBusy_()) return;
    _syncBusy = true;
    try {
      const hash = location.hash || '#/';
      if (hash.startsWith('#/admin')) {
        await GS.refreshAdmin(false);
      } else if (hash.startsWith('#/penghuni')) {
        await GS.refreshResident(false);
      } else if (hash === '#/' || hash === '' || hash === '#') {
        await GS.refreshPublic(false);
      }
    } finally {
      _syncBusy = false;
    }
  }

  async function checkRealtimeSync_(forceImmediate) {
    if (_syncBusy || GS.isDemoMode() || !navigator.onLine) return;
    if (GS.getWriteState && GS.getWriteState().pending > 0) return;
    if (document.visibilityState !== 'visible') return;
    if (isFormBusy_()) return;
    if (!forceImmediate && Date.now() - _lastCheckAt < 1800) return;
    _lastCheckAt = Date.now();
    _syncBusy = true;
    try {
      const vRes = await GS.api('checkVersion', {});
      if (!vRes || !vRes.success || !vRes.data) return;
      const nv = vRes.data;
      const hash = location.hash || '#/';

      if (hash.startsWith('#/admin')) {
        if (!_lastVer.va || nv.va !== _lastVer.va || nv.vr !== _lastVer.vr || nv.vg !== _lastVer.vg) {
          _lastVer = nv;
          await GS.refreshAdmin(false);
        }
      } else if (hash.startsWith('#/penghuni')) {
        if (!_lastVer.vg || nv.vg !== _lastVer.vg || nv.va !== _lastVer.va) {
          _lastVer = nv;
          await GS.refreshResident(false);
        }
      } else if (hash === '#/' || hash === '' || hash === '#') {
        if (!_lastVer.vr || nv.vr !== _lastVer.vr || nv.vg !== _lastVer.vg) {
          _lastVer = nv;
          await GS.refreshPublic(false);
        }
      }
    } finally {
      _syncBusy = false;
    }
  }

  function startAdaptiveAdminPoll_() {
    // 1. Sinyal Instan (<1ms) lintas-tab/jendela browser (misal tes Admin & Penghuni bersamaan!)
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('grand_sujiva_rt');
        bc.onmessage = function (ev) {
          if (ev && ev.data && ev.data.type === 'SYNC_NOW') syncCurrentViewDirect_();
        };
      }
    } catch (e) {}
    window.addEventListener('storage', function (ev) {
      if (ev.key === 'grand_sujiva_rt_ping') syncCurrentViewDirect_();
    });

    // 2. Sinkron otomatis seketika saat kembali ke tab ini atau pindah menu
    window.addEventListener('focus', function () { checkRealtimeSync_(true); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkRealtimeSync_(true);
    });
    window.addEventListener('hashchange', function () {
      setTimeout(function () { checkRealtimeSync_(false); }, 120);
    });

    // 3. Cek versi ringan tiap 2.5 detik saat tab terlihat (0 baca Sheets, hanya baca CacheService ~150ms)
    // Jika jendela hanya dipantau tanpa diklik (misal 2 jendela berdampingan), tetap sinkron otomatis!
    let tick = 0;
    setInterval(function () {
      tick++;
      const idleMs = Date.now() - _lastInteraction;
      if (idleMs > 300000 && tick % 4 !== 0) return; // Setelah 5 menit idle, cek tiap 10 detik
      checkRealtimeSync_(false);
    }, 2500);

    // 4. Langsung cek versi 600ms setelah buka halaman agar data cache lokal selalu langsung tervalidasi
    setTimeout(function () { checkRealtimeSync_(true); }, 600);
  }

  // ==========================================================================
  // 6. BOOTSTRAP APLIKASI
  // ==========================================================================
  window.addEventListener('hashchange', route_);
  window.addEventListener('online', updateStatusBanner_);
  window.addEventListener('offline', updateStatusBanner_);

  document.addEventListener('DOMContentLoaded', function () {
    updateStatusBanner_();
    route_();
    startAdaptiveAdminPoll_();
  });
})(window.GS);
