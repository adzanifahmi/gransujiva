/**
 * ============================================================================
 * GRAND SUJIVA — DASHBOARD PENGELOLA 16 MODUL + MIGRASI + RAHASIA
 * (js/views-admin.js) — Zero-Delay Menu Switching (<2ms dari Memori State)
 * ============================================================================
 */
(function (GS) {
  'use strict';

  const admState = {
    roomView: 'map',     // 'map' | 'table'
    roomFloor: 'all',    // 'all' | '1' | '2' | '3'
    billTab: 'all',      // 'all' | 'due' | 'verify' | 'unpaid' | 'paid'
    billSearch: '',
    contractTab: 'Aktif',
    contractSearch: '',
    bookingGroup: 'pending', // 'pending' | 'approved' | 'rejected' | 'all'
    bookingSearch: '',
    selectedBookingId: '',
    bookingProofTab: 'dp',
    chartInstances: []
  };

  function getAdm_() {
    return GS.state.adminData || {
      kpi: { totalUnit: 42, terisi: 0, okupansiPersen: 0, pemasukan: 0, pengeluaran: 0, labaBersih: 0, tunggakan: 0, antreanBooking: 0, antreanKontrak: 0, antreanSurvey: 0, antreanKeluhan: 0, antreanTagihan: 0 },
      rooms: [], users: [], bookings: [], surveys: [], contracts: [], inventories: [],
      bills: [], expenses: [], complaints: [], packages: [], vouchers: [],
      announcements: [], places: [], settings: {}, secretsMasked: {}
    };
  }

  function isDaruratAdmin_() {
    const adm = getAdm_();
    if (adm.currentAdmin && typeof adm.currentAdmin.is_darurat === 'boolean') return adm.currentAdmin.is_darurat;
    const auth = GS.Store.getAuth();
    return !!(auth && auth.user && (auth.user.darurat === true || String(auth.user.id_user || '') === 'DARURAT'));
  }

  function canDeleteUser_() {
    if (isDaruratAdmin_()) return true;
    const adm = getAdm_();
    if (adm.currentAdmin && typeof adm.currentAdmin.can_delete_user === 'boolean') return adm.currentAdmin.can_delete_user;
    const auth = GS.Store.getAuth();
    return !!(auth && auth.user && auth.user.can_delete_user === true);
  }

  function currentAdminId_() {
    const adm = getAdm_();
    if (adm.currentAdmin && adm.currentAdmin.id_user) return String(adm.currentAdmin.id_user);
    const auth = GS.Store.getAuth();
    return String((auth && auth.user && auth.user.id_user) || '');
  }

  function currentAdminName_() {
    const adm = getAdm_();
    const auth = GS.Store.getAuth();
    const nm = (adm.currentAdmin && adm.currentAdmin.nama_lengkap) || (auth && auth.user && auth.user.nama_lengkap) || (isDaruratAdmin_() ? 'Admin Darurat' : 'Admin');
    return String(nm || 'Admin').trim();
  }

  function bulkBarHtml_() {
    return '<div class="hidden flex items-center justify-between flex-wrap gap-xs mb-sm" data-bulk-bar style="background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:8px 12px">' +
      '<span style="font-size:12.5px;color:#991B1B;font-weight:700"><span data-bulk-cnt>0</span> data dipilih</span>' +
      '<button type="button" class="btn btn-outline-danger btn-sm" data-bulk-del>' + GS.icon('trash', 13) + ' Hapus Terpilih</button>' +
    '</div>';
  }

  function bindBulkTable_(el, opts) {
    const chkAll = el.querySelector('.chk-all');
    const bar = el.querySelector('[data-bulk-bar]');
    const cntEl = el.querySelector('[data-bulk-cnt]');
    const delBtn = el.querySelector('[data-bulk-del]');
    const rows = function () { return Array.prototype.slice.call(el.querySelectorAll('.chk-row')); };
    if (!chkAll || !bar || !delBtn) return;

    function sync_() {
      const all = rows();
      const sel = all.filter(function (c) { return c.checked; });
      if (cntEl) cntEl.textContent = String(sel.length);
      bar.classList.toggle('hidden', sel.length === 0);
      chkAll.checked = all.length > 0 && sel.length === all.length;
    }

    chkAll.onchange = function () {
      const on = chkAll.checked;
      rows().forEach(function (c) { c.checked = on; });
      sync_();
    };
    rows().forEach(function (c) { c.onchange = sync_; });

    delBtn.onclick = async function () {
      const checkedCbs = rows().filter(function (c) { return c.checked; });
      const ids = checkedCbs.map(function (c) { return c.value; });
      if (!ids.length) return;
      if (!confirm('Hapus permanen ' + ids.length + ' data ' + (opts.label || '') + ' yang dipilih?')) return;
      // Optimistic UI 0ms: langsung hapus baris dari layar tanpa menunggu lock server
      checkedCbs.forEach(function (cb) {
        const tr = cb.closest('tr');
        if (tr) tr.remove();
      });
      chkAll.checked = false;
      bar.classList.add('hidden');
      GS.toast('Menghapus permanen ' + ids.length + ' data...', 'info');
      const results = await Promise.all(ids.map(function (id) {
        return Promise.resolve(opts.onDeleteOne(id)).catch(function () { return null; });
      }));
      const okCnt = results.filter(function (r) { return r && r.success; }).length;
      GS.toast(okCnt + ' dari ' + ids.length + ' data dihapus permanen.', okCnt ? 'success' : 'error');
      await GS.refreshAdmin(true);
      if (opts.refreshPublic) GS.refreshPublic(false);
      GS.renderAdminPanel(opts.menu);
    };
  }

  function adminMenus_(kpi) {
    const list = [
      { id: 'pantauan', icon: 'dashboard', label: 'Pantauan' },
      { id: 'kontrak', icon: 'file', label: 'Masa Sewa & Kontrak', badge: kpi.antreanKontrak },
      { id: 'kamar', icon: 'grid', label: 'Manajemen 42 Kamar' },
      { id: 'paket', icon: 'package', label: 'Manajemen Paket Sewa' },
      { id: 'survey', icon: 'calendar', label: 'Jadwal Survey', badge: kpi.antreanSurvey },
      { id: 'booking', icon: 'checkUser', label: 'Verifikasi Booking', badge: kpi.antreanBooking },
      { id: 'tagihan', icon: 'receipt', label: 'Tagihan & Cicilan', badge: kpi.antreanTagihan },
      { id: 'keluhan', icon: 'wrench', label: 'Keluhan Penghuni', badge: kpi.antreanKeluhan },
      { id: 'masukan', icon: 'megaphone', label: 'Masukan Pengembangan', badge: kpi.antreanMasukan },
      { id: 'ulasan', icon: 'tag', label: 'Ulasan Warga', badge: (getAdm_().reviews || []).length || 0 },
      { id: 'akun', icon: 'users', label: 'Akun & Tgl Huni' },
      { id: 'banner', icon: 'image', label: 'Banner Promo Header' },
      { id: 'galeri', icon: 'camera', label: 'Galeri Sujiva' },
      { id: 'tempat', icon: 'mapPin', label: 'Tempat Kebutuhan' },
      { id: 'pengumuman', icon: 'megaphone', label: 'Pengumuman & Sapaan Pagi' },
      { id: 'laporan', icon: 'chart', label: 'Rekap & Laporan' },
      { id: 'tatib', icon: 'shield', label: 'Tata Tertib & Lokasi' },
      { id: 'promo', icon: 'tag', label: 'Promo, Voucher & WA' },
      { id: 'reward', icon: 'tag', label: 'Sujiva Reward', badge: (function () {
        const s = (getAdm_().settings || {}).REWARD_CLAIMS_JSON;
        let arr = [];
        if (Array.isArray(s)) arr = s;
        else { try { arr = JSON.parse(s || '[]') || []; } catch (e) { arr = []; } }
        return arr.filter(function (c) { return c.status !== 'Sudah Diberikan' && c.status !== 'Ditolak'; }).length;
      })() },
      { id: 'pengeluaran', icon: 'wallet', label: 'Pengeluaran' },
      { id: 'migrasi', icon: 'database', label: 'Migrasi Database' }
    ];
    if (isDaruratAdmin_()) {
      list.push({ id: 'aktivitas', icon: 'shield', label: 'Log Aktivitas (Darurat)' });
    }
    return list;
  }

  // Render Shell Admin sekali saja agar klik antar 16 menu tidak berkedip (0ms!)
  function ensureAdminShell_(activeMenu) {
    document.body.classList.remove('has-mobile-bar');
    const adm = getAdm_();
    if (typeof GS.recomputeAdminKpi === 'function') GS.recomputeAdminKpi();
    const menus = adminMenus_(adm.kpi || {});
    const existing = document.getElementById('admin-main-view');

    const adminName = currentAdminName_();

    if (existing) {
      // Update active state & badges secara ringan tanpa membongkar sidebar
      const logoutBtn = document.getElementById('btn-admin-logout');
      if (logoutBtn) logoutBtn.innerHTML = GS.icon('logout', 14) + ' Keluar (' + GS.esc(adminName) + ')';
      document.querySelectorAll('#admin-sidebar-nav .nav-item').forEach(function (btn) {
        const id = btn.getAttribute('data-menu');
        btn.classList.toggle('active', id === activeMenu);
        const m = menus.find(function (x) { return x.id === id; });
        const bEl = btn.querySelector('.nav-badge');
        if (m && m.badge > 0) {
          if (bEl) bEl.textContent = m.badge;
          else btn.insertAdjacentHTML('beforeend', '<span class="nav-badge">' + m.badge + '</span>');
        } else if (bEl) {
          bEl.remove();
        }
      });
      return existing;
    }

    document.getElementById('app-shell').innerHTML =
      '<div class="sidebar-backdrop" id="res-sb-bg" onclick="GS.toggleSidebar(false)"></div>' +
      '<div class="portal-layout">' +
        '<aside class="sidebar sidebar-admin" id="portal-sidebar">' +
          '<div class="sidebar-brand">' +
            '<img src="assets/logo.png" alt="Grand Sujiva" class="brand-logo">' +
            '<div><div class="brand-name" style="color:#C6A463">GRAND SUJIVA</div><div class="brand-sub" style="color:#D6D2C7">Admin Manajemen (42 Unit)</div></div>' +
          '</div>' +
          '<div class="sidebar-menu-label">MENU PENGELOLA</div>' +
          '<nav class="sidebar-nav" id="admin-sidebar-nav">' +
            menus.map(function (m) {
              return '<button type="button" class="nav-item ' + (activeMenu === m.id ? 'active' : '') + '" data-menu="' + m.id + '" onclick="GS.toggleSidebar(false);location.hash=\'#/admin/' + m.id + '\'">' +
                '<span class="nav-item-left">' + GS.icon(m.icon, 15) + '<span>' + m.label + '</span></span>' +
                (m.badge ? '<span class="nav-badge">' + m.badge + '</span>' : '') +
              '</button>';
            }).join('') +
            '<div style="border-top:1px solid rgba(255,255,255,0.14);margin:10px 0"></div>' +
            '<button type="button" class="nav-item" onclick="location.hash=\'#/\'">' +
              '<span class="nav-item-left">' + GS.icon('home', 15) + '<span>Lihat Situs Publik</span></span>' +
            '</button>' +
            (!GS.isStandaloneApp()
              ? '<button type="button" class="nav-item" onclick="GS.toggleSidebar(false);GS.promptInstallApp()">' +
                  '<span class="nav-item-left">' + GS.icon('download', 15) + '<span>Pasang Aplikasi di HP</span></span>' +
                '</button>' : '') +
          '</nav>' +
        '</aside>' +
        '<div class="portal-main">' +
          '<header class="portal-topbar">' +
            '<div class="topbar-left">' +
              '<button type="button" class="btn btn-outline btn-icon sidebar-mobile-toggle" onclick="GS.toggleSidebar(true)">' + GS.icon('menu', 18) + '</button>' +
              '<div class="topbar-title-wrap">' +
                '<div class="topbar-title" id="admin-page-title">Pantauan Manajemen</div>' +
                '<div class="topbar-sub">Grand Sujiva • Kos Putri Eksklusif Malang</div>' +
              '</div>' +
            '</div>' +
            '<div class="topbar-actions">' +
              '<span id="adm-sync-pill" class="badge badge-avail" style="font-size:11px;padding:4px 9px" title="Status sinkronisasi data server">● Tersinkron</span>' +
              '<button type="button" class="btn btn-outline btn-icon" title="Segarkan Data Server" onclick="GS.refreshAdmin(true)">' + GS.icon('refresh', 15) + '</button>' +
              (!isDaruratAdmin_() ? '<button type="button" class="btn btn-outline btn-sm" onclick="GS.openBiometricModal()">' + GS.icon('fingerprint', 14) + ' Face ID</button>' : '') +
              '<button type="button" class="btn btn-outline btn-sm" title="' + (GS.isDemoMode() ? 'Keluar dari Mode Simulasi Dummy' : 'Lihat web dengan data dummy ramai tanpa mengubah Google Sheets asli') + '" onclick="GS.setDemoPreview(' + (GS.isDemoMode() ? 'false' : 'true') + ')">' + (GS.isDemoMode() ? '↩ Data Asli' : '🎭 Simulasi Ramai') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="GS.openChangePassModal()">' + GS.icon('key', 14) + ' Ubah Sandi</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-admin-logout" onclick="GS.logout()">' + GS.icon('logout', 14) + ' Keluar (' + GS.esc(adminName) + ')</button>' +
            '</div>' +
          '</header>' +
          '<div class="portal-content" id="admin-main-view"></div>' +
        '</div>' +
      '</div>';

    return document.getElementById('admin-main-view');
  }

  function destroyCharts_() {
    admState.chartInstances.forEach(function (ch) { try { ch.destroy(); } catch (e) {} });
    admState.chartInstances = [];
  }

  GS.renderAdminPanel = function (subMenu) {
    const menu = subMenu || 'pantauan';
    admState.activeMenu = menu;
    destroyCharts_();
    const container = ensureAdminShell_(menu);
    const adm = getAdm_();
    const mInfo = adminMenus_(adm.kpi || {}).find(function (m) { return m.id === menu; });
    const titleEl = document.getElementById('admin-page-title');
    if (titleEl && mInfo) titleEl.textContent = mInfo.label;

    const map = {
      pantauan: renderAdmPantauan_,
      kontrak: renderAdmKontrak_,
      kamar: renderAdmKamar_,
      paket: renderAdmPaket_,
      survey: renderAdmSurvey_,
      booking: renderAdmBooking_,
      tagihan: renderAdmTagihan_,
      keluhan: renderAdmKeluhan_,
    masukan: renderAdmMasukan_,
    ulasan: renderAdmUlasan_,
      akun: renderAdmAkun_,
      banner: renderAdmBanner_,
      galeri: renderAdmGaleri_,
      tempat: renderAdmTempat_,
      pengumuman: renderAdmPengumuman_,
      laporan: renderAdmLaporan_,
      tatib: renderAdmTatib_,
      promo: renderAdmPromoWa_,
      reward: renderAdmReward_,
      pengeluaran: renderAdmPengeluaran_,
      migrasi: renderAdmMigrasi_,
      aktivitas: renderAdmAktivitas_
    };
    (map[menu] || renderAdmPantauan_)(container, adm);
  };

  function getExpiringContractsH7_(adm) {
    return (adm.contracts || []).filter(function (c) {
      if (c.status_kontrak === 'Selesai') return false;
      const d = GS.calendarDayDiff(c.tgl_selesai);
      return d !== null && d <= 7;
    });
  }

  // ==========================================================================
  // MENU 1: PANTAUAN (KPI + 1-KLIK LUNAS)
  // ==========================================================================
  function renderAdmPantauan_(el, adm) {
    const k = adm.kpi || {};
    const unpaid = (adm.bills || []).filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; });
    const expH7 = getExpiringContractsH7_(adm);
    el.innerHTML =
      '<div class="kpi-grid">' +
        '<div class="kpi-card kpi-navy">' +
          '<div class="kpi-label">OKUPANSI KAMAR</div>' +
          '<div class="kpi-val tabular-nums">' + (k.okupansiPersen || 0) + '%</div>' +
          '<div class="kpi-sub">' + (k.terisi || 0) + ' terisi / ' + (k.totalUnit || 42) + ' unit</div>' +
          '<div class="kpi-bar"><div class="kpi-bar-fill" style="width:' + (k.okupansiPersen || 0) + '%"></div></div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">LABA BERSIH</div>' +
          '<div class="kpi-val tabular-nums">' + GS.rp(k.labaBersih) + '</div>' +
          '<div class="kpi-sub" style="color:#166534;font-weight:600">Masuk: ' + GS.rp(k.pemasukan) + '</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">TUNGGAKAN</div>' +
          '<div class="kpi-val tabular-nums" style="color:var(--error)">' + GS.rp(k.tunggakan) + '</div>' +
          '<div class="kpi-sub text-muted">Pengeluaran: ' + GS.rp(k.pengeluaran) + '</div>' +
        '</div>' +
        '<div class="kpi-card kpi-emerald">' +
          '<div class="kpi-label" style="color:var(--primary)">ANTRIAN PERLU TINDAKAN</div>' +
          '<div style="font-weight:700;font-size:14.5px;margin:8px 0">' + (k.antreanBooking || 0) + ' Booking • ' + (k.antreanKontrak || 0) + ' Kontrak • ' + (k.antreanSurvey || 0) + ' Survey</div>' +
          '<div class="flex gap-sm flex-wrap" style="font-size:12.5px;font-weight:700;color:var(--primary)">' +
            '<a href="#/admin/booking" style="text-decoration:underline">Booking →</a>' +
            '<a href="#/admin/kontrak" style="text-decoration:underline">Kontrak →</a>' +
            '<a href="#/admin/survey" style="text-decoration:underline">Survey →</a>' +
          '</div>' +
        '</div>' +
      '</div>' +

      (expH7.length
        ? '<div style="background:linear-gradient(135deg,#FBF7EE,#F5EEDB);border:1.5px solid #C6A463;border-radius:14px;padding:14px 18px;margin-top:16px">' +
            '<div class="flex items-center justify-between flex-wrap gap-sm">' +
              '<strong style="color:#8B6B2B;font-size:15px">' + GS.icon('clock', 15) + ' Konfirmasi H-7 Berakhir Masa Sewa (' + expH7.length + ' Penghuni)</strong>' +
              '<button type="button" class="btn btn-gold btn-sm" onclick="GS.admSetBillTab(\'due\');location.hash=\'#/admin/tagihan\'">Buka Tab H-7 / H-0 →</button>' +
            '</div>' +
            '<div class="flex flex-wrap gap-xs" style="margin-top:10px">' +
              expH7.map(function (c) {
                const d = GS.calendarDayDiff(c.tgl_selesai);
                const tag = d <= 0 ? 'H-0 / Lewat' : ('H-' + d);
                return '<div style="background:#fff;border:1px solid var(--outline);border-radius:10px;padding:8px 12px;font-size:12.5px;display:flex;align-items:center;gap:8px">' +
                  '<span><strong>Kmr ' + GS.esc(c.no_kamar) + '</strong> • ' + GS.esc(c.nama_penghuni) + ' <span class="badge ' + (d <= 0 ? 'badge-over' : 'badge-hold') + '">' + tag + '</span></span>' +
                  '<button type="button" class="btn btn-sm" style="background:#16A34A;color:#fff;border-color:#16A34A;height:26px;padding:0 9px;font-size:11.5px" onclick="GS.admWaConfirmRenew(\'' + GS.esc(c.id_kontrak) + '\')">' + GS.icon('phone', 12) + ' WA</button>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>'
        : '') +

      '<div class="unpaid-panel">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm">' +
          '<strong style="color:#991B1B;font-size:15px">Perhatian: ' + unpaid.length + ' Tagihan Belum Lunas</strong>' +
          '<div class="flex gap-xs items-center flex-wrap">' +
            (unpaid.length > 3 ? '<button type="button" class="btn btn-outline btn-sm" title="Geser kiri" onclick="(function(){var g=document.getElementById(\'adm-unpaid-grid\');if(g)g.scrollBy({left:-310,behavior:\'smooth\'});})()">‹</button><button type="button" class="btn btn-outline btn-sm" title="Geser kanan" onclick="(function(){var g=document.getElementById(\'adm-unpaid-grid\');if(g)g.scrollBy({left:310,behavior:\'smooth\'});})()">›</button>' : '') +
            '<a href="#/admin/tagihan" class="btn btn-outline btn-sm">Kelola Semua Tagihan</a>' +
            '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admBulkBillsPrompt()">' + GS.icon('zap', 14) + ' Terbit Massal 1-Klik</button>' +
          '</div>' +
        '</div>' +
        (!unpaid.length
          ? '<p style="margin:10px 0 0;color:#166534;font-weight:600">✓ Seluruh tagihan penghuni saat ini sudah lunas!</p>'
          : '<div id="adm-unpaid-grid" class="unpaid-grid">' + unpaid.map(function (b) {
              return '<div class="unpaid-card">' +
                '<div>' +
                  '<span class="badge badge-over mb-sm">Kamar ' + GS.esc(b.no_kamar) + '</span>' +
                  '<div style="font-weight:700;font-size:14px">' + GS.esc(b.nama_penghuni) + '</div>' +
                  '<div class="text-muted" style="font-size:11.5px">' + GS.esc(b.jenis_tagihan) + ' • JT ' + GS.fmtDate(b.jatuh_tempo) + '</div>' +
                  '<div style="color:var(--error);font-weight:700;margin-top:4px" class="tabular-nums">' + GS.rp(b.nominal_tagihan) + '</div>' +
                '</div>' +
                '<div class="flex" style="flex-direction:column;gap:6px">' +
                  '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admMarkPaid(\'' + GS.esc(b.id_tagihan) + '\')">Lunas</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" title="Kirim WA Pengingat" onclick="GS.admSendWaReminder(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('phone', 13) + '</button>' +
                '</div>' +
              '</div>';
            }).join('') + '</div>') +
      '</div>' +

      // Trafik Pengunjung & Perkembangan Web
      (function () {
        const tf = adm.traffic || { today: 0, last7: 0, last30: 0, thisMonth: 0, prevMonth: 0, growthPct: 0, mobile30: 0, desktop30: 0, days7: [], months: [] };
        const days = Array.isArray(tf.days7) ? tf.days7 : [];
        const maxV = Math.max(1, days.reduce(function (m, d) { return Math.max(m, Number(d.mobile) || 0, Number(d.desktop) || 0); }, 0));
        const gPct = Number(tf.growthPct) || 0;
        const gBadge = tf.prevMonth > 0
          ? '<span class="badge ' + (gPct >= 0 ? 'badge-avail' : 'badge-over') + '">' + (gPct >= 0 ? ('+' + gPct + '% ↑') : (gPct + '% ↓')) + ' vs bln lalu</span>'
          : (tf.thisMonth > 0 ? '<span class="badge badge-avail">+100% ↑ Baru</span>' : '<span class="badge badge-draft">0%</span>');
        const g7Badge = tf.prev7 > 0
          ? '<span class="badge ' + ((tf.growth7Pct || 0) >= 0 ? 'badge-avail' : 'badge-over') + '">' + ((tf.growth7Pct || 0) >= 0 ? ('+' + (tf.growth7Pct || 0) + '% ↑') : ((tf.growth7Pct || 0) + '% ↓')) + ' vs 7hr lalu</span>'
          : ((tf.last7 || 0) > 0 ? '<span class="badge badge-avail">+100% ↑ Baru</span>' : '<span class="badge badge-draft">0%</span>');
        return '<div class="card mt-lg"><div class="card-body">' +
          '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
            '<div><h3 style="margin:0;font-size:16px">📈 Trafik Pengunjung &amp; Perkembangan Web</h3><div class="text-muted" style="font-size:12px">Perbandingan harian (Mobile vs Desktop) &amp; progres bulanan.</div></div>' +
            '<div class="flex items-center gap-xs flex-wrap">' +
              '<span class="badge badge-avail" style="background:#ECFDF5;color:#0D3B2E">■ Mobile: ' + (tf.mobile30 || 0) + '</span>' +
              '<span class="badge badge-hold" style="background:#FEF9E7;color:#92400E">■ Desktop: ' + (tf.desktop30 || 0) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="kpi-grid kpi-grid-3" style="margin-bottom:14px">' +
            '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:10px 12px"><div class="text-muted" style="font-size:11px;font-weight:700">HARI INI</div><div style="font-size:20px;font-weight:700;color:var(--primary)">' + (tf.today || 0) + ' <span style="font-size:12px;font-weight:500">kunjungan</span></div></div>' +
            '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:10px 12px"><div class="text-muted" style="font-size:11px;font-weight:700">7 HARI TERAKHIR</div><div class="flex items-center gap-xs flex-wrap"><span style="font-size:20px;font-weight:700;color:var(--primary)">' + (tf.last7 || 0) + '</span>' + g7Badge + '</div></div>' +
            '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:10px 12px"><div class="text-muted" style="font-size:11px;font-weight:700">BULAN INI</div><div class="flex items-center gap-xs flex-wrap"><span style="font-size:20px;font-weight:700;color:var(--primary)">' + (tf.thisMonth || tf.last30 || 0) + '</span>' + gBadge + '</div></div>' +
          '</div>' +
          (days.length
            ? '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:96px;padding-top:8px">' +
                days.map(function (d) {
                  const pMob = Math.max(6, Math.round(((Number(d.mobile) || 0) / maxV) * 100));
                  const pDesk = Math.max(6, Math.round(((Number(d.desktop) || 0) / maxV) * 100));
                  return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end">' +
                    '<span style="font-size:10px;font-weight:700;color:var(--muted)">' + (d.mobile || 0) + '/' + (d.desktop || 0) + '</span>' +
                    '<div style="display:flex;align-items:flex-end;gap:3px;height:64px">' +
                      '<div title="Mobile: ' + (d.mobile || 0) + '" style="width:12px;height:' + pMob + '%;background:#0D3B2E;border-radius:4px 4px 1px 1px"></div>' +
                      '<div title="Desktop: ' + (d.desktop || 0) + '" style="width:12px;height:' + pDesk + '%;background:#C6A463;border-radius:4px 4px 1px 1px"></div>' +
                    '</div>' +
                    '<span class="text-muted" style="font-size:10px">' + GS.esc(String(d.date || '').slice(5)) + '</span>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
        '</div></div>';
      })() +

      // Kontrol Cepat Fitur Mendesak (Pesan Secara Offline Penghuni Lama)
      '<div class="card mt-lg"><div class="card-body flex items-center justify-between flex-wrap gap-sm">' +
        '<div>' +
          '<strong style="font-size:14.5px">📝 Tombol "Pesan Secara Offline" (Penghuni Lama)</strong>' +
          '<div class="text-muted" style="font-size:12px">Aktifkan saat mendesak untuk integrasi penghuni lama; matikan jika sudah tidak diperlukan.</div>' +
        '</div>' +
        (function () {
          const isOn = String((adm.settings && adm.settings.OFFLINE_BOOKING_ENABLED) !== undefined ? adm.settings.OFFLINE_BOOKING_ENABLED : 'true').toLowerCase() !== 'false';
          return '<button type="button" class="btn btn-sm ' + (isOn ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admToggleOfflineBooking(' + (isOn ? 'false' : 'true') + ')">' +
            (isOn ? '✓ AKTIF (Klik untuk Sembunyikan)' : 'NONAKTIF (Klik untuk Aktifkan)') +
          '</button>';
        })() +
      '</div></div>' +

      // Mini Denah 42 Kamar Ringkas di Pantauan
      '<div class="card mt-lg"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
          '<div><h3 style="margin:0;font-size:16px">Ringkasan Okupansi 42 Kamar per Lantai</h3><div class="text-muted" style="font-size:12px">Klik nomor kamar mana saja untuk mengelola harga, status, atau inventaris.</div></div>' +
          '<a href="#/admin/kamar" class="btn btn-outline-primary btn-sm">Buka Denah Lengkap →</a>' +
        '</div>' +
        '<div class="flex flex-wrap gap-xs">' +
          (adm.rooms || []).map(function (r) {
            return '<button type="button" class="room-tile st-' + GS.esc(r.status) + '" style="padding:6px 10px;min-width:54px;text-align:center" title="Kamar ' + r.no_kamar + ' (' + r.status + ')" onclick="GS.admEditRoom(\'' + GS.esc(r.id_kamar) + '\')">' +
              '<strong style="font-size:12.5px">' + GS.esc(r.no_kamar) + '</strong>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</div></div>';
  }

  // ==========================================================================
  // MENU 2: MASA SEWA & KONTRAK
  // ==========================================================================
  function renderAdmKontrak_(el, adm) {
    const list = adm.contracts || [];
    const tabs = ['Aktif', 'Pengajuan Offline', 'Pengajuan Perpanjang', 'Pengajuan Pindah', 'Selesai'];
    const q = (admState.contractSearch || '').trim().toLowerCase();
    const filtered = list.filter(function (c) {
      if (c.status_kontrak !== admState.contractTab) return false;
      if (!q) return true;
      return (String(c.no_kamar || '') + ' ' + String(c.nama_penghuni || '') + ' ' + String(c.nama_paket || '') + ' ' + String(c.id_kontrak || '')).toLowerCase().indexOf(q) !== -1;
    });

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div class="tabs" style="margin:0">' + tabs.map(function (t) {
          const cnt = list.filter(function (c) { return c.status_kontrak === t; }).length;
          return '<button type="button" class="tab-btn ' + (admState.contractTab === t ? 'active' : '') + '" onclick="GS.admSetContractTab(\'' + t + '\')">' + t + ' <span class="tab-count">' + cnt + '</span></button>';
        }).join('') + '</div>' +
        '<div style="min-width:220px;flex:0 1 280px">' +
          '<input id="adm-ctr-q" class="input" style="height:36px;font-size:13px" placeholder="Cari kamar / nama penghuni..." value="' + GS.esc(admState.contractSearch || '') + '">' +
        '</div>' +
      '</div>' +
      (!filtered.length
        ? '<div class="empty-state"><p class="text-muted">' + (q ? ('Tidak ada kontrak yang cocok dengan "' + GS.esc(admState.contractSearch) + '".') : ('Tidak ada data kontrak pada tab "' + GS.esc(admState.contractTab) + '".')) + '</p></div>'
        : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Kamar &amp; Penghuni</th><th>Paket Sewa</th><th>Masa Berlaku</th><th>E-Kontrak Digital</th><th>Catatan / Pengajuan</th><th>Aksi</th></tr></thead><tbody>' +
          filtered.map(function (c) {
            const dStart = GS.calendarDayDiff(c.tgl_mulai);
            const dEnd = GS.calendarDayDiff(c.tgl_selesai);
            const masaBadge = (c.status_kontrak !== 'Selesai' && dStart !== null && dStart > 0)
              ? '<br><span class="badge badge-hold">Belum Mulai Huni (H-' + dStart + ')</span>'
              : ((c.status_kontrak !== 'Selesai' && dEnd !== null && dEnd <= 7)
                  ? '<br><span class="badge badge-over">' + (dEnd > 0 ? ('Berjalan H-' + dEnd + ' (' + dEnd + ' hari lagi)') : (dEnd === 0 ? 'Hari Terakhir (H-0)' : ('Lewat ' + Math.abs(dEnd) + ' hari'))) + '</span>'
                  : '');
            const renHistHtml = (function () {
              const rBills = (adm.bills || []).filter(function (b) {
                return String(b.id_kontrak || '') === String(c.id_kontrak || '') &&
                  b.status_bayar !== 'Dibatalkan' &&
                  String(b.catatan || '').indexOf('||REN:') !== -1;
              }).slice().reverse();
              if (rBills.length) {
                const items = rBills.map(function (b, idx) {
                  let meta = null;
                  try {
                    const raw = String(b.catatan || '');
                    meta = JSON.parse(raw.slice(raw.indexOf('||REN:') + 6).split(' | ')[0].trim());
                  } catch (e) {}
                  if (!meta || !meta.prev_end || !meta.new_end) return '';
                  const dStart = new Date(meta.prev_end + 'T00:00:00');
                  dStart.setDate(dStart.getDate() + 1);
                  const startIso = isNaN(dStart.getTime()) ? meta.prev_end : dStart.toISOString().slice(0, 10);
                  return '<div style="font-size:11px;color:var(--muted);margin-top:2px">• Perpanjang #' + (idx + 1) + ': <strong>' + GS.fmtDate(startIso) + '</strong> – <strong>' + GS.fmtDate(meta.new_end) + '</strong></div>';
                }).filter(Boolean).join('');
                if (items) return '<div style="margin-top:5px;padding-top:4px;border-top:1px dashed var(--outline)">' + items + '</div>';
              }
              const userContracts = (adm.contracts || []).filter(function (x) {
                return String(x.id_user || '') === String(c.id_user || '') && String(x.id_kontrak) !== String(c.id_kontrak);
              });
              if (!userContracts.length) return '';
              const histItems = userContracts.map(function (x, idx) {
                return '<div style="font-size:11px;color:var(--muted);margin-top:2px">• Periode #' + (idx + 1) + ' (Kamar ' + GS.esc(x.no_kamar) + '): <strong>' + GS.fmtDate(x.tgl_mulai) + '</strong> – <strong>' + GS.fmtDate(x.tgl_selesai) + '</strong></div>';
              }).join('');
              return '<div style="margin-top:5px;padding-top:4px;border-top:1px dashed var(--outline)">' + histItems + '</div>';
            })();
            return '<tr>' +
              '<td><input type="checkbox" class="chk-row" value="' + GS.esc(c.id_kontrak) + '"></td>' +
              '<td><strong>Kamar ' + GS.esc(c.no_kamar) + '</strong><br>' + GS.esc(c.nama_penghuni) + '</td>' +
              '<td>' + GS.esc(c.nama_paket) + (Number(c.harga_flat_bulanan) > 0 ? '<br><span class="badge badge-promo">Flat: ' + GS.rp(c.harga_flat_bulanan) + '/bln</span>' : '') + '</td>' +
              '<td><strong>Berakhir: ' + GS.fmtDate(c.tgl_selesai) + '</strong>' + masaBadge + renHistHtml +
                (c.tgl_rencana_keluar ? '<br><span class="badge badge-over">Rencana Keluar: ' + GS.fmtDate(c.tgl_rencana_keluar) + '</span>' : '') + '</td>' +
              '<td>' +
                (c.setuju_tatib_at
                  ? '<div style="display:flex;flex-direction:column;align-items:flex-start;gap:5px">' +
                      '<span class="badge badge-avail">✓ Ditandatangani</span>' +
                      '<span class="text-muted" style="font-size:11px">' + GS.fmtDateTime(c.setuju_tatib_at) + '</span>' +
                      '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admViewContract(\'' + GS.esc(c.id_kontrak) + '\')">' + GS.icon('file', 13) + ' Lihat E-Kontrak</button>' +
                    '</div>'
                  : '<span class="badge badge-hold">Belum TTD</span>') +
              '</td>' +
              '<td style="max-width:220px;font-size:12px">' + GS.esc(String(c.catatan_pengajuan || '-').split('||META:')[0].trim()) +
                (function () {
                  const rawN = String(c.catatan_pengajuan || '');
                  const mi = rawN.indexOf('||META:');
                  if (mi === -1) return '';
                  try {
                    const mt = JSON.parse(rawN.slice(mi + 7)) || {};
                    if (Number(mt.nominal_dp) > 0) return '<br><span class="badge badge-hold" style="margin-top:4px">DP User: ' + GS.rp(mt.nominal_dp) + '</span>';
                  } catch (e) {}
                  return '';
                })() +
              '</td>' +
              '<td><div class="flex gap-xs flex-wrap">' +
                (c.status_kontrak === 'Pengajuan Offline' ? '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admOpenActivateOfflineModal(\'' + GS.esc(c.id_kontrak) + '\')">⚙ Setting &amp; Aktifkan</button>' : '') +
                (c.status_kontrak === 'Pengajuan Perpanjang' ? '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admContractAct(\'' + GS.esc(c.id_kontrak) + '\',\'APPROVE_RENEWAL\')">Setujui Perpanjang</button>' : '') +
                (c.status_kontrak !== 'Selesai' ? '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admExtendContract(\'' + GS.esc(c.id_kontrak) + '\')">🔄 Perpanjang</button>' : '') +
                (c.status_kontrak !== 'Selesai' ? '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditContract(\'' + GS.esc(c.id_kontrak) + '\')">' + GS.icon('edit', 13) + ' Edit Masa Sewa</button>' : '') +
                (c.status_kontrak !== 'Selesai' ? '<button type="button" class="btn btn-outline-gold btn-sm" onclick="GS.admOpenInventory(\'' + GS.esc(c.no_kamar) + '\',\'' + GS.esc(c.id_kontrak) + '\')">Inventaris</button>' : '') +
                (c.status_kontrak !== 'Selesai' ? '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admContractAct(\'' + GS.esc(c.id_kontrak) + '\',\'COMPLETE_MOVEOUT\')">Check-out</button>' : '') +
                '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelContract(\'' + GS.esc(c.id_kontrak) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    bindBulkTable_(el, {
      menu: 'tagihan', label: 'tagihan',
      onDeleteOne: function (id) { return GS.api('adminCancelBill', { id_tagihan: id, permanent: true }); }
    });
    bindBulkTable_(el, {
      menu: 'kontrak', label: 'kontrak', refreshPublic: true,
      onDeleteOne: function (id) { return GS.api('adminContractAction', { id_kontrak: id, mode: 'DELETE' }); }
    });
    const cqEl = document.getElementById('adm-ctr-q');
    if (cqEl) {
      cqEl.oninput = function (e) {
        const pos = cqEl.selectionStart;
        admState.contractSearch = e.target.value;
        GS.renderAdminPanel('kontrak');
        const nextEl = document.getElementById('adm-ctr-q');
        if (nextEl) { nextEl.focus(); try { nextEl.setSelectionRange(pos, pos); } catch (er) {} }
      };
    }
  }
  GS.admToggleOfflineBooking = async function (nextOn) {
    const adm = getAdm_();
    adm.settings = adm.settings || {};
    adm.settings.OFFLINE_BOOKING_ENABLED = nextOn ? 'true' : 'false';
    GS.renderAdminPanel('pantauan');
    const res = await GS.api('adminSaveSettings', { OFFLINE_BOOKING_ENABLED: nextOn ? 'true' : 'false' });
    if (res && res.success) {
      GS.toast(nextOn ? 'Tombol Pesan Secara Offline diaktifkan!' : 'Tombol Pesan Secara Offline disembunyikan.', 'success');
      GS.refreshPublic(true);
      if (typeof GS.broadcastSync === 'function') GS.broadcastSync('adminSaveSettings');
    } else {
      GS.toast((res && res.message) || 'Gagal menyimpan pengaturan.', 'error');
    }
  };

  GS.admSetContractTab = function (t) { admState.contractTab = t; GS.renderAdminPanel('kontrak'); };

  GS.admOpenActivateOfflineModal = function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return String(x.id_kontrak) === String(idKontrak); });
    if (!c) return;
    let meta = {};
    const rawNote = String(c.catatan_pengajuan || '');
    const mIdx = rawNote.indexOf('||META:');
    if (mIdx > -1) { try { meta = JSON.parse(rawNote.slice(mIdx + 7)) || {}; } catch (e) {} }
    const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
    const defFlat = (rm && (rm.is_promo_aktif ? rm.harga_promo : rm.harga_asli)) || 1700000;
    const durasi = Number(meta.durasi_bulan) || 1;
    const defTotal = defFlat * durasi;
    const defBayar = meta.status_pembayaran || 'Sudah Lunas';

    const toYmdLocal_ = function (v) {
      if (!v) return '';
      const s = String(v).trim();
      if (s.indexOf('T') !== -1) {
        const d = new Date(s);
        if (!isNaN(d.getTime())) return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
      return s.slice(0, 10);
    };
    const initActMulai = toYmdLocal_(c.tgl_mulai);
    const initActSelesai = initActMulai ? GS.addMonthsYMD(initActMulai, durasi) : toYmdLocal_(c.tgl_selesai);

    GS.openModal(
      'Setting & Aktifkan Penghuni Lama (' + GS.esc(c.nama_penghuni) + ')',
      '<form id="form-act-offline">' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Nomor Kamar</label><input id="act-kamar" class="input" required value="' + GS.esc(c.no_kamar) + '"></div>' +
          '<div class="field"><label>Status Pembayaran</label>' +
            '<select id="act-bayar" class="select">' +
              '<option value="Sudah Lunas"' + (defBayar.indexOf('Lunas') !== -1 ? ' selected' : '') + '>Sudah Lunas (Terbitkan Kwitansi Lunas)</option>' +
              '<option value="Baru DP (Uang Muka)"' + (defBayar.indexOf('Lunas') === -1 ? ' selected' : '') + '>Baru DP (Terbitkan DP Lunas + Sisa Tagihan)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Tanggal Mulai Huni</label><input id="act-mulai" type="date" class="input" required value="' + GS.esc(initActMulai) + '"></div>' +
          '<div class="field"><label>Tanggal Berakhir Sewa</label><input id="act-selesai" type="date" class="input" required value="' + GS.esc(initActSelesai) + '"></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Tarif Flat Bulanan (Rp)</label><input id="act-flat" type="number" class="input" required value="' + defFlat + '"></div>' +
          '<div class="field"><label>Nominal Total Invoice (Rp)</label><input id="act-total" type="number" class="input" required value="' + defTotal + '"></div>' +
        '</div>' +
        '<div class="field" id="act-dp-wrap" style="display:' + (defBayar.indexOf('Lunas') === -1 ? 'block' : 'none') + '"><label>Nominal DP yang Sudah Dibayar (Rp)</label><input id="act-dp" type="number" class="input" value="' + (Number(meta.nominal_dp) || Math.round(defTotal * 0.5)) + '"></div>' +
      '</form>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-act-offline">Simpan &amp; Aktifkan Kamar</button>'
    );

    const actBayarEl = document.getElementById('act-bayar');
    const actDpWrap = document.getElementById('act-dp-wrap');
    if (actBayarEl && actDpWrap) {
      actBayarEl.onchange = function () {
        actDpWrap.style.display = actBayarEl.value.indexOf('Lunas') === -1 ? 'block' : 'none';
      };
    }

    const mulaiEl = document.getElementById('act-mulai');
    const selesaiEl = document.getElementById('act-selesai');
    if (mulaiEl && selesaiEl) {
      mulaiEl.onchange = function () {
        if (!mulaiEl.value) return;
        selesaiEl.value = GS.addMonthsYMD(mulaiEl.value, durasi);
      };
    }

    document.getElementById('btn-act-offline').onclick = async function () {
      const btn = this;
      btn.disabled = true; btn.textContent = 'Mengaktifkan...';
      const res = await GS.api('adminContractAction', {
        id_kontrak: c.id_kontrak,
        mode: 'ACTIVATE_OFFLINE',
        no_kamar: document.getElementById('act-kamar').value.trim(),
        tgl_mulai: document.getElementById('act-mulai').value,
        tgl_selesai: document.getElementById('act-selesai').value,
        harga_flat_bulanan: Number(document.getElementById('act-flat').value) || 0,
        nominal_total: Number(document.getElementById('act-total').value) || 0,
        nominal_dp: Number(document.getElementById('act-dp') && document.getElementById('act-dp').value) || 0,
        status_pembayaran: document.getElementById('act-bayar').value
      });
      if (res && res.success) {
        GS.closeModal();
        GS.toast(res.message || 'Kamar berhasil diaktifkan!', 'success');
        admState.contractTab = 'Aktif';
        await GS.refreshAdmin(true);
        GS.refreshPublic(false);
      } else {
        btn.disabled = false; btn.textContent = 'Simpan & Aktifkan Kamar';
        GS.toast((res && res.message) || 'Gagal mengaktifkan kamar.', 'error');
      }
    };
  };
  GS.admViewContract = async function (idKontrak) {
    const adm = getAdm_();
    const k = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!k) return;
    const rules = (adm.settings && Array.isArray(adm.settings.TATA_TERTIB)) ? adm.settings.TATA_TERTIB : [];
    const baseUrl = window.location.origin + window.location.pathname;
    const vUrl = baseUrl + '#/verifikasi?type=KONTRAK&id=' + encodeURIComponent(k.id_kontrak) + '&sig=' + encodeURIComponent(k.qr_sig || 'VALID');
    const stampTxt = k.status_kontrak === 'Selesai' ? 'SELESAI' : 'AKTIF';

    function buildDocHtml_(ttdImgSrc) {
      const ttdHtml = ttdImgSrc
        ? '<img src="' + ttdImgSrc + '" alt="Tanda Tangan Penghuni" style="max-height:92px;max-width:240px;object-fit:contain;display:block;margin:6px auto 4px;border-bottom:1.5px solid #0D3B2E;padding-bottom:4px">'
        : '<div id="adm-ec-ttd-slot" style="padding:14px 10px;font-size:12px;color:#5C646D">' + (k.ttd_digital_url ? 'Memuat gambar tanda tangan digital dari Drive privat...' : 'Tanda tangan tersimpan secara elektronik.') + '</div>';
      return '<div class="receipt-card" style="max-width:680px">' +
        '<div class="receipt-header">' +
          '<div class="brand-lockup"><img src="assets/logo.png" class="brand-logo" alt="Grand Sujiva"><div><div class="brand-name">GRAND SUJIVA</div><div class="brand-sub">Perjanjian Sewa Hunian Putri Eksklusif Malang</div></div></div>' +
          '<div class="receipt-stamp">' + GS.esc(stampTxt) + '</div>' +
        '</div>' +
        '<h2 class="font-display" style="text-align:center;margin:0 0 14px">E-KONTRAK HUNIAN (' + GS.esc(k.id_kontrak) + ')</h2>' +
        '<div class="receipt-grid mb-md">' +
          '<div><strong>Penghuni:</strong> ' + GS.esc(k.nama_penghuni) + '</div>' +
          '<div><strong>Unit Kamar:</strong> Kamar ' + GS.esc(k.no_kamar) + '</div>' +
          '<div><strong>Paket Sewa:</strong> ' + GS.esc(k.nama_paket) + (Number(k.harga_flat_bulanan) > 0 ? (' (Flat ' + GS.rp(k.harga_flat_bulanan) + '/bln)') : '') + '</div>' +
          '<div><strong>Masa Berlaku:</strong> ' + GS.fmtDate(k.tgl_mulai) + ' – ' + GS.fmtDate(k.tgl_selesai) + '</div>' +
        '</div>' +
        '<strong>Tata Tertib yang Disetujui:</strong>' +
        '<ol style="font-size:12px;line-height:1.55;margin:6px 0 14px;padding-left:18px">' +
          rules.map(function (r) { return '<li>' + GS.esc(r) + '</li>'; }).join('') +
        '</ol>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:center;border-top:1px solid #EAE3D2;padding-top:12px;margin-bottom:12px">' +
          '<div style="text-align:center;background:#F8F5EE;border:1px solid #EAE3D2;border-radius:10px;padding:10px">' +
            '<div style="font-size:11px;font-weight:700;color:#8B6B2B;text-transform:uppercase">Tanda Tangan Digital Penghuni</div>' +
            ttdHtml +
            '<div style="font-size:12px;font-weight:700;color:#0D3B2E">' + GS.esc(k.nama_penghuni) + '</div>' +
            '<div style="font-size:11px;color:#5C646D">Disetujui: ' + GS.fmtDateTime(k.setuju_tatib_at) + '</div>' +
          '</div>' +
          '<div class="receipt-qr-box" style="margin:0;border-top:none;padding:10px;background:#F8F5EE;border:1px solid #EAE3D2;border-radius:10px">' +
            '<div class="gs-qr-slot" style="flex-shrink:0"></div>' +
            '<div style="font-size:11.5px;color:#5C646D"><strong style="color:#0D3B2E">Verifikasi QR Resmi</strong><br>Pindai QR untuk cek keaslian E-Kontrak (HMAC-SHA256).</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    let resolvedTtd = (k.ttd_digital_url && !String(k.ttd_digital_url).startsWith('drive://')) ? k.ttd_digital_url : '';
    GS.openModal(
      'Dokumen E-Kontrak — Kamar ' + k.no_kamar,
      '<div id="adm-ec-doc-wrap">' + buildDocHtml_(resolvedTtd) + '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      '<button type="button" class="btn btn-primary" id="btn-adm-ec-print">' + GS.icon('printer', 15) + ' Unduh PDF / Cetak E-Kontrak</button>',
      true
    );

    const slot = document.querySelector('#adm-ec-doc-wrap .gs-qr-slot');
    if (slot) GS.renderQrInto(slot, vUrl, 86);

    document.getElementById('btn-adm-ec-print').onclick = function () {
      GS.printHtml(buildDocHtml_(resolvedTtd), [{ sel: '.gs-qr-slot', text: vUrl, size: 86 }]);
    };

    // Muat gambar tanda tangan asli penghuni dari Google Drive Privat secara otomatis
    if (k.ttd_digital_url && String(k.ttd_digital_url).startsWith('drive://')) {
      const res = await GS.api('getPrivateFile', { ref: k.ttd_digital_url });
      if (res && res.success && res.data && res.data.dataUrl) {
        resolvedTtd = res.data.dataUrl;
        const wrap = document.getElementById('adm-ec-doc-wrap');
        if (wrap) {
          wrap.innerHTML = buildDocHtml_(resolvedTtd);
          const s2 = wrap.querySelector('.gs-qr-slot');
          if (s2) GS.renderQrInto(s2, vUrl, 86);
        }
      } else {
        const ttdSlot = document.getElementById('adm-ec-ttd-slot');
        if (ttdSlot) ttdSlot.textContent = 'Gambar tanda tangan tidak dapat dimuat (persetujuan tercatat: ' + GS.fmtDateTime(k.setuju_tatib_at) + ').';
      }
    }
  };
  GS.admDelContract = async function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!c) return;
    const msg = c.status_kontrak === 'Selesai'
      ? ('Hapus permanen riwayat kontrak Kamar ' + c.no_kamar + ' (' + c.nama_penghuni + ')?')
      : ('Hapus kontrak aktif Kamar ' + c.no_kamar + ' (' + c.nama_penghuni + ')? Kamar akan otomatis dikembalikan menjadi Kosong.');
    if (!confirm(msg)) return;

    // Optimistic UI 0ms!
    adm.contracts = (adm.contracts || []).filter(function (x) { return x.id_kontrak !== idKontrak; });
    if (c.status_kontrak !== 'Selesai') {
      const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
      if (rm) { rm.status = 'Kosong'; rm.hold_expired_at = ''; }
      const usr = (adm.users || []).find(function (u) { return String(u.id_user) === String(c.id_user); });
      if (usr && String(usr.no_kamar_aktif) === String(c.no_kamar)) { usr.no_kamar_aktif = ''; usr.role = 'Calon'; }
    }
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('kontrak');

    const res = await GS.api('adminContractAction', { id_kontrak: idKontrak, mode: 'DELETE' });
    if (res.success) {
      GS.toast(res.message, 'success');
      GS.refreshAdmin(false);
      if (c.status_kontrak !== 'Selesai') GS.refreshPublic(false);
    } else {
      GS.toast(res.message || 'Gagal menghapus kontrak.', 'error');
      GS.refreshAdmin(true);
    }
  };
  GS.admExtendContract = function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!c) return;
    const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
    const defRate = Number(c.harga_flat_bulanan) || (rm ? ((rm.is_promo_aktif && Number(rm.harga_promo) > 0) ? Number(rm.harga_promo) : Number(rm.harga_asli)) : 0) || 1300000;
    const prevEnd = String(c.tgl_selesai || '').slice(0, 10) || new Date().toISOString().slice(0, 10);

    GS.openModal(
      'Perpanjang Hunian — Kamar ' + c.no_kamar,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>' + GS.esc(c.nama_penghuni) + '</strong> • Kamar ' + GS.esc(c.no_kamar) + '</div>' +
        '<div>Berakhir saat ini: <strong>' + GS.fmtDate(prevEnd) + '</strong></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field"><label>Tambah Durasi</label><select id="ex-dur" class="select">' +
          '<option value="1">1 Bulan</option><option value="2" selected>2 Bulan</option><option value="3">3 Bulan</option><option value="6">6 Bulan</option><option value="12">12 Bulan</option>' +
        '</select></div>' +
        '<div class="field"><label>Tarif per Bulan (Rp)</label><input id="ex-rate" type="number" min="1" step="50000" class="input" value="' + defRate + '"></div>' +
      '</div>' +
      '<div id="ex-preview" style="background:var(--secondary-tint);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--primary);margin-bottom:12px"></div>' +
      '<label class="flex items-center gap-sm mb-sm" style="font-size:13px;cursor:pointer"><input id="ex-split" type="checkbox" checked style="width:16px;height:16px;accent-color:var(--primary)"> Terbitkan nota terpisah per bulan (misal 2 bln = 2 Kwitansi QR)</label>' +
      '<label class="flex items-center gap-sm" style="font-size:13px;cursor:pointer"><input id="ex-lunas" type="checkbox" checked style="width:16px;height:16px;accent-color:var(--primary)"> Langsung tandai <strong>Lunas</strong> &amp; terbitkan Kwitansi QR</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-ex-go">🔄 Perpanjang &amp; Terbitkan Nota</button>'
    );

    const durEl = document.getElementById('ex-dur'), rateEl = document.getElementById('ex-rate'), splitEl = document.getElementById('ex-split'), lunasEl = document.getElementById('ex-lunas'), prevEl = document.getElementById('ex-preview');
    const upd = function () {
      const d = Number(durEl.value) || 1;
      const r = Math.round(Number(rateEl.value) || 0);
      const nextEnd = GS.addMonthsYMD(prevEnd, d);
      const notaCnt = splitEl.checked ? d : 1;
      prevEl.innerHTML = 'Masa sewa baru berakhir: <strong>' + GS.fmtDate(nextEnd) + '</strong><br>' +
        'Akan diterbitkan: <strong>' + notaCnt + ' nota</strong> (' + (splitEl.checked ? (GS.rp(r) + '/nota') : ('Total ' + GS.rp(r * d))) + ') • Status: <strong>' + (lunasEl.checked ? 'Lunas (Kwitansi QR)' : 'Belum Lunas') + '</strong>.';
    };
    durEl.onchange = upd; rateEl.oninput = upd; splitEl.onchange = upd; lunasEl.onchange = upd; upd();

    document.getElementById('btn-ex-go').onclick = async function () {
      const d = Number(durEl.value) || 1;
      const r = Math.round(Number(rateEl.value) || 0);
      if (r <= 0) return GS.toast('Tarif per bulan harus lebih dari 0.', 'warning');
      this.disabled = true; this.textContent = 'Memproses...';
      const res = await GS.api('adminContractAction', {
        id_kontrak: idKontrak,
        mode: 'ADMIN_EXTEND',
        durasi_bulan: d,
        nominal_per_bulan: r,
        per_bulan: splitEl.checked,
        is_lunas: lunasEl.checked
      });
      if (res.success) {
        GS.closeModal();
        GS.toast(res.message, 'success');
        await GS.refreshAdmin(true);
      } else {
        this.disabled = false; this.textContent = '🔄 Perpanjang & Terbitkan Nota';
        GS.toast(res.message || 'Gagal memperpanjang hunian.', 'error');
      }
    };
  };

  GS.admEditContract = function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!c) return;
    GS.openModal(
      'Edit Masa Sewa — Kamar ' + c.no_kamar,
      '<div style="background:var(--surface);border-radius:10px;padding:10px 14px;font-size:13px;margin-bottom:14px">' +
        '<strong>' + GS.esc(c.nama_penghuni) + '</strong> • Kontrak <code>' + GS.esc(c.id_kontrak) + '</code>' +
      '</div>' +
      '<div class="field"><label>Nama Paket Sewa</label><input id="ec-pkt" class="input" value="' + GS.esc(c.nama_paket || '') + '" placeholder="Misal: Sewa Bulanan"></div>' +
      '<div class="field"><label>Harga Flat Terkunci / Bulan (Rp)</label><input id="ec-flat" type="number" min="0" step="50000" class="input" value="' + (Number(c.harga_flat_bulanan) || '') + '" placeholder="Otomatis dari booking pertama — tetap berlaku s/d check-out"><span class="field-hint">Tarif ini dipakai otomatis saat penghuni memperpanjang sewa &amp; terbit tagihan bulanan, meskipun harga kamar baru naik.</span></div>' +
      '<div class="form-grid-2">' +
        '<div class="field"><label>Tanggal Mulai Sewa</label><input id="ec-mulai" type="date" class="input" value="' + GS.esc(String(c.tgl_mulai || '').slice(0, 10)) + '"></div>' +
        '<div class="field"><label>Tanggal Berakhir Sewa</label><input id="ec-selesai" type="date" class="input" value="' + GS.esc(String(c.tgl_selesai || '').slice(0, 10)) + '"></div>' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-ec-sv">Simpan Masa Sewa</button>'
    );
    const ecMulaiEl = document.getElementById('ec-mulai');
    const ecSelesaiEl = document.getElementById('ec-selesai');
    if (ecMulaiEl && ecSelesaiEl) {
      ecMulaiEl.onchange = function () {
        if (!ecMulaiEl.value) return;
        const pktTxt = (document.getElementById('ec-pkt') && document.getElementById('ec-pkt').value) || '';
        const m = pktTxt.match(/(\d+)\s*bulan/i);
        const dur = m ? Math.max(1, Number(m[1])) : (/tahunan/i.test(pktTxt) ? 12 : 1);
        ecSelesaiEl.value = GS.addMonthsYMD(ecMulaiEl.value, dur);
      };
    }

    document.getElementById('btn-ec-sv').onclick = async function () {
      const tglMulai = document.getElementById('ec-mulai').value;
      const tglSelesai = document.getElementById('ec-selesai').value;
      const namaPaket = document.getElementById('ec-pkt').value.trim();
      const flatVal = Math.max(0, Number(document.getElementById('ec-flat').value) || 0);
      if (!tglMulai || !tglSelesai) return GS.toast('Tanggal mulai dan berakhir wajib diisi.', 'warning');
      c.tgl_mulai = tglMulai; c.tgl_selesai = tglSelesai; c.nama_paket = namaPaket || c.nama_paket; c.harga_flat_bulanan = flatVal;
      if (flatVal > 0) {
        const mDur = (namaPaket || c.nama_paket || '').match(/(\d+)\s*bulan/i);
        const estDur = mDur ? Math.max(1, Number(mDur[1])) : (/tahunan/i.test(namaPaket || c.nama_paket || '') ? 12 : 1);
        const totSewa = flatVal * estDur;
        const relBills = (adm.bills || []).filter(function (b) {
          return (String(b.id_kontrak) === String(idKontrak) || (String(b.id_user) === String(c.id_user) && String(b.no_kamar) === String(c.no_kamar))) && b.status_bayar !== 'Dibatalkan';
        });
        const dpSum = relBills.reduce(function (a, b) { return String(b.jenis_tagihan || '').indexOf('DP') === 0 ? a + (Number(b.nominal_tagihan) || 0) : a; }, 0);
        const mainB = relBills.filter(function (b) { return String(b.jenis_tagihan || '').indexOf('DP') !== 0; });
        if (mainB.length >= 1) {
          const mb = mainB[mainB.length - 1];
          mb.harga_asli = totSewa;
          mb.nominal_tagihan = Math.max(0, totSewa - dpSum - (Number(mb.potongan_promo_voucher) || 0));
          GS.recomputeAdminKpi();
        }
      }
      GS.closeModal();
      GS.renderAdminPanel('kontrak');
      const res = await GS.api('adminContractAction', { id_kontrak: idKontrak, mode: 'UPDATE_DATES', tgl_mulai: tglMulai, tgl_selesai: tglSelesai, nama_paket: namaPaket, harga_flat_bulanan: flatVal });
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message || 'Gagal memperbarui masa sewa.', 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admContractAct = async function (idKontrak, mode) {
    // Optimistic UI 0ms! Langsung ubah status kontrak, kamar & KPI tanpa menunggu loading
    const adm = getAdm_();
    const k = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (k) {
      if (mode === 'APPROVE_RENEWAL') {
        k.status_kontrak = 'Aktif';
        const rawNote = String(k.catatan_pengajuan || '');
        const mIdx = rawNote.indexOf('||META:');
        let addM = 1;
        if (mIdx > -1) { try { const mt = JSON.parse(rawNote.slice(mIdx + 7)); if (mt.durasi_bulan) addM = Number(mt.durasi_bulan); if (mt.nama_paket) k.nama_paket = mt.nama_paket; } catch (e) {} }
        const dEnd = new Date(String(k.tgl_selesai || new Date().toISOString().slice(0, 10)).slice(0, 10));
        if (!isNaN(dEnd.getTime())) { dEnd.setMonth(dEnd.getMonth() + addM); k.tgl_selesai = dEnd.toISOString().slice(0, 10); }
      } else if (mode === 'COMPLETE_MOVEOUT') {
        k.status_kontrak = 'Selesai';
        const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(k.no_kamar); });
        if (rm) { rm.status = 'Kosong'; rm.hold_expired_at = ''; }
        const usr = (adm.users || []).find(function (u) { return String(u.id_user) === String(k.id_user); });
        if (usr) { usr.no_kamar_aktif = ''; usr.role = 'Calon'; }
      }
      GS.recomputeAdminKpi();
      GS.renderAdminPanel('kontrak');
    }

    const res = await GS.api('adminContractAction', { id_kontrak: idKontrak, mode: mode });
    if (res.success) {
      GS.toast(res.message, 'success');
      GS.refreshAdmin(false);
      if (mode === 'COMPLETE_MOVEOUT') GS.refreshPublic(false);
    } else {
      GS.toast(res.message, 'error');
      GS.refreshAdmin(true);
    }
  };

  // ==========================================================================
  // MENU 3: MANAJEMEN 42 KAMAR (DENAH VISUAL PER LANTAI + TABEL + INVENTARIS)
  // ==========================================================================
  function renderAdmKamar_(el, adm) {
    const rooms = adm.rooms || [];
    const visRooms = admState.roomFloor === 'all'
      ? rooms
      : rooms.filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === admState.roomFloor; });
    const floorNums = Array.from(new Set(rooms.map(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai); }))).sort();
    const users = adm.users || [];
    const contracts = adm.contracts || [];
    const bookings = adm.bookings || [];
    const cnt = function (st) { return rooms.filter(function (r) { return r.status === st; }).length; };
    const occByRoom = {};
    users.forEach(function (u) { if (u.no_kamar_aktif) occByRoom[String(u.no_kamar_aktif)] = u; });
    const ctrByRoom = {};
    contracts.forEach(function (c) {
      if (c.status_kontrak !== 'Selesai' && c.no_kamar && !ctrByRoom[String(c.no_kamar)]) ctrByRoom[String(c.no_kamar)] = c;
    });
    const bkByRoom = {};
    bookings.forEach(function (b) {
      if ((b.status_booking === 'Menunggu Verifikasi' || b.status_booking === 'Menunggu Bayar') && b.no_kamar && !bkByRoom[String(b.no_kamar)]) {
        bkByRoom[String(b.no_kamar)] = b;
      }
    });
    const roomTimeBadge = function (r) {
      const rmNo = String(r.no_kamar);
      const c = ctrByRoom[rmNo];
      const u = occByRoom[rmNo];
      const bk = bkByRoom[rmNo];
      const startYmd = (c && c.tgl_mulai) || (u && u.tgl_mulai_huni) || (r.status === 'Dipesan' && bk && bk.tgl_rencana_huni) || '';
      const dStart = startYmd ? GS.calendarDayDiff(startYmd) : null;
      if (dStart !== null && dStart > 0) {
        return { cls: 'tag-soon', txt: 'Masuk H-' + dStart };
      }
      if (r.status === 'Terisi' && c && c.tgl_selesai) {
        const dEnd = GS.calendarDayDiff(c.tgl_selesai);
        if (dEnd !== null) {
          if (dEnd < 0) return { cls: 'tag-warn', txt: 'Lewat ' + Math.abs(dEnd) + ' hr' };
          if (dEnd === 0) return { cls: 'tag-warn', txt: 'Selesai H-0' };
          if (dEnd <= 7) return { cls: 'tag-warn', txt: 'Selesai H-' + dEnd };
          return { cls: 'tag-run', txt: 'Selesai H-' + dEnd };
        }
      }
      return null;
    };

    let viewHtml = '';
    if (admState.roomView === 'map') {
      viewHtml = [1, 2, 3].map(function (lt) {
        const flRooms = visRooms.filter(function (r) { return Number(r.lantai) === lt; });
        if (admState.roomFloor !== 'all' && !flRooms.length) return '';
        const rng = flRooms.length ? ('Kamar ' + GS.roomRangeLabel(flRooms, ' s/d ') + ' (' + flRooms.length + ' Unit)') : 'Belum ada kamar (0 Unit)';
        return '<div class="floor-section">' +
          '<div class="flex items-center justify-between flex-wrap gap-sm">' +
            '<h3 style="margin:0;font-size:16px">' + GS.tipeLantai(lt) + ' <span class="text-muted" style="font-weight:500">— ' + rng + '</span></h3>' +
            '<div class="flex items-center gap-xs">' +
              '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admBulkFloor(' + lt + ')">' + GS.icon('zap', 13) + ' Atur Massal ' + GS.tipeLantai(lt) + '</button>' +
              '<span class="badge badge-avail">' + flRooms.filter(function (r) { return r.status === 'Kosong'; }).length + ' Kosong</span>' +
            '</div>' +
          '</div>' +
          '<div class="floor-grid">' +
            flRooms.map(function (r) {
              const hasPromo = r.is_promo_aktif && r.harga_promo > 0 && r.harga_promo < r.harga_asli;
              const u = occByRoom[String(r.no_kamar)];
              const bk = bkByRoom[String(r.no_kamar)];
              const sub = (u && u.nama_lengkap) || (r.status === 'Dipesan' && bk && bk.nama_pemesan) || GS.rp(hasPromo ? r.harga_promo : r.harga_asli);
              const tTag = roomTimeBadge(r);
              const tileSt = (tTag && tTag.cls === 'tag-soon') ? 'Dipesan' : r.status;
              return '<button type="button" class="room-tile st-' + GS.esc(tileSt) + '" onclick="GS.admEditRoom(\'' + GS.esc(r.id_kamar) + '\')">' +
                (hasPromo ? '<span class="room-tile-promo" title="Promo Aktif"></span>' : '') +
                '<div class="room-tile-num">' + GS.esc(r.no_kamar) + '</div>' +
                '<div class="room-tile-st">' + GS.esc(r.status) + '</div>' +
                '<div class="room-tile-sub">' + GS.esc(sub) + '</div>' +
                (tTag ? ('<span class="room-tile-tag ' + tTag.cls + '" style="display:inline-block;margin-top:6px;padding:3px 7px;border-radius:6px;font-size:10.5px;font-weight:700;line-height:1.2;border:1px solid ' + (tTag.cls === 'tag-soon' ? '#F59E0B;background:#FEF3C7;color:#92400E' : (tTag.cls === 'tag-warn' ? '#EF4444;background:#FEE2E2;color:#991B1B' : '#16A34A;background:#DCFCE7;color:#166534')) + '">' + GS.esc(tTag.txt) + '</span>') : '') +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('');
    } else {
      viewHtml = '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kamar</th><th>Lantai &amp; Ukuran</th><th>Harga Asli</th><th>Harga Promo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        visRooms.map(function (r) {
          const tTag = roomTimeBadge(r);
          return '<tr>' +
            '<td><strong>Kamar ' + GS.esc(r.no_kamar) + '</strong></td>' +
            '<td>Lantai ' + GS.esc(GS.lantaiDariKamar(r.no_kamar, r.lantai)) + ' • ' + GS.tipeLantai(r.lantai) + ' • ' + GS.esc(r.ukuran) + '</td>' +
            '<td class="tabular-nums">' + GS.rp(r.harga_asli) + '</td>' +
            '<td class="tabular-nums">' + (r.is_promo_aktif ? ('<strong style="color:var(--primary)">' + GS.rp(r.harga_promo) + '</strong> <span class="badge badge-promo">Aktif</span>') : '<span class="text-muted">Nonaktif</span>') + '</td>' +
            '<td>' + GS.statusBadge(r.status) + (tTag ? ('<br><span class="room-tile-tag ' + tTag.cls + '" style="display:inline-block;margin-top:5px;padding:3px 7px;border-radius:6px;font-size:10.5px;font-weight:700;line-height:1.2;border:1px solid ' + (tTag.cls === 'tag-soon' ? '#F59E0B;background:#FEF3C7;color:#92400E' : (tTag.cls === 'tag-warn' ? '#EF4444;background:#FEE2E2;color:#991B1B' : '#16A34A;background:#DCFCE7;color:#166534')) + '">' + GS.esc(tTag.txt) + '</span>') : '') + '</td>' +
            '<td><div class="flex gap-xs"><button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditRoom(\'' + GS.esc(r.id_kamar) + '\')">Edit</button><button type="button" class="btn btn-outline-gold btn-sm" onclick="GS.admOpenInventory(\'' + GS.esc(r.no_kamar) + '\',\'\')">Inventaris</button></div></td>' +
          '</tr>';
        }).join('') + '</tbody></table></div>';
    }

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div class="flex flex-wrap gap-xs">' +
          '<span class="badge badge-avail">Kosong: ' + cnt('Kosong') + '</span>' +
          '<span class="badge badge-hold">Dipesan: ' + cnt('Dipesan') + '</span>' +
          '<span class="badge badge-occ">Terisi: ' + cnt('Terisi') + '</span>' +
          '<span class="badge badge-draft">Perbaikan: ' + cnt('Perbaikan') + '</span>' +
        '</div>' +
        '<div class="flex gap-xs flex-wrap">' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="GS.admBulkFloor(1)">' + GS.icon('zap', 14) + ' Atur Massal per Lantai</button>' +
          '<button type="button" class="btn btn-sm ' + (admState.roomView === 'map' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admSetRoomView(\'map\')">' + GS.icon('grid', 14) + ' Denah Visual</button>' +
          '<button type="button" class="btn btn-sm ' + (admState.roomView === 'table' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admSetRoomView(\'table\')">' + GS.icon('checklist', 14) + ' Daftar Tabel</button>' +
        '</div>' +
      '</div>' +
      '<div class="tabs mb-md">' +
        '<button type="button" class="tab-btn ' + (admState.roomFloor === 'all' ? 'active' : '') + '" onclick="GS.admSetRoomFloor(\'all\')">Semua Lantai <span class="tab-count">' + rooms.length + '</span></button>' +
        floorNums.map(function (fl) {
          const listFl = rooms.filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === fl; });
          const kFl = listFl.filter(function (r) { return r.status === 'Kosong'; }).length;
          return '<button type="button" class="tab-btn ' + (admState.roomFloor === fl ? 'active' : '') + '" onclick="GS.admSetRoomFloor(\'' + fl + '\')">Lantai ' + GS.esc(fl) + ' <span class="tab-count">' + listFl.length + ' (' + kFl + ' Kosong)</span></button>';
        }).join('') +
      '</div>' +
      viewHtml;
  }

  GS.admSetRoomView = function (v) { admState.roomView = v; GS.renderAdminPanel('kamar'); };
  GS.admSetRoomFloor = function (fl) { admState.roomFloor = fl || 'all'; GS.renderAdminPanel('kamar'); };

  // Picker Tombol Toggle Fasilitas Kamar & Fasilitas Publik (Klik Aktif / Nonaktif + Tambah Custom)
  function bindFacilityPicker_(containerId, initialRaw) {
    let parsed = GS.parseRoomFacilities(initialRaw);
    let selKamar = parsed.kamar.slice();
    let selPublik = parsed.publik.slice();
    const extraKamar = selKamar.filter(function (x) { return GS.DEFAULT_FAS_KAMAR.indexOf(x) === -1; });
    const extraPublik = selPublik.filter(function (x) { return GS.DEFAULT_FAS_PUBLIK.indexOf(x) === -1; });

    function allKamar_() { return GS.DEFAULT_FAS_KAMAR.concat(extraKamar); }
    function allPublik_() { return GS.DEFAULT_FAS_PUBLIK.concat(extraPublik); }

    function render_() {
      const wrap = document.getElementById(containerId);
      if (!wrap) return;
      const chipStyle = function (on, isPub) {
        if (on) {
          return isPub
            ? 'background:#DCFCE7;color:#166534;border:1.5px solid #16A34A;font-weight:700'
            : 'background:var(--primary);color:#fff;border:1.5px solid var(--primary);font-weight:700';
        }
        return 'background:#fff;color:var(--muted);border:1px dashed var(--outline-input);font-weight:500;opacity:0.78';
      };
      wrap.innerHTML =
        '<div class="field" style="margin-bottom:12px">' +
          '<label>Fasilitas Kamar <span class="text-muted" style="font-weight:400">(klik tombol untuk aktif/nonaktif)</span></label>' +
          '<div class="flex flex-wrap gap-xs" style="margin-bottom:8px">' +
            allKamar_().map(function (name) {
              const on = selKamar.indexOf(name) > -1;
              return '<button type="button" data-fk="' + GS.esc(name) + '" style="padding:6px 11px;border-radius:999px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;' + chipStyle(on, false) + '">' +
                (on ? '✓ ' : '+ ') + GS.esc(name) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="flex gap-xs">' +
            '<input type="text" id="' + containerId + '-addk" class="input" style="height:34px;font-size:12.5px" placeholder="Tambah fasilitas kamar lain (misal: Balkon)...">' +
            '<button type="button" class="btn btn-outline btn-sm" id="' + containerId + '-btnk">+ Tambah</button>' +
          '</div>' +
        '</div>' +
        '<div class="field" style="margin-bottom:12px">' +
          '<label>Fasilitas Bersama / Publik <span class="text-muted" style="font-weight:400">(klik tombol untuk aktif/nonaktif)</span></label>' +
          '<div class="flex flex-wrap gap-xs" style="margin-bottom:8px">' +
            allPublik_().map(function (name) {
              const on = selPublik.indexOf(name) > -1;
              return '<button type="button" data-fp="' + GS.esc(name) + '" style="padding:6px 11px;border-radius:999px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;' + chipStyle(on, true) + '">' +
                (on ? '✓ ' : '+ ') + GS.esc(name) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="flex gap-xs">' +
            '<input type="text" id="' + containerId + '-addp" class="input" style="height:34px;font-size:12.5px" placeholder="Tambah fasilitas publik lain (misal: Rooftop)...">' +
            '<button type="button" class="btn btn-outline btn-sm" id="' + containerId + '-btnp">+ Tambah</button>' +
          '</div>' +
        '</div>';

      wrap.querySelectorAll('[data-fk]').forEach(function (b) {
        b.onclick = function () {
          const v = b.getAttribute('data-fk');
          const i = selKamar.indexOf(v);
          if (i > -1) selKamar.splice(i, 1); else selKamar.push(v);
          render_();
        };
      });
      wrap.querySelectorAll('[data-fp]').forEach(function (b) {
        b.onclick = function () {
          const v = b.getAttribute('data-fp');
          const i = selPublik.indexOf(v);
          if (i > -1) selPublik.splice(i, 1); else selPublik.push(v);
          render_();
        };
      });
      const btnK = document.getElementById(containerId + '-btnk');
      if (btnK) btnK.onclick = function () {
        const inp = document.getElementById(containerId + '-addk');
        const v = String((inp && inp.value) || '').trim();
        if (!v) return;
        if (allKamar_().indexOf(v) === -1) extraKamar.push(v);
        if (selKamar.indexOf(v) === -1) selKamar.push(v);
        render_();
      };
      const btnP = document.getElementById(containerId + '-btnp');
      if (btnP) btnP.onclick = function () {
        const inp = document.getElementById(containerId + '-addp');
        const v = String((inp && inp.value) || '').trim();
        if (!v) return;
        if (allPublik_().indexOf(v) === -1) extraPublik.push(v);
        if (selPublik.indexOf(v) === -1) selPublik.push(v);
        render_();
      };
    }

    render_();
    return {
      setFromRaw: function (raw) {
        parsed = GS.parseRoomFacilities(raw);
        selKamar = parsed.kamar.slice();
        selPublik = parsed.publik.slice();
        selKamar.forEach(function (x) { if (allKamar_().indexOf(x) === -1) extraKamar.push(x); });
        selPublik.forEach(function (x) { if (allPublik_().indexOf(x) === -1) extraPublik.push(x); });
        render_();
      },
      getEncoded: function () { return GS.encodeRoomFacilities(selKamar, selPublik); }
    };
  }

  // Pengaturan Massal per Lantai (1-Klik Terapkan Harga, Ukuran, Fasilitas, Deskripsi & Foto ke Seluruh Lantai)
  GS.admBulkFloor = function (defaultLantai) {
    const adm = getAdm_();
    const rooms = adm.rooms || [];
    const visRooms = admState.roomFloor === 'all'
      ? rooms
      : rooms.filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === admState.roomFloor; });
    const floorNums = Array.from(new Set(rooms.map(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai); }))).sort();
    let selectedLt = String(defaultLantai || '1');
    const getSample_ = function (lt) {
      return rooms.find(function (r) { return lt === 'all' ? true : String(r.lantai) === String(lt); }) || rooms[0] || { ukuran: '3 x 4 m', harga_asli: 1900000, harga_promo: 1700000, is_promo_aktif: true, fasilitas: '', deskripsi: '', fotos: [] };
    };
    const sample = getSample_(selectedLt);
    const currentFotos = Array.isArray(sample.fotos) ? sample.fotos.slice() : [];
    const newPhotos = [];
    let pendingUploadJob = Promise.resolve();

    const sortedRooms = rooms.slice().sort(function (a, b) { return Number(a.no_kamar) - Number(b.no_kamar); });
    const selectedRoomsSet = {};
    sortedRooms.forEach(function (r) {
      if (selectedLt === 'all' || String(r.lantai) === String(selectedLt)) selectedRoomsSet[String(r.no_kamar)] = true;
    });

    GS.openDrawer(
      'Atur Massal Kamar per Tipe',
      '<form id="form-bulk-floor">' +
        '<div style="background:var(--secondary-tint);border:1px solid var(--secondary-border);border-radius:10px;padding:10px 12px;font-size:12.5px;margin-bottom:14px">' +
          'Pilih <strong>Tipe Kamar (A / B / C)</strong> lalu klik <strong>kotak-kotak nomor kamar</strong> yang ingin diterapkan pengaturannya (status Kosong/Terisi tidak ikut berubah).' +
        '</div>' +
        '<div class="field"><label>Target Tipe Kamar</label>' +
          '<select id="bf-lt" class="select">' +
            '<option value="1" ' + (selectedLt === '1' ? 'selected' : '') + '>Tipe A — Kamar 101 s/d 108 (8 Unit)</option>' +
            '<option value="2" ' + (selectedLt === '2' ? 'selected' : '') + '>Tipe B — Kamar 201 s/d 217 (17 Unit)</option>' +
            '<option value="3" ' + (selectedLt === '3' ? 'selected' : '') + '>Tipe C — Kamar 301 s/d 317 (17 Unit)</option>' +
            '<option value="all" ' + (selectedLt === 'all' ? 'selected' : '') + '>Semua Tipe — Seluruh 42 Unit</option>' +
          '</select>' +
        '</div>' +
        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:12px">' +
          '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
            '<strong style="font-size:13px">Pilih Kotak Kamar (<span id="bf-room-cnt">0</span> dipilih)</strong>' +
            '<div class="flex gap-xs">' +
              '<button type="button" class="btn btn-outline btn-sm" id="bf-sel-all" style="height:26px;padding:0 10px;font-size:11.5px">Pilih Semua</button>' +
              '<button type="button" class="btn btn-outline btn-sm" id="bf-sel-none" style="height:26px;padding:0 10px;font-size:11.5px">Kosongkan</button>' +
            '</div>' +
          '</div>' +
          '<div id="bf-room-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px"></div>' +
        '</div>' +

        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:12px">' +
          '<label class="flex items-center gap-sm mb-sm" style="cursor:pointer"><input id="bf-chk-price" type="checkbox" checked style="width:17px;height:17px;accent-color:var(--primary)"> <strong>1. Terapkan Harga Asli, Harga Promo &amp; Status Promo</strong></label>' +
          '<div class="form-grid-2">' +
            '<div class="field"><label>Harga Asli (/bln)</label><input id="bf-asli" type="number" class="input" value="' + (sample.harga_asli || 1900000) + '"></div>' +
            '<div class="field"><label>Harga Promo (/bln)</label><input id="bf-promo" type="number" class="input" value="' + (sample.harga_promo || 1700000) + '"></div>' +
          '</div>' +
          '<label class="flex items-center gap-sm" style="cursor:pointer;font-size:13px"><input id="bf-ispromo" type="checkbox" ' + (sample.is_promo_aktif ? 'checked' : '') + ' style="width:16px;height:16px;accent-color:var(--primary)"> Aktifkan Tampilan Harga Promo (Coret Harga Asli)</label>' +
        '</div>' +

        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:12px">' +
          '<label class="flex items-center gap-sm mb-sm" style="cursor:pointer"><input id="bf-chk-size" type="checkbox" checked style="width:17px;height:17px;accent-color:var(--primary)"> <strong>2. Terapkan Ukuran Kamar</strong></label>' +
          '<div class="field" style="margin-bottom:0"><input id="bf-uk" class="input" value="' + GS.esc(sample.ukuran || '3 x 4 m') + '" placeholder="Misal: 3 x 4 m"></div>' +
        '</div>' +

        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:12px">' +
          '<label class="flex items-center gap-sm mb-sm" style="cursor:pointer"><input id="bf-chk-desc" type="checkbox" checked style="width:17px;height:17px;accent-color:var(--primary)"> <strong>3. Terapkan Fasilitas Kamar, Fasilitas Publik &amp; Deskripsi</strong></label>' +
          '<div id="bf-fas-picker"></div>' +
          '<div class="field" style="margin-bottom:0"><label>Deskripsi Kamar</label><textarea id="bf-desk" class="textarea">' + GS.esc(sample.deskripsi || '') + '</textarea></div>' +
        '</div>' +

        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:8px">' +
          '<label class="flex items-center gap-sm mb-sm" style="cursor:pointer"><input id="bf-chk-photos" type="checkbox" checked style="width:17px;height:17px;accent-color:var(--primary)"> <strong>4. Terapkan Galeri Foto Kamar <span id="bf-p-cnt" class="text-muted" style="font-weight:500"></span></strong></label>' +
          '<div id="bf-foto-grid"></div>' +
          '<div class="media-picker">' +
            '<input id="bf-photos" type="file" accept="image/*" multiple class="media-picker-file">' +
            '<button type="button" class="btn btn-outline btn-sm" id="bf-btn-file">' + GS.icon('file', 14) + ' Tambah Foto (Multi)</button>' +
            '<button type="button" class="btn btn-outline-primary btn-sm" id="bf-btn-cam">' + GS.icon('camera', 14) + ' Ambil Kamera</button>' +
          '</div>' +
          '<span id="bf-p-st" class="field-hint">Foto diunggah 1x ke Drive lalu otomatis diterapkan ke seluruh kamar di lantai ini (hemat penyimpanan).</span>' +
        '</div>' +
      '</form>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeDrawer()">Batal</button><button type="button" class="btn btn-primary" id="btn-save-bf">' + GS.icon('zap', 15) + ' Terapkan ke Kamar Terpilih</button>'
    );

    function renderBfPhotos_() {
      const grid = document.getElementById('bf-foto-grid');
      const cntEl = document.getElementById('bf-p-cnt');
      const total = currentFotos.length + newPhotos.length;
      if (cntEl) cntEl.textContent = '(' + total + ' foto)';
      if (!grid) return;
      if (!total) {
        grid.innerHTML = '<div style="padding:8px 10px;border-radius:8px;background:#fff;border:1px dashed var(--outline);font-size:12px;margin-bottom:8px" class="text-muted">Belum ada foto terpilih. Tambahkan foto di bawah atau hilangkan centang poin 4 jika tidak ingin mengubah foto.</div>';
        return;
      }
      grid.innerHTML = '<div class="photo-mgr-grid">' +
        currentFotos.map(function (url, idx) {
          return '<div class="photo-mgr-item">' +
            '<img src="' + GS.esc(url) + '" alt="Foto ' + (idx + 1) + '">' +
            '<button type="button" class="photo-mgr-del" title="Hapus foto ini" data-bf-old="' + idx + '">×</button>' +
            '<div class="photo-mgr-tag">' + (idx === 0 ? '<span class="photo-mgr-pill is-cover">★ Utama</span>' : '<button type="button" class="photo-mgr-pill" data-bf-cov="' + idx + '">Jadikan Utama</button>') + '</div>' +
          '</div>';
        }).join('') +
        newPhotos.map(function (b64, idx) {
          return '<div class="photo-mgr-item">' +
            '<img src="' + b64 + '" alt="Foto Baru ' + (idx + 1) + '">' +
            '<button type="button" class="photo-mgr-del" title="Batalkan foto ini" data-bf-new="' + idx + '">×</button>' +
            '<div class="photo-mgr-tag"><span class="photo-mgr-pill is-new">Baru</span></div>' +
          '</div>';
        }).join('') +
      '</div>';
      grid.querySelectorAll('[data-bf-old]').forEach(function (btn) {
        btn.onclick = function () { currentFotos.splice(Number(btn.getAttribute('data-bf-old')), 1); renderBfPhotos_(); };
      });
      grid.querySelectorAll('[data-bf-cov]').forEach(function (btn) {
        btn.onclick = function () { const p = currentFotos.splice(Number(btn.getAttribute('data-bf-cov')), 1)[0]; if (p) currentFotos.unshift(p); renderBfPhotos_(); };
      });
      grid.querySelectorAll('[data-bf-new]').forEach(function (btn) {
        btn.onclick = function () { newPhotos.splice(Number(btn.getAttribute('data-bf-new')), 1); renderBfPhotos_(); };
      });
    }
    renderBfPhotos_();
    const bfFasPicker = bindFacilityPicker_('bf-fas-picker', sample.fasilitas || '');

    function renderBfRoomBoxes_() {
      const grid = document.getElementById('bf-room-grid');
      const cntEl = document.getElementById('bf-room-cnt');
      const activeCount = Object.keys(selectedRoomsSet).filter(function (k) { return !!selectedRoomsSet[k]; }).length;
      if (cntEl) cntEl.textContent = String(activeCount);
      if (!grid) return;
      grid.innerHTML = sortedRooms.map(function (r) {
        const no = String(r.no_kamar);
        const on = !!selectedRoomsSet[no];
        return '<button type="button" data-bf-rm="' + GS.esc(no) + '" style="height:36px;border-radius:8px;font-size:12.5px;font-weight:700;cursor:pointer;transition:all .15s;border:1.5px solid ' + (on ? '#0D3B2E' : '#CBD5E1') + ';background:' + (on ? '#0D3B2E' : '#fff') + ';color:' + (on ? '#fff' : '#334155') + '">' + GS.esc(no) + '</button>';
      }).join('');
      grid.querySelectorAll('[data-bf-rm]').forEach(function (btn) {
        btn.onclick = function () {
          const no = btn.getAttribute('data-bf-rm');
          selectedRoomsSet[no] = !selectedRoomsSet[no];
          renderBfRoomBoxes_();
        };
      });
    }
    renderBfRoomBoxes_();
    document.getElementById('bf-sel-all').onclick = function () {
      sortedRooms.forEach(function (r) { selectedRoomsSet[String(r.no_kamar)] = true; });
      renderBfRoomBoxes_();
    };
    document.getElementById('bf-sel-none').onclick = function () {
      Object.keys(selectedRoomsSet).forEach(function (k) { selectedRoomsSet[k] = false; });
      renderBfRoomBoxes_();
    };

    // Saat pindah pilihan tipe, auto-pilih kotak kamar tipe tersebut & muat nilai awal
    document.getElementById('bf-lt').onchange = function () {
      selectedLt = this.value;
      sortedRooms.forEach(function (r) {
        selectedRoomsSet[String(r.no_kamar)] = (selectedLt === 'all' || String(r.lantai) === String(selectedLt));
      });
      renderBfRoomBoxes_();
      const sm = getSample_(selectedLt);
      document.getElementById('bf-asli').value = sm.harga_asli || 1900000;
      document.getElementById('bf-promo').value = sm.harga_promo || 1700000;
      document.getElementById('bf-ispromo').checked = !!sm.is_promo_aktif;
      document.getElementById('bf-uk').value = sm.ukuran || '3 x 4 m';
      bfFasPicker.setFromRaw(sm.fasilitas || '');
      document.getElementById('bf-desk').value = sm.deskripsi || '';
      currentFotos.length = 0;
      if (Array.isArray(sm.fotos)) sm.fotos.forEach(function (u) { currentFotos.push(u); });
      renderBfPhotos_();
    };

    document.getElementById('bf-btn-file').onclick = function () { document.getElementById('bf-photos').click(); };
    document.getElementById('bf-btn-cam').onclick = function () {
      GS.openCameraModal(function (dataUrl) {
        newPhotos.push(dataUrl);
        document.getElementById('bf-chk-photos').checked = true;
        renderBfPhotos_();
      }, { title: 'Foto Kamar Lantai ' + selectedLt, facingMode: 'environment', maxW: 1100, quality: 0.78 });
    };
    document.getElementById('bf-photos').onchange = function (e) {
      const files = Array.from(e.target.files || []).slice(0, 6);
      if (!files.length) return;
      document.getElementById('bf-chk-photos').checked = true;
      document.getElementById('bf-p-st').textContent = 'Mengompresi ' + files.length + ' foto...';
      pendingUploadJob = (async function () {
        for (const f of files) { newPhotos.push(await GS.compressImage(f, 1100, 0.78)); }
        renderBfPhotos_();
        document.getElementById('bf-p-st').innerHTML = '<strong style="color:#166534">✓ ' + newPhotos.length + ' foto baru siap diterapkan ke seluruh lantai.</strong>';
      })();
    };

    document.getElementById('btn-save-bf').onclick = async function () {
      await pendingUploadJob;
      const lt = document.getElementById('bf-lt').value;
      const selectedRooms = Object.keys(selectedRoomsSet).filter(function (k) { return !!selectedRoomsSet[k]; });
      if (!selectedRooms.length) {
        return GS.toast('Pilih minimal satu kotak kamar terlebih dahulu.', 'warning');
      }
      const payload = {
        lantai: lt,
        room_numbers: selectedRooms,
        apply_price: document.getElementById('bf-chk-price').checked,
        apply_size: document.getElementById('bf-chk-size').checked,
        apply_desc: document.getElementById('bf-chk-desc').checked,
        apply_photos: document.getElementById('bf-chk-photos').checked,
        harga_asli: Number(document.getElementById('bf-asli').value),
        harga_promo: Number(document.getElementById('bf-promo').value),
        is_promo_aktif: document.getElementById('bf-ispromo').checked,
        ukuran: document.getElementById('bf-uk').value.trim(),
        fasilitas: bfFasPicker.getEncoded(),
        deskripsi: document.getElementById('bf-desk').value,
        fotos: currentFotos.slice(),
        new_photos_base64: newPhotos.slice()
      };
      if (!payload.apply_price && !payload.apply_size && !payload.apply_desc && !payload.apply_photos) {
        return GS.toast('Centang minimal satu bagian yang ingin diterapkan.', 'warning');
      }
      if (payload.apply_price && payload.is_promo_aktif && payload.harga_promo > payload.harga_asli) {
        return GS.toast('Harga promo tidak boleh lebih tinggi dari harga asli.', 'error');
      }

      // Optimistic UI 0ms! Langsung perbarui seluruh kotak kamar terpilih seketika
      const mergedFotos = currentFotos.concat(newPhotos);
      let cntUpd = 0;
      rooms.forEach(function (rm) {
        if (selectedRooms.indexOf(String(rm.no_kamar)) === -1) return;
        cntUpd++;
        if (lt !== 'all') { rm.lantai = Number(lt); }
        if (payload.apply_price) { rm.harga_asli = payload.harga_asli; rm.harga_promo = payload.harga_promo; rm.is_promo_aktif = payload.is_promo_aktif; }
        if (payload.apply_size) { rm.ukuran = payload.ukuran; }
        if (payload.apply_desc) { rm.fasilitas = payload.fasilitas; rm.deskripsi = payload.deskripsi; }
        if (payload.apply_photos) { rm.fotos = mergedFotos.slice(); }
      });
      GS.recomputeAdminKpi();
      GS.closeDrawer();
      GS.renderAdminPanel('kamar');
      GS.toast('Menerapkan pengaturan ke ' + cntUpd + ' kamar sekaligus...', 'info');

      const res = await GS.api('adminBulkUpdateFloor', payload);
      if (res.success) {
        if (res.data && Array.isArray(res.data.fotos)) {
          rooms.forEach(function (rm) {
            if (selectedRooms.indexOf(String(rm.no_kamar)) !== -1) rm.fotos = res.data.fotos.slice();
          });
        }
        GS.toast(res.message, 'success');
        const targetUid = id || (res.data && res.data.id_user) || '';
        if (payload.no_kamar_aktif && targetUid) {
          const rm = (adm.rooms || []).find(function (x) { return String(x.no_kamar) === String(payload.no_kamar_aktif); });
          const cRes = await GS.api('adminContractAction', {
            mode: 'ASSIGN_MANUAL',
            id_user: targetUid,
            no_kamar: payload.no_kamar_aktif,
            tgl_mulai: payload.tgl_mulai_huni || '',
            durasi_bulan: 1,
            harga_flat_bulanan: rm ? (rm.harga_promo || rm.harga_asli || 0) : 0
          });
          if (!cRes || !cRes.success) GS.toast((cRes && cRes.message) || 'Gagal menyinkronkan kontrak aktif.', 'error');
          GS.refreshAdmin(true);
        } else {
          GS.refreshAdmin(false);
        }
        GS.refreshPublic(false);
      } else {
        GS.toast(res.message || 'Gagal menerapkan pengaturan lantai.', 'error');
        GS.refreshAdmin(true);
      }
    };
  };

  GS.admQuickRoomStatus = async function (idKamar, nextStatus) {
    const adm = getAdm_();
    const r = (adm.rooms || []).find(function (x) { return String(x.id_kamar) === String(idKamar); });
    if (!r) return;
    r.status = nextStatus;
    if (nextStatus !== 'Dipesan') r.hold_expired_at = '';
    const clearedUsers = [];
    if (nextStatus === 'Kosong') {
      (adm.users || []).forEach(function (u) {
        if (String(u.no_kamar_aktif || '') === String(r.no_kamar)) {
          u.no_kamar_aktif = '';
          clearedUsers.push(u.id_user);
        }
      });
    }
    if (nextStatus === 'Kosong') {
      const removedIds = {};
      adm.contracts = (adm.contracts || []).filter(function (c) {
        if (String(c.no_kamar) === String(r.no_kamar) && String(c.status_kontrak) !== 'Selesai') {
          removedIds[String(c.id_kontrak)] = true;
          return false;
        }
        return true;
      });
      adm.bills = (adm.bills || []).filter(function (b) { return !removedIds[String(b.id_kontrak)]; });
    }
    GS.recomputeAdminKpi();
    GS.closeDrawer();
    GS.renderAdminPanel(admState.curMenu || 'kamar');
    GS.toast('Kamar ' + r.no_kamar + ' diubah menjadi ' + nextStatus + '...', 'info');
    if (nextStatus === 'Kosong') {
      await GS.api('adminContractAction', { mode: 'FORCE_EMPTY_ROOM', no_kamar: r.no_kamar });
    }
    const res = await GS.api('adminSaveRoom', {
      id_kamar: r.id_kamar,
      status: nextStatus,
      ukuran: r.ukuran,
      harga_asli: r.harga_asli,
      harga_promo: r.harga_promo,
      is_promo_aktif: !!r.is_promo_aktif,
      fasilitas: r.fasilitas,
      deskripsi: r.deskripsi,
      fotos: Array.isArray(r.fotos) ? r.fotos : []
    });
    if (res && res.success) {
      GS.toast('Status Kamar ' + r.no_kamar + ' tersimpan (' + nextStatus + ')!', 'success');
      GS.refreshAdmin(false);
      GS.refreshPublic(false);
    } else {
      GS.toast((res && res.message) || 'Gagal menyimpan status kamar.', 'error');
      GS.refreshAdmin(true);
    }
  };

  GS.syncErDates = function () {
    const mEl = document.getElementById('er-mulai');
    const dEl = document.getElementById('er-durasi');
    const sEl = document.getElementById('er-selesai');
    if (!mEl || !mEl.value || !sEl) return;
    sEl.value = GS.addMonthsYMD(mEl.value, Number(dEl && dEl.value) || 1);
  };

  GS.admEditRoom = function (idKamar) {
    const r = (getAdm_().rooms || []).find(function (x) { return x.id_kamar === idKamar; });
    if (!r) return;
    const currentFotos = Array.isArray(r.fotos) ? r.fotos.slice() : [];
    const newPhotos = [];
    let pendingUploadJob = Promise.resolve();

    const curOcc = (getAdm_().users || []).find(function (u) { return String(u.no_kamar_aktif || '') === String(r.no_kamar); });
    const curContract = (getAdm_().contracts || []).find(function (c) { return String(c.no_kamar) === String(r.no_kamar) && c.status_kontrak !== 'Selesai'; });
    const initMulai = (curContract && curContract.tgl_mulai) ? String(curContract.tgl_mulai).slice(0, 10) : ((curOcc && curOcc.tgl_mulai_huni) ? String(curOcc.tgl_mulai_huni).slice(0, 10) : new Date().toISOString().slice(0, 10));
    const initSelesai = (curContract && curContract.tgl_selesai) ? String(curContract.tgl_selesai).slice(0, 10) : GS.addMonthsYMD(initMulai, 1);

    GS.openDrawer(
      'Kelola Kamar ' + r.no_kamar + ' (' + GS.tipeLantai(r.lantai) + ')',
      '<form id="form-edit-room">' +
        '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:10px 12px;margin-bottom:12px">' +
          '<div style="font-size:11.5px;font-weight:700;color:var(--primary);margin-bottom:6px">Tindakan Cepat Manual (Kamar ' + GS.esc(r.no_kamar) + ')</div>' +
          '<div class="flex gap-xs flex-wrap">' +
            '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admQuickRoomStatus(\'' + GS.esc(r.id_kamar) + '\',\'Kosong\')">🔓 Kosongkan</button>' +
            '<button type="button" class="btn btn-gold btn-sm" onclick="GS.admQuickRoomStatus(\'' + GS.esc(r.id_kamar) + '\',\'Dipesan\')">📌 Dipesan</button>' +
            '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admQuickRoomStatus(\'' + GS.esc(r.id_kamar) + '\',\'Terisi\')">🔑 Terisi</button>' +
            (r.status === 'Dipesan' ? '<a href="#/admin/booking" onclick="GS.closeDrawer()" class="btn btn-gold btn-sm">📋 Verifikasi Booking →</a>' : '') +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Penghuni Kamar (User Terdaftar)</label>' +
            '<input type="hidden" id="er-st" value="' + GS.esc(r.status || 'Kosong') + '">' +
            '<select id="er-user" class="select" onchange="(function(sel){var uid=sel.value;var st=document.getElementById(\'er-st\');if(st)st.value=uid?\'Terisi\':\'Kosong\';if(uid){GS.api(\'adminSaveUser\',{id_user:uid,no_kamar_aktif:\'' + GS.esc(r.no_kamar) + '\',role:\'Penghuni\'}).then(function(rs){if(rs&&rs.success)GS.toast(\'Penghuni ditugaskan ke Kamar ' + GS.esc(r.no_kamar) + '\',\'success\');});}})(this)">' +
              '<option value="">-- Belum Ada / Kosongkan --</option>' +
              (getAdm_().users || []).filter(function (u) { return u.role !== 'Admin'; }).map(function (u) {
                const isHere = String(u.no_kamar_aktif || '') === String(r.no_kamar);
                return '<option value="' + GS.esc(u.id_user) + '"' + (isHere ? ' selected' : '') + '>' + GS.esc(u.nama_lengkap || u.username || u.email) + (u.no_kamar_aktif ? (' (Kamar ' + GS.esc(u.no_kamar_aktif) + ')') : '') + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field"><label>Tipe Kamar (Pengelompokan Fasilitas)</label><select id="er-tipe" class="select">' +
            [1, 2, 3].map(function (t) { return '<option value="' + t + '" ' + (Number(r.lantai) === t ? 'selected' : '') + '>' + GS.tipeLantai(t) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label>Ukuran Kamar</label><input id="er-uk" class="input" value="' + GS.esc(r.ukuran) + '"></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Tanggal Mulai Masuk</label><input id="er-mulai" type="date" class="input" value="' + GS.esc(initMulai) + '" oninput="GS.syncErDates()" onchange="GS.syncErDates()"></div>' +
          '<div class="field" style="grid-column:1/-1"><label>Nominal DP (Rp) — Opsional</label><input id="er-dp" type="number" class="input" placeholder="Misal: 500000 (kosongkan jika tidak ada DP)"><small class="text-muted">Jika diisi &gt; 0, otomatis terbit kwitansi DP (Lunas) &amp; tagihan pelunasan sisa.</small></div>' +
          '<div class="field"><label>Durasi &amp; Berakhir (Otomatis)</label>' +
            '<div class="flex gap-xs">' +
              '<select id="er-durasi" class="select" style="width:110px" onchange="GS.syncErDates()"><option value="1">1 Bln</option><option value="3">3 Bln</option><option value="6">6 Bln</option><option value="12">12 Bln</option></select>' +
              '<input id="er-selesai" type="date" class="input" value="' + GS.esc(initSelesai) + '">' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Harga Asli (/bln)</label><input id="er-asli" type="number" class="input" value="' + r.harga_asli + '"></div>' +
          '<div class="field"><label>Harga Promo (/bln)</label><input id="er-promo" type="number" class="input" value="' + r.harga_promo + '"></div>' +
        '</div>' +
        '<label class="flex items-center gap-sm mb-md" style="cursor:pointer"><input id="er-ispromo" type="checkbox" ' + (r.is_promo_aktif ? 'checked' : '') + ' style="width:17px;height:17px;accent-color:var(--primary)"> <strong>Aktifkan Tampilan Harga Promo (Coret Harga Asli)</strong></label>' +
        '<div id="er-fas-picker"></div>' +
        '<div class="field"><label>Deskripsi Kamar</label><textarea id="er-desk" class="textarea">' + GS.esc(r.deskripsi) + '</textarea></div>' +
        '<div class="field">' +
          '<label>Galeri Foto Kamar <span id="er-p-cnt" class="text-muted" style="font-weight:500"></span></label>' +
          '<div id="er-foto-grid"></div>' +
          '<div class="media-picker">' +
            '<input id="er-photos" type="file" accept="image/*" multiple class="media-picker-file">' +
            '<button type="button" class="btn btn-outline btn-sm" id="er-btn-file">' + GS.icon('file', 14) + ' Tambah Foto (Multi)</button>' +
            '<button type="button" class="btn btn-outline-primary btn-sm" id="er-btn-cam">' + GS.icon('camera', 14) + ' Ambil Kamera</button>' +
          '</div>' +
          '<span id="er-p-st" class="field-hint">Klik tombol merah (×) pada foto untuk menghapus, lalu klik Simpan Perubahan.</span>' +
        '</div>' +
        '<button type="button" class="btn btn-outline-gold w-full mb-md" onclick="GS.closeDrawer();GS.admOpenInventory(\'' + GS.esc(r.no_kamar) + '\',\'\')">' + GS.icon('checklist', 15) + ' Buka Checklist Inventaris (Check-in / Check-out)</button>' +
      '</form>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeDrawer()">Batal</button><button type="button" class="btn btn-primary" id="btn-save-room">Simpan Perubahan</button>'
    );

    function renderRoomPhotos_() {
      const grid = document.getElementById('er-foto-grid');
      const cntEl = document.getElementById('er-p-cnt');
      const total = currentFotos.length + newPhotos.length;
      if (cntEl) cntEl.textContent = '(' + total + ' foto)';
      if (!grid) return;
      if (!total) {
        grid.innerHTML = '<div style="padding:10px 12px;border-radius:10px;background:var(--surface);border:1px dashed var(--outline);font-size:12px;margin-bottom:8px" class="text-muted">Belum ada foto khusus — tampilan menggunakan foto bawaan.</div>';
        return;
      }
      grid.innerHTML = '<div class="photo-mgr-grid">' +
        currentFotos.map(function (url, idx) {
          return '<div class="photo-mgr-item">' +
            '<img src="' + GS.esc(url) + '" alt="Foto ' + (idx + 1) + '">' +
            '<button type="button" class="photo-mgr-del" title="Hapus foto ini" data-rm-old="' + idx + '">×</button>' +
            '<div class="photo-mgr-tag">' +
              (idx === 0
                ? '<span class="photo-mgr-pill is-cover">★ Utama</span>'
                : '<button type="button" class="photo-mgr-pill" title="Jadikan foto utama" data-cov-old="' + idx + '">Jadikan Utama</button>') +
            '</div>' +
          '</div>';
        }).join('') +
        newPhotos.map(function (b64, idx) {
          return '<div class="photo-mgr-item">' +
            '<img src="' + b64 + '" alt="Foto Baru ' + (idx + 1) + '">' +
            '<button type="button" class="photo-mgr-del" title="Batalkan foto baru ini" data-rm-new="' + idx + '">×</button>' +
            '<div class="photo-mgr-tag"><span class="photo-mgr-pill is-new">Baru</span></div>' +
          '</div>';
        }).join('') +
      '</div>';

      grid.querySelectorAll('[data-rm-old]').forEach(function (btn) {
        btn.onclick = function () {
          const i = Number(btn.getAttribute('data-rm-old'));
          currentFotos.splice(i, 1);
          renderRoomPhotos_();
        };
      });
      grid.querySelectorAll('[data-cov-old]').forEach(function (btn) {
        btn.onclick = function () {
          const i = Number(btn.getAttribute('data-cov-old'));
          const picked = currentFotos.splice(i, 1)[0];
          if (picked) currentFotos.unshift(picked);
          renderRoomPhotos_();
        };
      });
      grid.querySelectorAll('[data-rm-new]').forEach(function (btn) {
        btn.onclick = function () {
          const i = Number(btn.getAttribute('data-rm-new'));
          newPhotos.splice(i, 1);
          renderRoomPhotos_();
        };
      });
    }
    renderRoomPhotos_();
    const erFasPicker = bindFacilityPicker_('er-fas-picker', r.fasilitas || '');

    document.getElementById('er-btn-file').onclick = function () { document.getElementById('er-photos').click(); };
    document.getElementById('er-btn-cam').onclick = function () {
      GS.openCameraModal(function (dataUrl) {
        newPhotos.push(dataUrl);
        renderRoomPhotos_();
        document.getElementById('er-p-st').innerHTML = '<strong style="color:#166534">✓ Foto dari kamera ditambahkan (' + newPhotos.length + ' foto baru siap disimpan).</strong>';
      }, { title: 'Foto Kamar ' + r.no_kamar, facingMode: 'environment', maxW: 1100, quality: 0.78 });
    };

    document.getElementById('er-photos').onchange = function (e) {
      const files = Array.from(e.target.files || []).slice(0, 6);
      if (!files.length) return;
      document.getElementById('er-p-st').textContent = 'Mengompresi ' + files.length + ' foto...';
      pendingUploadJob = (async function () {
        for (const f of files) { newPhotos.push(await GS.compressImage(f, 1100, 0.78)); }
        renderRoomPhotos_();
        document.getElementById('er-p-st').innerHTML = '<strong style="color:#166534">✓ ' + newPhotos.length + ' foto baru siap diunggah.</strong>';
      })();
    };

    document.getElementById('btn-save-room').onclick = async function () {
      await pendingUploadJob;
      const payload = {
        id_kamar: r.id_kamar,
        status: document.getElementById('er-st').value,
        lantai: Number(document.getElementById('er-tipe') ? document.getElementById('er-tipe').value : r.lantai) || 1,
        ukuran: document.getElementById('er-uk').value,
        harga_asli: Number(document.getElementById('er-asli').value),
        harga_promo: Number(document.getElementById('er-promo').value),
        is_promo_aktif: document.getElementById('er-ispromo').checked,
        fasilitas: erFasPicker.getEncoded(),
        deskripsi: document.getElementById('er-desk').value,
        fotos: currentFotos.slice(),
        new_photos_base64: newPhotos.slice()
      };
      const uid = document.getElementById('er-user') ? document.getElementById('er-user').value : '';
      const tglMulai = document.getElementById('er-mulai') ? document.getElementById('er-mulai').value : '';
      const durasiBulan = document.getElementById('er-durasi') ? (Number(document.getElementById('er-durasi').value) || 1) : 1;
      let tglSelesai = document.getElementById('er-selesai') ? document.getElementById('er-selesai').value : '';
      if (tglMulai && (!tglSelesai || tglSelesai <= tglMulai)) {
        tglSelesai = GS.addMonthsYMD(tglMulai, durasiBulan);
      }
      const nominalDp = document.getElementById('er-dp') ? (Number(document.getElementById('er-dp').value) || 0) : 0;
      if (uid) payload.status = 'Terisi';
      // Optimistic UI 0ms! Langsung perbarui galeri foto & status kamar seketika
      Object.assign(r, payload, { fotos: currentFotos.concat(newPhotos) });
      GS.recomputeAdminKpi();
      GS.closeDrawer();
      GS.renderAdminPanel('kamar');
      GS.toast('Menyimpan perubahan Kamar ' + r.no_kamar + '...', 'info');

      const res = await GS.api('adminSaveRoom', payload);
      if (res.success) {
        if (res.data && Array.isArray(res.data.fotos)) r.fotos = res.data.fotos;
        if (uid) {
          const cRes = await GS.api('adminContractAction', {
            mode: 'ASSIGN_MANUAL',
            id_user: uid,
            no_kamar: r.no_kamar,
            tgl_mulai: tglMulai,
            tgl_selesai: tglSelesai,
            durasi_bulan: durasiBulan,
            harga_flat_bulanan: payload.harga_promo || payload.harga_asli,
            nominal_dp: nominalDp
          });
          if (!cRes || !cRes.success) {
            GS.toast((cRes && cRes.message) || 'Gagal mengaktifkan kontrak di server.', 'error');
          } else {
            GS.refreshAdmin(true);
          }
        }
        GS.toast(res.message, 'success');
        if (!uid) GS.refreshAdmin(false);
        GS.refreshPublic(false);
      } else {
        GS.toast(res.message, 'error');
        GS.refreshAdmin(true);
      }
    };
  };

  // Checklist Inventaris Kamar (Check-in / Check-out)
  GS.admOpenInventory = function (noKamar, idKontrak) {
    const defaultItems = ['AC & Remote', 'Smart TV & Remote', 'Water Heater', 'Spring Bed & Bantal', 'Lemari Pakaian', 'Meja & Kursi Belajar', 'Kunci Kamar & Gerbang'];
    const history = (getAdm_().inventories || []).filter(function (i) { return String(i.no_kamar) === String(noKamar); });

    GS.openModal(
      'Checklist Inventaris — Kamar ' + noKamar,
      '<div class="form-grid-2">' +
        '<div class="field"><label>Jenis Pemeriksaan</label><select id="inv-jenis" class="select"><option value="Check-in">Check-in (Serah Terima Masuk)</option><option value="Check-out">Check-out (Pemeriksaan Keluar)</option></select></div>' +
        '<div class="field"><label>Tanggal Cek</label><input id="inv-tgl" type="date" class="input" value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
      '</div>' +
      '<div class="table-wrap mb-md"><table class="data-table"><thead><tr><th>Item Fasilitas</th><th>Kondisi</th><th>Catatan</th></tr></thead><tbody>' +
        defaultItems.map(function (it, i) {
          return '<tr><td><strong>' + it + '</strong></td>' +
            '<td><select class="select inv-cond" data-item="' + it + '" style="height:34px"><option>Baik</option><option>Perlu Servis</option><option>Rusak</option></select></td>' +
            '<td><input class="input inv-note" id="inv-n-' + i + '" style="height:34px" placeholder="Opsional"></td></tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<div class="field"><label>Catatan Umum Kondisi Kamar</label><textarea id="inv-cat" class="textarea" placeholder="Misal: seluruh fasilitas lengkap & bersih..."></textarea></div>' +
      '<div class="field"><label>Foto Dokumentasi Kondisi (Opsional)</label>' +
        GS.mediaInputHtml({ id: 'inv-foto', accept: 'image/*', hint: 'Ambil foto kondisi kamar langsung dengan kamera atau pilih file.' }) +
      '</div>' +
      (history.length ? '<div style="border-top:1px solid var(--outline);padding-top:12px;margin-top:12px"><strong style="font-size:12.5px">Riwayat Checklist Kamar ' + noKamar + ':</strong>' +
        history.map(function (h) { return '<div style="font-size:12px;padding:6px 0;border-bottom:1px solid var(--outline)"><strong>' + GS.esc(h.jenis_cek) + '</strong> (' + GS.fmtDate(h.tgl_cek) + ') — ' + GS.esc(h.catatan_kondisi || 'Tersimpan') + '</div>'; }).join('') +
      '</div>' : ''),
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button><button type="button" class="btn btn-primary" id="btn-save-inv">Simpan Checklist</button>',
      true
    );
    const invMedia = GS.bindMediaInput('inv-foto', null, { cameraTitle: 'Foto Kondisi Kamar ' + noKamar, facingMode: 'environment', maxW: 1000, quality: 0.75 });
    document.getElementById('btn-save-inv').onclick = async function () {
      await invMedia.waitReady();
      const adm = getAdm_();
      const items = Array.from(document.querySelectorAll('.inv-cond')).map(function (sel, idx) {
        return { item: sel.getAttribute('data-item'), kondisi: sel.value, catatan: (document.getElementById('inv-n-' + idx) || {}).value || '' };
      });
      const payload = {
        no_kamar: noKamar, id_kontrak: idKontrak || '',
        jenis_cek: document.getElementById('inv-jenis').value,
        tgl_cek: document.getElementById('inv-tgl').value,
        items: items, catatan_kondisi: document.getElementById('inv-cat').value, foto_base64: invMedia.getValue()
      };
      // Optimistic UI 0ms!
      adm.inventories = [Object.assign({ id_cek: 'INV-BARU', item_checklist_json: JSON.stringify(items) }, payload)].concat(adm.inventories || []);
      GS.closeModal();
      GS.toast('Menyimpan checklist inventaris Kamar ' + noKamar + '...', 'info');
      const res = await GS.api('adminSaveInventory', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };

  // ==========================================================================
  // MENU 4: MANAJEMEN PAKET SEWA
  // ==========================================================================
  function renderAdmPaket_(el, adm) {
    const list = adm.packages || [];
    el.innerHTML =
      '<div class="flex justify-between items-center flex-wrap gap-sm mb-md"><h3 style="margin:0">Daftar Paket Sewa (Harga Asli &amp; Harga Promo)</h3><div class="flex gap-xs flex-wrap">' +
        (!list.length ? '<button type="button" class="btn btn-gold btn-sm" onclick="GS.admRestoreDefaultPackages()">Pulihkan 4 Paket Default</button>' : '') +
        '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admEditPackage(\'\')">' + GS.icon('plus', 15) + ' Tambah Paket</button>' +
      '</div></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Paket</th><th>Durasi</th><th>Harga Asli</th><th>Harga Promo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (p) {
        const pk = GS.formatPaketAuto(p);
        return '<tr><td><strong>' + GS.esc(p.nama_paket) + '</strong><br><span class="text-muted" style="font-size:11.5px">' + GS.esc(pk.desc) + '</span></td>' +
          '<td>' + pk.dur + ' Bulan</td>' +
          '<td class="tabular-nums">' + GS.rp(pk.asli) + '</td>' +
          '<td class="tabular-nums"><strong style="color:var(--primary)">' + GS.rp(pk.finalPrice) + '</strong>' + (pk.hasPromo ? ' <span class="badge badge-promo" style="margin-left:4px">-' + pk.pct + '%</span>' : '') + '</td>' +
          '<td>' + (p.is_aktif ? '<span class="badge badge-avail">Aktif</span>' : '<span class="badge badge-draft">Nonaktif</span>') + '</td>' +
          '<td><div class="flex gap-xs"><button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditPackage(\'' + GS.esc(p.id_paket) + '\')">Edit</button><button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelPackage(\'' + GS.esc(p.id_paket) + '\')">Hapus</button></div></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  GS.admRestoreDefaultPackages = async function () {
    const defs = [
      { id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', durasi_bulan: 1, harga_asli: 1900000, harga_promo: 1700000, is_aktif: true, keterangan: 'Pembayaran fleksibel per bulan, sudah termasuk WiFi & kebersihan area umum.' },
      { id_paket: 'PKT-3B', nama_paket: 'Paket 3 Bulan', durasi_bulan: 3, harga_asli: 5700000, harga_promo: 4950000, is_aktif: true, keterangan: 'Hemat hingga Rp 750.000 untuk sewa langsung 3 bulan.' },
      { id_paket: 'PKT-6B', nama_paket: 'Paket 6 Bulan', durasi_bulan: 6, harga_asli: 11400000, harga_promo: 9600000, is_aktif: true, keterangan: 'Pilihan favorit mahasiswi per semester — hemat Rp 1.800.000.' },
      { id_paket: 'PKT-12B', nama_paket: 'Paket Tahunan', durasi_bulan: 12, harga_asli: 22800000, harga_promo: 18600000, is_aktif: true, keterangan: 'Harga paling eksklusif — bebas kenaikan tarif selama 1 tahun penuh.' }
    ];
    GS.toast('Memulihkan 4 paket sewa default...', 'info');
    for (let i = 0; i < defs.length; i++) {
      await GS.api('adminSavePackage', defs[i]);
    }
    await Promise.all([GS.refreshAdmin(true), GS.refreshPublic(false)]);
    GS.renderAdminPanel('paket');
  };
  GS.admEditPackage = function (id) {
    const p = (getAdm_().packages || []).find(function (x) { return x.id_paket === id; }) || { id_paket: '', nama_paket: '', durasi_bulan: 1, harga_asli: 1700000, harga_promo: 1500000, is_aktif: true, keterangan: '' };
    GS.openModal(id ? 'Edit Paket Sewa' : 'Tambah Paket Sewa',
      '<div class="form-grid-2"><div class="field"><label>Nama Paket</label><input id="pk-n" class="input" value="' + GS.esc(p.nama_paket) + '"></div><div class="field"><label>Durasi (Bulan)</label><input id="pk-d" type="number" min="1" class="input" value="' + p.durasi_bulan + '"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Harga Asli (Rp)</label><input id="pk-a" type="number" min="0" class="input" value="' + p.harga_asli + '"></div><div class="field"><label>Harga Promo (Rp) <span class="text-muted" style="font-weight:400">(0 = tanpa promo)</span></label><input id="pk-p" type="number" min="0" class="input" value="' + p.harga_promo + '"></div></div>' +
      '<div id="pk-preview" style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:12px 14px;margin-bottom:14px;font-size:12.5px"></div>' +
      '<label class="flex items-center gap-sm"><input id="pk-act" type="checkbox" ' + (p.is_aktif !== false ? 'checked' : '') + '> Aktif ditampilkan di situs</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-pk-sv">Simpan Paket</button>'
    );
    function updatePkPreview_() {
      const pk = GS.formatPaketAuto({
        durasi_bulan: Number(document.getElementById('pk-d').value),
        harga_asli: Number(document.getElementById('pk-a').value),
        harga_promo: Number(document.getElementById('pk-p').value)
      });
      const box = document.getElementById('pk-preview');
      if (!box) return pk;
      box.innerHTML =
        '<div class="flex items-center justify-between flex-wrap gap-xs" style="margin-bottom:6px">' +
          '<span style="font-weight:700;color:var(--primary)">Pratinjau Tampilan Otomatis</span>' +
          (pk.hasPromo ? '<span class="badge badge-promo">' + GS.esc(pk.badgeText) + '</span>' : '<span class="badge badge-draft">Harga Normal</span>') +
        '</div>' +
        '<div class="text-muted" style="line-height:1.5">' + GS.esc(pk.desc) + '</div>';
      return pk;
    }
    ['pk-d', 'pk-a', 'pk-p'].forEach(function (fid) {
      const el = document.getElementById(fid);
      if (el) el.oninput = updatePkPreview_;
    });
    updatePkPreview_();

    document.getElementById('btn-pk-sv').onclick = async function () {
      const adm = getAdm_();
      const auto = updatePkPreview_();
      const payload = { id_paket: p.id_paket, nama_paket: document.getElementById('pk-n').value, durasi_bulan: auto.dur, harga_asli: auto.asli, harga_promo: auto.promo, keterangan: auto.desc, is_aktif: document.getElementById('pk-act').checked };
      if (id) Object.assign(p, payload);
      else adm.packages = (adm.packages || []).concat([Object.assign({ id_paket: 'TMP-' + Date.now() }, payload)]);
      GS.closeModal();
      GS.renderAdminPanel('paket');
      const res = await GS.api('adminSavePackage', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admDelPackage = async function (id) {
    if (!confirm('Hapus paket sewa ini?')) return;
    const adm = getAdm_();
    adm.packages = (adm.packages || []).filter(function (x) { return x.id_paket !== id; });
    GS.renderAdminPanel('paket');
    const res = await GS.api('adminDeletePackage', { id_paket: id });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  // ==========================================================================
  // MENU 5: JADWAL SURVEY
  // ==========================================================================
  function renderAdmSurvey_(el, adm) {
    const list = adm.surveys || [];
    el.innerHTML = (!list.length ? '<div class="empty-state"><p class="text-muted">Belum ada jadwal survey masuk.</p></div>'
      : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Calon Penghuni</th><th>Kamar Minat</th><th>Tanggal &amp; Jam</th><th>Catatan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        list.map(function (s) {
          const wa = GS.waLink(s.no_wa, 'Halo Kak ' + s.nama + ', jadwal survey Grand Sujiva Malang pada ' + GS.fmtDate(s.tgl_survey) + ' pukul ' + s.jam_survey + ' sudah kami konfirmasi ya.');
          return '<tr><td><input type="checkbox" class="chk-row" value="' + GS.esc(s.id_survey) + '"></td><td><strong>' + GS.esc(s.nama) + '</strong><br><span class="text-muted" style="font-size:11.5px">+' + GS.esc(s.no_wa) + '</span></td>' +
            '<td>Kamar ' + GS.esc(s.no_kamar_minat) + '</td><td>' + GS.fmtDate(s.tgl_survey) + '<br>' + GS.esc(s.jam_survey) + '</td>' +
            '<td style="max-width:200px;font-size:12px">' + GS.esc(s.catatan || '-') + '</td><td>' + GS.statusBadge(s.status_survey) + '</td>' +
            '<td><div class="flex gap-xs flex-wrap">' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admSurveyAct(\'' + GS.esc(s.id_survey) + '\',\'Dikonfirmasi\')">Konfirmasi</button>' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admSurveyAct(\'' + GS.esc(s.id_survey) + '\',\'Selesai\')">Selesai</button>' +
              '<a href="' + wa + '" target="_blank" class="btn btn-outline-gold btn-sm">WA</a>' +
              '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelSurvey(\'' + GS.esc(s.id_survey) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' +
            '</div></td></tr>';
        }).join('') + '</tbody></table></div>');

    bindBulkTable_(el, {
      menu: 'tagihan', label: 'tagihan',
      onDeleteOne: function (id) { return GS.api('adminCancelBill', { id_tagihan: id, permanent: true }); }
    });
    bindBulkTable_(el, {
      menu: 'survey', label: 'jadwal survey',
      onDeleteOne: function (id) { return GS.api('adminSurveyAction', { id_survey: id, mode: 'DELETE' }); }
    });
  }
  GS.admSurveyAct = async function (id, st) {
    const adm = getAdm_();
    const sv = (adm.surveys || []).find(function (x) { return x.id_survey === id; });
    if (sv) sv.status_survey = st;
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('survey');
    const res = await GS.api('adminSurveyAction', { id_survey: id, status_survey: st });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };
  GS.admDelSurvey = async function (id) {
    if (!confirm('Hapus permanen data jadwal survey ini?')) return;
    const adm = getAdm_();
    adm.surveys = (adm.surveys || []).filter(function (x) { return x.id_survey !== id; });
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('survey');
    const res = await GS.api('adminSurveyAction', { id_survey: id, mode: 'DELETE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  // ==========================================================================
  // MENU 6: VERIFIKASI BOOKING (TERKELOMPOK PER STATUS + PENCARIAN + SPLIT VIEW)
  // ==========================================================================
  function renderAdmBooking_(el, adm) {
    const list = adm.bookings || [];
    if (!list.length) { el.innerHTML = '<div class="empty-state"><p class="text-muted">Belum ada antrean booking.</p></div>'; return; }

    const isPendingBk = function (b) { return b.status_booking === 'Menunggu Verifikasi' || b.status_booking === 'Menunggu Bayar'; };
    const isRejectedBk = function (b) { return b.status_booking === 'Ditolak' || b.status_booking === 'Kedaluwarsa'; };

    const cntPending = list.filter(isPendingBk).length;
    const cntApproved = list.filter(function (b) { return b.status_booking === 'Disetujui'; }).length;
    const cntRejected = list.filter(isRejectedBk).length;

    const groups = [
      { id: 'pending', label: 'Perlu Diproses', cnt: cntPending },
      { id: 'approved', label: 'Disetujui', cnt: cntApproved },
      { id: 'rejected', label: 'Ditolak / Expired', cnt: cntRejected },
      { id: 'all', label: 'Semua', cnt: list.length }
    ];

    const q = String(admState.bookingSearch || '').trim().toLowerCase();
    const filtered = list.filter(function (b) {
      if (admState.bookingGroup === 'pending' && !isPendingBk(b)) return false;
      if (admState.bookingGroup === 'approved' && b.status_booking !== 'Disetujui') return false;
      if (admState.bookingGroup === 'rejected' && !isRejectedBk(b)) return false;
      if (q) {
        const hay = (b.id_booking + ' ' + b.no_kamar + ' ' + b.nama_pemesan + ' ' + b.no_wa_pemesan + ' ' + b.nama_paket + ' ' + b.status_booking).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    const active = filtered.find(function (b) { return b.id_booking === admState.selectedBookingId; }) || filtered[0] || null;
    if (active) admState.selectedBookingId = active.id_booking;

    let detailHtml = '';
    if (!filtered.length) {
      detailHtml =
        '<div class="empty-state" style="padding:32px 18px">' +
          '<p class="text-muted" style="margin:0 0 12px">' +
            (q ? ('Tidak ada booking yang cocok dengan pencarian "' + GS.esc(admState.bookingSearch) + '".')
              : (admState.bookingGroup === 'pending' ? 'Semua antrean booking sudah selesai diproses! Tidak ada yang menunggu verifikasi saat ini.' : 'Belum ada data booking pada kelompok ini.')) +
          '</p>' +
          (admState.bookingGroup === 'pending' && cntApproved > 0
            ? '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admSetBookingGroup(\'approved\')">Lihat ' + cntApproved + ' Booking Disetujui</button>'
            : (q ? '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admSearchBooking(\'\')">Reset Pencarian</button>' : '')) +
        '</div>';
    } else {
      const usr = (adm.users || []).find(function (u) { return u.id_user === active.id_user; }) || {};
      const relBills = (adm.bills || []).filter(function (x) { return String(x.catatan || '').indexOf(active.id_booking) !== -1; });
      const dpBill = relBills.find(function (x) { return String(x.jenis_tagihan || '').indexOf('DP Booking') !== -1; });
      const pelBill = relBills.find(function (x) { return String(x.jenis_tagihan || '').indexOf('Pelunasan') !== -1; });

      detailHtml =
        '<div class="card mb-md" style="overflow:hidden">' +
          '<div style="padding:10px 14px;background:var(--surface);border-bottom:1px solid var(--outline);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
            '<span style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:.04em">Daftar Booking (' + filtered.length + ' data) — Klik baris untuk memeriksa bukti</span>' +
            '<span class="text-muted" style="font-size:11.5px">Aktif: <strong>' + GS.esc(active.id_booking) + ' (Kamar ' + GS.esc(active.no_kamar) + ')</strong></span>' +
          '</div>' +
          '<div class="table-wrap" style="max-height:220px;overflow-y:auto;border:none;border-radius:0;box-shadow:none">' +
            '<table class="data-table"><thead><tr><th>ID &amp; Tanggal</th><th>Kamar</th><th>Pemesan</th><th>Total &amp; DP</th><th>Status</th></tr></thead><tbody>' +
              filtered.map(function (b) {
                const isSel = b.id_booking === active.id_booking;
                return '<tr onclick="GS.admPickBooking(\'' + GS.esc(b.id_booking) + '\')" style="cursor:pointer;' + (isSel ? 'background:var(--secondary-tint);box-shadow:inset 3px 0 0 var(--primary);' : '') + '">' +
                  '<td><strong>' + GS.esc(b.id_booking) + '</strong><br><span class="text-muted" style="font-size:11px">' + GS.fmtDate(b.created_at || b.tgl_rencana_huni) + '</span></td>' +
                  '<td><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong><br><span class="text-muted" style="font-size:11px">' + GS.esc(b.nama_paket) + '</span></td>' +
                  '<td><strong>' + GS.esc(b.nama_pemesan) + '</strong><br><span class="text-muted" style="font-size:11px">' + (b.no_wa_pemesan ? ('+' + GS.esc(b.no_wa_pemesan)) : '-') + '</span></td>' +
                  '<td class="tabular-nums" style="font-size:12px">Total: <strong>' + GS.rp(b.total_bayar) + '</strong><br><span style="color:var(--primary)">DP: ' + GS.rp(b.dp_nominal) + '</span></td>' +
                  '<td>' + GS.statusBadge(b.status_booking) + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table>' +
          '</div>' +
        '</div>' +

        '<div class="split-60-40">' +
          '<div class="card"><div class="card-body">' +
            '<div class="flex items-center justify-between flex-wrap gap-xs mb-md">' +
              '<h3 style="margin:0;font-size:16px">Pratinjau Dokumen &amp; Bukti Transfer</h3>' +
              '<div class="flex gap-xs flex-wrap">' +
                '<button type="button" class="btn btn-sm ' + (admState.bookingProofTab === 'dp' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admBookingTab(\'dp\')">Bukti DP</button>' +
                '<button type="button" class="btn btn-sm ' + (admState.bookingProofTab === 'pelunasan' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admBookingTab(\'pelunasan\')">Bukti Pelunasan</button>' +
                '<button type="button" class="btn btn-sm ' + (admState.bookingProofTab === 'ktp' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admBookingTab(\'ktp\')">Dok 1 (KTP)</button>' +
                '<button type="button" class="btn btn-sm ' + (admState.bookingProofTab === 'doc2' ? 'btn-primary' : 'btn-outline') + '" onclick="GS.admBookingTab(\'doc2\')">Dok 2 (Opsional)</button>' +
              '</div>' +
            '</div>' +
            '<div id="bk-preview-box" style="min-height:280px;background:var(--surface);border-radius:12px;border:1px solid var(--outline);display:flex;align-items:center;justify-content:center;padding:16px;text-align:center">' +
              (admState.bookingProofTab === 'dp'
                ? (active.url_bukti_dp
                    ? (active.url_bukti_dp.startsWith('drive://')
                        ? '<button type="button" class="btn btn-outline-primary" onclick="GS.admLoadPrivateImg(\'' + GS.esc(active.url_bukti_dp) + '\',\'bk-preview-box\')">Muat Bukti DP dari Drive Privat</button>'
                        : '<img src="' + GS.esc(active.url_bukti_dp) + '" style="max-height:360px;border-radius:10px">')
                    : '<p class="text-muted">Calon penghuni belum mengunggah bukti transfer DP.</p>')
                : (admState.bookingProofTab === 'pelunasan'
                    ? (pelBill && pelBill.url_bukti_bayar
                        ? (pelBill.url_bukti_bayar.startsWith('drive://')
                            ? '<button type="button" class="btn btn-outline-primary" onclick="GS.admLoadPrivateImg(\'' + GS.esc(pelBill.url_bukti_bayar) + '\',\'bk-preview-box\')">Muat Bukti Pelunasan dari Drive Privat</button>'
                            : '<img src="' + GS.esc(pelBill.url_bukti_bayar) + '" style="max-height:360px;border-radius:10px">')
                        : '<p class="text-muted">Penghuni belum mengunggah bukti pelunasan sisa sewa.</p>')
                    : (admState.bookingProofTab === 'ktp'
                        ? (usr.url_ktp_ktm
                            ? (usr.url_ktp_ktm.startsWith('drive://') || usr.url_ktp_ktm.startsWith('demo://')
                                ? '<button type="button" class="btn btn-outline-primary" onclick="GS.admLoadPrivateImg(\'' + GS.esc(usr.url_ktp_ktm) + '\',\'bk-preview-box\')">' + GS.icon('lock', 15) + ' Buka Dokumen 1 (KTP Privat)</button>'
                                : '<img src="' + GS.esc(usr.url_ktp_ktm) + '" style="max-height:360px;border-radius:10px">')
                            : '<p class="text-muted">Belum ada unggahan Dokumen 1 (KTP).</p>')
                        : (usr.url_doc2
                            ? (usr.url_doc2.startsWith('drive://') || usr.url_doc2.startsWith('demo://')
                                ? '<button type="button" class="btn btn-outline-primary" onclick="GS.admLoadPrivateImg(\'' + GS.esc(usr.url_doc2) + '\',\'bk-preview-box\')">' + GS.icon('lock', 15) + ' Buka Dokumen 2 (Opsional)</button>'
                                : '<img src="' + GS.esc(usr.url_doc2) + '" style="max-height:360px;border-radius:10px">')
                            : '<p class="text-muted">Penghuni tidak mengunggah Dokumen 2 (opsional).</p>')))) +
            '</div>' +
          '</div></div>' +

          '<div class="card"><div class="card-body">' +
            '<div class="flex items-center justify-between mb-sm"><h3 style="margin:0;font-size:18px">' + GS.esc(active.id_booking) + ' — Kamar ' + GS.esc(active.no_kamar) + '</h3>' + GS.statusBadge(active.status_booking) + '</div>' +
            (isPendingBk(active)
              ? '<div class="badge badge-hold mb-md" style="display:flex;padding:8px 12px;border-radius:10px">' + GS.icon('clock', 14) + ' Sisa Auto-Lock 24 Jam: <strong>' + GS.fmtCountdown(active.hold_until) + '</strong></div>' : '') +
            '<div style="font-size:13px;display:flex;flex-direction:column;gap:6px;margin-bottom:14px">' +
              '<div><strong>Pemesan:</strong> ' + GS.esc(active.nama_pemesan) + ' (+' + GS.esc(active.no_wa_pemesan) + ')</div>' +
              '<div><strong>Kontak Darurat Wali:</strong> ' + GS.esc(usr.nama_wali || '-') + ' (' + GS.esc(usr.hubungan_wali || '-') + ') • ' + GS.esc(usr.no_wa_wali || '-') + '</div>' +
              '<div><strong>Paket &amp; Mulai Huni:</strong> ' + GS.esc(active.nama_paket) + ' • ' + GS.fmtDate(active.tgl_rencana_huni) + '</div>' +
            '</div>' +
            '<div style="background:var(--surface);border-radius:10px;padding:12px;font-size:13px;margin-bottom:16px">' +
              '<div class="flex justify-between"><span>Harga Awal</span><span class="tabular-nums">' + GS.rp(active.harga_awal) + '</span></div>' +
              (active.kode_voucher ? '<div class="flex justify-between text-secondary"><span>Voucher (' + GS.esc(active.kode_voucher) + ')</span><span>- ' + GS.rp(active.potongan_voucher) + '</span></div>' : '') +
              '<div class="flex justify-between" style="font-weight:700;border-top:1px solid var(--outline);padding-top:6px;margin-top:6px"><span>Total Sewa</span><span class="tabular-nums">' + GS.rp(active.total_bayar) + '</span></div>' +
              '<div class="flex justify-between items-center text-primary" style="margin-top:4px"><span>1. DP Booking ' + (dpBill && dpBill.status_bayar === 'Lunas' ? '<span class="badge badge-avail">✓ Masuk Laporan</span>' : '') + '</span><strong class="tabular-nums">' + GS.rp(active.dp_nominal) + '</strong></div>' +
              '<div class="flex justify-between items-center" style="margin-top:4px"><span>2. Sisa Pelunasan ' + (pelBill ? GS.statusBadge(pelBill.status_bayar) : '') + '</span><strong class="tabular-nums">' + GS.rp(Math.max(0, (Number(active.total_bayar) || 0) - (Number(active.dp_nominal) || 0))) + '</strong></div>' +
            '</div>' +
            (isPendingBk(active)
              ? '<div class="flex gap-sm" style="flex-direction:column">' +
                  '<button type="button" class="btn btn-primary w-full" onclick="GS.admApproveBkModal(\'' + GS.esc(active.id_booking) + '\')">' + GS.icon('check', 16) + ' Setujui Booking &amp; Aktifkan Kontrak</button>' +
                  '<button type="button" class="btn btn-outline-danger w-full" onclick="GS.admVerifyBk(\'' + GS.esc(active.id_booking) + '\',\'REJECT\')">Tolak Booking &amp; Buka Kembali Kamar</button>' +
                '</div>'
              : '<div class="flex items-center justify-between gap-sm flex-wrap">' +
                  '<div class="text-muted" style="font-size:12.5px">Catatan Admin: ' + GS.esc(active.catatan_admin || '-') + '</div>' +
                  '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelBooking(\'' + GS.esc(active.id_booking) + '\')">' + GS.icon('trash', 13) + ' Hapus Riwayat</button>' +
                '</div>') +
          '</div></div>' +
        '</div>';
    }

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div class="tabs" style="margin:0">' +
          groups.map(function (g) {
            return '<button type="button" class="tab-btn ' + (admState.bookingGroup === g.id ? 'active' : '') + '" onclick="GS.admSetBookingGroup(\'' + g.id + '\')">' +
              g.label + ' <span class="tab-count">' + g.cnt + '</span></button>';
          }).join('') +
        '</div>' +
        '<div style="min-width:220px;flex:0 1 280px">' +
          '<input id="adm-bk-search" class="input" style="height:36px;font-size:13px" placeholder="Cari nama, kamar, atau ID BK..." value="' + GS.esc(admState.bookingSearch || '') + '">' +
        '</div>' +
      '</div>' +
      detailHtml;

    const srchEl = document.getElementById('adm-bk-search');
    if (srchEl) {
      srchEl.oninput = function () {
        const pos = srchEl.selectionStart;
        admState.bookingSearch = srchEl.value;
        GS.renderAdminPanel('booking');
        const nextEl = document.getElementById('adm-bk-search');
        if (nextEl) { nextEl.focus(); try { nextEl.setSelectionRange(pos, pos); } catch (e) {} }
      };
    }
  }
  GS.admSetBookingGroup = function (g) { admState.bookingGroup = g; admState.selectedBookingId = ''; admState.bookingProofTab = 'dp'; GS.renderAdminPanel('booking'); };
  GS.admSearchBooking = function (v) { admState.bookingSearch = v || ''; GS.renderAdminPanel('booking'); };
  GS.admPickBooking = function (id) { admState.selectedBookingId = id; admState.bookingProofTab = 'dp'; GS.renderAdminPanel('booking'); };
  GS.admBookingTab = function (t) { admState.bookingProofTab = t; GS.renderAdminPanel('booking'); };
  GS.admLoadPrivateImg = async function (ref, boxId) {
    const box = document.getElementById(boxId);
    if (box) box.innerHTML = '<span class="text-muted">Memuat file terenkripsi dari Drive privat...</span>';
    const res = await GS.api('getPrivateFile', { ref: ref });
    if (res.success && res.data && box) box.innerHTML = '<img src="' + res.data.dataUrl + '" style="max-height:360px;border-radius:10px">';
    else if (box) box.innerHTML = '<span class="field-err">' + GS.esc(res.message || 'Gagal memuat file.') + '</span>';
  };
  GS.admApproveBkModal = function (id) {
    const adm = getAdm_();
    const bk = (adm.bookings || []).find(function (x) { return x.id_booking === id; });
    if (!bk) return;
    const total = Number(bk.total_bayar) || 0;
    const dpAsal = Number(bk.dp_nominal) > 0 ? Number(bk.dp_nominal) : total;
    GS.openModal(
      'Verifikasi DP — ' + bk.id_booking,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>Kamar ' + GS.esc(bk.no_kamar) + '</strong> — ' + GS.esc(bk.nama_pemesan) + '</div>' +
        '<div>Total Sewa: <strong>' + GS.rp(total) + '</strong></div>' +
        '<div>DP diinput user: <strong>' + GS.rp(dpAsal) + '</strong></div>' +
      '</div>' +
      '<div class="field"><label>Nominal DP yang benar-benar diterima (Rp)</label><input id="ap-dp" type="number" min="1" max="' + total + '" class="input" value="' + dpAsal + '"></div>' +
      '<div id="ap-diff" style="font-size:12.5px;margin:-4px 0 12px"></div>' +
      '<label class="flex items-center gap-sm" style="font-size:13px;cursor:pointer"><input id="ap-chk" type="checkbox" style="width:16px;height:16px"> Saya sudah mencocokkan nominal DP dengan bukti transfer</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-ap-go" disabled>' + GS.icon('check', 15) + ' Setujui Booking</button>'
    );
    const dpEl = document.getElementById('ap-dp'), chk = document.getElementById('ap-chk'), go = document.getElementById('btn-ap-go'), diff = document.getElementById('ap-diff');
    const upd = function () {
      const v = Math.round(Number(dpEl.value) || 0);
      const valid = v > 0 && (!total || v <= total);
      if (!valid) diff.innerHTML = '<span class="field-err">Nominal harus > 0 dan tidak melebihi total sewa.</span>';
      else if (v !== dpAsal) diff.innerHTML = '<span style="color:#B45309">⚠ Berbeda dari input user (' + GS.rp(dpAsal) + '). Sisa pelunasan menjadi <strong>' + GS.rp(Math.max(0, total - v)) + '</strong>.</span>';
      else diff.innerHTML = '';
      go.disabled = !(chk.checked && valid);
    };
    dpEl.oninput = upd; chk.onchange = upd; upd();
    go.onclick = function () {
      const v = Math.round(Number(dpEl.value) || 0);
      GS.closeModal();
      GS.admVerifyBk(id, 'APPROVE', { dp_nominal_diterima: v, konfirmasi_dp: true });
    };
  };
  GS.admVerifyBk = async function (id, decision, extra) {
    let note = '';
    if (decision === 'REJECT') { note = prompt('Tuliskan alasan penolakan booking:') || 'Ditolak oleh admin'; }
    // Optimistic UI 0ms! Langsung ubah status booking, kamar, user & KPI seketika
    const adm = getAdm_();
    const bk = (adm.bookings || []).find(function (x) { return x.id_booking === id; });
    if (bk) {
      bk.status_booking = decision === 'APPROVE' ? 'Disetujui' : 'Ditolak';
      bk.catatan_admin = note || (decision === 'APPROVE' ? 'Disetujui' : 'Ditolak');
      const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(bk.no_kamar); });
      if (rm) { rm.status = decision === 'APPROVE' ? 'Terisi' : 'Kosong'; rm.hold_expired_at = ''; }
      if (decision === 'APPROVE') {
        const usr = (adm.users || []).find(function (u) { return String(u.id_user) === String(bk.id_user); });
        if (usr) { usr.role = 'Penghuni'; usr.no_kamar_aktif = bk.no_kamar; usr.tgl_mulai_huni = bk.tgl_rencana_huni; }
      } else {
        adm.bills = (adm.bills || []).filter(function (b) { return String(b.catatan || '').indexOf(id) === -1; });
      }
      GS.recomputeAdminKpi();
      GS.renderAdminPanel('booking');
    }

    const res = await GS.api('adminVerifyBooking', Object.assign({ id_booking: id, decision: decision, catatan_admin: note }, extra || {}));
    if (res.success) {
      GS.toast(res.message, 'success');
      GS.refreshAdmin(true);
      GS.refreshPublic(false);
    } else {
      GS.toast(res.message, 'error');
      GS.refreshAdmin(true);
    }
  };
  GS.admDelBooking = async function (id) {
    if (!confirm('Hapus permanen riwayat booking ' + id + '?')) return;
    const adm = getAdm_();
    adm.bookings = (adm.bookings || []).filter(function (x) { return x.id_booking !== id; });
    admState.selectedBookingId = (adm.bookings[0] && adm.bookings[0].id_booking) || '';
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('booking');
    const res = await GS.api('adminVerifyBooking', { id_booking: id, decision: 'DELETE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  // ==========================================================================
  // MENU 7: TAGIHAN & CICILAN (TERBIT MASSAL 1-KLIK + REMINDER H-7 / H-0)
  // ==========================================================================
  function renderAdmTagihan_(el, adm) {
    const bills = adm.bills || [];
    const isDueSoon = function (b) { if (b.status_bayar === 'Lunas' || b.status_bayar === 'Dibatalkan') return false; const d = GS.daysUntil(b.jatuh_tempo); return d !== null && d <= 7; };
    const allExpH7 = getExpiringContractsH7_(adm);
    const filteredExpH7 = allExpH7.filter(function (c) {
      if (!admState.billSearch) return true;
      const hay = (c.id_kontrak + ' ' + c.no_kamar + ' ' + c.nama_penghuni + ' ' + c.nama_paket).toLowerCase();
      return hay.indexOf(admState.billSearch.toLowerCase()) !== -1;
    });
    const dueBillsCnt = bills.filter(isDueSoon).length;
    const filtered = bills.filter(function (b) {
      if (admState.billTab === 'due' && !isDueSoon(b)) return false;
      if (admState.billTab === 'verify' && b.status_bayar !== 'Menunggu Verifikasi') return false;
      if (admState.billTab === 'unpaid' && b.status_bayar !== 'Belum Lunas') return false;
      if (admState.billTab === 'paid' && b.status_bayar !== 'Lunas') return false;
      if (admState.billTab === 'cancelled' && b.status_bayar !== 'Dibatalkan') return false;
      if (admState.billSearch) {
        const hay = (b.id_tagihan + ' ' + b.no_kamar + ' ' + b.nama_penghuni + ' ' + GS.fmtPeriode(b.periode_bulan) + ' ' + b.jenis_tagihan).toLowerCase();
        if (hay.indexOf(admState.billSearch.toLowerCase()) === -1) return false;
      }
      return true;
    });

    const expH7PanelHtml = ((admState.billTab === 'due' || admState.billTab === 'all') && filteredExpH7.length)
      ? '<div class="card mb-md" style="border:1.5px solid #C6A463;overflow:hidden">' +
          '<div style="padding:11px 16px;background:linear-gradient(135deg,#FBF7EE,#F5EEDB);border-bottom:1px solid #E5D4A8;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">' +
            '<div style="font-weight:700;font-size:13.5px;color:#7C5D22">' + GS.icon('clock', 14) + ' Konfirmasi Perpanjangan — Masa Sewa Berakhir H-7 / H-0 (' + filteredExpH7.length + ' Penghuni)</div>' +
            '<span class="text-muted" style="font-size:11.5px">Muncul otomatis walau tagihan bulan ini Rp 0 agar Admin dapat menanyakan perpanjangan via WA.</span>' +
          '</div>' +
          '<div class="table-wrap" style="border:none;border-radius:0;box-shadow:none"><table class="data-table"><thead><tr><th>Kamar &amp; Penghuni</th><th>Paket &amp; Tarif Flat</th><th>Berakhir</th><th>Status</th><th>Aksi Konfirmasi</th></tr></thead><tbody>' +
            filteredExpH7.map(function (c) {
              const d = GS.calendarDayDiff(c.tgl_selesai);
              const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
              const rate = Number(c.harga_flat_bulanan) || (rm ? (rm.is_promo_aktif && rm.harga_promo > 0 ? rm.harga_promo : rm.harga_asli) : 0);
              const pill = d <= 0
                ? ' <span class="badge badge-over">' + (d === 0 ? 'Hari Terakhir (H-0)' : ('Lewat ' + Math.abs(d) + ' hari')) + '</span>'
                : ' <span class="badge badge-over">H-' + d + ' (' + d + ' hari lagi)</span>';
              return '<tr>' +
                '<td><strong>Kamar ' + GS.esc(c.no_kamar) + '</strong> — ' + GS.esc(c.nama_penghuni) + '<br><span class="text-muted" style="font-size:11px">' + GS.esc(c.id_kontrak) + '</span></td>' +
                '<td>' + GS.esc(c.nama_paket) + (rate > 0 ? '<br><span class="badge badge-promo">Flat: ' + GS.rp(rate) + '/bln</span>' : '') + '</td>' +
                '<td><strong>' + GS.fmtDate(c.tgl_selesai) + '</strong>' + pill + '</td>' +
                '<td>' + GS.statusBadge(c.status_kontrak) + '</td>' +
                '<td><div class="flex gap-xs flex-wrap">' +
                  '<button type="button" class="btn btn-sm" style="background:#16A34A;color:#fff;border-color:#16A34A" onclick="GS.admWaConfirmRenew(\'' + GS.esc(c.id_kontrak) + '\')">' + GS.icon('phone', 13) + ' WA Tanya Perpanjang</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admQuickRenewPrompt(\'' + GS.esc(c.id_kontrak) + '\')">+ Perpanjang &amp; Tagih</button>' +
                  '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admContractAct(\'' + GS.esc(c.id_kontrak) + '\',\'COMPLETE_MOVEOUT\')">Check-out</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>'
      : '';

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div class="flex gap-xs flex-wrap">' +
          '<button type="button" class="btn btn-primary" onclick="GS.admBulkBillsPrompt()">' + GS.icon('zap', 15) + ' Terbit Tagihan Massal 1-Klik</button>' +
          '<button type="button" class="btn btn-outline-gold" onclick="GS.admAddBillModal()">' + GS.icon('plus', 15) + ' Tagihan / Cicilan Manual</button>' +
          '<button type="button" class="btn btn-outline-primary" onclick="GS.admCheckDiscrepancy()">🔍 Cek Selisih</button>' +
        '</div>' +
        '<input id="adm-bill-q" class="input" style="max-width:240px" placeholder="Cari kamar / nama..." value="' + GS.esc(admState.billSearch) + '">' +
      '</div>' +
      '<div class="tabs">' +
        [
          ['all', 'Semua', bills.length],
          ['due', 'Jatuh Tempo H-7 / H-0', dueBillsCnt + allExpH7.length],
          ['verify', 'Verifikasi Bukti', bills.filter(function (b) { return b.status_bayar === 'Menunggu Verifikasi'; }).length],
          ['unpaid', 'Belum Lunas', bills.filter(function (b) { return b.status_bayar === 'Belum Lunas'; }).length],
          ['paid', 'Lunas', bills.filter(function (b) { return b.status_bayar === 'Lunas'; }).length],
          ['cancelled', 'Dibatalkan', bills.filter(function (b) { return b.status_bayar === 'Dibatalkan'; }).length]
        ].map(function (t) {
          return '<button type="button" class="tab-btn ' + (admState.billTab === t[0] ? 'active' : '') + '" onclick="GS.admSetBillTab(\'' + t[0] + '\')">' + t[1] + ' <span class="tab-count">' + t[2] + '</span></button>';
        }).join('') +
      '</div>' +
      expH7PanelHtml +
      (!filtered.length && admState.billTab === 'due' && filteredExpH7.length
        ? ''
        : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Kamar &amp; Penghuni</th><th>Periode &amp; Jenis</th><th>Nominal</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      filtered.map(function (b) {
        const isCanc = b.status_bayar === 'Dibatalkan';
        const isPaid = b.status_bayar === 'Lunas';
        const d = GS.daysUntil(b.jatuh_tempo);
        const duePill = !isPaid && !isCanc && d !== null
          ? (d <= 0 ? ' <span class="badge badge-over">H-0 / Telat</span>' : (d <= 7 ? ' <span class="badge badge-hold">H-' + d + '</span>' : '')) : '';
        return '<tr style="' + (isCanc ? 'opacity:0.65' : '') + '">' +
          '<td><input type="checkbox" class="chk-row" value="' + GS.esc(b.id_tagihan) + '"></td>' +
          '<td><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong> — ' + GS.esc(b.nama_penghuni) + '<br><span class="text-muted" style="font-size:11px">' + GS.esc(b.id_tagihan) + '</span></td>' +
          '<td>' + GS.esc(GS.fmtPeriode(b.periode_bulan)) + '<br><span class="text-muted" style="font-size:11.5px">' + GS.esc(b.jenis_tagihan) + '</span></td>' +
          '<td class="tabular-nums" style="' + (isCanc ? 'text-decoration:line-through' : '') + '"><strong>' + GS.rp(b.nominal_tagihan) + '</strong></td>' +
          '<td>' + GS.fmtDate(b.jatuh_tempo) + duePill + '</td>' +
          '<td>' + GS.statusBadge(b.status_bayar) + '</td>' +
          '<td><div class="flex gap-xs flex-wrap">' +
            (b.url_bukti_bayar && !isCanc ? '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admViewBillProof(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('image', 13) + ' Bukti</button>' : '') +
            (!isPaid && !isCanc ? '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admMarkPaid(\'' + GS.esc(b.id_tagihan) + '\')">Lunas</button>' : '') +
            (!isPaid && !isCanc ? '<button type="button" class="btn btn-outline-primary btn-sm" title="Catat DP dulu &amp; buat tagihan sisa pelunasan" onclick="GS.admSplitDpModal(\'' + GS.esc(b.id_tagihan) + '\')">💳 Mode DP</button>' : '') +
            (!isCanc ? '<button type="button" class="btn btn-outline btn-sm" title="' + (isPaid ? 'Kirim Konfirmasi Lunas via WA' : 'Kirim Pengingat Tagihan via WA') + '" onclick="GS.admSendWaReminder(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('phone', 13) + ' WA</button>' : '') +
            (isPaid ? '<button type="button" class="btn btn-gold btn-sm" onclick="GS.admOpenReceipt(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('qr', 13) + ' Kwitansi QR</button>' : '') +
            (!isCanc && (window.GRAND_SUJIVA_CONFIG || {}).FITUR_EDIT_NOMINAL ? '<button type="button" class="btn btn-outline btn-sm" title="Koreksi nominal tagihan" onclick="GS.admEditNominal(\'' + GS.esc(b.id_tagihan) + '\')">✎ Edit Nominal</button>' : '') +
            (isPaid ? '<button type="button" class="btn btn-outline-danger btn-sm" title="Salah klik Lunas? Kembalikan ke Belum Lunas" onclick="GS.admUnmarkPaid(\'' + GS.esc(b.id_tagihan) + '\')">↩ Batalkan Lunas</button>' : '') +
            (!isCanc
              ? '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admCancelBill(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('close', 13) + ' Batal</button>'
              : '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admCancelBill(\'' + GS.esc(b.id_tagihan) + '\', true)">' + GS.icon('trash', 13) + ' Hapus</button>') +
          '</div></td></tr>';
      }).join('') + '</tbody></table></div>');

    bindBulkTable_(el, {
      menu: 'tagihan', label: 'tagihan',
      onDeleteOne: function (id) { return GS.api('adminCancelBill', { id_tagihan: id, permanent: true }); }
    });

    const qEl = document.getElementById('adm-bill-q');
    if (qEl) {
      qEl.oninput = function (e) {
        const pos = qEl.selectionStart;
        admState.billSearch = e.target.value;
        GS.renderAdminPanel('tagihan');
        const nextEl = document.getElementById('adm-bill-q');
        if (nextEl) { nextEl.focus(); try { nextEl.setSelectionRange(pos, pos); } catch (er) {} }
      };
    }
  }
  GS.admWaConfirmRenew = function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!c) return;
    const u = (adm.users || []).find(function (x) { return x.id_user === c.id_user || String(x.no_kamar_aktif) === String(c.no_kamar); }) || {};
    const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
    const rate = Number(c.harga_flat_bulanan) || (rm ? (rm.is_promo_aktif && rm.harga_promo > 0 ? rm.harga_promo : rm.harga_asli) : 0);
    const d = GS.calendarDayDiff(c.tgl_selesai);
    const waktuTxt = d > 0 ? (d + ' hari lagi (' + GS.fmtDate(c.tgl_selesai) + ')') : (d === 0 ? ('hari ini (' + GS.fmtDate(c.tgl_selesai) + ')') : ('pada ' + GS.fmtDate(c.tgl_selesai)));
    const msg = 'Halo Kak ' + c.nama_penghuni + ', pengingat ramah dari Manajemen Grand Sujiva. Masa sewa Kamar ' + c.no_kamar + ' akan berakhir ' + waktuTxt + '. Apakah berencana diperpanjang' + (rate > 0 ? (' (tarif flat tetap ' + GS.rp(rate) + '/bulan)') : '') + ' atau check-out ya Kak? Mohon konfirmasinya agar kami bisa bantu siapkan. Terima kasih!';
    window.open(GS.waLink(u.no_wa || adm.settings.WA_ADMIN, msg), '_blank');
  };
  GS.admQuickRenewPrompt = function (idKontrak) {
    const adm = getAdm_();
    const c = (adm.contracts || []).find(function (x) { return x.id_kontrak === idKontrak; });
    if (!c) return;
    const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(c.no_kamar); });
    const rate = Number(c.harga_flat_bulanan) || (rm ? (rm.is_promo_aktif && rm.harga_promo > 0 ? rm.harga_promo : rm.harga_asli) : 1500000);
    const activeVouchers = (adm.vouchers || []).filter(function (v) { return v.is_aktif !== false && String(v.is_aktif).toLowerCase() !== 'false'; });
    let appliedVc = null;

    GS.openModal(
      'Perpanjang & Terbitkan Tagihan — Kamar ' + c.no_kamar,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>' + GS.esc(c.nama_penghuni) + '</strong> • Kamar ' + GS.esc(c.no_kamar) + '</div>' +
        '<div class="text-muted">Kontrak saat ini berakhir: <strong>' + GS.fmtDate(c.tgl_selesai) + '</strong> • Tarif Flat: <strong>' + GS.rp(rate) + '/bln</strong></div>' +
      '</div>' +
      '<div class="field"><label>Durasi Perpanjangan</label><select id="qr-dur" class="select">' +
        [1, 3, 6, 12].map(function (m) {
          return '<option value="' + m + '">' + m + ' Bulan — ' + GS.rp(rate * m) + ' (Harga Flat)</option>';
        }).join('') +
      '</select></div>' +
      '<div class="field">' +
        '<label>Kode Voucher Potongan <span class="text-muted" style="font-weight:400">(Opsional)</span></label>' +
        '<div class="flex gap-xs">' +
          '<input id="qr-vc" type="text" class="input" placeholder="Kosongkan jika tanpa voucher" style="text-transform:uppercase">' +
          '<button type="button" class="btn btn-gold" id="btn-qr-vc">Terapkan</button>' +
        '</div>' +
        '<div id="qr-vc-msg" class="field-hint">' + (activeVouchers.length ? ('Voucher aktif: ' + activeVouchers.map(function (v) { return '<code>' + GS.esc(v.kode_voucher) + '</code>'; }).join(', ')) : 'Opsional — dapat diisi saat ada promo potongan perpanjangan.') + '</div>' +
      '</div>' +
      '<div id="qr-summary" style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:11px 14px;font-size:13px;margin-bottom:10px"></div>' +
      '<div class="field-hint">Sistem akan langsung memperpanjang tanggal kontrak dan menerbitkan tagihan perpanjangan otomatis di Portal Penghuni.</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-qr-go">' + GS.icon('check', 15) + ' Perpanjang &amp; Terbitkan Tagihan</button>'
    );

    const durEl = document.getElementById('qr-dur');
    const vcInput = document.getElementById('qr-vc');
    const vcMsg = document.getElementById('qr-vc-msg');
    const sumEl = document.getElementById('qr-summary');

    function renderSummary_() {
      const m = Number(durEl.value) || 1;
      const sub = rate * m;
      const pot = appliedVc ? (Number(appliedVc.potongan) || 0) : 0;
      const total = Math.max(0, sub - pot);
      sumEl.innerHTML =
        '<div class="flex justify-between"><span>Subtotal (' + m + ' bln × ' + GS.rp(rate) + ')</span><span class="tabular-nums">' + GS.rp(sub) + '</span></div>' +
        (pot > 0 ? '<div class="flex justify-between text-secondary" style="margin-top:4px"><span>Potongan Voucher (' + GS.esc(appliedVc.kode_voucher) + ')</span><span class="tabular-nums">- ' + GS.rp(pot) + '</span></div>' : '') +
        '<div class="flex justify-between" style="border-top:1px solid var(--outline);padding-top:6px;margin-top:6px;font-weight:700;color:var(--primary)"><span>Total Tagihan Perpanjangan</span><span class="tabular-nums">' + GS.rp(total) + '</span></div>';
    }

    durEl.onchange = function () {
      if (appliedVc) {
        appliedVc = null;
        vcMsg.textContent = 'Durasi berubah — klik Terapkan lagi bila ingin memakai voucher.';
      }
      renderSummary_();
    };
    vcInput.oninput = function () {
      if (appliedVc && vcInput.value.trim().toUpperCase() !== appliedVc.kode_voucher) {
        appliedVc = null;
        renderSummary_();
      }
    };
    document.getElementById('btn-qr-vc').onclick = async function () {
      const code = vcInput.value.trim().toUpperCase();
      if (!code) {
        appliedVc = null;
        vcMsg.textContent = 'Voucher dikosongkan.';
        renderSummary_();
        return;
      }
      const m = Number(durEl.value) || 1;
      const btnVc = this;
      btnVc.disabled = true; btnVc.textContent = 'Cek...';
      const vr = await GS.api('validateVoucher', { kode_voucher: code, subtotal: rate * m });
      btnVc.disabled = false; btnVc.textContent = 'Terapkan';
      if (vr && vr.success && vr.data) {
        appliedVc = vr.data;
        vcInput.value = vr.data.kode_voucher;
        vcMsg.innerHTML = '<strong style="color:#166534">✓ Voucher ' + GS.esc(vr.data.kode_voucher) + ' diterapkan (potongan ' + GS.rp(vr.data.potongan) + ').</strong>';
      } else {
        appliedVc = null;
        vcMsg.innerHTML = '<span style="color:var(--error)">' + GS.esc((vr && vr.message) || 'Voucher tidak valid.') + '</span>';
      }
      renderSummary_();
    };
    renderSummary_();

    document.getElementById('btn-qr-go').onclick = async function () {
      const dur = Number(durEl.value) || 1;
      const codeToSend = vcInput.value.trim().toUpperCase();
      const btn = this;
      btn.disabled = true; btn.textContent = 'Memproses...';
      const res = await GS.api('adminContractAction', { id_kontrak: idKontrak, mode: 'APPROVE_RENEWAL', durasi_bulan: dur, kode_voucher: codeToSend });
      if (res.success) {
        GS.closeModal();
        GS.toast(res.message || 'Perpanjangan & tagihan berhasil diterbitkan!', 'success');
        await GS.refreshAdmin(true);
        GS.renderAdminPanel('tagihan');
      } else {
        GS.toast(res.message || 'Gagal memperpanjang kontrak.', 'error');
        btn.disabled = false; btn.innerHTML = GS.icon('check', 15) + ' Perpanjang &amp; Terbitkan Tagihan';
      }
    };
  };
  GS.admSetBillTab = function (t) { admState.billTab = t; GS.renderAdminPanel('tagihan'); };
  GS.admOpenReceipt = function (id) { const b = (getAdm_().bills || []).find(function (x) { return x.id_tagihan === id; }); if (b) GS.openReceiptModal(b); };
  GS.admCancelBill = function (idTagihan, forcePermanent) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    if (forcePermanent) {
      if (!confirm('Hapus permanen tagihan "' + b.id_tagihan + '" (' + b.jenis_tagihan + ' — ' + GS.rp(b.nominal_tagihan) + ') dari database?')) return;
      adm.bills = (adm.bills || []).filter(function (x) { return x.id_tagihan !== idTagihan; });
      GS.recomputeAdminKpi();
      GS.renderAdminPanel('tagihan');
      GS.api('adminCancelBill', { id_tagihan: idTagihan, permanent: true }).then(function (res) {
        if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
        else { GS.toast(res.message || 'Gagal menghapus tagihan.', 'error'); GS.refreshAdmin(true); }
      });
      return;
    }

    GS.openModal(
      'Batalkan Tagihan — ' + b.id_tagihan,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong> — ' + GS.esc(b.nama_penghuni) + '</div>' +
        '<div>' + GS.esc(b.jenis_tagihan) + ' (' + GS.esc(GS.fmtPeriode(b.periode_bulan)) + ') • <strong>' + GS.rp(b.nominal_tagihan) + '</strong></div>' +
        '<div style="margin-top:4px">Status saat ini: ' + GS.statusBadge(b.status_bayar) + '</div>' +
      '</div>' +
      (String(b.jenis_tagihan || '').indexOf('Perpanjangan') === 0
        ? '<div style="background:var(--secondary-tint);border:1px solid var(--secondary-border);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--primary);margin-bottom:14px">' +
            '<strong>Sinkronisasi Kontrak Otomatis:</strong> Ini adalah tagihan <strong>Perpanjangan Sewa</strong>. Membatalkannya akan otomatis mengembalikan tanggal berakhir masa sewa penghuni ke periode sebelum perpanjangan.' +
          '</div>' : '') +
      (b.status_bayar === 'Lunas'
        ? '<div style="background:var(--st-over-surf);border:1px solid var(--st-over-bdr);border-radius:10px;padding:10px 12px;font-size:12.5px;color:#991B1B;margin-bottom:14px">' +
            '<strong>Perhatian:</strong> Tagihan ini berstatus <strong>Lunas</strong>. Membatalkannya akan otomatis mengurangi Total Pemasukan di Rekap &amp; Laporan serta menonaktifkan Kwitansi QR terkait.' +
          '</div>' : '') +
      '<div class="field"><label>Alasan Pembatalan (Opsional)</label><input id="cb-alasan" class="input" placeholder="Misal: Salah terbit, batal perpanjang, atau transaksi uji coba..."></div>' +
      '<label class="flex items-center gap-sm" style="font-size:13px;cursor:pointer"><input id="cb-perm" type="checkbox" style="width:16px;height:16px;accent-color:var(--error)"> Hapus permanen baris dari daftar &amp; Google Sheets (jika tidak dicentang, disimpan sebagai arsip berstatus <strong>Dibatalkan</strong>)</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      '<button type="button" class="btn btn-danger" id="btn-cb-go">' + GS.icon('close', 15) + ' Konfirmasi Batalkan Tagihan</button>'
    );

    document.getElementById('btn-cb-go').onclick = async function () {
      const alasan = document.getElementById('cb-alasan').value.trim();
      const permanent = document.getElementById('cb-perm').checked;
      // Optimistic UI 0ms!
      if (permanent) {
        adm.bills = (adm.bills || []).filter(function (x) { return x.id_tagihan !== idTagihan; });
      } else {
        b.status_bayar = 'Dibatalkan';
        b.tgl_lunas = '';
        b.qr_token_hmac = '';
      }
      GS.recomputeAdminKpi();
      GS.closeModal();
      GS.renderAdminPanel('tagihan');

      const res = await GS.api('adminCancelBill', { id_tagihan: idTagihan, alasan: alasan, permanent: permanent });
      if (res.success) {
        GS.toast(res.message, 'success');
        const targetUid = id || (res.data && res.data.id_user) || '';
        if (payload.no_kamar_aktif && targetUid) {
          const rm = (adm.rooms || []).find(function (x) { return String(x.no_kamar) === String(payload.no_kamar_aktif); });
          const cRes = await GS.api('adminContractAction', {
            mode: 'ASSIGN_MANUAL',
            id_user: targetUid,
            no_kamar: payload.no_kamar_aktif,
            tgl_mulai: payload.tgl_mulai_huni || '',
            durasi_bulan: 1,
            harga_flat_bulanan: rm ? (rm.harga_promo || rm.harga_asli || 0) : 0
          });
          if (!cRes || !cRes.success) GS.toast((cRes && cRes.message) || 'Gagal menyinkronkan kontrak aktif.', 'error');
          GS.refreshAdmin(true);
        } else {
          GS.refreshAdmin(false);
        }
      } else {
        GS.toast(res.message || 'Gagal membatalkan tagihan.', 'error');
        GS.refreshAdmin(true);
      }
    };
  };
  GS.admViewBillProof = function (id) {
    const b = (getAdm_().bills || []).find(function (x) { return x.id_tagihan === id; });
    if (!b || !b.url_bukti_bayar) return GS.toast('Belum ada bukti pembayaran.', 'warning');
    GS.openModal(
      'Bukti Pembayaran — ' + b.id_tagihan,
      '<div style="font-size:13px;margin-bottom:12px"><strong>' + GS.esc(b.jenis_tagihan) + '</strong> • Kamar ' + GS.esc(b.no_kamar) + ' (' + GS.esc(b.nama_penghuni) + ') — <strong>' + GS.rp(b.nominal_tagihan) + '</strong></div>' +
      '<div id="bill-proof-box" style="min-height:220px;background:var(--surface);border-radius:12px;border:1px solid var(--outline);display:flex;align-items:center;justify-content:center;padding:12px;text-align:center">' +
        (b.url_bukti_bayar.startsWith('drive://') ? '<span class="text-muted">Memuat bukti dari Drive privat...</span>' : '<img src="' + GS.esc(b.url_bukti_bayar) + '" style="max-height:420px;border-radius:10px">') +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      (b.status_bayar !== 'Lunas' ? '<button type="button" class="btn btn-primary" onclick="GS.closeModal();GS.admMarkPaid(\'' + GS.esc(b.id_tagihan) + '\')">✓ Verifikasi &amp; Tandai Lunas</button>' : '')
    );
    if (b.url_bukti_bayar.startsWith('drive://')) GS.admLoadPrivateImg(b.url_bukti_bayar, 'bill-proof-box');
  };

  GS.admBulkBillsPrompt = function () {
    const ym = new Date().toISOString().slice(0, 7);
    GS.openModal('Terbit Tagihan Massal 1-Klik',
      '<p class="text-muted" style="font-size:13px">Sistem otomatis menerbitkan tagihan bulanan untuk seluruh penghuni dengan kontrak aktif (idempoten — anti tagihan ganda).</p>' +
      '<div class="form-grid-2"><div class="field"><label>Periode (YYYY-MM)</label><input id="bk-per" type="month" class="input" value="' + ym + '"></div><div class="field"><label>Tanggal Jatuh Tempo</label><input id="bk-jt" type="date" class="input" value="' + ym + '-10"></div></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-run-bulk">⚡ Terbitkan Sekarang</button>'
    );
    document.getElementById('btn-run-bulk').onclick = async function () {
      const btn = this; btn.disabled = true; btn.textContent = 'Menerbitkan...';
      const res = await GS.api('adminGenerateBulkBills', { periode_bulan: document.getElementById('bk-per').value, jatuh_tempo: document.getElementById('bk-jt').value });
      if (res.success) { GS.closeModal(); GS.toast(res.message, 'success'); await GS.refreshAdmin(false); GS.renderAdminPanel(location.hash.includes('pantauan') ? 'pantauan' : 'tagihan'); }
      else { GS.toast(res.message, 'error'); btn.disabled = false; btn.textContent = '⚡ Terbitkan Sekarang'; }
    };
  };

  GS.admAddBillModal = function () {
    const ym = new Date().toISOString().slice(0, 7);
    GS.openModal('Tambah Tagihan / Cicilan Manual',
      '<div class="form-grid-2"><div class="field"><label>No. Kamar</label><input id="mb-kmr" class="input" placeholder="101"></div><div class="field"><label>Nama Penghuni</label><input id="mb-nm" class="input" placeholder="Nama penghuni"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Jenis Tagihan</label><select id="mb-jns" class="select"><option>Cicilan Sewa</option><option>Sewa Bulanan</option><option>Deposit</option><option>Denda / Lainnya</option></select></div><div class="field"><label>Nominal (Rp)</label><input id="mb-nom" type="number" class="input" value="500000"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Periode</label><input id="mb-per" type="month" class="input" value="' + ym + '"></div><div class="field"><label>Jatuh Tempo</label><input id="mb-jt" type="date" class="input" value="' + ym + '-15"></div></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-mb-sv">Simpan Tagihan</button>'
    );
    document.getElementById('btn-mb-sv').onclick = async function () {
      const adm = getAdm_();
      const payload = { no_kamar: document.getElementById('mb-kmr').value, nama_penghuni: document.getElementById('mb-nm').value, jenis_tagihan: document.getElementById('mb-jns').value, nominal_tagihan: Number(document.getElementById('mb-nom').value), periode_bulan: document.getElementById('mb-per').value, jatuh_tempo: document.getElementById('mb-jt').value };
      const tempBill = Object.assign({ id_tagihan: 'INV-BARU', status_bayar: 'Belum Lunas', url_bukti_bayar: '' }, payload);
      adm.bills = [tempBill].concat(adm.bills || []);
      GS.recomputeAdminKpi();
      GS.closeModal();
      GS.renderAdminPanel('tagihan');
      const res = await GS.api('adminCreateBill', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };

  GS.admSplitDpModal = function (idTagihan) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    const total = Number(b.nominal_tagihan) || 0;
    const defDp = total > 1 ? Math.round(total / 2) : 0;
    GS.openModal(
      'Terbitkan Tagihan Mode DP — ' + b.id_tagihan,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong> — ' + GS.esc(b.nama_penghuni) + '</div>' +
        '<div>' + GS.esc(b.jenis_tagihan) + ' • Total Tagihan: <strong>' + GS.rp(total) + '</strong></div>' +
      '</div>' +
      '<div class="field"><label>Nominal Tagihan DP (Rp)</label><input id="dp-nom" type="number" min="1" max="' + Math.max(1, total - 1) + '" class="input" value="' + defDp + '"></div>' +
      '<div id="dp-sisa-info" style="font-size:13px;margin:-4px 0 12px"></div>' +
      '<label class="flex items-center gap-sm mb-md" style="font-size:13px;cursor:pointer"><input id="dp-lunas" type="checkbox" style="width:16px;height:16px;accent-color:var(--primary)"> Tandai tagihan DP langsung <strong>Lunas</strong> (centang jika DP sudah dibayar)</label>' +
      '<div class="field"><label>Catatan (Opsional)</label><input id="dp-note" class="input" placeholder="Misal: Pembayaran bertahap DP + Pelunasan"></div>' +
      '<div style="background:var(--secondary-tint);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--primary)">' +
        'Tagihan akan dipecah menjadi 2 tagihan terpisah: <strong>Tagihan DP</strong> dan <strong>Tagihan Pelunasan</strong>, agar masing-masing memiliki status &amp; kwitansi QR sendiri.' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-dp-go">Terbitkan DP &amp; Pelunasan</button>'
    );
    const nomEl = document.getElementById('dp-nom');
    const infoEl = document.getElementById('dp-sisa-info');
    const goBtn = document.getElementById('btn-dp-go');
    const upd = function () {
      const v = Math.round(Number(nomEl.value) || 0);
      const ok = v > 0 && v < total;
      if (!ok) {
        infoEl.innerHTML = '<span class="field-err">Nominal DP harus &gt; 0 dan kurang dari ' + GS.rp(total) + '.</span>';
      } else {
        infoEl.innerHTML = 'Rincian yang diterbitkan: DP <strong>' + GS.rp(v) + '</strong> + Pelunasan <strong style="color:var(--primary)">' + GS.rp(total - v) + '</strong>';
      }
      goBtn.disabled = !ok;
    };
    nomEl.oninput = upd;
    upd();
    goBtn.onclick = async function () {
      const v = Math.round(Number(nomEl.value) || 0);
      const note = document.getElementById('dp-note').value.trim();
      const dpLunas = document.getElementById('dp-lunas').checked;
      if (v <= 0 || v >= total) return;
      goBtn.disabled = true;
      goBtn.textContent = 'Menerbitkan...';
      const res = await GS.api('adminSplitBillDp', { id_tagihan: idTagihan, nominal_dp: v, dp_lunas: dpLunas, alasan: note });
      if (res.success) {
        GS.closeModal();
        GS.toast(res.message, 'success');
        await GS.refreshAdmin(true);
      } else {
        goBtn.disabled = false;
        goBtn.textContent = 'Terbitkan DP & Pelunasan';
        GS.toast(res.message || 'Gagal menerbitkan mode DP.', 'error');
      }
    };
  };

  GS.admEditNominal = function (idTagihan) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    const isDp = String(b.catatan || '').indexOf('DP Booking') === 0;
    GS.openModal(
      'Edit Nominal &amp; Jenis — ' + b.id_tagihan,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong> — ' + GS.esc(b.nama_penghuni) + '</div>' +
        '<div>' + GS.esc(b.jenis_tagihan) + ' • Saat ini <strong>' + GS.rp(b.nominal_tagihan) + '</strong> ' + GS.statusBadge(b.status_bayar) + '</div>' +
      '</div>' +
      '<div class="field"><label>Jenis Tagihan</label><input id="en-jenis" class="input" value="' + GS.esc(b.jenis_tagihan || '') + '" placeholder="Misal: Pelunasan Sewa Bulanan">' +
        '<div class="flex gap-xs flex-wrap" style="margin-top:6px">' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById(\'en-jenis\').value=\'Pelunasan Sewa Bulanan\'">Pelunasan Sewa Bulanan</button>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById(\'en-jenis\').value=\'DP Sewa Bulanan\'">DP Sewa Bulanan</button>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById(\'en-jenis\').value=\'Sewa Bulanan\'">Sewa Bulanan</button>' +
        '</div>' +
      '</div>' +
      '<div class="field"><label>Nominal Baru (Rp)</label><input id="en-nom" type="number" min="1" class="input" value="' + (Number(b.nominal_tagihan) || 0) + '"></div>' +
      '<div class="field"><label>Alasan (wajib)</label><input id="en-alasan" class="input" placeholder="Misal: ubah label pelunasan / koreksi nominal"></div>' +
      '<div style="background:var(--secondary-tint);border-radius:10px;padding:10px 12px;font-size:12.5px;color:var(--primary)">' +
        (isDp ? 'Ini tagihan <strong>DP Booking</strong>: sisa pelunasan, tampilan penghuni, kwitansi QR, dan laporan keuangan ikut menyesuaikan otomatis. ' : 'Tampilan penghuni, kwitansi QR (jika Lunas), dan laporan keuangan ikut menyesuaikan. ') +
        'Kwitansi QR lama yang sudah dicetak/dikirim menjadi tidak valid. Perubahan tercatat di Log Aktivitas.' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      '<button type="button" class="btn btn-primary" id="btn-en-go">Simpan Koreksi</button>'
    );
    document.getElementById('btn-en-go').onclick = async function () {
      const jenisBaru = document.getElementById('en-jenis').value.trim();
      const nom = Math.round(Number(document.getElementById('en-nom').value) || 0);
      const alasan = document.getElementById('en-alasan').value.trim();
      if (!jenisBaru) return GS.toast('Jenis tagihan tidak boleh kosong.', 'warning');
      if (nom <= 0) return GS.toast('Nominal baru harus lebih dari 0.', 'warning');
      if (alasan.length < 3) return GS.toast('Alasan wajib diisi.', 'warning');
      this.disabled = true;
      const res = await GS.api('adminEditBillNominal', { id_tagihan: idTagihan, nominal_baru: nom, jenis_baru: jenisBaru, alasan: alasan });
      if (res.success) {
        GS.closeModal();
        GS.toast(res.message, 'success');
        await GS.refreshAdmin(true);
      } else {
        this.disabled = false;
        GS.toast(res.message || 'Gagal mengoreksi nominal.', 'error');
      }
    };
  };

  GS.admUnmarkPaid = function (idTagihan) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    GS.openModal(
      'Batalkan Status Lunas — ' + b.id_tagihan,
      '<div style="background:var(--surface);border-radius:10px;padding:12px 14px;font-size:13px;margin-bottom:14px">' +
        '<div><strong>Kamar ' + GS.esc(b.no_kamar) + '</strong> — ' + GS.esc(b.nama_penghuni) + '</div>' +
        '<div>' + GS.esc(b.jenis_tagihan) + ' • <strong>' + GS.rp(b.nominal_tagihan) + '</strong></div>' +
      '</div>' +
      '<div style="background:var(--st-over-surf);border:1px solid var(--st-over-bdr);border-radius:10px;padding:10px 12px;font-size:12.5px;color:#991B1B;margin-bottom:14px">' +
        'Tagihan akan kembali ke <strong>' + (b.url_bukti_bayar ? 'Menunggu Verifikasi' : 'Belum Lunas') + '</strong>, Kwitansi QR dicabut, dan Total Pemasukan di Laporan berkurang. Tindakan ini tercatat di Log Aktivitas.' +
      '</div>' +
      '<div class="field"><label>Alasan (wajib)</label><input id="um-alasan" class="input" placeholder="Misal: Salah klik, user belum transfer"></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      '<button type="button" class="btn btn-danger" id="btn-um-go">↩ Ya, Batalkan Lunas</button>'
    );
    document.getElementById('btn-um-go').onclick = async function () {
      const alasan = document.getElementById('um-alasan').value.trim();
      if (alasan.length < 3) return GS.toast('Alasan wajib diisi.', 'warning');
      this.disabled = true;
      const res = await GS.api('adminUnmarkBillPaid', { id_tagihan: idTagihan, alasan: alasan });
      if (res.success) {
        GS.closeModal();
        GS.toast(res.message, 'success');
        await GS.refreshAdmin(true);
      } else {
        this.disabled = false;
        GS.toast(res.message || 'Gagal membatalkan status Lunas.', 'error');
      }
    };
  };

  GS.admMarkPaid = async function (idTagihan) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (b && !confirm('Tandai LUNAS?\n\nKamar ' + b.no_kamar + ' — ' + b.nama_penghuni + '\n' + b.jenis_tagihan + ': ' + GS.rp(b.nominal_tagihan) + '\n\nPastikan uang sudah benar-benar diterima.')) return;
    // Optimistic UI 0ms! Langsung tandai Lunas & hitung ulang KPI seketika
    if (b) { b.status_bayar = 'Lunas'; b.tgl_lunas = new Date().toISOString(); }
    GS.recomputeAdminKpi();
    GS.renderAdminPanel(location.hash.split('/')[2] || 'pantauan');

    const res = await GS.api('adminMarkBillPaid', { id_tagihan: idTagihan });
    if (res.success) {
      if (b && res.data && res.data.qr_token_hmac) b.qr_token_hmac = res.data.qr_token_hmac;
      GS.toast(res.message, 'success');
      GS.refreshAdmin(false);
    } else {
      GS.toast(res.message, 'error');
      GS.refreshAdmin(true);
    }
  };

  GS.admSendWaReminder = async function (idTagihan) {
    const adm = getAdm_();
    const b = (adm.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    const u = (adm.users || []).find(function (x) { return x.id_user === b.id_user || String(x.no_kamar_aktif) === String(b.no_kamar); }) || {};
    if (b.status_bayar === 'Lunas') {
      const paidMsg = 'Halo Kak ' + b.nama_penghuni + ', terima kasih! Pembayaran tagihan Kamar ' + b.no_kamar + ' (' + b.jenis_tagihan + ' — ' + GS.fmtPeriode(b.periode_bulan) + ') sebesar ' + GS.rp(b.nominal_tagihan) + ' (Invoice: ' + b.id_tagihan + ') telah kami konfirmasi LUNAS. Kwitansi QR resmi sudah dapat diunduh di Portal Penghuni Grand Sujiva.';
      window.open(GS.waLink(u.no_wa || adm.settings.WA_ADMIN, paidMsg), '_blank');
      return GS.toast('Konfirmasi Lunas via WA terbuka.', 'success');
    }
    const d = GS.daysUntil(b.jatuh_tempo);
    const h7Tpl = adm.settings.TEMPLATE_WA_H7 || (adm.settings.TEMPLATE_WA_H3 ? String(adm.settings.TEMPLATE_WA_H3).replace(/3 hari/gi, '7 hari') : '');
    const tpl = (d !== null && d <= 0 ? adm.settings.TEMPLATE_WA_H0 : h7Tpl) || 'Halo Kak {nama}, pengingat ramah dari Grand Sujiva. Tagihan Kamar {kamar} periode {periode} sebesar {nominal} akan jatuh tempo pada {jatuh_tempo}. Terima kasih.';
    const msg = tpl.replace(/\{nama\}/g, b.nama_penghuni).replace(/\{kamar\}/g, b.no_kamar).replace(/\{periode\}/g, b.periode_bulan).replace(/\{nominal\}/g, GS.rp(b.nominal_tagihan)).replace(/\{jatuh_tempo\}/g, GS.fmtDate(b.jatuh_tempo));
    window.open(GS.waLink(u.no_wa || adm.settings.WA_ADMIN, msg), '_blank');
    await GS.api('adminMarkReminderSent', { id_tagihan: idTagihan });
    GS.toast('Pengingat WA terbuka & dicatat.', 'info');
  };

  // ==========================================================================
  // MENU 8: KELUHAN PENGHUNI
  // ==========================================================================
  function renderAdmKeluhan_(el, adm) {
    const list = adm.complaints || [];
    el.innerHTML = (!list.length ? '<div class="empty-state"><p class="text-muted">Tidak ada laporan keluhan penghuni.</p></div>'
      : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Tiket &amp; Kamar</th><th>Kategori &amp; Deskripsi</th><th>Status</th><th>Tanggapan Admin</th><th>Aksi</th></tr></thead><tbody>' +
        list.map(function (c) {
          return '<tr><td><input type="checkbox" class="chk-row" value="' + GS.esc(c.id_keluhan) + '"></td><td><strong>' + GS.esc(c.id_keluhan) + '</strong><br>Kamar ' + GS.esc(c.no_kamar) + ' • ' + GS.esc(c.nama_penghuni) + '</td>' +
            '<td style="max-width:260px"><span class="badge badge-sand">' + GS.esc(c.kategori) + '</span><div style="margin-top:4px;font-size:12.5px">' + GS.esc(c.deskripsi) + '</div></td>' +
            '<td>' + GS.statusBadge(c.status) + '</td>' +
            '<td style="max-width:200px;font-size:12px">' + GS.esc(c.tanggapan_admin || '-') + '</td>' +
            '<td><div class="flex gap-xs flex-wrap">' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admReplyComplaint(\'' + GS.esc(c.id_keluhan) + '\')">Tindak Lanjut</button>' +
              '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelComplaint(\'' + GS.esc(c.id_keluhan) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' +
            '</div></td></tr>';
        }).join('') + '</tbody></table></div>');

    bindBulkTable_(el, {
      menu: 'tagihan', label: 'tagihan',
      onDeleteOne: function (id) { return GS.api('adminCancelBill', { id_tagihan: id, permanent: true }); }
    });
    bindBulkTable_(el, {
      menu: 'keluhan', label: 'keluhan',
      onDeleteOne: function (id) { return GS.api('adminComplaintAction', { id_keluhan: id, mode: 'DELETE' }); }
    });
  }
  GS.admDelComplaint = async function (id) {
    if (!confirm('Hapus permanen tiket keluhan ' + id + '?')) return;
    const adm = getAdm_();
    adm.complaints = (adm.complaints || []).filter(function (x) { return x.id_keluhan !== id; });
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('keluhan');
    const res = await GS.api('adminComplaintAction', { id_keluhan: id, mode: 'DELETE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };
  GS.admReplyComplaint = function (id) {
    const c = (getAdm_().complaints || []).find(function (x) { return x.id_keluhan === id; });
    if (!c) return;
    GS.openModal('Tindak Lanjut Keluhan ' + id,
      '<div class="field"><label>Status Progres</label><select id="rc-st" class="select">' + ['Dilaporkan', 'Diproses', 'Selesai'].map(function (s) { return '<option ' + (c.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Tanggapan untuk Penghuni</label><textarea id="rc-msg" class="textarea">' + GS.esc(c.tanggapan_admin || '') + '</textarea></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-rc-sv">Simpan</button>'
    );
    document.getElementById('btn-rc-sv').onclick = async function () {
      const st = document.getElementById('rc-st').value;
      const msg = document.getElementById('rc-msg').value;
      c.status = st; c.tanggapan_admin = msg;
      GS.recomputeAdminKpi();
      GS.closeModal();
      GS.renderAdminPanel('keluhan');
      const res = await GS.api('adminComplaintAction', { id_keluhan: id, status: st, tanggapan_admin: msg });
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };

  // ==========================================================================
  // MENU 8B: MASUKAN PENGEMBANGAN DARI PENGHUNI
  // ==========================================================================
  const MASUKAN_STATUS_ = ['Baru', 'Dibaca', 'Dipertimbangkan', 'Dikerjakan', 'Selesai', 'Ditolak'];
  function renderAdmMasukan_(el, adm) {
    const all = adm.feedbacks || [];
    const tabs = [
      { id: 'baru', label: 'Perlu Ditinjau', fn: function (f) { return f.status === 'Baru'; } },
      { id: 'proses', label: 'Dalam Proses', fn: function (f) { return ['Dibaca', 'Dipertimbangkan', 'Dikerjakan'].indexOf(f.status) > -1; } },
      { id: 'selesai', label: 'Selesai / Ditolak', fn: function (f) { return f.status === 'Selesai' || f.status === 'Ditolak'; } },
      { id: 'semua', label: 'Semua', fn: function () { return true; } }
    ];
    let cur = admState.masukanTab || 'baru';
    if (!tabs.some(function (t) { return t.id === cur; })) cur = 'baru';
    const tabDef = tabs.find(function (t) { return t.id === cur; });
    const list = all.filter(tabDef.fn);

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md"><div><h3 style="margin:0">Masukan Pengembangan Penghuni</h3><span class="text-muted" style="font-size:12.5px">Ide &amp; saran dari penghuni berkamar aktif untuk pengembangan aplikasi dan fasilitas.</span></div></div>' +
      '<div class="flex gap-xs flex-wrap mb-md">' +
        tabs.map(function (t) {
          const n = all.filter(t.fn).length;
          return '<button type="button" class="btn btn-sm ' + (t.id === cur ? 'btn-primary' : 'btn-outline') + '" data-mtab="' + t.id + '">' + t.label + ' <span style="opacity:.75">(' + n + ')</span></button>';
        }).join('') +
      '</div>' +
      (!list.length
        ? '<div class="empty-state"><p class="text-muted">Tidak ada masukan pada tab ini.</p></div>'
        : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Pengirim</th><th>Masukan</th><th>Status</th><th>Tanggapan Admin</th><th>Aksi</th></tr></thead><tbody>' +
          list.map(function (f) {
            return '<tr><td><input type="checkbox" class="chk-row" value="' + GS.esc(f.id_masukan) + '"></td><td><strong>' + GS.esc(f.nama_penghuni) + '</strong><br><span class="text-muted" style="font-size:12px">Kamar ' + GS.esc(f.no_kamar) + '</span><br><span class="text-muted" style="font-size:11px">' + GS.fmtDateTime(f.created_at) + '</span></td>' +
              '<td style="max-width:320px"><span class="badge badge-sand">' + GS.esc(f.kategori) + '</span><div style="margin-top:4px;font-weight:700;font-size:13px">' + GS.esc(f.judul) + '</div><div style="margin-top:2px;font-size:12.5px;white-space:pre-wrap">' + GS.esc(f.isi) + '</div></td>' +
              '<td>' + GS.statusBadge(f.status) + '</td>' +
              '<td style="max-width:200px;font-size:12px">' + GS.esc(f.tanggapan_admin || '-') + '</td>' +
              '<td><div class="flex gap-xs flex-wrap">' +
                '<button type="button" class="btn btn-primary btn-sm" onclick="GS.admReplyFeedback(\'' + GS.esc(f.id_masukan) + '\')">Tanggapi</button>' +
                '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelFeedback(\'' + GS.esc(f.id_masukan) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' +
              '</div></td></tr>';
          }).join('') + '</tbody></table></div>') +
      '<div class="card mt-lg"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
          '<div><h3 style="margin:0">Ulasan Warga Grand Sujiva (Tampil di Beranda)</h3><span class="text-muted" style="font-size:12.5px">Kelola ulasan penghuni yang tampil pada 5 kotak ulasan di atas katalog beranda.</span></div>' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal()">+ Tambah Ulasan</button>' +
        '</div>' +
        (!(adm.reviews || []).length
          ? '<p class="text-muted" style="font-size:13px;margin:0">Belum ada ulasan warga.</p>'
          : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Warga &amp; Asal</th><th>Bintang &amp; Kesan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            (adm.reviews || []).map(function (r) {
              const aktif = r.is_aktif !== false && String(r.is_aktif).toLowerCase() !== 'false';
              const st = Math.min(5, Math.max(1, Number(r.rating) || 5));
              return '<tr>' +
                '<td><strong>' + GS.esc(r.nama) + '</strong><br><span class="text-muted" style="font-size:12px">' + GS.esc(r.asal) + '</span></td>' +
                '<td style="max-width:340px"><div style="color:#D97706;font-size:13px">' + '★'.repeat(st) + '☆'.repeat(5 - st) + '</div><div style="font-size:12.5px;margin-top:2px">' + GS.esc(r.kesan) + '</div></td>' +
                '<td>' + (aktif ? '<span class="badge badge-avail">Tampil</span>' : '<span class="badge badge-draft">Disembunyikan</span>') + '</td>' +
                '<td><div class="flex gap-xs flex-wrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admToggleReview(\'' + GS.esc(r.id_ulasan) + '\')">' + (aktif ? 'Sembunyikan' : 'Tampilkan') + '</button>' +
                  '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelReview(\'' + GS.esc(r.id_ulasan) + '\')">Hapus</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>') +
      '</div></div>';

    Array.prototype.forEach.call(el.querySelectorAll('[data-mtab]'), function (b) {
      b.onclick = function () { admState.masukanTab = b.getAttribute('data-mtab'); renderAdmMasukan_(el, adm); };
    });
    bindBulkTable_(el, {
      menu: 'masukan', label: 'masukan',
      onDeleteOne: function (id) { return GS.api('adminFeedbackAction', { id_masukan: id, mode: 'DELETE' }); }
    });
  }
  function renderAdmUlasan_(el, adm) {
    const reviews = adm.reviews || [];
    el.innerHTML =
      '<div class="card"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
          '<div><h3 style="margin:0">Ulasan Warga Grand Sujiva (' + reviews.length + ')</h3><span class="text-muted" style="font-size:12.5px">Pantau, tambah, sembunyikan, atau hapus ulasan yang tampil pada 5 kotak ulasan di beranda.</span></div>' +
          '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal()">+ Tambah Ulasan</button>' +
        '</div>' +
        (!reviews.length
          ? '<div class="empty-state"><p class="text-muted">Belum ada ulasan warga.</p></div>'
          : bulkBarHtml_() + '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Warga &amp; Asal</th><th>Bintang &amp; Kesan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            reviews.map(function (r) {
              const aktif = r.is_aktif !== false && String(r.is_aktif).toLowerCase() !== 'false';
              const st = Math.min(5, Math.max(1, Number(r.rating) || 5));
              return '<tr>' +
                '<td><input type="checkbox" class="chk-row" value="' + GS.esc(r.id_ulasan) + '"></td>' +
                '<td><strong>' + GS.esc(r.nama) + '</strong><br><span class="text-muted" style="font-size:12px">' + GS.esc(r.asal) + '</span><br><span class="text-muted" style="font-size:11px">' + GS.fmtDateTime(r.created_at) + '</span></td>' +
                '<td style="max-width:360px"><div style="color:#D97706;font-size:13px">' + '★'.repeat(st) + '☆'.repeat(5 - st) + '</div><div style="font-size:12.5px;margin-top:2px">' + GS.esc(r.kesan) + '</div></td>' +
                '<td>' + (aktif ? '<span class="badge badge-avail">Tampil</span>' : '<span class="badge badge-draft">Disembunyikan</span>') + '</td>' +
                '<td><div class="flex gap-xs flex-wrap">' +
                  '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admToggleReview(\'' + GS.esc(r.id_ulasan) + '\')">' + (aktif ? 'Sembunyikan' : 'Tampilkan') + '</button>' +
                  '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelReview(\'' + GS.esc(r.id_ulasan) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' +
                '</div></td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>') +
      '</div></div>';
    bindBulkTable_(el, {
      menu: 'ulasan', label: 'ulasan warga', refreshPublic: true,
      onDeleteOne: function (id) { return GS.api('adminReviewAction', { id_ulasan: id, mode: 'DELETE' }); }
    });
  }
  GS.admToggleReview = async function (id) {
    const adm = getAdm_();
    const r = (adm.reviews || []).find(function (x) { return x.id_ulasan === id; });
    if (r) r.is_aktif = !(r.is_aktif !== false && String(r.is_aktif).toLowerCase() !== 'false');
    GS.renderAdminPanel(admState.activeMenu === 'masukan' ? 'masukan' : 'ulasan');
    const res = await GS.api('adminReviewAction', { id_ulasan: id, mode: 'TOGGLE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };
  GS.admDelReview = async function (id) {
    if (!confirm('Hapus permanen ulasan ' + id + '?')) return;
    const adm = getAdm_();
    adm.reviews = (adm.reviews || []).filter(function (x) { return x.id_ulasan !== id; });
    GS.renderAdminPanel(admState.activeMenu === 'masukan' ? 'masukan' : 'ulasan');
    const res = await GS.api('adminReviewAction', { id_ulasan: id, mode: 'DELETE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };
  GS.admDelFeedback = async function (id) {
    if (!confirm('Hapus permanen masukan ' + id + '?')) return;
    const adm = getAdm_();
    adm.feedbacks = (adm.feedbacks || []).filter(function (x) { return x.id_masukan !== id; });
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('masukan');
    const res = await GS.api('adminFeedbackAction', { id_masukan: id, mode: 'DELETE' });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };
  GS.admReplyFeedback = function (id) {
    const f = (getAdm_().feedbacks || []).find(function (x) { return x.id_masukan === id; });
    if (!f) return;
    GS.openModal('Tanggapi Masukan ' + id,
      '<div style="background:var(--surface);border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:12px"><strong>' + GS.esc(f.judul) + '</strong><div style="margin-top:4px;white-space:pre-wrap">' + GS.esc(f.isi) + '</div><div class="text-muted" style="font-size:11.5px;margin-top:4px">' + GS.esc(f.nama_penghuni) + ' • Kamar ' + GS.esc(f.no_kamar) + ' • ' + GS.esc(f.kategori) + '</div></div>' +
      '<div class="field"><label>Status</label><select id="rf-st" class="select">' + MASUKAN_STATUS_.map(function (s) { return '<option ' + (f.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Tanggapan untuk Penghuni (Opsional)</label><textarea id="rf-msg" class="textarea" placeholder="Terima kasih atas masukannya...">' + GS.esc(f.tanggapan_admin || '') + '</textarea></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-rf-sv">Simpan</button>'
    );
    document.getElementById('btn-rf-sv').onclick = async function () {
      const st = document.getElementById('rf-st').value;
      const msg = document.getElementById('rf-msg').value;
      f.status = st; f.tanggapan_admin = msg;
      GS.recomputeAdminKpi();
      GS.closeModal();
      GS.renderAdminPanel('masukan');
      const res = await GS.api('adminFeedbackAction', { id_masukan: id, status: st, tanggapan_admin: msg });
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };

  // ==========================================================================
  // MENU 9: AKUN & TGL HUNI (TERMASUK KTP & KONTAK WALI PRIVAT)
  // ==========================================================================
  function renderAdmAkun_(el, adm) {
    const rawList = adm.users || [];
    const getStatusKey_ = function (u) {
      if (u.role === 'Admin') return 'Admin';
      if (u.no_kamar_aktif) return 'Terisi';
      return u.has_ktp ? 'Tidak Punya Kamar' : 'Menunggu';
    };
    const curTab = admState.akunFilter || 'Semua';
    const curQ = String(admState.akunSearch || '').trim().toLowerCase();
    const tabs = [
      { id: 'Semua', label: 'Semua' },
      { id: 'Terisi', label: 'Sudah Kamar (Terisi)' },
      { id: 'Tidak Punya Kamar', label: 'Sudah e-KTP (Belum Kamar)' },
      { id: 'Menunggu', label: 'Belum Upload e-KTP' },
      { id: 'Admin', label: 'Admin' }
    ];
    const list = rawList.filter(function (u) {
      if (curTab !== 'Semua' && getStatusKey_(u) !== curTab) return false;
      if (curQ) {
        const hay = [u.nama_lengkap, u.username, u.email, u.no_wa, u.no_kamar_aktif].join(' ').toLowerCase();
        if (hay.indexOf(curQ) === -1) return false;
      }
      return true;
    });
    const isDarurat = isDaruratAdmin_();
    const canDel = canDeleteUser_();
    const myId = currentAdminId_();
    const permBanner = isDarurat
      ? '<div style="background:linear-gradient(135deg,#FBF7EE,#F4EBD4);border:1px solid #C6A463;border-radius:12px;padding:11px 14px;margin-bottom:14px;font-size:12.5px;color:#3E331A;display:flex;align-items:flex-start;gap:10px">' +
          '<span style="color:#8F6C2B;margin-top:1px">' + GS.icon('shield', 16) + '</span>' +
          '<div><strong>Mode Root Admin Darurat:</strong> Hanya Anda yang dapat memberikan atau mencabut izin <strong>Hapus Direktori Akun</strong> pada akun Admin lain. Klik <strong>Detail / Edit</strong> pada akun Admin untuk mengaturnya.</div>' +
        '</div>'
      : (!canDel
          ? '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:var(--text-muted);display:flex;align-items:center;gap:8px">' +
              GS.icon('lock', 14) + ' <span>Akun Admin Anda beroperasi dalam mode standar (tanpa akses hapus akun). Izin hapus hanya dapat diaktifkan melalui <strong>admin.darurat</strong>.</span>' +
            '</div>'
          : '');
    el.innerHTML =
      '<div class="flex justify-between items-center flex-wrap gap-sm mb-md"><h3 style="margin:0">Direktori Akun, Tanggal Huni &amp; Identitas Privat</h3><div class="flex gap-xs items-center"><input id="adm-akun-q" class="input" style="max-width:220px;height:34px;font-size:12.5px" placeholder="Cari nama / kamar..." value="' + GS.esc(admState.akunSearch || '') + '"><button type="button" class="btn btn-primary btn-sm" onclick="GS.admEditUser(\'\')">' + GS.icon('plus', 15) + ' Tambah Akun</button></div></div>' +
      permBanner +
      '<div class="tabs mb-md">' + tabs.map(function (t) {
        const cnt = t.id === 'Semua' ? rawList.length : rawList.filter(function (u) { return getStatusKey_(u) === t.id; }).length;
        return '<button type="button" class="tab-btn ' + (curTab === t.id ? 'active' : '') + '" data-akun-tab="' + GS.esc(t.id) + '">' + GS.esc(t.label) + ' <span class="tab-count">' + cnt + '</span></button>';
      }).join('') + '</div>' +
      (!list.length
        ? '<div class="empty-state"><p class="text-muted">Tidak ada akun pada kelompok "' + GS.esc(curTab) + '".</p></div>'
        : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama, Username &amp; Email</th><th>No. WA</th><th>Status / Kamar</th><th>Peran</th><th>Tgl Mulai Huni</th><th>Wali, Identitas &amp; Kendaraan</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (u) {
        const docBadge = u.role === 'Admin'
          ? (u.can_delete_user
              ? '<span class="badge badge-avail">✓ Admin • Boleh Hapus Akun</span>'
              : '<span class="badge badge-draft">Admin Standar (Tanpa Hapus)</span>')
          : (u.has_ktp
              ? '<span class="badge badge-avail">✓ e-KTP Terverifikasi</span>' + (u.has_doc2 ? ' <span class="badge badge-sand">+Dok 2</span>' : '')
              : '<span class="badge badge-over">Belum Upload e-KTP</span>');
        const vehInfo = u.role !== 'Admin' && (u.plat_nomor || u.has_kendaraan)
          ? '<div style="margin-top:4px">' +
              (u.plat_nomor ? '<span class="badge badge-sand" style="font-family:monospace">Plat: ' + GS.esc(u.plat_nomor) + '</span> ' : '') +
              (u.has_kendaraan ? '<span class="badge badge-avail">✓ Foto Kendaraan</span>' : '') +
            '</div>'
          : '';
        const showDelBtn = canDel && String(u.id_user) !== myId;
        const peranBadge = u.role === 'Admin'
          ? 'Aktif'
          : (u.no_kamar_aktif ? 'Terisi' : (u.has_ktp ? 'Tidak Punya Kamar' : 'Menunggu'));
        return '<tr><td><strong>' + GS.esc(u.nama_lengkap) + '</strong>' + (u.username ? ' <span class="badge badge-sand">@' + GS.esc(u.username) + '</span>' : '') + '<br><span class="text-muted" style="font-size:11.5px">' + GS.esc(u.email) + '</span></td>' +
          '<td>+' + GS.esc(u.no_wa) + '</td>' +
          '<td>' + GS.statusBadge(peranBadge) + (u.no_kamar_aktif ? '<br><strong>Kamar ' + GS.esc(u.no_kamar_aktif) + '</strong>' : '') + '</td>' +
          '<td>' + GS.esc(u.role) + '</td>' +
          '<td>' + GS.fmtDate(u.tgl_mulai_huni) + '</td>' +
          '<td style="font-size:12px">' + GS.esc(u.nama_wali || '-') + ' (' + GS.esc(u.no_wa_wali || '-') + ')<br>' + docBadge + vehInfo + '</td>' +
          '<td><div class="flex gap-xs flex-wrap">' +
            '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditUser(\'' + GS.esc(u.id_user) + '\')">Detail / Edit</button>' +
            (showDelBtn ? '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelUser(\'' + GS.esc(u.id_user) + '\')">' + GS.icon('trash', 13) + ' Hapus</button>' : '') +
          '</div></td></tr>';
      }).join('') + '</tbody></table></div>');
    Array.prototype.forEach.call(el.querySelectorAll('[data-akun-tab]'), function (tb) {
      tb.onclick = function () {
        admState.akunFilter = tb.getAttribute('data-akun-tab');
        renderAdmAkun_(el, adm);
      };
    });
    const aqEl = document.getElementById('adm-akun-q');
    if (aqEl) {
      aqEl.oninput = function () {
        admState.akunSearch = aqEl.value;
        const pos = aqEl.selectionStart;
        renderAdmAkun_(el, adm);
        const aqNew = document.getElementById('adm-akun-q');
        if (aqNew) { aqNew.focus(); try { aqNew.setSelectionRange(pos, pos); } catch (e) {} }
      };
    }
  }
  GS.admDelUser = async function (id) {
    if (!canDeleteUser_()) {
      GS.toast('Akses ditolak: Akun Admin Anda tidak memiliki izin menghapus direktori akun. Hubungi admin.darurat.', 'error');
      return;
    }
    if (String(id) === currentAdminId_()) {
      GS.toast('Tidak dapat menghapus akun yang sedang aktif Anda gunakan.', 'error');
      return;
    }
    const adm = getAdm_();
    const u = (adm.users || []).find(function (x) { return x.id_user === id; });
    if (!u) return;
    if (!confirm('Hapus permanen akun "' + u.nama_lengkap + '" (' + u.email + ')?')) return;
    let freeRoom = false;
    if (u.no_kamar_aktif) {
      freeRoom = confirm('Akun ini terdaftar di Kamar ' + u.no_kamar_aktif + '. Ubah status Kamar ' + u.no_kamar_aktif + ' kembali menjadi Kosong juga?');
    }
    // Optimistic UI 0ms! Langsung hapus dari tabel seketika
    adm.users = (adm.users || []).filter(function (x) { return x.id_user !== id; });
    if (freeRoom && u.no_kamar_aktif) {
      const rm = (adm.rooms || []).find(function (r) { return String(r.no_kamar) === String(u.no_kamar_aktif); });
      if (rm) { rm.status = 'Kosong'; rm.hold_expired_at = ''; }
    }
    GS.recomputeAdminKpi();
    GS.closeModal();
    GS.renderAdminPanel('akun');

    const res = await GS.api('adminDeleteUser', { id_user: id, free_room: freeRoom });
    if (res.success) {
      GS.toast(res.message, 'success');
      GS.refreshAdmin(false);
      if (freeRoom) GS.refreshPublic(false);
    } else {
      GS.toast(res.message || 'Gagal menghapus akun.', 'error');
      GS.refreshAdmin(true);
    }
  };
  GS.admPreviewPhoto = function (url, title) {
    if (!url) return;
    const old = document.getElementById('gs-adm-photo-lb');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const lb = document.createElement('div');
    lb.id = 'gs-adm-photo-lb';
    lb.style.cssText = 'position:fixed;inset:0;z-index:10020;background:rgba(10,20,16,0.88);backdrop-filter:blur(4px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;gap:12px;';
    lb.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;max-width:680px;color:#fff">' +
        '<strong style="font-size:15px">' + GS.esc(title || 'Foto Profil Penghuni') + '</strong>' +
        '<button type="button" id="gs-lb-close" style="background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.3);color:#fff;border-radius:999px;padding:5px 14px;font-size:13px;font-weight:700;cursor:pointer">✕ Tutup</button>' +
      '</div>' +
      '<img src="' + GS.esc(url) + '" alt="Foto Ukuran Asli" style="max-width:min(94vw,680px);max-height:80vh;border-radius:14px;object-fit:contain;box-shadow:0 20px 50px rgba(0,0,0,0.5);background:#111">' +
      '<a href="' + GS.esc(url) + '" target="_blank" rel="noopener" style="color:#EBD29B;font-size:12.5px;font-weight:600;text-decoration:underline">Buka Gambar di Tab Baru ↗</a>';
    lb.onclick = function (e) { if (e.target === lb || e.target.id === 'gs-lb-close') lb.parentNode && lb.parentNode.removeChild(lb); };
    document.body.appendChild(lb);
  };

  GS.admEditUser = function (id) {
    const u = (getAdm_().users || []).find(function (x) { return x.id_user === id; }) || { id_user: '', nama_lengkap: '', username: '', email: '', no_wa: '', role: 'Penghuni', can_delete_user: false, no_kamar_aktif: '', tgl_mulai_huni: '', plat_nomor: '', url_foto_kendaraan: '', has_kendaraan: false, nama_wali: '', no_wa_wali: '' };
    const isAdminRole = u.role === 'Admin';
    const isDarurat = isDaruratAdmin_();
    const showModalDelBtn = id && canDeleteUser_() && String(u.id_user) !== currentAdminId_();
    const kd = (u.ktp_data && typeof u.ktp_data === 'object') ? u.ktp_data : {};
    const activeK = id ? (getAdm_().contracts || []).find(function (c) { return String(c.id_user) === String(u.id_user) && c.status_kontrak !== 'Selesai'; }) : null;
    const rawNik = String(kd.nik || u.nik_ktp || '').replace(/[^\d]/g, '');
    const ttlAdm = [kd.tempat_lahir, kd.tgl_lahir].filter(Boolean).join(', ');
    const domAdm = [kd.kab_kota || kd.kecamatan || kd.alamat, kd.provinsi].filter(Boolean).join(', ');
    const initials = String(u.nama_lengkap || 'U').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || 'U';
    const profileHeaderHtml = id
      ? '<div style="display:flex;align-items:center;gap:14px;background:var(--surface);border:1px solid var(--outline);border-radius:14px;padding:12px 14px;margin-bottom:14px">' +
          (u.foto_profil_url
            ? '<img src="' + GS.esc(u.foto_profil_url) + '" alt="Foto Profil" title="Klik untuk melihat ukuran penuh" onclick="GS.admPreviewPhoto(\'' + GS.esc(u.foto_profil_url) + '\', \'Foto Profil — ' + GS.esc(u.nama_lengkap || '') + '\')" style="width:64px;height:64px;border-radius:999px;object-fit:cover;border:2.5px solid #0D3B2E;flex-shrink:0;box-shadow:0 2px 8px rgba(13,59,46,0.18);cursor:zoom-in">'
            : '<div style="width:64px;height:64px;border-radius:999px;background:#0D3B2E;color:#D4A853;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;flex-shrink:0;border:2px solid #D4A853">' + GS.esc(initials) + '</div>') +
          '<div style="min-width:0;flex:1">' +
            '<div style="font-weight:700;font-size:15.5px;color:var(--ink)">' + GS.esc(u.nama_lengkap || '-') + '</div>' +
            '<div class="text-muted" style="font-size:12.5px">' +
              (u.username ? '@' + GS.esc(u.username) + ' • ' : '') +
              GS.esc(u.role || 'Calon') +
              (u.no_kamar_aktif ? ' • <strong>Kamar ' + GS.esc(u.no_kamar_aktif) + '</strong>' : '') +
            '</div>' +
            '<div style="margin-top:4px">' +
              (u.foto_profil_url ? '<span class="badge badge-avail">✓ Foto Profil Terpasang</span>' : '<span class="badge badge-draft">Belum Ada Foto Profil</span>') +
            '</div>' +
          '</div>' +
        '</div>'
      : '';
    const eSujivaAdmHtml = (id && !isAdminRole && typeof GS.renderLuxuryIdCardHtml === 'function')
      ? '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:14px;padding:12px 14px;margin-bottom:14px">' +
          '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
            '<strong style="font-size:13px;color:var(--primary)">E-Sujiva — Kartu Identitas Digital</strong>' +
            '<span class="badge badge-promo">E-Sujiva Pass</span>' +
          '</div>' +
          GS.renderLuxuryIdCardHtml({
            cardId: 'adm-eu-idcard',
            qrSlotId: 'adm-eu-qr-slot',
            allowEye: false,
            verified: !!(u.has_ktp || u.ktp_verified || kd.nik),
            unitTxt: u.no_kamar_aktif ? ('KAMAR ' + u.no_kamar_aktif) : (u.has_ktp ? 'CALON TERVERIFIKASI' : 'AKUN TERDAFTAR'),
            idUser: u.id_user || 'GS-MEMBER',
            nama: ((kd && kd.nama) || u.nama_lengkap || 'PENGHUNI GRAND SUJIVA').toUpperCase(),
            nikDisplay: rawNik || 'BELUM TERPINDAI',
            ttl: ttlAdm || '-',
            validTxt: !(u.has_ktp || u.ktp_verified || kd.nik) ? '-' : ((u.created_at || u.tgl_mulai_huni) ? ('Sejak ' + GS.fmtDate(u.created_at || u.tgl_mulai_huni)) : 'Aktif'),
            domisili: domAdm || 'Menunggu scan e-KTP',
            plat: u.plat_nomor || 'Tidak ada'
          }) +
        '</div>'
      : '';
    const adminPermHtml = isDarurat
      ? '<div id="eu-adm-perm-wrap" class="' + (isAdminRole ? '' : 'hidden') + '" style="background:linear-gradient(135deg,#FBF7EE,#F5EEDB);border:1px solid #C6A463;border-radius:12px;padding:12px 14px;margin-bottom:14px">' +
          '<div style="font-size:11.5px;font-weight:700;color:#8F6C2B;text-transform:uppercase;margin-bottom:8px;display:flex;align-items:center;gap:6px">' + GS.icon('shield', 13) + ' Hak Akses Khusus Admin (Kontrol Admin Darurat)</div>' +
          '<label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;font-size:13px;font-weight:600;color:#1D2A24">' +
            '<input id="eu-del-perm" type="checkbox" ' + (u.can_delete_user ? 'checked' : '') + ' style="width:17px;height:17px;margin-top:2px;accent-color:#154233">' +
            '<span>Izinkan Hapus Direktori Akun<br><span style="font-weight:400;font-size:11.5px;color:#5D5544">Jika dicentang, akun Admin ini akan melihat tombol Hapus &amp; dapat menghapus akun di menu Akun &amp; Tgl Huni.</span></span>' +
          '</label>' +
        '</div>'
      : '';
    GS.openModal(id ? 'Kelola Akun — ' + u.nama_lengkap : 'Tambah Akun Baru',
      profileHeaderHtml +
      eSujivaAdmHtml +
      '<div class="form-grid-2"><div class="field"><label>Nama Lengkap</label><input id="eu-nm" class="input" value="' + GS.esc(u.nama_lengkap) + '"></div><div class="field"><label>Username (untuk Login)</label><input id="eu-un" class="input" placeholder="contoh: syifa101" value="' + GS.esc(u.username || '') + '"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Email <span class="text-muted" style="font-weight:400">(Opsional jika isi Username)</span></label><input id="eu-em" class="input" ' + (id && u.email && !String(u.email).endsWith('@grandsujiva.local') ? 'readonly' : '') + ' placeholder="nama@email.com" value="' + GS.esc(String(u.email || '').endsWith('@grandsujiva.local') ? '' : (u.email || '')) + '"></div><div class="field"><label>No. WA</label><input id="eu-wa" class="input" placeholder="08xxxxxxxxxx" value="' + GS.esc(u.no_wa) + '"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Peran</label><select id="eu-rl" class="select">' + ['Penghuni', 'Calon', 'Admin'].map(function (r) { return '<option ' + (u.role === r ? 'selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div><div class="field"><label>Kamar Aktif</label><input id="eu-km" class="input" value="' + GS.esc(u.no_kamar_aktif) + '" placeholder="101"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Tanggal Mulai Huni</label><input id="eu-tg" type="date" class="input" value="' + GS.esc(String(u.tgl_mulai_huni || '').slice(0, 10)) + '"></div><div class="field"><label>' + (id ? 'Reset Sandi (Opsional)' : 'Kata Sandi Awal') + '</label><input id="eu-ps" type="password" class="input" placeholder="Min. 6 karakter"></div></div>' +
      adminPermHtml +
      '<div id="eu-veh-wrap" class="' + (isAdminRole ? 'hidden' : '') + '" style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:14px">' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:8px">' + GS.icon('camera', 13) + ' Informasi Kendaraan Penghuni / Calon</div>' +
        '<div class="field"><label>Plat Nomor Kendaraan</label><input id="eu-plat" class="input" style="text-transform:uppercase" placeholder="Contoh: N 1234 AB" value="' + GS.esc(u.plat_nomor || '') + '"></div>' +
        '<div class="field" style="margin-bottom:0"><label>Unggah / Foto Kendaraan ' + (u.has_kendaraan || u.url_foto_kendaraan ? '<span class="badge badge-avail">✓ Tersimpan</span>' : '<span class="badge badge-draft">Opsional</span>') + '</label>' +
          GS.mediaInputHtml({ id: 'eu-kend', accept: 'image/*', hint: 'Bisa pilih file atau langsung foto kendaraan dengan kamera.' }) +
        '</div>' +
      '</div>' +
      (u.ktp_data || u.nik_ktp
        ? (function () {
            const kd = u.ktp_data || {};
            const ttl = [kd.tempat_lahir, kd.tgl_lahir].filter(Boolean).join(', ');
            const alm = [kd.alamat, kd.rt_rw ? ('RT/RW ' + kd.rt_rw) : '', kd.kel_desa, kd.kecamatan, kd.kab_kota, kd.provinsi].filter(Boolean).join(', ');
            return '<div style="background:var(--st-avail-bg);border:1px solid var(--st-avail-tx);border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:12.5px">' +
              '<div style="font-weight:700;color:var(--primary);text-transform:uppercase;font-size:11.5px;margin-bottom:6px">' + GS.icon('shield', 13) + ' Data e-KTP Terverifikasi (Auto-Scan AI)</div>' +
              '<div><strong>NIK:</strong> <span class="tabular-nums">' + GS.esc(kd.nik || u.nik_ktp || '-') + '</span></div>' +
              (kd.nama ? '<div><strong>Nama KTP:</strong> ' + GS.esc(kd.nama) + '</div>' : '') +
              (ttl ? '<div><strong>TTL:</strong> ' + GS.esc(ttl) + (kd.jenis_kelamin ? ' • ' + GS.esc(kd.jenis_kelamin) : '') + '</div>' : '') +
              (alm ? '<div><strong>Alamat KTP:</strong> ' + GS.esc(alm) + '</div>' : '') +
              ((kd.agama || kd.status_perkawinan || kd.pekerjaan) ? '<div><strong>Lainnya:</strong> ' + GS.esc([kd.agama, kd.status_perkawinan, kd.pekerjaan].filter(Boolean).join(' • ')) + '</div>' : '') +
            '</div>';
          })()
        : '') +
      '<div class="flex gap-xs flex-wrap mb-sm">' +
        (u.url_ktp_ktm ? '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.admLoadPrivateImg(\'' + GS.esc(u.url_ktp_ktm) + '\',\'eu-ktp-box\')">' + GS.icon('lock', 14) + ' Lihat Dok 1 (KTP)</button>' : '') +
        (u.url_doc2 ? '<button type="button" class="btn btn-outline-gold btn-sm" onclick="GS.admLoadPrivateImg(\'' + GS.esc(u.url_doc2) + '\',\'eu-ktp-box\')">' + GS.icon('lock', 14) + ' Lihat Dok 2 (Pendukung)</button>' : '') +
        (u.url_foto_kendaraan ? '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admLoadPrivateImg(\'' + GS.esc(u.url_foto_kendaraan) + '\',\'eu-ktp-box\')">' + GS.icon('camera', 14) + ' Lihat Foto Kendaraan</button>' : '') +
      '</div><div id="eu-ktp-box" class="mb-sm"></div>',
      (showModalDelBtn ? '<button type="button" class="btn btn-outline-danger" style="margin-right:auto" onclick="GS.admDelUser(\'' + GS.esc(u.id_user) + '\')">' + GS.icon('trash', 14) + ' Hapus Akun</button>' : '') +
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-eu-sv">Simpan Akun</button>'
    );

    const admQrEl = document.getElementById('adm-eu-qr-slot');
    if (admQrEl && typeof GS.renderQrInto === 'function') {
      const baseUrl = window.location.origin + window.location.pathname;
      const qrText = u.id_qr_url || (baseUrl + '#/verifikasi?type=IDENTITAS&id=' + encodeURIComponent(u.id_user || '') + '&sig=' + encodeURIComponent(u.id_qr_sig || ''));
      GS.renderQrInto(admQrEl, qrText, 78);
    }
    if (typeof GS.initIdCardCarousel === 'function') {
      GS.initIdCardCarousel('adm-eu-idcard', { autoPreview: false });
    }

    const euRl = document.getElementById('eu-rl');
    const euVehWrap = document.getElementById('eu-veh-wrap');
    const euAdmPermWrap = document.getElementById('eu-adm-perm-wrap');
    if (euRl) {
      euRl.onchange = function () {
        const isAdm = euRl.value === 'Admin';
        if (euVehWrap) euVehWrap.classList.toggle('hidden', isAdm);
        if (euAdmPermWrap) euAdmPermWrap.classList.toggle('hidden', !isAdm);
      };
    }
    const euKendMedia = GS.bindMediaInput('eu-kend', null, { cameraTitle: 'Foto Kendaraan Penghuni', facingMode: 'environment', maxW: 1000, quality: 0.76 });

    document.getElementById('btn-eu-sv').onclick = async function () {
      await euKendMedia.waitReady();
      const roleVal = document.getElementById('eu-rl').value;
      const kendB64 = roleVal === 'Admin' ? '' : euKendMedia.getValue();
      const payload = {
        id_user: u.id_user,
        nama_lengkap: document.getElementById('eu-nm').value,
        username: document.getElementById('eu-un').value.trim().toLowerCase(),
        email: document.getElementById('eu-em').value,
        no_wa: document.getElementById('eu-wa').value,
        role: roleVal,
        no_kamar_aktif: document.getElementById('eu-km').value,
        tgl_mulai_huni: document.getElementById('eu-tg').value,
        plat_nomor: roleVal === 'Admin' ? '' : document.getElementById('eu-plat').value.trim().toUpperCase(),
        kendaraan_base64: kendB64
      };
      if (isDarurat) {
        const delChk = document.getElementById('eu-del-perm');
        payload.can_delete_user = roleVal === 'Admin' && !!(delChk && delChk.checked);
      }
      const ps = document.getElementById('eu-ps').value;
      if (id && ps) payload.reset_password = ps; else if (!id) payload.password = ps;

      // Optimistic UI 0ms untuk edit akun (kecuali jika sedang upload foto baru agar tunggu Drive selesai)
      const adm = getAdm_();
      if (id && !kendB64) {
        Object.assign(u, payload);
        GS.recomputeAdminKpi();
        GS.closeModal();
        GS.renderAdminPanel('akun');
      } else {
        this.disabled = true; this.textContent = kendB64 ? 'Mengunggah foto...' : 'Menyimpan...';
      }

      const res = await GS.api('adminSaveUser', payload);
      if (res.success) {
        if (!id && res.data) {
          adm.users = (adm.users || []).concat([res.data]);
          GS.recomputeAdminKpi();
          GS.closeModal();
          GS.renderAdminPanel('akun');
        } else if (id && kendB64) {
          Object.assign(u, payload, { has_kendaraan: true, url_foto_kendaraan: (res.data && res.data.url_foto_kendaraan) || u.url_foto_kendaraan });
          GS.recomputeAdminKpi();
          GS.closeModal();
          GS.renderAdminPanel('akun');
        }
        GS.toast(res.message, 'success');
        const targetUid = id || (res.data && res.data.id_user) || '';
        if (payload.no_kamar_aktif && targetUid) {
          const rm = (adm.rooms || []).find(function (x) { return String(x.no_kamar) === String(payload.no_kamar_aktif); });
          const cRes = await GS.api('adminContractAction', {
            mode: 'ASSIGN_MANUAL',
            id_user: targetUid,
            no_kamar: payload.no_kamar_aktif,
            tgl_mulai: payload.tgl_mulai_huni || '',
            durasi_bulan: 1,
            harga_flat_bulanan: rm ? (rm.harga_promo || rm.harga_asli || 0) : 0
          });
          if (!cRes || !cRes.success) GS.toast((cRes && cRes.message) || 'Gagal menyinkronkan kontrak aktif.', 'error');
          GS.refreshAdmin(true);
        } else {
          GS.refreshAdmin(false);
        }
      } else {
        GS.toast(res.message, 'error');
        if (!id || kendB64) { this.disabled = false; this.textContent = 'Simpan Akun'; }
        else GS.refreshAdmin(true);
      }
    };
  };

  // ==========================================================================
  // MENU 10, 11, 12, 14: CMS (BANNER, TEMPAT KEBUTUHAN, PENGUMUMAN, TATA TERTIB)
  // ==========================================================================
  function renderAdmBanner_(el, adm) {
    const s = adm.settings || {};
    let heroB64 = '', promoB64 = '';
    el.innerHTML = '<div class="card"><div class="card-body"><form id="form-banner">' +
      '<h3 style="margin:0 0 14px">Banner Hero &amp; Promo Landing Page</h3>' +
      '<div class="field"><label>Judul Hero Utama</label><input id="bn-h1" class="input" value="' + GS.esc(s.HERO_HEADLINE || '') + '"></div>' +
      '<div class="field"><label>Subjudul Hero</label><input id="bn-sub" class="input" value="' + GS.esc(s.HERO_SUBTITLE || '') + '"></div>' +
      '<div class="form-grid-2"><div class="field"><label>Teks Tombol Utama</label><input id="bn-cta" class="input" value="' + GS.esc(s.HERO_CTA_TEXT || 'Jelajahi 42 Kamar') + '"></div><div class="field"><label>Unggah Foto Hero Baru (Opsional)</label><input id="bn-himg" type="file" accept="image/*" class="input" style="padding-top:7px"></div></div>' +
      '<div class="field"><label>Judul Banner Promo Tengah</label><input id="bn-pt" class="input" value="' + GS.esc(s.PROMO_BANNER_TITLE || '') + '"></div>' +
      '<div class="field"><label>Subjudul Banner Promo</label><input id="bn-ps" class="input" value="' + GS.esc(s.PROMO_BANNER_SUBTITLE || '') + '"></div>' +
      '<div class="field"><label>Unggah Foto Banner Promo (Opsional)</label><input id="bn-pimg" type="file" accept="image/*" class="input" style="padding-top:7px"></div>' +
      '<button type="submit" class="btn btn-primary">Simpan Perubahan Banner</button></form></div></div>';
    document.getElementById('bn-himg').onchange = async function (e) { if (e.target.files[0]) heroB64 = await GS.compressImage(e.target.files[0], 1400, 0.8); };
    document.getElementById('bn-pimg').onchange = async function (e) { if (e.target.files[0]) promoB64 = await GS.compressImage(e.target.files[0], 1400, 0.8); };
    document.getElementById('form-banner').onsubmit = async function (e) {
      e.preventDefault();
      const adm = getAdm_();
      const payload = { HERO_HEADLINE: document.getElementById('bn-h1').value, HERO_SUBTITLE: document.getElementById('bn-sub').value, HERO_CTA_TEXT: document.getElementById('bn-cta').value, PROMO_BANNER_TITLE: document.getElementById('bn-pt').value, PROMO_BANNER_SUBTITLE: document.getElementById('bn-ps').value };
      if (heroB64) payload.hero_image_base64 = heroB64;
      if (promoB64) payload.promo_image_base64 = promoB64;
      Object.assign(adm.settings, payload);
      GS.toast('Menyimpan perubahan banner...', 'info');
      const res = await GS.api('adminSaveSettings', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  }

  // ==========================================================================
  // MENU GALERI SUJIVA (UNGGAH MULTI-FOTO / KAMERA, CAPTION, URUTKAN & HAPUS)
  // ==========================================================================
  function renderAdmGaleri_(el, adm) {
    const s = adm.settings || {};
    const list = Array.isArray(s.GALERI_SUJIVA) ? s.GALERI_SUJIVA.filter(function (x) { return x && x.url; }) : [];
    const cats = ['Fasilitas Bersama', 'Suasana Kamar', 'Area Parkir & Gedung', 'Lingkungan & Keamanan', 'Lainnya'];
    let stagedPhotos = [];

    el.innerHTML =
      '<div class="card mb-md"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
          '<div>' +
            '<h3 style="margin:0">Tambah Foto ke Galeri Sujiva</h3>' +
            '<div class="text-muted" style="font-size:12.5px">Foto tampil otomatis di halaman utama tepat di bawah bagian <strong>Mengapa Memilih Grand Sujiva?</strong></div>' +
          '</div>' +
          '<span class="badge badge-promo">' + list.length + ' Foto Aktif</span>' +
        '</div>' +
        '<form id="form-galeri-add">' +
          '<div class="form-grid-2">' +
            '<div class="field"><label>Judul / Caption Foto (Opsional)</label><input id="gal-judul" class="input" maxlength="80" placeholder="Misal: Area Pantry & Kulkas Lantai 2"></div>' +
            '<div class="field"><label>Kategori Galeri</label><select id="gal-kat" class="select">' + cats.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
          '</div>' +
          '<div class="field">' +
            '<label>Pilih Foto (Bisa Banyak Sekaligus, Maks. 8) atau Ambil Kamera</label>' +
            '<div class="media-picker">' +
              '<input id="gal-files" type="file" accept="image/*" multiple class="media-picker-file">' +
              '<button type="button" class="btn btn-outline btn-sm" id="btn-gal-file">' + GS.icon('image', 14) + ' Pilih Foto dari Galeri</button>' +
              '<button type="button" class="btn btn-outline-primary btn-sm" id="btn-gal-cam">' + GS.icon('camera', 14) + ' Ambil Kamera</button>' +
            '</div>' +
            '<div id="gal-staged-wrap" class="photo-mgr-grid" style="margin-top:10px;display:none"></div>' +
            '<div id="gal-staged-st" class="field-hint">Otomatis dikompresi tajam (maks 1200px) lalu diunggah ke Google Drive publik.</div>' +
          '</div>' +
          '<button type="submit" id="btn-gal-upload" class="btn btn-primary">' + GS.icon('plus', 15) + ' Unggah ke Galeri Sujiva</button>' +
        '</form>' +
      '</div></div>' +

      '<div class="card"><div class="card-body">' +
        '<h3 style="margin:0 0 14px">Daftar Foto Galeri Sujiva (' + list.length + ')</h3>' +
        (!list.length
          ? '<div class="empty-state" style="padding:28px 16px"><p class="text-muted">Belum ada foto di Galeri Sujiva. Tambahkan foto fasilitas, kamar, atau area gedung di formulir atas.</p></div>'
          : '<div class="adm-gal-grid">' +
              list.map(function (g, idx) {
                return '<div style="border:1px solid var(--outline);border-radius:12px;overflow:hidden;background:#fff;display:flex;flex-direction:column">' +
                  '<div style="position:relative;aspect-ratio:4/3;background:var(--surface);overflow:hidden">' +
                    '<img src="' + GS.esc(g.url) + '" alt="' + GS.esc(g.judul || 'Galeri') + '" style="width:100%;height:100%;object-fit:cover;display:block;cursor:pointer" onclick="GS.admZoomGaleri(\'' + GS.esc(g.url) + '\',\'' + GS.esc(g.judul || 'Galeri Sujiva') + '\')">' +
                    '<span class="badge badge-promo" style="position:absolute;top:8px;left:8px;font-size:10.5px">' + GS.esc(g.kategori || 'Lainnya') + '</span>' +
                  '</div>' +
                  '<div style="padding:10px 12px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:8px">' +
                    '<div style="font-size:13px;font-weight:600;color:var(--dark);line-height:1.3">' + GS.esc(g.judul || '(Tanpa caption)') + '</div>' +
                    '<div class="flex gap-xs flex-wrap">' +
                      (idx > 0 ? '<button type="button" class="btn btn-outline btn-sm" title="Geser Kiri" onclick="GS.admMoveGaleri(' + idx + ',-1)">←</button>' : '') +
                      (idx < list.length - 1 ? '<button type="button" class="btn btn-outline btn-sm" title="Geser Kanan" onclick="GS.admMoveGaleri(' + idx + ',1)">→</button>' : '') +
                      '<button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditGaleri(' + idx + ')">' + GS.icon('edit', 13) + ' Edit</button>' +
                      '<button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelGaleri(' + idx + ')">' + GS.icon('trash', 13) + '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>') +
      '</div></div>';

    function renderStaged_() {
      const wrap = document.getElementById('gal-staged-wrap');
      const st = document.getElementById('gal-staged-st');
      if (!wrap) return;
      if (!stagedPhotos.length) {
        wrap.style.display = 'none';
        wrap.innerHTML = '';
        if (st) st.textContent = 'Otomatis dikompresi tajam (maks 1200px) lalu diunggah ke Google Drive publik.';
        return;
      }
      wrap.style.display = 'grid';
      wrap.innerHTML = stagedPhotos.map(function (b64, i) {
        return '<div class="photo-mgr-item">' +
          '<img src="' + b64 + '" alt="Baru ' + (i + 1) + '">' +
          '<button type="button" class="photo-mgr-del" data-rm="' + i + '" title="Batalkan">×</button>' +
        '</div>';
      }).join('');
      wrap.querySelectorAll('.photo-mgr-del').forEach(function (b) {
        b.onclick = function () { stagedPhotos.splice(Number(b.getAttribute('data-rm')), 1); renderStaged_(); };
      });
      if (st) st.innerHTML = '<strong style="color:#166534">✓ ' + stagedPhotos.length + ' foto siap diunggah ke Galeri Sujiva.</strong>';
    }

    const fileInput = document.getElementById('gal-files');
    document.getElementById('btn-gal-file').onclick = function () { fileInput.click(); };
    fileInput.onchange = async function (e) {
      const files = Array.from(e.target.files || []).slice(0, 8 - stagedPhotos.length);
      if (!files.length) return;
      const st = document.getElementById('gal-staged-st');
      if (st) st.textContent = 'Mengompresi ' + files.length + ' foto...';
      for (let i = 0; i < files.length; i++) {
        const b64 = await GS.compressImage(files[i], 1200, 0.8);
        if (b64) stagedPhotos.push(b64);
      }
      fileInput.value = '';
      renderStaged_();
    };
    document.getElementById('btn-gal-cam').onclick = function () {
      if (stagedPhotos.length >= 8) return GS.toast('Maksimal 8 foto per unggahan.', 'warning');
      GS.openCameraModal(function (b64) {
        if (b64) { stagedPhotos.push(b64); renderStaged_(); }
      }, { title: 'Foto Galeri Sujiva', facingMode: 'environment', guideFrame: 'general', maxW: 1200, quality: 0.8 });
    };

    document.getElementById('form-galeri-add').onsubmit = async function (e) {
      e.preventDefault();
      if (!stagedPhotos.length) return GS.toast('Pilih minimal 1 foto atau ambil foto kamera terlebih dahulu.', 'warning');
      const btn = document.getElementById('btn-gal-upload');
      btn.disabled = true; btn.textContent = 'Mengunggah ' + stagedPhotos.length + ' foto ke Drive...';
      const judul = document.getElementById('gal-judul').value.trim();
      const kat = document.getElementById('gal-kat').value;
      const items = stagedPhotos.map(function (b64) { return { judul: judul, kategori: kat, image_base64: b64 }; });
      const res = await GS.api('adminSaveSettings', { gallery_upload_items: items });
      if (res.success) {
        if (res.data && Array.isArray(res.data.GALERI_SUJIVA)) adm.settings.GALERI_SUJIVA = res.data.GALERI_SUJIVA;
        GS.toast(res.message || 'Foto berhasil diunggah ke Galeri Sujiva!', 'success');
        await Promise.all([GS.refreshAdmin(false), GS.refreshPublic(false)]);
        GS.renderAdminPanel('galeri');
      } else {
        GS.toast(res.message || 'Gagal mengunggah foto galeri.', 'error');
        btn.disabled = false; btn.innerHTML = GS.icon('plus', 15) + ' Unggah ke Galeri Sujiva';
      }
    };
  }
  GS.admZoomGaleri = function (url, title) {
    GS.openModal(title || 'Galeri Sujiva', '<div style="text-align:center"><img src="' + GS.esc(url) + '" style="max-width:100%;max-height:70vh;border-radius:12px"></div>', '<button type="button" class="btn btn-primary" onclick="GS.closeModal()">Tutup</button>', true);
  };
  GS.admEditGaleri = function (idx) {
    const adm = getAdm_();
    const list = Array.isArray(adm.settings.GALERI_SUJIVA) ? adm.settings.GALERI_SUJIVA.slice() : [];
    const g = list[idx];
    if (!g) return;
    const cats = ['Fasilitas Bersama', 'Suasana Kamar', 'Area Parkir & Gedung', 'Lingkungan & Keamanan', 'Lainnya'];
    GS.openModal(
      'Edit Info Foto Galeri',
      '<div style="text-align:center;margin-bottom:12px"><img src="' + GS.esc(g.url) + '" style="max-height:180px;border-radius:10px"></div>' +
      '<div class="field"><label>Judul / Caption</label><input id="eg-jd" class="input" maxlength="80" value="' + GS.esc(g.judul || '') + '"></div>' +
      '<div class="field"><label>Kategori</label><select id="eg-kt" class="select">' + cats.map(function (c) { return '<option ' + (g.kategori === c ? 'selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-eg-sv">Simpan</button>'
    );
    document.getElementById('btn-eg-sv').onclick = async function () {
      list[idx] = Object.assign({}, g, { judul: document.getElementById('eg-jd').value.trim(), kategori: document.getElementById('eg-kt').value });
      adm.settings.GALERI_SUJIVA = list;
      GS.closeModal();
      GS.renderAdminPanel('galeri');
      const res = await GS.api('adminSaveSettings', { GALERI_SUJIVA: list });
      if (res.success) { GS.toast('Info foto galeri diperbarui.', 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message || 'Gagal menyimpan.', 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admMoveGaleri = async function (idx, dir) {
    const adm = getAdm_();
    const list = Array.isArray(adm.settings.GALERI_SUJIVA) ? adm.settings.GALERI_SUJIVA.slice() : [];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const tmp = list[idx]; list[idx] = list[target]; list[target] = tmp;
    adm.settings.GALERI_SUJIVA = list;
    GS.renderAdminPanel('galeri');
    const res = await GS.api('adminSaveSettings', { GALERI_SUJIVA: list });
    if (res.success) { GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message || 'Gagal mengubah urutan.', 'error'); GS.refreshAdmin(true); }
  };
  GS.admDelGaleri = async function (idx) {
    if (!confirm('Hapus foto ini dari Galeri Sujiva?')) return;
    const adm = getAdm_();
    const list = Array.isArray(adm.settings.GALERI_SUJIVA) ? adm.settings.GALERI_SUJIVA.slice() : [];
    list.splice(idx, 1);
    adm.settings.GALERI_SUJIVA = list;
    GS.renderAdminPanel('galeri');
    const res = await GS.api('adminSaveSettings', { GALERI_SUJIVA: list });
    if (res.success) { GS.toast('Foto dihapus dari Galeri Sujiva.', 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message || 'Gagal menghapus foto.', 'error'); GS.refreshAdmin(true); }
  };

  function renderAdmTempat_(el, adm) {
    const list = adm.places || [];
    el.innerHTML =
      '<div class="flex justify-between items-center mb-md"><h3 style="margin:0">Lokasi Strategis &amp; Tempat Kebutuhan Sekitar</h3><button type="button" class="btn btn-primary btn-sm" onclick="GS.admEditPlace(\'\')">' + GS.icon('plus', 15) + ' Tambah Lokasi</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tempat</th><th>Kategori &amp; Jarak</th><th>Deskripsi</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (t) {
        return '<tr><td><strong>' + GS.esc(t.nama_tempat) + '</strong></td><td><span class="badge badge-sand">' + GS.esc(t.kategori) + '</span> ' + GS.esc(t.jarak_waktu) + '</td><td style="font-size:12.5px">' + GS.esc(t.deskripsi) + '</td>' +
          '<td><div class="flex gap-xs"><button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditPlace(\'' + GS.esc(t.id_tempat) + '\')">Edit</button><button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelPlace(\'' + GS.esc(t.id_tempat) + '\')">Hapus</button></div></td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  GS.admEditPlace = function (id) {
    const t = (getAdm_().places || []).find(function (x) { return x.id_tempat === id; }) || { id_tempat: '', nama_tempat: '', kategori: 'Kampus', jarak_waktu: '5 menit', deskripsi: '', link_maps: '', urutan: 1 };
    let fB64 = '';
    GS.openModal(id ? 'Edit Tempat Kebutuhan' : 'Tambah Tempat Kebutuhan',
      '<div class="form-grid-2"><div class="field"><label>Nama Tempat</label><input id="tp-n" class="input" value="' + GS.esc(t.nama_tempat) + '"></div><div class="field"><label>Kategori</label><select id="tp-k" class="select">' + ['Kampus', 'Belanja', 'Kuliner', 'Kesehatan', 'Lainnya'].map(function (c) { return '<option ' + (t.kategori === c ? 'selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Jarak / Waktu Tempuh</label><input id="tp-j" class="input" value="' + GS.esc(t.jarak_waktu) + '"></div><div class="field"><label>Urutan Tampil</label><input id="tp-u" type="number" class="input" value="' + (t.urutan || 1) + '"></div></div>' +
      '<div class="field"><label>Deskripsi Singkat</label><textarea id="tp-d" class="textarea">' + GS.esc(t.deskripsi) + '</textarea></div>' +
      '<div class="field"><label>Link Google Maps</label><input id="tp-m" class="input" value="' + GS.esc(t.link_maps) + '"></div>' +
      '<div class="field"><label>Foto Tempat (Opsional)</label><input id="tp-f" type="file" accept="image/*" class="input" style="padding-top:7px"></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-tp-sv">Simpan</button>'
    );
    document.getElementById('tp-f').onchange = async function (e) { if (e.target.files[0]) fB64 = await GS.compressImage(e.target.files[0], 900, 0.78); };
    document.getElementById('btn-tp-sv').onclick = async function () {
      const adm = getAdm_();
      const payload = { id_tempat: t.id_tempat, nama_tempat: document.getElementById('tp-n').value, kategori: document.getElementById('tp-k').value, jarak_waktu: document.getElementById('tp-j').value, urutan: Number(document.getElementById('tp-u').value), deskripsi: document.getElementById('tp-d').value, link_maps: document.getElementById('tp-m').value, url_foto: t.url_foto || '', foto_base64: fB64 };
      if (id) Object.assign(t, payload);
      else adm.places = (adm.places || []).concat([Object.assign({ id_tempat: 'TMP-' + Date.now() }, payload)]);
      GS.closeModal();
      GS.renderAdminPanel('tempat');
      const res = await GS.api('adminSavePlace', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admDelPlace = async function (id) {
    if (!confirm('Hapus lokasi ini?')) return;
    const adm = getAdm_();
    adm.places = (adm.places || []).filter(function (x) { return x.id_tempat !== id; });
    GS.renderAdminPanel('tempat');
    const res = await GS.api('adminDeletePlace', { id_tempat: id });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  function renderAdmPengumuman_(el, adm) {
    const list = adm.announcements || [];
    const s = adm.settings || {};
    const mgOn = s.MORNING_GREETING_ENABLED !== false && String(s.MORNING_GREETING_ENABLED || 'true').toLowerCase() !== 'false';
    const mgTime = String(s.MORNING_GREETING_TIME || '06:00').slice(0, 5) || '06:00';
    const mgCache = s.MORNING_GREETING_CACHE || null;

    el.innerHTML =
      '<div class="card mb-lg"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
          '<div><h3 style="margin:0">☀️🌇🌙 Sapaan Otomatis AI (Pop-up Semua User)</h3><span class="text-muted" style="font-size:12.5px">Otomatis dibuat AI per sesi dan tampil sebagai pop-up saat penghuni/tamu membuka web atau PWA: <strong>Pagi 05.00–10.00</strong>, <strong>Sore 16.00–18.00</strong>, <strong>Malam 19.00–22.00</strong> (WIB). Kalimat selalu berbeda tiap hari dan tiap sesi.</span></div>' +
          '<button type="button" class="btn btn-gold btn-sm" id="btn-mg-regen">✨ Generate Sapaan Sesi Ini (AI)</button>' +
        '</div>' +
        '<div class="form-grid-2" style="align-items:end">' +
          '<label class="flex items-center gap-sm mb-md" style="cursor:pointer"><input id="mg-on" type="checkbox" ' + (mgOn ? 'checked' : '') + ' style="width:17px;height:17px;accent-color:var(--primary)"> <strong>Aktifkan Pop-up Sapaan (Pagi, Sore &amp; Malam)</strong></label>' +
        '</div>' +
        (mgCache && mgCache.text
          ? '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:10px 12px;font-size:12.5px;margin-bottom:12px"><strong>Sapaan Aktif — sesi ' + GS.esc(mgCache.session || 'pagi') + ' (' + GS.esc(mgCache.date || 'Hari Ini') + '):</strong> “' + GS.esc(mgCache.text) + '”</div>'
          : '') +
        '<button type="button" class="btn btn-primary btn-sm" id="btn-mg-save">Simpan Pengaturan Sapaan</button>' +
      '</div></div>' +
      '<div class="flex justify-between items-center mb-md"><h3 style="margin:0">Pengumuman Customer &amp; Penghuni</h3><button type="button" class="btn btn-primary btn-sm" onclick="GS.admEditAnn(\'\')">' + GS.icon('plus', 15) + ' Buat Pengumuman</button></div>' +
      bulkBarHtml_() +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Judul &amp; Isi</th><th>Target</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (a) {
        return '<tr><td><input type="checkbox" class="chk-row" value="' + GS.esc(a.id_pengumuman) + '"></td><td><strong>' + GS.esc(a.judul) + '</strong><br><span class="text-muted" style="font-size:12px">' + GS.esc(a.isi) + '</span></td>' +
          '<td><span class="badge badge-sand">' + GS.esc(a.target || 'Publik') + '</span></td><td>' + GS.fmtDate(a.tanggal) + '</td>' +
          '<td>' + (a.is_aktif ? '<span class="badge badge-avail">Aktif</span>' : '<span class="badge badge-draft">Arsip</span>') + '</td>' +
          '<td><div class="flex gap-xs"><button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditAnn(\'' + GS.esc(a.id_pengumuman) + '\')">Edit</button><button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelAnn(\'' + GS.esc(a.id_pengumuman) + '\')">Hapus</button></div></td></tr>';
      }).join('') + '</tbody></table></div>';

    document.getElementById('btn-mg-save').onclick = async function () {
      const payload = {
        MORNING_GREETING_ENABLED: document.getElementById('mg-on').checked
      };
      Object.assign(adm.settings, payload);
      const res = await GS.api('adminSaveSettings', payload);
      if (res.success) { GS.toast('Pengaturan sapaan disimpan!', 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else GS.toast(res.message || 'Gagal menyimpan.', 'error');
    };
    document.getElementById('btn-mg-regen').onclick = async function () {
      const btn = this; btn.disabled = true; btn.textContent = '✨ Menyusun...';
      const res = await GS.api('adminRegenMorningGreeting', {});
      btn.disabled = false; btn.textContent = '✨ Generate Sapaan Sesi Ini (AI)';
      if (res && res.success) {
        adm.settings.MORNING_GREETING_CACHE = res.data;
        GS.toast(res.message || 'Kata pagi diperbarui!', 'success');
        GS.renderAdminPanel('pengumuman');
        GS.refreshPublic(false);
      } else GS.toast((res && res.message) || 'Gagal generate kata pagi.', 'error');
    };
    bindBulkTable_(el, {
      menu: 'pengumuman', label: 'pengumuman', refreshPublic: true,
      onDeleteOne: function (id) { return GS.api('adminDeleteAnnouncement', { id_pengumuman: id }); }
    });
  }
  GS.admEditAnn = function (id) {
    const a = (getAdm_().announcements || []).find(function (x) { return x.id_pengumuman === id; }) || { id_pengumuman: '', judul: '', isi: '', target: 'Publik', tanggal: new Date().toISOString().slice(0, 10), is_aktif: true };
    GS.openModal(id ? 'Edit Pengumuman' : 'Buat Pengumuman Baru',
      '<div class="field"><label>Judul Pengumuman</label><input id="an-j" class="input" value="' + GS.esc(a.judul) + '"></div>' +
      '<div class="field"><label>Isi Pengumuman</label><textarea id="an-i" class="textarea">' + GS.esc(a.isi) + '</textarea></div>' +
      '<div class="form-grid-2"><div class="field"><label>Target</label><select id="an-t" class="select"><option ' + (a.target === 'Publik' ? 'selected' : '') + '>Publik</option><option ' + (a.target === 'Penghuni' ? 'selected' : '') + '>Penghuni</option></select></div><div class="field"><label>Tanggal</label><input id="an-tg" type="date" class="input" value="' + GS.esc(String(a.tanggal || '').slice(0, 10)) + '"></div></div>' +
      '<label class="flex items-center gap-sm"><input id="an-ak" type="checkbox" ' + (a.is_aktif !== false ? 'checked' : '') + '> Tampilkan aktif</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-an-sv">Simpan</button>'
    );
    document.getElementById('btn-an-sv').onclick = async function () {
      const adm = getAdm_();
      const payload = { id_pengumuman: a.id_pengumuman, judul: document.getElementById('an-j').value, isi: document.getElementById('an-i').value, target: document.getElementById('an-t').value, tanggal: document.getElementById('an-tg').value, is_aktif: document.getElementById('an-ak').checked };
      if (id) Object.assign(a, payload);
      else adm.announcements = [Object.assign({ id_pengumuman: 'PNG-' + Date.now() }, payload)].concat(adm.announcements || []);
      GS.closeModal();
      GS.renderAdminPanel('pengumuman');
      const res = await GS.api('adminSaveAnnouncement', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admDelAnn = async function (id) {
    if (!confirm('Hapus pengumuman ini?')) return;
    const adm = getAdm_();
    adm.announcements = (adm.announcements || []).filter(function (x) { return x.id_pengumuman !== id; });
    GS.renderAdminPanel('pengumuman');
    const res = await GS.api('adminDeleteAnnouncement', { id_pengumuman: id });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  function renderAdmTatib_(el, adm) {
    const s = adm.settings || {};
    const rules = Array.isArray(s.TATA_TERTIB) ? s.TATA_TERTIB.join('\n') : '';
    el.innerHTML = '<div class="card"><div class="card-body"><form id="form-tatib">' +
      '<h3 style="margin:0 0 12px">Tata Tertib &amp; Lokasi (Sinkron ke Landing Page &amp; E-Kontrak)</h3>' +
      '<div class="field"><label>Alamat Lengkap Properti</label><input id="tt-al" class="input" value="' + GS.esc(s.ALAMAT || '') + '"></div>' +
      '<div class="form-grid-2"><div class="field"><label>URL Google Maps Embed (iframe)</label><input id="tt-em" class="input" placeholder="Kosongkan agar otomatis dari alamat, atau tempel kode Embed Google Maps" value="' + GS.esc(s.MAPS_EMBED_URL || '') + '"><span class="field-hint">Bisa kosong (otomatis pakai alamat) atau tempel URL/kode <code>&lt;iframe&gt;</code> dari menu Bagikan → Sematkan peta.</span></div><div class="field"><label>Link Google Maps (Tombol Buka di App)</label><input id="tt-lk" class="input" placeholder="https://maps.app.goo.gl/..." value="' + GS.esc(s.MAPS_LINK_URL || '') + '"></div></div>' +
      '<div class="field"><label>Daftar Butir Tata Tertib (1 baris = 1 poin peraturan)</label><textarea id="tt-ru" class="textarea" style="min-height:180px">' + GS.esc(rules) + '</textarea></div>' +
      '<button type="submit" class="btn btn-primary">Simpan Tata Tertib &amp; Lokasi</button></form></div></div>';
    document.getElementById('form-tatib').onsubmit = async function (e) {
      e.preventDefault();
      const list = document.getElementById('tt-ru').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      const payload = { ALAMAT: document.getElementById('tt-al').value, MAPS_EMBED_URL: document.getElementById('tt-em').value, MAPS_LINK_URL: document.getElementById('tt-lk').value, TATA_TERTIB: list };
      Object.assign(adm.settings, payload);
      GS.toast('Menyimpan tata tertib & lokasi...', 'info');
      const res = await GS.api('adminSaveSettings', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  }

  // ==========================================================================
  // MENU 13: REKAP & LAPORAN (GRAFIK CHART.JS LAZY + EXPORT EXCEL & PDF)
  // ==========================================================================
  // ==========================================================================
  // MENU 14: REKAP & LAPORAN KEUANGAN (Filter Bulan, Bagan, Export Excel & PDF Profesional)
  // ==========================================================================
  const LAP_BLN_ = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const LAP_BLN_S_ = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const LAP_PAL_IN_ = ['#0D3B2E', '#C6A463', '#16A34A', '#0F2942', '#8B6B2B', '#64748B', '#0EA5E9'];
  const LAP_PAL_OUT_ = ['#EF4444', '#F97316', '#EAB308', '#B91C1C', '#B45309', '#64748B', '#A855F7'];

  function lapMonthLabel_(key, short) {
    if (!key || key === 'ALL') return 'Semua Periode';
    const p = String(key).split('-');
    const mi = Number(p[1]) - 1;
    return ((short ? LAP_BLN_S_ : LAP_BLN_)[mi] || p[1]) + ' ' + p[0];
  }
  function lapMonthKey_(v) {
    if (!v) return '';
    const s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(0, 7);
    const d = new Date(s);
    if (isNaN(d.getTime())) return s.slice(0, 7);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function lapDay_(v) {
    const s = String(v || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return Number(s.slice(8, 10));
    const d = new Date(s);
    return isNaN(d.getTime()) ? 1 : d.getDate();
  }
  function lapTs_(v) {
    const t = new Date(String(v || '')).getTime();
    return isNaN(t) ? 0 : t;
  }
  function lapPrevKey_(key) {
    const p = String(key).split('-');
    let y = Number(p[0]), m = Number(p[1]) - 1;
    if (m < 1) { y -= 1; m = 12; }
    return y + '-' + String(m).padStart(2, '0');
  }
  function lapFmtPct_(v) {
    const n = Number(v) || 0;
    return (Math.round(n * 10) / 10).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + '%';
  }
  function lapShortRp_(n) {
    const v = Number(n) || 0;
    if (Math.abs(v) >= 1000000) return (Math.round(v / 100000) / 10).toLocaleString('id-ID') + ' jt';
    if (Math.abs(v) >= 1000) return Math.round(v / 1000).toLocaleString('id-ID') + ' rb';
    return String(Math.round(v));
  }
  function lapJenis_(s) {
    return String(s || 'Lainnya').replace(/\s*\(.*$/, '').trim() || 'Lainnya';
  }
  function lapSum_(list) {
    const o = { in: 0, out: 0, byJenis: {}, byKat: {}, count: list.length };
    list.forEach(function (t) {
      if (t.tipe === 'in') { o.in += t.nominal; o.byJenis[t.jenis] = (o.byJenis[t.jenis] || 0) + t.nominal; }
      else { o.out += t.nominal; o.byKat[t.kat] = (o.byKat[t.kat] || 0) + t.nominal; }
    });
    o.laba = o.in - o.out;
    o.pctPeng = o.in > 0 ? (o.out / o.in * 100) : 0;
    o.pctLaba = o.in > 0 ? (o.laba / o.in * 100) : 0;
    return o;
  }
  function lapRank_(map, total) {
    return Object.keys(map).map(function (n) {
      return { nama: n, total: map[n], pct: total > 0 ? (map[n] / total * 100) : 0 };
    }).sort(function (a, b) { return b.total - a.total; });
  }
  function lapSeries_(list, monthKey) {
    if (monthKey === 'ALL') {
      const m = {};
      list.forEach(function (t) {
        if (!t.mk) return;
        const r = m[t.mk] = m[t.mk] || { in: 0, out: 0 };
        if (t.tipe === 'in') r.in += t.nominal; else r.out += t.nominal;
      });
      return Object.keys(m).sort().map(function (mk) { return { label: lapMonthLabel_(mk, true), in: m[mk].in, out: m[mk].out }; });
    }
    const w = [
      { label: 'Mgg 1 (1–7)', in: 0, out: 0 }, { label: 'Mgg 2 (8–14)', in: 0, out: 0 },
      { label: 'Mgg 3 (15–21)', in: 0, out: 0 }, { label: 'Mgg 4 (22–28)', in: 0, out: 0 },
      { label: 'Mgg 5 (29+)', in: 0, out: 0 }
    ];
    list.forEach(function (t) {
      const idx = Math.min(4, Math.max(0, Math.ceil((t.day || 1) / 7) - 1));
      if (t.tipe === 'in') w[idx].in += t.nominal; else w[idx].out += t.nominal;
    });
    return w;
  }
  function lapDelta_(cur, prev, prevLabel) {
    if (!(prev > 0)) return '';
    const d = (cur - prev) / prev * 100;
    const up = d >= 0;
    return '<span style="color:' + (up ? '#166534' : '#B91C1C') + ';font-weight:700">' + (up ? '▲ ' : '▼ ') + lapFmtPct_(Math.abs(d)) + '</span> vs ' + GS.esc(prevLabel);
  }
  function lapVBars_(series) {
    if (!series.length) return '<div style="color:#888;font-size:11px;padding:30px 0;text-align:center">Belum ada transaksi pada periode ini.</div>';
    const max = Math.max(1, Math.max.apply(null, series.map(function (s) { return Math.max(s.in, s.out); })));
    return '<div style="display:flex;align-items:flex-end;gap:8px;height:130px;border-bottom:1.5px solid #94A3B8;padding:0 4px">' +
      series.map(function (s) {
        return '<div style="flex:1;height:100%;display:flex;align-items:flex-end;justify-content:center;gap:3px">' +
          '<div style="width:40%;max-width:28px;height:' + (s.in / max * 100).toFixed(1) + '%;min-height:' + (s.in > 0 ? 2 : 0) + 'px;background:#0D3B2E;border-radius:3px 3px 0 0"></div>' +
          '<div style="width:40%;max-width:28px;height:' + (s.out / max * 100).toFixed(1) + '%;min-height:' + (s.out > 0 ? 2 : 0) + 'px;background:#EF4444;border-radius:3px 3px 0 0"></div>' +
        '</div>';
      }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;padding:5px 4px 0">' +
      series.map(function (s) {
        return '<div style="flex:1;text-align:center;font-size:9.5px;line-height:1.35"><div style="font-weight:700;color:#334155">' + GS.esc(s.label) + '</div>' +
          '<div style="color:#166534">' + lapShortRp_(s.in) + '</div><div style="color:#B91C1C">' + lapShortRp_(s.out) + '</div></div>';
      }).join('') + '</div>' +
      '<div style="display:flex;gap:14px;justify-content:center;margin-top:7px;font-size:10px;color:#475569">' +
        '<span><span style="display:inline-block;width:9px;height:9px;background:#0D3B2E;border-radius:2px;margin-right:4px"></span>Pemasukan</span>' +
        '<span><span style="display:inline-block;width:9px;height:9px;background:#EF4444;border-radius:2px;margin-right:4px"></span>Pengeluaran</span>' +
      '</div>';
  }
  function lapHBars_(rows, pal) {
    if (!rows.length) return '<div style="color:#888;font-size:11px;padding:10px 0">Belum ada data pada periode ini.</div>';
    return rows.map(function (r, i) {
      return '<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:8px;font-size:11px"><span>' + GS.esc(r.nama) + '</span>' +
        '<span style="white-space:nowrap"><strong>' + lapFmtPct_(r.pct) + '</strong> · ' + GS.rp(r.total) + '</span></div>' +
        '<div style="height:8px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin-top:2px"><div style="height:100%;width:' + Math.min(100, r.pct).toFixed(1) + '%;background:' + pal[i % pal.length] + '"></div></div></div>';
    }).join('');
  }

  function lapBuildPdf_(c) {
    const s = c.sum;
    const kpiBox = function (label, val, sub, color, bg) {
      return '<div style="flex:1;border:1px solid #CBD5E1;border-radius:10px;padding:10px 12px;background:' + bg + '">' +
        '<div style="font-size:9px;letter-spacing:.6px;font-weight:700;color:#64748B;text-transform:uppercase">' + label + '</div>' +
        '<div style="font-size:16px;font-weight:800;color:' + color + ';margin-top:3px">' + val + '</div>' +
        '<div style="font-size:10px;color:#475569;margin-top:2px">' + sub + '</div></div>';
    };
    const secTitle = function (t) {
      return '<div style="font-size:12px;font-weight:800;color:#0D3B2E;text-transform:uppercase;letter-spacing:.5px;border-left:4px solid #C6A463;padding-left:8px;margin:18px 0 9px">' + t + '</div>';
    };
    const narasi = 'Pada periode <strong>' + GS.esc(c.label) + '</strong>, Grand Sujiva mencatat pemasukan sebesar <strong>' + GS.rp(s.in) + '</strong> dengan pengeluaran operasional <strong>' + GS.rp(s.out) + '</strong> (' + lapFmtPct_(s.pctPeng) + ' dari pemasukan). ' +
      'Laba bersih yang diperoleh adalah <strong>' + GS.rp(s.laba) + '</strong> dengan margin <strong>' + lapFmtPct_(s.pctLaba) + '</strong>.' +
      (c.prev && c.prev.in > 0 ? (' Dibanding ' + GS.esc(c.prevLabel) + ', pemasukan ' + (s.in >= c.prev.in ? 'naik ' : 'turun ') + lapFmtPct_(Math.abs((s.in - c.prev.in) / c.prev.in * 100)) + '.') : '');

    const floorsHtml = c.floors.map(function (f) {
      const pct = f.total > 0 ? (f.terisi / f.total * 100) : 0;
      return '<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:11px"><span>' + GS.tipeLantai(f.lt) + '</span><span><strong>' + lapFmtPct_(pct) + '</strong> · ' + f.terisi + ' terisi, ' + f.dipesan + ' dipesan, ' + f.kosong + ' kosong (dari ' + f.total + ')</span></div>' +
        '<div style="height:8px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin-top:2px"><div style="height:100%;width:' + pct.toFixed(1) + '%;background:#0F2942"></div></div></div>';
    }).join('');

    const rowsHtml = c.rows.map(function (t, i) {
      return '<tr style="background:' + (i % 2 ? '#F8FAFC' : '#fff') + '">' +
        '<td style="padding:6px 8px;white-space:nowrap">' + GS.fmtDate(t.date) + '</td>' +
        '<td style="padding:6px 8px;font-weight:700;color:' + (t.tipe === 'in' ? '#166534' : '#B91C1C') + '">' + (t.tipe === 'in' ? 'Pemasukan' : 'Pengeluaran') + '</td>' +
        '<td style="padding:6px 8px">' + GS.esc(t.ket) + '</td>' +
        '<td style="padding:6px 8px">' + GS.esc(t.kat) + '</td>' +
        '<td style="padding:6px 8px;text-align:right;white-space:nowrap;font-weight:700;color:' + (t.tipe === 'in' ? '#166534' : '#B91C1C') + '">' + (t.tipe === 'in' ? '+ ' : '− ') + GS.rp(t.nominal) + '</td></tr>';
    }).join('');

    return '<style>.lp, .lp *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}.lp table{width:100%;border-collapse:collapse}.lp thead{display:table-header-group}.lp tr{page-break-inside:avoid}.lp .nb{page-break-inside:avoid}</style>' +
      '<div class="lp" style="font-size:11.5px;color:#0F172A;padding:6px">' +
        '<div style="background:linear-gradient(135deg,#0D3B2E,#14573F);color:#fff;border-radius:12px;padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:14px">' +
          '<div style="display:flex;align-items:center;gap:12px"><img src="assets/logo.png" style="width:46px;height:46px;border-radius:10px;background:#fff;padding:3px" alt="">' +
            '<div><div style="font-size:17px;font-weight:800;letter-spacing:.6px">LAPORAN KEUANGAN</div><div style="font-size:11px;opacity:.9">Grand Sujiva — Kos Putri Eksklusif Malang</div></div></div>' +
          '<div style="text-align:right"><div style="font-size:9px;opacity:.8;letter-spacing:.6px">PERIODE LAPORAN</div><div style="font-size:15px;font-weight:800;color:#E7CF9B">' + GS.esc(c.label) + '</div><div style="font-size:9.5px;opacity:.85">Dicetak ' + GS.fmtDateTime(new Date()) + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:9px;margin-top:12px" class="nb pdf-kpi-row">' +
          kpiBox('Total Pemasukan', GS.rp(s.in), s.count ? (c.nIn + ' transaksi lunas') : 'Belum ada transaksi', '#166534', '#F0FDF4') +
          kpiBox('Total Pengeluaran', GS.rp(s.out), lapFmtPct_(s.pctPeng) + ' dari pemasukan', '#B91C1C', '#FEF2F2') +
          kpiBox('Laba Bersih', GS.rp(s.laba), 'Margin ' + lapFmtPct_(s.pctLaba), s.laba < 0 ? '#B91C1C' : '#0D3B2E', '#ECFDF5') +
          kpiBox('Okupansi Saat Ini', (c.k.okupansiPersen || 0) + '%', (c.k.terisi || 0) + ' dari ' + (c.k.totalUnit || 42) + ' unit', '#0F2942', '#EFF6FF') +
        '</div>' +
        secTitle('Ringkasan Analisis') +
        '<div style="line-height:1.65;color:#334155" class="nb">' + narasi + '</div>' +
        '<div class="nb" style="margin-top:10px"><div style="display:flex;height:20px;border-radius:99px;overflow:hidden;background:#E2E8F0">' +
          '<div style="width:' + Math.max(0, Math.min(100, s.pctLaba)).toFixed(1) + '%;background:#16A34A;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center">' + (s.pctLaba >= 10 ? ('Laba ' + lapFmtPct_(s.pctLaba)) : '') + '</div>' +
          '<div style="width:' + Math.max(0, Math.min(100, s.pctPeng)).toFixed(1) + '%;background:#EF4444;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center">' + (s.pctPeng >= 10 ? ('Pengeluaran ' + lapFmtPct_(s.pctPeng)) : '') + '</div>' +
        '</div><div style="font-size:9.5px;color:#64748B;margin-top:3px">Komposisi total pemasukan: laba bersih vs pengeluaran</div></div>' +
        secTitle('Bagan ' + (c.mode === 'ALL' ? 'Arus Kas per Bulan' : 'Arus Kas per Minggu')) +
        '<div class="nb" style="border:1px solid #E2E8F0;border-radius:10px;padding:12px">' + lapVBars_(c.series) + '</div>' +
        '<div style="display:flex;gap:12px;margin-top:6px">' +
          '<div class="nb" style="flex:1"><div style="font-size:12px;font-weight:800;color:#0D3B2E;text-transform:uppercase;border-left:4px solid #C6A463;padding-left:8px;margin:12px 0 9px">Pemasukan per Jenis</div>' + lapHBars_(c.jenisRank, LAP_PAL_IN_) + '</div>' +
          '<div class="nb" style="flex:1"><div style="font-size:12px;font-weight:800;color:#0D3B2E;text-transform:uppercase;border-left:4px solid #C6A463;padding-left:8px;margin:12px 0 9px">Pengeluaran per Kategori</div>' + lapHBars_(c.katRank, LAP_PAL_OUT_) + '</div>' +
        '</div>' +
        '<div class="nb">' + secTitle('Okupansi per Lantai (Kondisi Saat Dicetak)') + floorsHtml + '</div>' +
        secTitle('Rincian Transaksi') +
        '<table style="font-size:10.5px"><thead><tr style="background:#0D3B2E;color:#fff">' +
          '<th style="padding:7px 8px;text-align:left">Tanggal</th><th style="padding:7px 8px;text-align:left">Tipe</th><th style="padding:7px 8px;text-align:left">Keterangan</th><th style="padding:7px 8px;text-align:left">Kamar / Kategori</th><th style="padding:7px 8px;text-align:right">Nominal</th></tr></thead><tbody>' +
          (rowsHtml || '<tr><td colspan="5" style="padding:14px;text-align:center;color:#888">Tidak ada transaksi pada periode ini.</td></tr>') +
          '<tr style="background:#F1F5F9;font-weight:800"><td colspan="4" style="padding:7px 8px;text-align:right">Total Pemasukan</td><td style="padding:7px 8px;text-align:right;color:#166534">' + GS.rp(s.in) + '</td></tr>' +
          '<tr style="background:#F1F5F9;font-weight:800"><td colspan="4" style="padding:7px 8px;text-align:right">Total Pengeluaran</td><td style="padding:7px 8px;text-align:right;color:#B91C1C">' + GS.rp(s.out) + '</td></tr>' +
          '<tr style="background:#0D3B2E;color:#fff;font-weight:800"><td colspan="4" style="padding:8px;text-align:right">LABA BERSIH (' + lapFmtPct_(s.pctLaba) + ')</td><td style="padding:8px;text-align:right;color:#E7CF9B">' + GS.rp(s.laba) + '</td></tr>' +
        '</tbody></table>' +
        '<div class="nb" style="margin-top:22px">' +
          '<div style="font-size:9.5px;color:#64748B;line-height:1.5;margin-bottom:16px">Laporan ini dihasilkan otomatis oleh sistem Grand Sujiva berdasarkan transaksi berstatus <strong>Lunas</strong> (dikelompokkan menurut tanggal pembayaran diterima) dan catatan pengeluaran operasional.</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-end;width:100%;gap:24px">' +
            '<div style="text-align:center;font-size:11px"><div>Mengetahui,</div><div style="font-weight:700">Manajemen Grand Sujiva</div><div style="height:46px"></div><div style="border-top:1px solid #334155;padding-top:3px;min-width:170px;font-size:10.5px;font-weight:600;color:#0F172A">(Admin)</div></div>' +
            '<div style="text-align:center;font-size:11px"><div style="margin-bottom:2px">Malang, ' + GS.fmtDate(new Date().toISOString().slice(0, 10)) + '</div><div>Disetujui,</div><div style="font-weight:700">Owner Grand Sujiva</div><div style="height:46px"></div><div style="border-top:1px solid #334155;padding-top:3px;min-width:185px;font-size:10.5px;font-weight:600;color:#0F172A">Muhamad Syifa\'ul Khoiri</div></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  GS.admCheckDiscrepancy = async function () {
    GS.toast('Menarik data live & memeriksa kecocokan pemasukan...', 'info');
    await GS.refreshAdmin(false);
    const adm = getAdm_();
    const rooms = adm.rooms || [];
    const bills = adm.bills || [];
    const bookings = adm.bookings || [];
    const contracts = adm.contracts || [];

    const paidBills = bills.filter(function (b) { return b.status_bayar === 'Lunas'; });
    const unpaidBills = bills.filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; });
    const totalPaid = paidBills.reduce(function (s, b) { return s + (Number(b.nominal_tagihan) || 0); }, 0);
    const totalKpi = Number((adm.kpi && adm.kpi.pemasukan) || 0);
    const diffKpi = Math.abs(totalPaid - totalKpi);

    const issues = [];

    // 1. Cek selisih antara KPI Pantauan vs total Tagihan Lunas
    if (diffKpi > 0) {
      issues.push({
        lvl: 'warn',
        title: 'Selisih Angka KPI Pantauan vs Sheet Tagihan',
        detail: 'KPI Pantauan: ' + GS.rp(totalKpi) + ' • Total Tagihan Lunas: ' + GS.rp(totalPaid) + ' (Selisih ' + GS.rp(diffKpi) + ').'
      });
    }

    // 2. Cek tagihan Lunas yang berasal dari Booking Ditolak / Kedaluwarsa / terhapus
    const bkMap = {};
    bookings.forEach(function (bk) { bkMap[String(bk.id_booking)] = bk; });
    paidBills.forEach(function (b) {
      const m = String(b.catatan || '').match(/BK-[A-Z0-9]+/i);
      if (m) {
        const bk = bkMap[m[0].toUpperCase()];
        if (!bk) {
          issues.push({
            lvl: 'warn',
            title: b.id_tagihan + ' — Kamar ' + b.no_kamar + ' (' + b.nama_penghuni + ')',
            detail: 'Tagihan ' + GS.rp(b.nominal_tagihan) + ' (Lunas) berasal dari booking ' + m[0] + ' yang sudah dihapus dari daftar Booking.',
            billId: b.id_tagihan
          });
        } else if (bk.status_booking === 'Ditolak' || bk.status_booking === 'Kedaluwarsa') {
          issues.push({
            lvl: 'warn',
            title: b.id_tagihan + ' — Kamar ' + b.no_kamar + ' (' + b.nama_penghuni + ')',
            detail: 'Tagihan ' + GS.rp(b.nominal_tagihan) + ' masih Lunas padahal booking ' + bk.id_booking + ' berstatus "' + bk.status_booking + '".',
            billId: b.id_tagihan
          });
        } else if (bk.status_booking === 'Menunggu Verifikasi' || bk.status_booking === 'Menunggu Bayar') {
          issues.push({
            lvl: 'info',
            title: b.id_tagihan + ' — Kamar ' + b.no_kamar + ' (' + b.nama_penghuni + ')',
            detail: 'DP ' + GS.rp(b.nominal_tagihan) + ' sudah masuk Pemasukan, namun booking ' + bk.id_booking + ' masih "' + bk.status_booking + '" (belum disetujui Admin).',
            billId: b.id_tagihan
          });
        }
      }
    });

    // 3. Cek tagihan ganda (kamar + periode + jenis sama, non-batal)
    const seenBillKey = {};
    bills.filter(function (b) { return b.status_bayar !== 'Dibatalkan'; }).forEach(function (b) {
      const k = String(b.no_kamar) + '|' + String(b.periode_bulan) + '|' + String(b.jenis_tagihan);
      if (seenBillKey[k]) {
        issues.push({
          lvl: 'warn',
          title: 'Potensi Tagihan Ganda — Kamar ' + b.no_kamar + ' (' + GS.fmtPeriode(b.periode_bulan) + ')',
          detail: b.jenis_tagihan + ': ' + seenBillKey[k] + ' dan ' + b.id_tagihan + ' (' + GS.rp(b.nominal_tagihan) + ' • ' + b.status_bayar + ').',
          billId: b.id_tagihan
        });
      } else {
        seenBillKey[k] = b.id_tagihan;
      }
    });

    // 4. Cek kontrak aktif / kamar Terisi yang belum punya tagihan sama sekali
    const activeContracts = contracts.filter(function (c) { return c.status_kontrak !== 'Selesai'; });
    activeContracts.forEach(function (c) {
      const hasAny = bills.some(function (b) {
        return b.status_bayar !== 'Dibatalkan' && (
          String(b.id_kontrak) === String(c.id_kontrak) ||
          (String(b.id_user) === String(c.id_user) && String(b.no_kamar) === String(c.no_kamar))
        );
      });
      if (!hasAny) {
        issues.push({
          lvl: 'info',
          title: 'Kontrak Aktif Tanpa Tagihan — Kamar ' + c.no_kamar + ' (' + c.nama_penghuni + ')',
          detail: 'Penghuni aktif (berakhir ' + GS.fmtDate(c.tgl_selesai) + ') belum memiliki catatan tagihan di menu Tagihan & Cicilan.'
        });
      }
    });

    const warnCnt = issues.filter(function (i) { return i.lvl === 'warn'; }).length;
    const okBg = !issues.length ? '#ECFDF5' : (warnCnt ? '#FEF2F2' : '#FFFBEB');
    const okBd = !issues.length ? '#16A34A' : (warnCnt ? '#EF4444' : '#F59E0B');
    const okTx = !issues.length ? '#166534' : (warnCnt ? '#991B1B' : '#92400E');

    GS.openModal(
      'Hasil Cek Selisih Pemasukan & Data Kamar',
      '<div style="background:' + okBg + ';border:1.5px solid ' + okBd + ';border-radius:12px;padding:12px 14px;margin-bottom:14px;color:' + okTx + '">' +
        '<strong style="font-size:14px">' + (!issues.length ? '✅ Sesuai & Valid — Tidak Ada Selisih!' : (warnCnt ? ('⚠️ Ditemukan ' + warnCnt + ' potensi selisih & ' + (issues.length - warnCnt) + ' catatan') : ('ℹ️ Data cocok, ada ' + issues.length + ' catatan untuk dicek'))) + '</strong>' +
        '<div style="font-size:12.5px;margin-top:4px">Total Pemasukan Pantauan = Laporan = Tagihan Lunas: <strong>' + GS.rp(totalPaid) + '</strong> (' + paidBills.length + ' transaksi lunas • Selisih: <strong>' + GS.rp(diffKpi) + '</strong>)</div>' +
      '</div>' +
      '<div class="form-grid-3 mb-md" style="gap:8px">' +
        '<div style="background:var(--surface);padding:10px 12px;border-radius:10px;font-size:12px"><div class="text-muted">Kamar Terisi / Dipesan</div><strong>' + rooms.filter(function (r) { return r.status === 'Terisi'; }).length + ' Terisi • ' + rooms.filter(function (r) { return r.status === 'Dipesan'; }).length + ' Dipesan</strong></div>' +
        '<div style="background:var(--surface);padding:10px 12px;border-radius:10px;font-size:12px"><div class="text-muted">Tagihan Lunas</div><strong>' + GS.rp(totalPaid) + ' (' + paidBills.length + ')</strong></div>' +
        '<div style="background:var(--surface);padding:10px 12px;border-radius:10px;font-size:12px"><div class="text-muted">Tunggakan Belum Lunas</div><strong>' + GS.rp(unpaidBills.reduce(function (s, b) { return s + (Number(b.nominal_tagihan) || 0); }, 0)) + ' (' + unpaidBills.length + ')</strong></div>' +
      '</div>' +
      (!issues.length
        ? '<p class="text-muted" style="font-size:13px;margin:0">Seluruh tagihan Lunas cocok dengan kontrak, booking, dan kamar saat ini. Tidak ditemukan tagihan ganda maupun data nyangkut.</p>'
        : '<div style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px">' +
            issues.map(function (it) {
              return '<div style="border:1px solid ' + (it.lvl === 'warn' ? '#FECACA' : '#FDE68A') + ';background:' + (it.lvl === 'warn' ? '#FEF2F2' : '#FFFBEB') + ';border-radius:10px;padding:10px 12px;font-size:12.5px;display:flex;justify-content:space-between;align-items:center;gap:10px">' +
                '<div><strong>' + GS.esc(it.title) + '</strong><div class="text-muted" style="margin-top:2px">' + GS.esc(it.detail) + '</div></div>' +
                (it.billId ? '<button type="button" class="btn btn-outline btn-sm" onclick="GS.closeModal();location.hash=\'#/admin/tagihan\';">Buka</button>' : '') +
              '</div>';
            }).join('') +
          '</div>'),
      '<button type="button" class="btn btn-primary" onclick="GS.closeModal()">Tutup</button>'
    );
  };

  function renderAdmLaporan_(el, adm) {
    const k = adm.kpi || {};
    admState.chartInstances.forEach(function (ch) { try { ch.destroy(); } catch (e) {} });
    admState.chartInstances = [];
    const token = admState.lapToken = (admState.lapToken || 0) + 1;

    // 1) Normalisasi seluruh transaksi (pemasukan = tagihan Lunas berdasar tgl_lunas, pengeluaran = catatan pengeluaran)
    const tx = [];
    (adm.bills || []).filter(function (b) { return b.status_bayar === 'Lunas'; }).forEach(function (b) {
      const d = b.tgl_lunas || b.jatuh_tempo;
      tx.push({ tipe: 'in', date: d, mk: lapMonthKey_(d), day: lapDay_(d), ts: lapTs_(d), ref: b.id_tagihan, ket: (b.jenis_tagihan || 'Tagihan') + ' — ' + (b.nama_penghuni || ''), kat: 'Kamar ' + b.no_kamar, jenis: lapJenis_(b.jenis_tagihan), nominal: Number(b.nominal_tagihan) || 0 });
    });
    (adm.expenses || []).forEach(function (e) {
      tx.push({ tipe: 'out', date: e.tanggal, mk: lapMonthKey_(e.tanggal), day: lapDay_(e.tanggal), ts: lapTs_(e.tanggal), ref: e.id_pengeluaran, ket: e.deskripsi || e.kategori || 'Pengeluaran', kat: e.kategori || 'Lainnya', jenis: '', nominal: Number(e.nominal) || 0 });
    });

    // 2) Daftar bulan tersedia + pilihan aktif
    const monthSet = {};
    tx.forEach(function (t) { if (t.mk) monthSet[t.mk] = true; });
    const nowD = new Date();
    monthSet[nowD.getFullYear() + '-' + String(nowD.getMonth() + 1).padStart(2, '0')] = true;
    const months = Object.keys(monthSet).sort().reverse();
    const curYear = nowD.getFullYear();
    const quartals = [
      { id: 'Q1:' + curYear, lbl: 'Kuartal 1 ' + curYear + ' (Jan–Mar)', from: curYear + '-01', to: curYear + '-03' },
      { id: 'Q2:' + curYear, lbl: 'Kuartal 2 ' + curYear + ' (Apr–Jun)', from: curYear + '-04', to: curYear + '-06' },
      { id: 'Q3:' + curYear, lbl: 'Kuartal 3 ' + curYear + ' (Jul–Sep)', from: curYear + '-07', to: curYear + '-09' },
      { id: 'Q4:' + curYear, lbl: 'Kuartal 4 ' + curYear + ' (Okt–Des)', from: curYear + '-10', to: curYear + '-12' }
    ];
    let sel = admState.lapMonth || 'ALL';
    const isQ = sel.indexOf('Q') === 0;
    const isRange = sel.indexOf('RANGE:') === 0;
    if (sel !== 'ALL' && !isQ && !isRange && !monthSet[sel]) sel = 'ALL';
    admState.lapMonth = sel;

    const list = (function () {
      if (sel === 'ALL') return tx.slice();
      if (isQ) {
        const qObj = quartals.find(function (q) { return q.id === sel; });
        return qObj ? tx.filter(function (t) { return t.mk >= qObj.from && t.mk <= qObj.to; }) : tx.slice();
      }
      if (isRange) {
        const pts = sel.split(':');
        const f = pts[1] || '', to = pts[2] || '';
        return tx.filter(function (t) { return (!f || t.mk >= f) && (!to || t.mk <= to); });
      }
      return tx.filter(function (t) { return t.mk === sel; });
    })().sort(function (a, b) { return b.ts - a.ts; });
    const sum = lapSum_(list);
    const label = lapMonthLabel_(sel);
    const prevKey = sel === 'ALL' ? '' : lapPrevKey_(sel);
    const prevSum = prevKey ? lapSum_(tx.filter(function (t) { return t.mk === prevKey; })) : null;
    const prevLabel = prevKey ? lapMonthLabel_(prevKey, true) : '';
    const jenisRank = lapRank_(sum.byJenis, sum.in);
    const katRank = lapRank_(sum.byKat, sum.out);
    const series = lapSeries_(list, sel);
    const nIn = list.filter(function (t) { return t.tipe === 'in'; }).length;
    const rooms = adm.rooms || [];
    const visRooms = admState.roomFloor === 'all'
      ? rooms
      : rooms.filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === admState.roomFloor; });
    const floorNums = Array.from(new Set(rooms.map(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai); }))).sort();
    const floors = [1, 2, 3].map(function (lt) {
      const rs = rooms.filter(function (r) { return Number(r.lantai) === lt; });
      return {
        lt: lt, total: rs.length,
        terisi: rs.filter(function (r) { return r.status === 'Terisi'; }).length,
        dipesan: rs.filter(function (r) { return r.status === 'Dipesan'; }).length,
        kosong: rs.filter(function (r) { return r.status === 'Kosong'; }).length
      };
    });

    const labaClr = sum.laba < 0 ? 'var(--error)' : 'var(--primary)';
    const dIn = prevSum ? lapDelta_(sum.in, prevSum.in, prevLabel) : '';
    const dLaba = prevSum ? lapDelta_(sum.laba, prevSum.laba, prevLabel) : '';

    el.innerHTML =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div><h3 style="margin:0">Rekap Keuangan &amp; Analitik Okupansi</h3><span class="text-muted" style="font-size:12.5px">Periode: <strong>' + GS.esc(label) + '</strong> • berdasarkan tanggal pembayaran lunas &amp; tanggal pengeluaran.</span></div>' +
        '<div class="flex gap-xs flex-wrap">' +
          '<button type="button" class="btn btn-outline" onclick="GS.admCheckDiscrepancy()">🔍 Cek Selisih</button>' +
          '<button type="button" class="btn btn-outline-primary btn-sm" id="btn-exp-xls">' + GS.icon('download', 14) + ' Unduh Excel (.csv)</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-exp-pdf">' + GS.icon('printer', 14) + ' Cetak / Unduh PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="card mb-md"><div class="card-body" style="padding:12px 16px"><div class="flex items-center gap-sm flex-wrap">' +
        '<label style="font-size:12.5px;font-weight:700;margin:0">Pilih Periode Laporan</label>' +
        '<button type="button" class="btn btn-outline btn-sm" id="lap-prev" title="Bulan sebelumnya">‹</button>' +
        '<select id="lap-month" class="select" style="max-width:240px;min-width:170px">' +
          '<option value="ALL"' + (sel === 'ALL' ? ' selected' : '') + '>Semua Periode</option>' +
          '<optgroup label="Per Kuartal (3 Bulan)">' +
            quartals.map(function (q) { return '<option value="' + q.id + '"' + (sel === q.id ? ' selected' : '') + '>' + GS.esc(q.lbl) + '</option>'; }).join('') +
          '</optgroup>' +
          '<optgroup label="Per Bulan">' +
            months.map(function (m) { return '<option value="' + m + '"' + (sel === m ? ' selected' : '') + '>' + GS.esc(lapMonthLabel_(m)) + '</option>'; }).join('') +
          '</optgroup>' +
        '</select>' +
        '<button type="button" class="btn btn-outline btn-sm" id="lap-next" title="Bulan berikutnya">›</button>' +
        '<div class="flex items-center gap-xs flex-wrap">' +
          '<input id="lap-from" type="month" class="input" style="width:145px;height:34px;font-size:12px" value="' + GS.esc(isRange ? (sel.split(':')[1] || '') : '') + '">' +
          '<span class="text-muted" style="font-size:12px">s/d</span>' +
          '<input id="lap-to" type="month" class="input" style="width:145px;height:34px;font-size:12px" value="' + GS.esc(isRange ? (sel.split(':')[2] || '') : '') + '">' +
          '<button type="button" class="btn btn-outline-primary btn-sm" id="lap-range-go">Terapkan</button>' +
        '</div>' +
        '<span class="text-muted" style="font-size:12px">Rekap web, grafik, Excel &amp; PDF otomatis mengikuti periode yang dipilih.</span>' +
      '</div></div></div>' +
      '<div class="kpi-grid mb-lg">' +
        '<div class="kpi-card"><div class="kpi-label">TOTAL PEMASUKAN</div><div class="kpi-val tabular-nums" style="color:#166534">' + GS.rp(sum.in) + '</div><div class="kpi-sub">' + (dIn || (nIn + ' transaksi lunas')) + '</div></div>' +
        '<div class="kpi-card"><div class="kpi-label">TOTAL PENGELUARAN</div><div class="kpi-val tabular-nums" style="color:var(--error)">' + GS.rp(sum.out) + '</div><div class="kpi-sub"><strong style="color:var(--error)">' + lapFmtPct_(sum.pctPeng) + '</strong> dari pemasukan</div></div>' +
        '<div class="kpi-card kpi-emerald"><div class="kpi-label" style="color:var(--primary)">LABA BERSIH</div><div class="kpi-val tabular-nums" style="color:' + labaClr + '">' + GS.rp(sum.laba) + '</div><div class="kpi-sub"><strong style="color:' + labaClr + '">' + lapFmtPct_(sum.pctLaba) + '</strong> margin laba' + (dLaba ? ' • ' + dLaba : '') + '</div></div>' +
        '<div class="kpi-card kpi-navy"><div class="kpi-label">OKUPANSI 42 UNIT (SAAT INI)</div><div class="kpi-val tabular-nums">' + (k.okupansiPersen || 0) + '%</div><div class="kpi-sub">' + (k.terisi || 0) + ' dari ' + (k.totalUnit || 42) + ' unit terisi</div></div>' +
      '</div>' +
      '<div class="card mb-lg"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm"><h4 style="margin:0">Komposisi Pemasukan: Pengeluaran vs Laba</h4><span class="text-muted" style="font-size:12px">Persentase terhadap total pemasukan • ' + GS.esc(label) + '</span></div>' +
        '<div style="display:flex;height:26px;border-radius:999px;overflow:hidden;background:var(--surface);border:1px solid var(--outline)">' +
          '<div title="Laba ' + lapFmtPct_(sum.pctLaba) + '" style="width:' + Math.max(0, Math.min(100, sum.pctLaba)) + '%;background:#16A34A;color:#fff;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap">' + (sum.pctLaba >= 8 ? ('Laba ' + lapFmtPct_(sum.pctLaba)) : '') + '</div>' +
          '<div title="Pengeluaran ' + lapFmtPct_(sum.pctPeng) + '" style="width:' + Math.max(0, Math.min(100, sum.pctPeng)) + '%;background:#EF4444;color:#fff;font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:center;white-space:nowrap">' + (sum.pctPeng >= 8 ? ('Pengeluaran ' + lapFmtPct_(sum.pctPeng)) : '') + '</div>' +
        '</div>' +
        '<div class="flex gap-md flex-wrap" style="margin-top:10px;font-size:12.5px">' +
          '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#16A34A;margin-right:5px"></span>Laba Bersih <strong>' + lapFmtPct_(sum.pctLaba) + '</strong></span>' +
          '<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#EF4444;margin-right:5px"></span>Pengeluaran <strong>' + lapFmtPct_(sum.pctPeng) + '</strong></span>' +
        '</div>' +
        (katRank.length
          ? '<div style="border-top:1px solid var(--outline);margin-top:14px;padding-top:12px"><div style="font-size:12px;font-weight:700;color:var(--secondary-text);text-transform:uppercase;margin-bottom:8px">Rincian Pengeluaran per Kategori</div>' +
              katRank.map(function (c) {
                return '<div style="margin-bottom:8px"><div class="flex justify-between" style="font-size:12.5px"><span>' + GS.esc(c.nama) + '</span><span class="tabular-nums"><strong>' + lapFmtPct_(c.pct) + '</strong> dari pengeluaran • ' + lapFmtPct_(sum.in > 0 ? c.total / sum.in * 100 : 0) + ' dari pemasukan • ' + GS.rp(c.total) + '</span></div>' +
                  '<div style="height:6px;border-radius:999px;background:var(--surface);margin-top:3px;overflow:hidden"><div style="height:100%;width:' + Math.min(100, c.pct) + '%;background:#EF4444"></div></div></div>';
              }).join('') +
            '</div>'
          : '') +
      '</div></div>' +
      '<div class="chart-grid">' +
        '<div class="chart-card"><h4 style="margin:0 0 10px">Pemasukan vs Pengeluaran ' + (sel === 'ALL' ? 'Bulanan' : 'per Minggu — ' + GS.esc(label)) + '</h4><div class="chart-wrap"><canvas id="ch-cashflow"></canvas></div></div>' +
        '<div class="chart-card"><h4 style="margin:0 0 10px">Distribusi Status 42 Kamar per Lantai</h4><div class="chart-wrap"><canvas id="ch-occ"></canvas></div></div>' +
        '<div class="chart-card"><h4 style="margin:0 0 10px">Sumber Pemasukan per Jenis (%)</h4><div class="chart-wrap" id="wrap-ch-in">' + (jenisRank.length ? '<canvas id="ch-in"></canvas>' : '<div class="text-muted" style="padding:40px 0;text-align:center">Belum ada pemasukan pada periode ini.</div>') + '</div></div>' +
        '<div class="chart-card"><h4 style="margin:0 0 10px">Komposisi Pengeluaran per Kategori (%)</h4><div class="chart-wrap" id="wrap-ch-out">' + (katRank.length ? '<canvas id="ch-out"></canvas>' : '<div class="text-muted" style="padding:40px 0;text-align:center">Belum ada pengeluaran pada periode ini.</div>') + '</div></div>' +
      '</div>' +
      '<div class="table-wrap" style="margin-top:18px"><table class="data-table"><thead><tr><th>Tanggal</th><th>Tipe</th><th>Keterangan</th><th>Kamar / Kategori</th><th>Nominal</th></tr></thead><tbody>' +
        (list.length ? list.map(function (t) {
          return '<tr><td>' + GS.fmtDate(t.date) + '</td><td><span class="badge ' + (t.tipe === 'in' ? 'badge-avail' : 'badge-over') + '">' + (t.tipe === 'in' ? 'Pemasukan' : 'Pengeluaran') + '</span></td><td>' + GS.esc(t.ket) + '</td><td>' + GS.esc(t.kat) + '</td><td class="tabular-nums" style="color:' + (t.tipe === 'in' ? '#166534' : 'var(--error)') + ';font-weight:700">' + (t.tipe === 'in' ? '+ ' : '- ') + GS.rp(t.nominal) + '</td></tr>';
        }).join('') : '<tr><td colspan="5" class="text-muted" style="text-align:center;padding:24px">Tidak ada transaksi pada periode ' + GS.esc(label) + '.</td></tr>') +
      '</tbody></table></div>';

    // 3) Filter periode
    const monthSel = document.getElementById('lap-month');
    const rerender_ = function (v) { admState.lapMonth = v; renderAdmLaporan_(el, adm); };
    monthSel.onchange = function () { rerender_(monthSel.value); };
    const rangeGo = document.getElementById('lap-range-go');
    if (rangeGo) {
      rangeGo.onclick = function () {
        const f = (document.getElementById('lap-from') && document.getElementById('lap-from').value) || '';
        const t = (document.getElementById('lap-to') && document.getElementById('lap-to').value) || '';
        if (!f && !t) return GS.toast('Pilih minimal bulan awal atau akhir.', 'warning');
        rerender_('RANGE:' + f + ':' + t);
      };
    }
    document.getElementById('lap-prev').onclick = function () {
      const i = months.indexOf(sel);
      if (sel === 'ALL') return rerender_(months[0]);
      if (i < months.length - 1) rerender_(months[i + 1]);
    };
    document.getElementById('lap-next').onclick = function () {
      const i = months.indexOf(sel);
      if (sel === 'ALL') return;
      if (i > 0) rerender_(months[i - 1]); else rerender_('ALL');
    };

    // 4) Export Excel (.csv UTF-8 BOM) mengikuti periode terpilih
    document.getElementById('btn-exp-xls').onclick = function () {
      const rows = list.map(function (t) {
        return [GS.fmtDate(t.date), t.tipe === 'in' ? 'Pemasukan' : 'Pengeluaran', t.ref || '', t.kat, t.ket, t.tipe === 'in' ? t.nominal : -t.nominal];
      });
      rows.push(['', '', '', '', '', '']);
      rows.push(['', 'TOTAL PEMASUKAN', '', '', label, sum.in]);
      rows.push(['', 'TOTAL PENGELUARAN', '', '', lapFmtPct_(sum.pctPeng) + ' dari pemasukan', -sum.out]);
      rows.push(['', 'LABA BERSIH', '', '', 'Margin ' + lapFmtPct_(sum.pctLaba), sum.laba]);
      const slug = sel === 'ALL' ? 'Semua-Periode' : sel;
      GS.exportCsvExcel('Laporan-Keuangan-Grand-Sujiva-' + slug, ['Tanggal', 'Tipe', 'Referensi', 'Kamar / Kategori', 'Keterangan', 'Nominal (Rp)'], rows);
    };

    // 5) Cetak / Unduh PDF profesional (bagan CSS, ramah cetak) mengikuti periode terpilih
    document.getElementById('btn-exp-pdf').onclick = function () {
      GS.printHtml(lapBuildPdf_({
        label: label, mode: sel, sum: sum, prev: prevSum, prevLabel: prevLabel, series: series,
        jenisRank: jenisRank, katRank: katRank, floors: floors, rows: list, k: k, nIn: nIn
      }));
    };

    // 6) Lazy-Load Chart.js HANYA di menu Laporan (Prinsip 9)
    GS.loadScriptOnce('https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js').then(function () {
      if (!window.Chart || token !== admState.lapToken) return;
      const ctx1 = document.getElementById('ch-cashflow');
      if (ctx1) {
        admState.chartInstances.push(new Chart(ctx1, {
          type: 'bar',
          data: {
            labels: series.length ? series.map(function (s) { return s.label; }) : ['Belum ada data'],
            datasets: [
              { label: 'Pemasukan (Rp)', data: series.map(function (s) { return s.in; }), backgroundColor: '#0D3B2E', borderRadius: 6 },
              { label: 'Pengeluaran (Rp)', data: series.map(function (s) { return s.out; }), backgroundColor: '#EF4444', borderRadius: 6 }
            ]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
              tooltip: {
                callbacks: {
                  label: function (c) { return c.dataset.label + ': Rp ' + Number(c.parsed.y || 0).toLocaleString('id-ID'); },
                  afterBody: function (items) {
                    const row = series[items[0].dataIndex];
                    if (!row) return [];
                    if (!(row.in > 0)) return row.out > 0 ? ['Pengeluaran tanpa pemasukan pada periode ini'] : [];
                    return ['Pengeluaran: ' + lapFmtPct_(row.out / row.in * 100) + ' dari pemasukan', 'Margin laba: ' + lapFmtPct_((row.in - row.out) / row.in * 100)];
                  }
                }
              }
            }
          }
        }));
      }
      const ctx2 = document.getElementById('ch-occ');
      if (ctx2) {
        const flData = function (st) { return floors.map(function (f) { return f[st]; }); };
        admState.chartInstances.push(new Chart(ctx2, {
          type: 'bar',
          data: {
            labels: ['Tipe A (8)', 'Tipe B (17)', 'Tipe C (17)'],
            datasets: [
              { label: 'Terisi', data: flData('terisi'), backgroundColor: '#0F2942', borderRadius: 4 },
              { label: 'Dipesan', data: flData('dipesan'), backgroundColor: '#C6A463', borderRadius: 4 },
              { label: 'Kosong', data: flData('kosong'), backgroundColor: '#16A34A', borderRadius: 4 }
            ]
          },
          options: { responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } } }
        }));
      }
      const donut = function (canvasId, rank, pal) {
        const cv = document.getElementById(canvasId);
        if (!cv || !rank.length) return;
        admState.chartInstances.push(new Chart(cv, {
          type: 'doughnut',
          data: {
            labels: rank.map(function (r) { return r.nama + ' (' + lapFmtPct_(r.pct) + ')'; }),
            datasets: [{ data: rank.map(function (r) { return r.total; }), backgroundColor: rank.map(function (r, i) { return pal[i % pal.length]; }), borderColor: '#fff', borderWidth: 2 }]
          },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '58%',
            plugins: {
              legend: { position: 'bottom' },
              tooltip: { callbacks: { label: function (c) { const r = rank[c.dataIndex]; return r.nama + ': Rp ' + Number(r.total).toLocaleString('id-ID') + ' (' + lapFmtPct_(r.pct) + ')'; } } }
            }
          }
        }));
      };
      donut('ch-in', jenisRank, LAP_PAL_IN_);
      donut('ch-out', katRank, LAP_PAL_OUT_);
    }).catch(function () {});
  }


  // ==========================================================================
  // MENU 15: PROMO, KODE VOUCHER, WA ADMIN & RAHASIA SCRIPT PROPERTIES (R5)
  // ==========================================================================
  function renderAdmPromoWa_(el, adm) {
    const vouchers = adm.vouchers || [];
    const s = adm.settings || {};
    const sec = adm.secretsMasked || {};

    el.innerHTML =
      '<div class="card mb-lg"><div class="card-body">' +
        '<div class="flex justify-between items-center mb-md"><h3 style="margin:0">Manajemen Kode Voucher Promo</h3><button type="button" class="btn btn-gold btn-sm" onclick="GS.admEditVoucher(\'\')">' + GS.icon('plus', 15) + ' Buat Voucher</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode Voucher</th><th>Nama Promo</th><th>Diskon</th><th>Kuota</th><th>Berlaku s/d</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        vouchers.map(function (v) {
          return '<tr><td><span class="badge badge-promo" style="font-family:monospace;font-size:12.5px">' + GS.esc(v.kode_voucher) + '</span></td>' +
            '<td>' + GS.esc(v.nama_promo) + '</td>' +
            '<td><strong>' + (v.tipe_diskon === 'Persen' ? (v.nilai_diskon + '%') : GS.rp(v.nilai_diskon)) + '</strong><br><span class="text-muted" style="font-size:11px">Min. ' + GS.rp(v.min_transaksi) + '</span></td>' +
            '<td class="tabular-nums">' + (v.kuota_terpakai || 0) + ' / ' + (v.kuota_total || 0) + '</td>' +
            '<td>' + GS.fmtDate(v.tgl_berakhir) + '</td>' +
            '<td>' + (v.is_aktif ? '<span class="badge badge-avail">Aktif</span>' : '<span class="badge badge-draft">Nonaktif</span>') + '</td>' +
            '<td><div class="flex gap-xs"><button type="button" class="btn btn-outline btn-sm" onclick="GS.admEditVoucher(\'' + GS.esc(v.kode_voucher) + '\')">Edit</button><button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelVoucher(\'' + GS.esc(v.kode_voucher) + '\')">Hapus</button></div></td></tr>';
        }).join('') + '</tbody></table></div>' +
      '</div></div>' +

      '<div class="split-50-50">' +
        '<div class="card"><div class="card-body"><form id="form-wa-set">' +
          '<h3 style="margin:0 0 12px">WhatsApp Admin, Rekening &amp; Auto-Lock</h3>' +
          '<div class="form-grid-2"><div class="field"><label>Nomor WA Manajemen / Publik (628...)</label><input id="ws-wa" class="input" value="' + GS.esc(s.WA_ADMIN || '') + '"></div><div class="field"><label>Auto-Lock Hold (Jam)</label><input id="ws-hl" type="number" class="input" value="' + (s.HOLD_JAM || 24) + '"></div></div>' +
          '<div class="field"><label>No. WA Penerima Notifikasi Admin Otomatis</label><div class="flex gap-xs"><input id="ws-notif-owner" class="input" placeholder="6285176889930" value="' + GS.esc(s.WA_NOTIF_OWNER || '6285176889930') + '"><button type="button" class="btn btn-outline-primary btn-sm" id="btn-test-wa-owner" style="white-space:nowrap">📲 Tes Kirim WA</button></div><span class="field-hint">Otomatis dikirimi WA via nomor Manajemen (+62 851-3916-3105 / Fonnte) setiap ada Pengajuan Offline, Perpanjang, Pindah, Jadwal Survey, Booking, &amp; Tagihan H-7.</span></div>' +
          '<div class="field"><label>Info Rekening Pembayaran</label><input id="ws-rk" class="input" value="' + GS.esc(s.REKENING_BANK || '') + '"></div>' +
          '<div class="field"><label>Template WA Pengingat H-7</label><textarea id="ws-h7" class="textarea">' + GS.esc(s.TEMPLATE_WA_H7 || (s.TEMPLATE_WA_H3 ? String(s.TEMPLATE_WA_H3).replace(/3 hari/gi, '7 hari') : 'Halo Kak {nama}, pengingat ramah dari Grand Sujiva. Tagihan Kamar {kamar} periode {periode} sebesar {nominal} akan jatuh tempo 7 hari lagi ({jatuh_tempo}). Terima kasih.')) + '</textarea></div>' +
          '<div class="field"><label>Template WA Pengingat H-0</label><textarea id="ws-h0" class="textarea">' + GS.esc(s.TEMPLATE_WA_H0 || '') + '</textarea></div>' +
          '<button type="submit" class="btn btn-primary">Simpan Pengaturan WA</button></form></div></div>' +

        // Panel Rahasia Kelas A — Script Properties (Aturan R5 & R6)
        '<div class="card"><div class="card-body"><form id="form-secrets">' +
          '<div class="flex items-center gap-xs mb-sm">' + GS.icon('lock', 18) + '<h3 style="margin:0">Rahasia Integrasi (Script Properties)</h3></div>' +
          '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px">Token tersimpan terisolasi di <strong>Script Properties GAS</strong> (tidak pernah masuk ke Sheets/Git/Browser). Biarkan kosong bila tidak ingin mengubah; isi <code>__HAPUS__</code> untuk menghapus.</p>' +
          [
            { key: 'GEMINI_API_KEY', hint: 'Wajib untuk fitur <strong>Validasi AI Foto e-KTP</strong> di Dokumen 1 (otomatis tolak foto non-KTP). Buat API Key gratis di <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--primary);text-decoration:underline;font-weight:600">Google AI Studio</a>.' },
            { key: 'FONNTE_TOKEN', hint: 'Opsional — untuk pengiriman notifikasi WhatsApp otomatis lewat Fonnte API.' },
            { key: 'WEBHOOK_SECRET', hint: 'Opsional — kunci keamanan integrasi webhook pihak ketiga.' },
            { key: 'GOOGLE_CLIENT_ID', hint: 'Opsional — untuk integrasi OAuth Google Sign-In.' }
          ].map(function (item) {
            const k = item.key;
            const st = sec[k] || { ada: false, tersamar: '' };
            return '<div class="field"><label>' + k + ' ' + (st.ada ? '<span class="badge badge-avail">Aktif: ' + GS.esc(st.tersamar) + '</span>' : '<span class="badge badge-draft">Belum diisi</span>') + '</label>' +
              '<input id="sec-' + k + '" type="password" class="input" placeholder="Tempel ' + k + ' baru (opsional)">' +
              '<span class="field-hint">' + item.hint + '</span></div>';
          }).join('') +
          '<button type="submit" class="btn btn-gold">' + GS.icon('shield', 15) + ' Simpan Rahasia Secara Aman</button>' +
        '</form></div></div>' +
      '</div>';

    document.getElementById('form-wa-set').onsubmit = async function (e) {
      e.preventDefault();
      const payload = { WA_ADMIN: document.getElementById('ws-wa').value, WA_NOTIF_OWNER: document.getElementById('ws-notif-owner').value.trim() || '6285176889930', HOLD_JAM: Number(document.getElementById('ws-hl').value) || 24, REKENING_BANK: document.getElementById('ws-rk').value, TEMPLATE_WA_H7: document.getElementById('ws-h7').value, TEMPLATE_WA_H0: document.getElementById('ws-h0').value };
      Object.assign(adm.settings, payload);
      GS.toast('Menyimpan pengaturan WA & rekening...', 'info');
      const res = await GS.api('adminSaveSettings', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
    const btnTestWa = document.getElementById('btn-test-wa-owner');
    if (btnTestWa) {
      btnTestWa.onclick = async function () {
        const tgt = document.getElementById('ws-notif-owner').value.trim() || '6285176889930';
        btnTestWa.disabled = true; btnTestWa.textContent = 'Mengirim...';
        const r = await GS.api('adminTestWaNotif', { target: tgt });
        btnTestWa.disabled = false; btnTestWa.textContent = '📲 Tes Kirim WA';
        GS.toast((r && r.message) || 'Gagal tes WA.', r && r.success ? 'success' : 'error');
      };
    }
    document.getElementById('form-secrets').onsubmit = async function (e) {
      e.preventDefault();
      const payload = {};
      ['GEMINI_API_KEY', 'FONNTE_TOKEN', 'WEBHOOK_SECRET', 'GOOGLE_CLIENT_ID'].forEach(function (k) { const v = document.getElementById('sec-' + k).value.trim(); if (v) payload[k] = v; });
      const res = await GS.api('adminSaveSecrets', payload);
      if (res.success) { GS.toast(res.message, 'success'); await GS.refreshAdmin(false); GS.renderAdminPanel('promo'); }
    };
  }
  GS.admEditVoucher = function (code) {
    const v = (getAdm_().vouchers || []).find(function (x) { return x.kode_voucher === code; }) || { kode_voucher: '', nama_promo: '', tipe_diskon: 'Nominal', nilai_diskon: 200000, maks_diskon: 200000, min_transaksi: 1500000, kuota_total: 20, kuota_terpakai: 0, tgl_mulai: new Date().toISOString().slice(0, 10), tgl_berakhir: '2027-12-31', is_aktif: true };
    const ktVal = (v.kuota_total !== undefined && v.kuota_total !== null && v.kuota_total !== '') ? Number(v.kuota_total) : 0;
    const kpVal = (v.kuota_terpakai !== undefined && v.kuota_terpakai !== null && v.kuota_terpakai !== '') ? Number(v.kuota_terpakai) : 0;
    GS.openModal(code ? 'Edit Voucher ' + code : 'Buat Kode Voucher Baru',
      '<div class="form-grid-2"><div class="field"><label>Kode Voucher</label><input id="vc-k" class="input" style="text-transform:uppercase" ' + (code ? 'readonly' : '') + ' value="' + GS.esc(v.kode_voucher) + '" placeholder="SUJIVA200"></div><div class="field"><label>Nama Promo</label><input id="vc-n" class="input" value="' + GS.esc(v.nama_promo) + '"></div></div>' +
      '<div class="form-grid-3"><div class="field"><label>Tipe</label><select id="vc-t" class="select"><option ' + (v.tipe_diskon === 'Nominal' ? 'selected' : '') + '>Nominal</option><option ' + (v.tipe_diskon === 'Persen' ? 'selected' : '') + '>Persen</option></select></div><div class="field"><label>Nilai (Rp / %)</label><input id="vc-v" type="number" min="0" class="input" value="' + (Number(v.nilai_diskon) || 0) + '"></div><div class="field"><label>Maks. Diskon (Rp)</label><input id="vc-m" type="number" min="0" class="input" value="' + (Number(v.maks_diskon) || 0) + '"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Min. Transaksi</label><input id="vc-mn" type="number" min="0" class="input" value="' + (Number(v.min_transaksi) || 0) + '"></div><div class="field"><label>Berlaku s/d</label><input id="vc-e" type="date" class="input" value="' + GS.esc(String(v.tgl_berakhir || '').slice(0, 10)) + '"></div></div>' +
      '<div class="form-grid-2"><div class="field"><label>Kuota Total</label><input id="vc-q" type="number" min="0" class="input" value="' + ktVal + '"></div><div class="field"><label>Kuota Terpakai</label><input id="vc-u" type="number" min="0" class="input" value="' + kpVal + '"><span class="field-hint">Isi 0 jika ingin mereset hitungan terpakai.</span></div></div>' +
      '<label class="flex items-center gap-sm"><input id="vc-a" type="checkbox" ' + (v.is_aktif !== false ? 'checked' : '') + '> Voucher Aktif</label>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-vc-sv">Simpan Voucher</button>'
    );
    document.getElementById('btn-vc-sv').onclick = async function () {
      const adm = getAdm_();
      const rawQ = document.getElementById('vc-q').value;
      const rawU = document.getElementById('vc-u').value;
      const payload = {
        kode_voucher: document.getElementById('vc-k').value.trim().toUpperCase(),
        nama_promo: document.getElementById('vc-n').value,
        tipe_diskon: document.getElementById('vc-t').value,
        nilai_diskon: Math.max(0, Number(document.getElementById('vc-v').value) || 0),
        maks_diskon: Math.max(0, Number(document.getElementById('vc-m').value) || 0),
        min_transaksi: Math.max(0, Number(document.getElementById('vc-mn').value) || 0),
        kuota_total: rawQ === '' ? 0 : Math.max(0, Number(rawQ) || 0),
        kuota_terpakai: rawU === '' ? 0 : Math.max(0, Number(rawU) || 0),
        tgl_mulai: v.tgl_mulai,
        tgl_berakhir: document.getElementById('vc-e').value,
        is_aktif: document.getElementById('vc-a').checked
      };
      if (code) Object.assign(v, payload);
      else adm.vouchers = [payload].concat(adm.vouchers || []);
      GS.Store.set('admin_boot', adm);
      GS.closeModal();
      GS.renderAdminPanel('promo');
      const res = await GS.api('adminSaveVoucher', payload);
      if (res.success) {
        GS.toast(res.message, 'success');
        await Promise.all([GS.refreshAdmin(true), GS.refreshPublic(true)]);
      } else {
        GS.toast(res.message, 'error');
        GS.refreshAdmin(true);
      }
    };
  };
  GS.admDelVoucher = async function (code) {
    if (!confirm('Hapus voucher ' + code + '?')) return;
    const adm = getAdm_();
    adm.vouchers = (adm.vouchers || []).filter(function (x) { return x.kode_voucher !== code; });
    GS.renderAdminPanel('promo');
    const res = await GS.api('adminDeleteVoucher', { kode_voucher: code });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); GS.refreshPublic(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  // ==========================================================================
  // MENU 16: PENGELUARAN OPERASIONAL
  // ==========================================================================
  function renderAdmPengeluaran_(el, adm) {
    const list = adm.expenses || [];
    el.innerHTML =
      '<div class="flex justify-between items-center mb-md"><h3 style="margin:0">Catatan Pengeluaran Operasional</h3><button type="button" class="btn btn-primary btn-sm" onclick="GS.admAddExpenseModal()">' + GS.icon('plus', 15) + ' Catat Pengeluaran</button></div>' +
      bulkBarHtml_() +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="chk-all" title="Pilih Semua"></th><th>Tanggal</th><th>Kategori</th><th>Deskripsi</th><th>Nominal</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (e) {
        return '<tr><td><input type="checkbox" class="chk-row" value="' + GS.esc(e.id_pengeluaran) + '"></td><td>' + GS.fmtDate(e.tanggal) + '</td><td><span class="badge badge-sand">' + GS.esc(e.kategori) + '</span></td><td>' + GS.esc(e.deskripsi) + '</td>' +
          '<td class="tabular-nums" style="color:var(--error);font-weight:700">' + GS.rp(e.nominal) + '</td>' +
          '<td><button type="button" class="btn btn-outline-danger btn-sm" onclick="GS.admDelExpense(\'' + GS.esc(e.id_pengeluaran) + '\')">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    bindBulkTable_(el, {
      menu: 'pengeluaran', label: 'pengeluaran',
      onDeleteOne: function (id) { return GS.api('adminDeleteExpense', { id_pengeluaran: id }); }
    });
  }
  GS.admAddExpenseModal = function () {
    GS.openModal('Catat Pengeluaran Operasional',
      '<div class="form-grid-2"><div class="field"><label>Tanggal</label><input id="ex-tg" type="date" class="input" value="' + new Date().toISOString().slice(0, 10) + '"></div><div class="field"><label>Kategori</label><select id="ex-kt" class="select"><option>Listrik</option><option>Air</option><option>WiFi</option><option>Perawatan</option><option>Gaji</option><option>Lainnya</option></select></div></div>' +
      '<div class="field"><label>Deskripsi Pengeluaran</label><input id="ex-ds" class="input" placeholder="Misal: Service AC Kamar 208"></div>' +
      '<div class="field"><label>Nominal (Rp)</label><input id="ex-nm" type="number" class="input" value="250000"></div>' +
      '<div class="field"><label>Foto Nota (Opsional)</label>' +
        GS.mediaInputHtml({ id: 'ex-nt', accept: 'image/*', hint: 'Foto nota belanja langsung dengan kamera atau pilih file.' }) +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-ex-sv">Simpan Pengeluaran</button>'
    );
    const notaMedia = GS.bindMediaInput('ex-nt', null, { cameraTitle: 'Foto Nota Pengeluaran', facingMode: 'environment', maxW: 900, quality: 0.75 });
    document.getElementById('btn-ex-sv').onclick = async function () {
      await notaMedia.waitReady();
      const adm = getAdm_();
      const payload = { tanggal: document.getElementById('ex-tg').value, kategori: document.getElementById('ex-kt').value, deskripsi: document.getElementById('ex-ds').value, nominal: Number(document.getElementById('ex-nm').value), nota_base64: notaMedia.getValue() };
      adm.expenses = [Object.assign({ id_pengeluaran: 'EXP-BARU' }, payload)].concat(adm.expenses || []);
      GS.recomputeAdminKpi();
      GS.closeModal();
      GS.renderAdminPanel('pengeluaran');
      const res = await GS.api('adminSaveExpense', payload);
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(true); }
      else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
    };
  };
  GS.admDelExpense = async function (id) {
    if (!confirm('Hapus data pengeluaran ini?')) return;
    const adm = getAdm_();
    adm.expenses = (adm.expenses || []).filter(function (x) { return x.id_pengeluaran !== id; });
    GS.recomputeAdminKpi();
    GS.renderAdminPanel('pengeluaran');
    const res = await GS.api('adminDeleteExpense', { id_pengeluaran: id });
    if (res.success) { GS.toast(res.message, 'success'); GS.refreshAdmin(false); }
    else { GS.toast(res.message, 'error'); GS.refreshAdmin(true); }
  };

  // ==========================================================================
  // MENU 17: UTILITAS MIGRASI DATABASE (DRY-RUN & DELTA-SYNC)
  // ==========================================================================
  function renderAdmMigrasi_(el) {
    el.innerHTML =
      '<div class="card"><div class="card-body">' +
        '<div class="flex items-center gap-sm mb-sm">' + GS.icon('database', 20) + '<h3 style="margin:0">Migrasi &amp; Sinkronisasi Database (Upgrade Aman Tanpa Menyentuh App Lama)</h3></div>' +
        '<p class="text-muted" style="font-size:13px">Spreadsheet lama hanya dibaca (read-only) berbasis nama header. Gunakan <strong>Pindai (Dry-Run)</strong> terlebih dahulu untuk melihat simulasi jumlah data yang ditambah/diperbarui sebelum eksekusi <strong>Delta-Sync</strong>.</p>' +
        '<div class="field"><label>ID atau URL Spreadsheet Database LAMA</label><input id="mg-src" class="input" placeholder="https://docs.google.com/spreadsheets/d/1ABC.../edit atau ID Spreadsheet"></div>' +
        '<div class="flex gap-sm flex-wrap mb-md">' +
          '<button type="button" class="btn btn-outline-primary" id="btn-mg-scan">' + GS.icon('search', 15) + ' 1. Pindai Simulasi (Dry-Run)</button>' +
          '<button type="button" class="btn btn-primary" id="btn-mg-exec">' + GS.icon('zap', 15) + ' 2. Jalankan Migrasi / Delta-Sync</button>' +
        '</div>' +
        '<div id="mg-result"></div>' +
      '</div></div>';

    async function runMig_(dryRun) {
      const src = document.getElementById('mg-src').value.trim();
      if (!src) return GS.toast('Masukkan ID atau URL Spreadsheet lama terlebih dahulu.', 'warning');
      if (!dryRun && !confirm('Jalankan migrasi / delta-sync nyata dari spreadsheet lama? Operasi ini idempoten (aman diulang).')) return;
      const box = document.getElementById('mg-result');
      box.innerHTML = '<p class="text-muted">Memproses ' + (dryRun ? 'Dry-Run Pindai...' : 'Migrasi Batch...') + '</p>';
      const res = await GS.api(dryRun ? 'migrasiScan' : 'migrasiExecute', { sourceId: src });
      if (res.success && res.data) {
        GS.toast(res.message, 'success');
        box.innerHTML =
          '<div class="badge ' + (dryRun ? 'badge-hold' : 'badge-avail') + ' mb-sm">' + (dryRun ? 'HASIL DRY-RUN (BELUM MENULIS)' : 'MIGRASI SELESAI') + ' — ' + GS.esc(res.data.sourceName) + '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Sheet Target</th><th>Baris Sumber</th><th>Ditambah (Insert)</th><th>Diperbarui (Update)</th><th>Dilewati (Skip)</th></tr></thead><tbody>' +
          (res.data.report || []).map(function (r) {
            return '<tr><td><strong>' + GS.esc(r.target) + '</strong></td><td>' + r.sourceCount + '</td><td style="color:#166534;font-weight:700">+' + r.inserted + '</td><td style="color:#1E40AF;font-weight:700">' + r.updated + '</td><td class="text-muted">' + r.skipped + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        if (!dryRun) await GS.refreshAdmin(false);
      } else {
        box.innerHTML = '<div class="field-err">' + GS.esc(res.message || 'Migrasi gagal.') + '</div>';
      }
    }
    document.getElementById('btn-mg-scan').onclick = function () { runMig_(true); };
    document.getElementById('btn-mg-exec').onclick = function () { runMig_(false); };
  }

  // ==========================================================================
  // MENU 18: LOG AKTIVITAS ADMIN & USER (EKSKLUSIF ADMIN DARURAT)
  // ==========================================================================
  function renderAdmAktivitas_(el) {
    if (!isDaruratAdmin_()) {
      el.innerHTML =
        '<div class="card"><div class="card-body"><div class="empty-state">' +
          '<div class="empty-icon">' + GS.icon('lock', 24) + '</div>' +
          '<p class="text-muted" style="max-width:440px;margin:0 auto">Akses terbatas. Log Aktivitas Admin &amp; User hanya dapat diakses saat masuk menggunakan <strong>admin.darurat</strong>.</p>' +
        '</div></div></div>';
      return;
    }

    const roleTab = admState.logRoleTab || 'all';
    const q = String(admState.logQuery || '').trim().toLowerCase();
    const logs = admState.activityLogs || null;

    function roleMatch_(r) {
      const rl = String(r.role || '').toUpperCase();
      if (roleTab === 'admin') return rl === 'ADMIN';
      if (roleTab === 'user') return rl === 'PENGHUNI' || rl === 'CALON';
      if (roleTab === 'sys') return rl === 'SYSTEM' || rl === 'PERF' || rl === 'PUBLIC';
      return true;
    }

    function aksiBadge_(aksi) {
      const a = String(aksi || '');
      if (/DELETE|CANCEL|REJECT|FAIL|HAPUS|DARURAT/i.test(a)) return 'badge-over';
      if (/SAVE|UPDATE|MARK_PAID|APPROVE|BULK|SIGN|CREATE|REQUEST|UPLOAD/i.test(a)) return 'badge-avail';
      return 'badge-sand';
    }

    const filtered = (logs || []).filter(function (r) {
      if (!roleMatch_(r)) return false;
      if (!q) return true;
      return (String(r.aktor || '') + ' ' + String(r.nama || '') + ' ' + String(r.aksi || '') + ' ' + String(r.detail || '')).toLowerCase().indexOf(q) > -1;
    });

    el.innerHTML =
      '<div class="card mb-md"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
          '<div>' +
            '<div class="flex items-center gap-xs">' + GS.icon('shield', 19) + '<h3 style="margin:0">Log Aktivitas Admin &amp; User (Audit Darurat)</h3></div>' +
            '<span class="text-muted" style="font-size:12.5px">Merekam login, perubahan data kamar/tagihan/akun/pengaturan, penghapusan, serta aktivitas penghuni.</span>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-log-refresh">' + GS.icon('refresh', 14) + ' Segarkan Log</button>' +
        '</div>' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mt-sm">' +
          '<div class="flex gap-xs flex-wrap">' +
            [
              { id: 'all', label: 'Semua' },
              { id: 'admin', label: 'Admin' },
              { id: 'user', label: 'Penghuni / Calon' },
              { id: 'sys', label: 'Sistem' }
            ].map(function (t) {
              return '<button type="button" class="btn btn-sm ' + (roleTab === t.id ? 'btn-primary' : 'btn-outline') + '" data-ltab="' + t.id + '">' + t.label + '</button>';
            }).join('') +
          '</div>' +
          '<input id="log-search" class="input" style="max-width:280px" placeholder="Cari nama, email, aksi, detail..." value="' + GS.esc(admState.logQuery || '') + '">' +
        '</div>' +
      '</div></div>' +
      (!logs
        ? '<div class="card"><div class="card-body"><p class="text-muted">Memuat catatan aktivitas terbaru dari server...</p></div></div>'
        : (!filtered.length
            ? '<div class="empty-state"><p class="text-muted">Belum ada catatan aktivitas yang cocok dengan filter.</p></div>'
            : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Aktor &amp; Peran</th><th>Aksi</th><th>Detail Perubahan</th></tr></thead><tbody>' +
              filtered.map(function (r) {
                return '<tr>' +
                  '<td style="white-space:nowrap;font-size:12px">' + GS.fmtDateTime(r.waktu) + '</td>' +
                  '<td><strong>' + GS.esc(r.nama || r.aktor || '-') + '</strong>' +
                    (r.nama && r.aktor ? '<div class="text-muted" style="font-size:11.5px">' + GS.esc(r.aktor) + '</div>' : '') +
                    '<span class="badge ' + (String(r.role) === 'Admin' ? 'badge-occ' : 'badge-draft') + '" style="margin-top:3px">' + GS.esc(r.role || '-') + '</span>' +
                  '</td>' +
                  '<td><span class="badge ' + aksiBadge_(r.aksi) + '" style="font-family:monospace;font-size:11.5px">' + GS.esc(r.aksi || '-') + '</span></td>' +
                  '<td style="max-width:420px;font-size:12.5px;word-break:break-word">' + GS.esc(r.detail || '-') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>'));

    async function fetchLogs_(showToast) {
      const btn = document.getElementById('btn-log-refresh');
      if (btn) { btn.disabled = true; btn.textContent = 'Memuat...'; }
      const res = await GS.api('adminGetActivityLogs', { limit: 400 });
      if (res && res.success && res.data) {
        admState.activityLogs = res.data.logs || [];
        if (showToast) GS.toast('Log aktivitas diperbarui (' + admState.activityLogs.length + ' entri).', 'success');
        renderAdmAktivitas_(el);
      } else {
        if (btn) { btn.disabled = false; btn.innerHTML = GS.icon('refresh', 14) + ' Segarkan Log'; }
        GS.toast((res && res.message) || 'Gagal memuat log aktivitas.', 'error');
      }
    }

    const btnRef = document.getElementById('btn-log-refresh');
    if (btnRef) btnRef.onclick = function () { fetchLogs_(true); };

    Array.prototype.forEach.call(el.querySelectorAll('[data-ltab]'), function (b) {
      b.onclick = function () { admState.logRoleTab = b.getAttribute('data-ltab'); renderAdmAktivitas_(el); };
    });
    const sEl = document.getElementById('log-search');
    if (sEl) {
      sEl.oninput = function () {
        admState.logQuery = sEl.value;
        const pos = sEl.selectionStart;
        renderAdmAktivitas_(el);
        const sNew = document.getElementById('log-search');
        if (sNew) { sNew.focus(); try { sNew.setSelectionRange(pos, pos); } catch (e) {} }
      };
    }

    if (!logs && !admState.logsFetching) {
      admState.logsFetching = true;
      fetchLogs_(false).finally(function () { admState.logsFetching = false; });
    }
  }

  function renderAdmReward_(el, adm) {
    const settings = adm.settings || {};
    const cfg = GS.getRewardConfig(settings);
    let claims = [];
    if (Array.isArray(settings.REWARD_CLAIMS_JSON)) {
      claims = settings.REWARD_CLAIMS_JSON;
    } else {
      try { claims = JSON.parse(settings.REWARD_CLAIMS_JSON || '[]') || []; } catch (e) { claims = []; }
    }

    el.innerHTML =
      '<div class="split-50-50">' +
        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 6px;font-size:17px">Pengaturan Info &amp; Benefit Sujiva Reward</h3>' +
          '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px">Atur informasi benefit yang tampil di menu <strong>Sujiva Reward</strong> penghuni (1 baris = 1 poin benefit).</p>' +
          '<form id="form-adm-reward">' +
            '<div class="field"><label>Judul Halaman Reward</label><input id="arw-title" class="input" value="' + GS.esc(cfg.title) + '"></div>' +
            '<div class="field"><label>Keterangan Singkat</label><textarea id="arw-sub" class="input" rows="2">' + GS.esc(cfg.subtitle) + '</textarea></div>' +
            '<div class="field"><label>Daftar Benefit 6 Bulan (Free 50%)</label><textarea id="arw-t6" class="input" rows="4">' + GS.esc(cfg.tier6.join('\n')) + '</textarea></div>' +
            '<div class="field"><label>Daftar Benefit 12 Bulan (Free 100%)</label><textarea id="arw-t12" class="input" rows="5">' + GS.esc(cfg.tier12.join('\n')) + '</textarea></div>' +
            '<button type="submit" id="btn-arw-save" class="btn btn-primary w-full">' + GS.icon('check', 15) + ' Simpan Pengaturan Sujiva Reward</button>' +
          '</form>' +
        '</div></div>' +

        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 6px;font-size:17px">Daftar Pengguna Benefit Reward (' + claims.length + ')</h3>' +
          '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px">Penghuni yang telah mengaktifkan kode voucher E-Sujiva setelah genap 6 bulan (bln ke-7) atau 12 bulan (bln ke-13).</p>' +
          (!claims.length
            ? '<div class="empty-state" style="padding:28px"><p class="text-muted" style="margin:0">Belum ada penghuni yang mengklaim Sujiva Reward.</p></div>'
            : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Penghuni &amp; Kamar</th><th>Tier &amp; Benefit</th><th>Kode &amp; Tgl</th><th>Status &amp; Aksi</th></tr></thead><tbody>' +
                claims.map(function (c) {
                  const isDone = c.status === 'Sudah Diberikan';
                  return '<tr>' +
                    '<td><strong>' + GS.esc(c.nama_penghuni) + '</strong><br><span class="text-muted" style="font-size:11.5px">Kamar ' + GS.esc(c.no_kamar) + ' • Huni ' + GS.esc(c.lama_huni_bulan || 0) + ' bln</span></td>' +
                    '<td><span class="badge ' + (Number(c.tier) === 12 ? 'badge-promo' : 'badge-avail') + '">' + GS.esc(c.tier) + ' Bulan (' + (Number(c.tier) === 12 ? 'Free 100%' : 'Free 50%') + ')</span><div style="font-size:12.5px;margin-top:4px;font-weight:600">' + GS.esc(c.benefit) + '</div>' + (c.catatan ? '<div class="text-muted" style="font-size:11.5px">' + GS.esc(c.catatan) + '</div>' : '') + '</td>' +
                    '<td><code>' + GS.esc(c.kode_voucher) + '</code><br><span class="text-muted" style="font-size:11.5px">' + GS.fmtDate(c.tgl_klaim) + '</span></td>' +
                    '<td>' +
                      GS.statusBadge(isDone ? 'Lunas' : 'Menunggu') + ' <span style="font-size:12px">' + GS.esc(c.status) + '</span>' +
                      (!isDone ? '<div style="margin-top:6px"><button type="button" class="btn btn-primary btn-sm" onclick="GS.admMarkReward(\'' + GS.esc(c.id_klaim) + '\',\'Sudah Diberikan\')">✓ Tandai Diberikan</button></div>' : '') +
                    '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>') +
        '</div></div>' +
      '</div>';

    const form = document.getElementById('form-adm-reward');
    if (form) {
      form.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById('btn-arw-save');
        btn.disabled = true; btn.textContent = 'Menyimpan...';
        const nextCfg = {
          title: document.getElementById('arw-title').value.trim() || cfg.title,
          subtitle: document.getElementById('arw-sub').value.trim() || cfg.subtitle,
          tier6: document.getElementById('arw-t6').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
          tier12: document.getElementById('arw-t12').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean)
        };
        const res = await GS.api('adminSaveSettings', { REWARD_CONFIG_JSON: JSON.stringify(nextCfg) });
        btn.disabled = false; btn.innerHTML = GS.icon('check', 15) + ' Simpan Pengaturan Sujiva Reward';
        if (res && res.success) {
          adm.settings = Object.assign({}, adm.settings || {}, { REWARD_CONFIG_JSON: JSON.stringify(nextCfg) });
          GS.toast('Pengaturan Sujiva Reward tersimpan!', 'success');
          GS.refreshAdmin(false);
        } else {
          GS.toast((res && res.message) || 'Gagal menyimpan pengaturan reward.', 'error');
        }
      };
    }
  }

  GS.admMarkReward = async function (idKlaim, status) {
    const res = await GS.api('adminUpdateRewardClaim', { id_klaim: idKlaim, status: status });
    if (res && res.success) {
      const adm = getAdm_();
      if (res.data && res.data.claims) {
        adm.settings = Object.assign({}, adm.settings || {}, { REWARD_CLAIMS_JSON: res.data.claims });
      }
      GS.toast(res.message || 'Status klaim diperbarui!', 'success');
      GS.renderAdminPanel('reward');
    } else {
      GS.toast((res && res.message) || 'Gagal memperbarui status klaim.', 'error');
    }
  };
})(window.GS);
