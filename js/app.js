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
        '<span class="banner-chip">MODE SIMULASI RAMAI (DUMMY)</span>' +
        '<span>Data dummy lokal aktif — <strong>Google Sheets asli tetap aman &amp; kosong</strong>. Login demo: <code>admin</code> / <code>aulia101</code> (sandi bebas).</span>' +
        '<button type="button" class="btn btn-sm" style="margin-left:auto;background:#fff;color:#0D3B2E;font-weight:700;border:none" onclick="GS.setDemoPreview(false)">↩ Kembali ke Data Asli</button>';
      return;
    }
    el.className = 'hidden';
  }

  GS.toggleSidebar = function (open) {
    const sb = document.getElementById('portal-sidebar');
    const bg = document.getElementById('res-sb-bg');
    const isOpen = !!open;
    if (sb) sb.classList.toggle('open', isOpen);
    if (bg) bg.classList.toggle('open', isOpen);
    document.body.classList.toggle('sidebar-open', isOpen);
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
      antreanKontrak: contracts.filter(function (c) { return c.status_kontrak === 'Pengajuan Offline' || c.status_kontrak === 'Pengajuan Perpanjang' || c.status_kontrak === 'Pengajuan Pindah'; }).length,
      antreanSurvey: surveys.filter(function (s) { return s.status_survey === 'Menunggu'; }).length,
      antreanKeluhan: complaints.filter(function (c) { return c.status !== 'Selesai'; }).length,
      antreanMasukan: (adm.feedbacks || []).filter(function (f) { return f.status === 'Baru'; }).length,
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
  const _bgRefreshTimers = {};
  function scheduleBgRefresh_(key, fn) {
    if (_bgRefreshTimers[key]) clearTimeout(_bgRefreshTimers[key]);
    return new Promise(function (resolve) {
      _bgRefreshTimers[key] = setTimeout(function () {
        delete _bgRefreshTimers[key];
        Promise.resolve(fn()).then(resolve, resolve);
      }, 280);
    });
  }

  GS.refreshPublic = async function (showToast) {
    const run_ = async function () {
      const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
      const res = await GS.api('publicBootstrap', { force: !!showToast, _silent: !showToast });
      if (!showToast && GS.getWriteState && (GS.getWriteState().pending > 0 || GS.getWriteState().epoch !== ep)) return;
      if (res && res.success && res.data) {
        GS.state.publicData = res.data;
        if (res.data._ver) { _lastVer.vg = res.data._ver.vg; _lastVer.vr = res.data._ver.vr; }
        GS.Store.set('public_boot', res.data);
        if (showToast) GS.toast('Data 42 kamar disinkronkan (' + (res.ms || 0) + ' ms).', 'success');
        if (!isFormBusy_() && (location.hash === '' || location.hash === '#/' || location.hash === '#')) {
          GS.renderPublicHome();
        }
        GS.maybeShowMorningPopup(res.data.settings);
      }
    };
    return showToast ? run_() : scheduleBgRefresh_('pub', run_);
  };

  GS.refreshResident = async function (showToast) {
    const run_ = async function () {
      const auth = GS.Store.getAuth();
      if (!auth) return;
      const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
      const res = await GS.api('residentBootstrap', { force: !!showToast, _silent: !showToast });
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
        GS.maybeShowMorningPopup(res.data.settings);
      }
    };
    return showToast ? run_() : scheduleBgRefresh_('res', run_);
  };

  GS.refreshAdmin = async function (showToast) {
    const run_ = async function () {
      const ep = GS.getWriteState ? GS.getWriteState().epoch : 0;
      const res = await GS.api('adminBootstrap', { force: !!showToast, _silent: !showToast });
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
    return showToast ? run_() : scheduleBgRefresh_('adm', run_);
  };

  // Pop-up Sapaan AI per sesi: Pagi 05-10 • Sore 16-18 • Malam 19-22 (maks. 1x per sesi per perangkat)
  GS.maybeShowMorningPopup = function (settings) {
    try {
      const s = settings || {};
      if (s.MORNING_GREETING_ENABLED === false || String(s.MORNING_GREETING_ENABLED).toLowerCase() === 'false') return;
      const cache = s.MORNING_GREETING_CACHE;
      if (!cache || !cache.date || !cache.text || !cache.session) return;
      const hash = location.hash || '#/';
      if (hash.startsWith('#/admin')) return;
      const now = new Date();
      const todayLocal = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      if (String(cache.date) !== todayLocal) return;
      const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const sesNow = (hhmm >= '05:00' && hhmm < '10:00') ? 'pagi' : (hhmm >= '16:00' && hhmm < '18:00') ? 'sore' : (hhmm >= '19:00' && hhmm < '22:00') ? 'malam' : '';
      if (!sesNow || cache.session !== sesNow) return;
      const seenKey = 'gs_mg_seen_' + cache.date + '_' + cache.session;
      if (localStorage.getItem(seenKey)) return;
      if (isModalOpen_()) return;
      localStorage.setItem(seenKey, '1');
      const T = {
        pagi: { ico: '☀️', btn: 'Semangat Beraktivitas! ✨', bg: 'linear-gradient(135deg,#FBF7EE,#ECFDF5)' },
        sore: { ico: '🌇', btn: 'Terima Kasih, Sore yang Indah! 🌤️', bg: 'linear-gradient(135deg,#FFF7ED,#FEF3C7)' },
        malam: { ico: '🌙', btn: 'Selamat Beristirahat 🌙', bg: 'linear-gradient(135deg,#EEF2FF,#F1F5F9)' }
      }[cache.session];
      GS.openModal(
        T.ico + ' SUJIVA Greetings!',
        '<div style="background:' + T.bg + ';border:1.5px solid #C6A463;border-radius:14px;padding:16px;font-size:14.5px;line-height:1.65;color:#0D3B2E;margin-bottom:8px">' +
          GS.esc(cache.text) +
        '</div>' +
        '<div class="text-muted" style="font-size:12px;text-align:right">' + GS.fmtDate(cache.date) + '</div>',
        '<button type="button" class="btn btn-primary" onclick="GS.closeModal()">' + T.btn + '</button>'
      );
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification(T.ico + ' SUJIVA Greetings!', { body: cache.text, icon: 'assets/icon-192.png' }); } catch (e) {}
      }
    } catch (e) {}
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

  GS.openBiometricModal = async function () {
    const auth = GS.Store.getAuth();
    if (!auth || !auth.user) return;
    if (auth.user.darurat || String(auth.user.id_user || '') === 'DARURAT') {
      GS.toast('Akun admin.darurat khusus menggunakan kata sandi demi keamanan akses darurat.', 'warning');
      return;
    }
    const supported = GS.Passkey && GS.Passkey.isSupported();
    const defLabel = GS.Passkey ? GS.Passkey.getDeviceLabel() : 'Perangkat Biometrik';

    GS.openModal(
      'Login Biometrik (Face ID / Sidik Jari)',
      '<div style="background:linear-gradient(135deg,#FBF7EE,#F4EBD4);border:1px solid #C6A463;border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:12.5px;color:#3E331A;display:flex;gap:10px;align-items:flex-start">' +
        '<span style="color:#154233;margin-top:2px">' + GS.icon('fingerprint', 18) + '</span>' +
        '<div><strong>Aman &amp; Tanpa Simpan Sandi:</strong> Kunci biometrik disimpan langsung di chip keamanan HP/laptop Anda (WebAuthn Passkey) dan diverifikasi secara kriptografi di server Grand Sujiva.</div>' +
      '</div>' +
      (!supported
        ? '<div style="background:var(--st-over-bg);color:var(--st-over-tx);border-radius:10px;padding:10px 12px;font-size:12.5px;margin-bottom:14px">Browser atau konteks saat ini belum mendukung Face ID / Sidik Jari. Buka Grand Sujiva melalui HTTPS (Safari iPhone, Chrome Android, Edge/Chrome Laptop).</div>'
        : '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:16px">' +
            '<div class="field" style="margin-bottom:10px">' +
              '<label>Nama Perangkat Ini</label>' +
              '<input id="bio-label" class="input" maxlength="60" value="' + GS.esc(defLabel) + '" placeholder="Misal: iPhone 14 Pro / Laptop Kerja">' +
            '</div>' +
            '<button type="button" id="btn-bio-add" class="btn btn-primary w-full">' + GS.icon('fingerprint', 16) + ' Aktifkan Face ID / Sidik Jari di Perangkat Ini</button>' +
          '</div>') +
      '<div>' +
        '<div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:8px">Perangkat Terdaftar (Maks. 5)</div>' +
        '<div id="bio-list-box" class="text-muted" style="font-size:13px;padding:8px 0">Memuat daftar perangkat...</div>' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>'
    );

    function renderBioList_(list) {
      const box = document.getElementById('bio-list-box');
      if (!box) return;
      if (!list || !list.length) {
        box.innerHTML = '<div style="padding:12px;border:1px dashed var(--outline);border-radius:10px;text-align:center;font-size:12.5px;color:var(--muted)">Belum ada perangkat Face ID / Sidik Jari yang terdaftar pada akun ini.</div>';
        return;
      }
      box.innerHTML = list.map(function (k) {
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--outline);border-radius:10px;margin-bottom:8px;background:#fff">' +
          '<div style="min-width:0">' +
            '<div style="font-weight:600;font-size:13px;color:var(--text);display:flex;align-items:center;gap:6px">' + GS.icon('fingerprint', 14) + ' <span>' + GS.esc(k.label) + '</span></div>' +
            '<div class="text-muted" style="font-size:11.5px;margin-top:2px">Terdaftar: ' + GS.fmtDate(k.created_at) + (k.last_used_at ? (' • Dipakai: ' + GS.fmtDateTime(k.last_used_at)) : '') + '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-outline-danger btn-sm btn-bio-del" data-id="' + GS.esc(k.id) + '">' + GS.icon('trash', 13) + ' Hapus</button>' +
        '</div>';
      }).join('');

      box.querySelectorAll('.btn-bio-del').forEach(function (btn) {
        btn.onclick = async function () {
          const cid = btn.getAttribute('data-id');
          if (!confirm('Cabut akses login Face ID / Sidik Jari untuk perangkat ini?')) return;
          btn.disabled = true; btn.textContent = 'Menghapus...';
          const dr = await GS.api('passkeyDelete', { credentialId: cid });
          if (dr && dr.success) {
            if (GS.Passkey) GS.Passkey.forgetLocal(cid);
            GS.toast(dr.message || 'Perangkat biometrik dicabut.', 'success');
            renderBioList_((dr.data && dr.data.list) || []);
          } else {
            GS.toast((dr && dr.message) || 'Gagal menghapus perangkat.', 'error');
            btn.disabled = false; btn.innerHTML = GS.icon('trash', 13) + ' Hapus';
          }
        };
      });
    }

    const btnAdd = document.getElementById('btn-bio-add');
    if (btnAdd) {
      btnAdd.onclick = async function () {
        btnAdd.disabled = true;
        btnAdd.innerHTML = GS.icon('fingerprint', 16) + ' Meminta konfirmasi Face ID / Sidik Jari...';
        const lblEl = document.getElementById('bio-label');
        const res = await GS.Passkey.register(lblEl ? lblEl.value : defLabel);
        btnAdd.disabled = false;
        btnAdd.innerHTML = GS.icon('fingerprint', 16) + ' Aktifkan Face ID / Sidik Jari di Perangkat Ini';
        if (res && res.success) {
          GS.toast(res.message || 'Face ID / Sidik Jari aktif!', 'success');
          renderBioList_((res.data && res.data.list) || []);
        } else {
          GS.toast((res && res.message) || 'Pendaftaran biometrik gagal.', 'error');
        }
      };
    }

    const lr = await GS.api('passkeyList', {});
    if (lr && lr.success && lr.data) {
      renderBioList_(lr.data.list || []);
    } else {
      const box = document.getElementById('bio-list-box');
      if (box) box.textContent = (lr && lr.message) || 'Gagal memuat daftar perangkat.';
    }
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

    if (root === 'id' && segs[1]) {
      const p = new URLSearchParams(query || '');
      GS.renderQrVerify('type=IDENTITAS&id=' + encodeURIComponent(segs[1]) + '&sig=' + encodeURIComponent(p.get('sig') || ''));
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
  function ensureRendered_() {
    const sh = document.getElementById('app-shell');
    if (sh && !sh.innerHTML.trim()) route_();
  }
  window.addEventListener('pageshow', ensureRendered_);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') ensureRendered_();
  });

  document.addEventListener('DOMContentLoaded', function () {
    updateStatusBanner_();
    route_();
    startAdaptiveAdminPoll_();
  });
  (function trackPublicVisit_() {
    try {
      const dev = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') ? 'Mobile' : 'Desktop';
      const send_ = function () { GS.api('trackVisit', { device: dev }).catch(function () {}); };
      if (!sessionStorage.getItem('gs_visit_logged')) {
        sessionStorage.setItem('gs_visit_logged', '1');
        setTimeout(send_, 1200);
      }
      let leftApp = false;
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          leftApp = true;
        } else if (document.visibilityState === 'visible' && leftApp) {
          leftApp = false;
          send_();
        }
      });
    } catch (e) {}
  })();

  // ==========================================================================
  // IDLE AUTO-LOGOUT (10 MENIT TANPA AKTIVITAS)
  // ==========================================================================
  (function initIdleLogout_() {
    let lastAct = Date.now();
    const bump_ = function () { lastAct = Date.now(); };
    ['pointerdown', 'keydown', 'scroll', 'touchstart', 'click'].forEach(function (ev) {
      window.addEventListener(ev, bump_, { passive: true });
    });
    setInterval(function () {
      const auth = GS.Store && GS.Store.getAuth && GS.Store.getAuth();
      if (!auth || !auth.token) { lastAct = Date.now(); return; }
      if ((Date.now() - lastAct) >= 10 * 60 * 1000) {
        lastAct = Date.now();
        if (typeof GS.logout === 'function') GS.logout();
        if (typeof GS.toast === 'function') GS.toast('Sesi berakhir otomatis karena tidak ada aktivitas selama 10 menit.', 'info');
      }
    }, 30000);
  })();

})(window.GS);
