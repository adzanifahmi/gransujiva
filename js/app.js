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
  // 2. SWR LOADERS (TAMPILKAN CACHE 0ms + REVALIDASI LATAR BELAKANG)
  // ==========================================================================
  GS.refreshPublic = async function (showToast) {
    const res = await GS.api('publicBootstrap', { force: !!showToast });
    if (res && res.success && res.data) {
      GS.state.publicData = res.data;
      GS.Store.set('public_boot', res.data);
      if (showToast) GS.toast('Data 42 kamar disinkronkan dari Sheets (' + (res.ms || 0) + ' ms).', 'success');
      if (location.hash === '' || location.hash === '#/' || location.hash === '#') {
        GS.renderPublicHome();
      }
    }
  };

  GS.refreshResident = async function (showToast) {
    const auth = GS.Store.getAuth();
    if (!auth) return;
    const res = await GS.api('residentBootstrap', { force: !!showToast });
    if (res && res.success && res.data) {
      GS.state.residentData = res.data;
      GS.Store.set('res_boot_' + auth.user.id_user, res.data);
      if (showToast) GS.toast('Data portal penghuni disinkronkan.', 'success');
    }
  };

  GS.refreshAdmin = async function (showToast) {
    const res = await GS.api('adminBootstrap', { force: !!showToast });
    if (res && res.success && res.data) {
      GS.state.adminData = res.data;
      GS.Store.set('admin_boot', res.data);
      if (showToast) GS.toast('Data manajemen disinkronkan langsung dari Sheets (' + (res.ms || 0) + ' ms).', 'success');
      if (location.hash.startsWith('#/admin')) {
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
  // 5. ADAPTIVE VISIBILITY-AWARE POLLING KHUSUS ADMIN (Scale Turbo 4.3)
  // ==========================================================================
  let _lastInteraction = Date.now();
  ['click', 'keydown', 'pointerdown'].forEach(function (ev) {
    window.addEventListener(ev, function () { _lastInteraction = Date.now(); }, { passive: true });
  });

  function startAdaptiveAdminPoll_() {
    setInterval(function () {
      if (GS.isDemoMode()) return;
      if (document.visibilityState !== 'visible') return;
      if (!location.hash.startsWith('#/admin')) return;
      const idleMs = Date.now() - _lastInteraction;
      if (idleMs > 60000) return; // Hemat kuota saat admin tidak aktif
      GS.refreshAdmin(false);
    }, 30000);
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
