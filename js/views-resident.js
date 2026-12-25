/**
 * ============================================================================
 * GRAND SUJIVA — PORTAL PENGHUNI & CALON PENGHUNI (js/views-resident.js)
 * Beranda & E-Kontrak Digital (TTD Layar + PDF), Tagihan & Kwitansi QR,
 * Keluhan Fasilitas (Foto + Stepper), Booking/Survey, Profil & Perpanjangan/Pindah.
 * ============================================================================
 */
(function (GS) {
  'use strict';

  function getRes_() {
    return GS.state.residentData || { profile: {}, room: null, contract: null, bills: [], bookings: [], surveys: [], complaints: [], inventories: [], pengumuman: [], settings: {} };
  }

  function isDocsComplete_(rd) {
    const auth = GS.Store.getAuth();
    const p = (rd && rd.profile) || (auth && auth.user) || {};
    if (p.role === 'Admin') return true;
    return !!(p.has_complete_docs || p.has_ktp);
  }

  function hasActiveRoom_(rd) {
    const k = rd && rd.contract;
    return !!(k && k.status_kontrak !== 'Selesai');
  }

  function getResReviewCount_(rd) {
    if (rd && typeof rd.my_review_count === 'number') return rd.my_review_count;
    const uid = (rd && rd.profile && rd.profile.id_user) || '';
    if (typeof GS.getMyReviewCount === 'function') return GS.getMyReviewCount(uid);
    return 0;
  }

  function needsMandatorySign_(rd) {
    const p = (rd && rd.profile) || {};
    if (p.role === 'Admin') return false;
    const k = (rd && rd.contract && rd.contract.status_kontrak !== 'Selesai') ? rd.contract : null;
    if (!k || k.setuju_tatib_at) return false;
    return k.status_kontrak === 'Aktif';
  }

  function renderResidentShell_(activeTab, contentHtml) {
    document.body.classList.remove('has-mobile-bar');
    setTimeout(function () { if (GS.startTour) GS.startTour(false); }, 800);
    const rd = getRes_();
    const u = rd.profile || (GS.Store.getAuth() ? GS.Store.getAuth().user : {});
    const locked = !isDocsComplete_(rd);
    const mustSign = !locked && needsMandatorySign_(rd);
    const unpaidCnt = (rd.bills || []).filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; }).length;
    const noRoom = !hasActiveRoom_(rd);

    const menus = [
      { id: 'beranda', icon: 'home', label: 'Beranda & E-Kontrak' },
      { id: 'tagihan', icon: 'receipt', label: 'Tagihan & Kwitansi QR', badge: unpaidCnt },
      { id: 'booking', icon: 'calendar', label: 'Booking & Survey Saya', badge: (rd.bookings || []).filter(function (b) { return b.status_booking === 'Menunggu Bayar'; }).length },
      { id: 'keluhan', icon: 'wrench', label: 'Keluhan Fasilitas' },
      { id: 'masukan', icon: 'megaphone', label: 'Masukan Pengembangan' },
      { id: 'profil', icon: 'users', label: 'Profil & Verifikasi e-KTP' },
      { id: 'reward', icon: 'tag', label: 'Sujiva Reward' },
      { id: 'perpanjangan', icon: 'file', label: 'Perpanjang / Check-out' }
    ];

    document.getElementById('app-shell').innerHTML =
      '<div class="sidebar-backdrop" id="res-sb-bg" onclick="GS.toggleSidebar(false)"></div>' +
      '<div class="portal-layout">' +
        '<aside class="sidebar sidebar-resident" id="portal-sidebar">' +
          '<div class="sidebar-brand">' +
            '<img src="assets/logo.png" alt="Grand Sujiva" class="brand-logo">' +
            '<div><div class="brand-name">GRAND SUJIVA</div><div class="brand-sub">Portal Penghuni</div></div>' +
          '</div>' +
          '<div class="sidebar-menu-label">MENU PENGHUNI</div>' +
          '<nav class="sidebar-nav">' +
            menus.map(function (m) {
              const isSignLocked = mustSign && m.id !== 'beranda';
              const isRoomLocked = !locked && !mustSign && noRoom && (m.id === 'keluhan' || m.id === 'masukan');
              const isItemLocked = (locked && m.id !== 'profil' && m.id !== 'booking') || isSignLocked || isRoomLocked;
              return '<button type="button" data-tour="menu-' + m.id + '" class="nav-item ' + (activeTab === m.id ? 'active' : '') + '" ' +
                (isSignLocked ? 'style="opacity:0.5;cursor:not-allowed" title="Wajib tanda tangan E-Kontrak terlebih dahulu" onclick="GS.toast(\'Pelunasan Anda sudah diverifikasi Admin! Silakan tanda tangani E-Kontrak terlebih dahulu untuk membuka semua menu.\',\'warning\')"'
                : isRoomLocked ? 'style="opacity:0.5;cursor:not-allowed" title="Tersedia setelah Anda memiliki kamar aktif" onclick="GS.toast(\'Menu ' + m.label + ' hanya tersedia bagi penghuni yang memiliki kamar aktif.\',\'warning\')"'
                : isItemLocked ? 'style="opacity:0.5;cursor:not-allowed" title="Wajib verifikasi foto e-KTP terlebih dahulu" onclick="GS.toast(\'Menu ini terbuka setelah Anda mengunggah foto e-KTP asli di menu Profil. Jadwal Survey sudah bisa langsung digunakan!\',\'warning\')"'
                  : 'onclick="GS.toggleSidebar(false);location.hash=\'#/penghuni/' + m.id + '\'"') + '>' +
                '<span class="nav-item-left">' + GS.icon(isItemLocked ? 'lock' : m.icon, 16) + '<span>' + m.label + '</span></span>' +
                (!isItemLocked && m.badge ? '<span class="nav-badge">' + m.badge + '</span>' : '') +
              '</button>';
            }).join('') +
            '<div style="border-top:1px solid var(--outline);margin:12px 0"></div>' +
            '<button type="button" data-tour="menu-katalog" class="nav-item" onclick="location.hash=\'#/\'">' +
              '<span class="nav-item-left">' + GS.icon('building', 16) + '<span>Lihat Katalog 42 Kamar</span></span>' +
            '</button>' +
            '<button type="button" class="nav-item" style="background:#0D3B2E;color:#FFFFFF;border:1px solid rgba(212,168,83,0.65);border-radius:10px;margin:6px 0;font-weight:700;box-shadow:0 3px 10px rgba(13,59,46,0.22)" onclick="GS.toggleSidebar(false);if(location.hash!==\'#/penghuni/beranda\'&&location.hash!==\'#/penghuni\'){location.hash=\'#/penghuni/beranda\';setTimeout(function(){GS.startTour(true);},350);}else{GS.startTour(true);}">' +
              '<span class="nav-item-left"><span>🧭</span><span style="color:#FFFFFF">Tur Panduan</span></span>' +
              '<span style="font-size:10px;font-weight:700;background:#D4A853;color:#0D3B2E;padding:2px 7px;border-radius:999px">Mulai</span>' +
            '</button>' +
            (!GS.isStandaloneApp()
              ? '<button type="button" class="nav-item" onclick="GS.toggleSidebar(false);GS.promptInstallApp()">' +
                  '<span class="nav-item-left">' + GS.icon('download', 16) + '<span>Pasang Aplikasi di HP</span></span>' +
                '</button>' : '') +
          '</nav>' +
          '<div style="padding:14px 14px calc(18px + env(safe-area-inset-bottom, 0px));border-top:1px solid var(--outline)">' +
            '<button type="button" class="btn btn-outline-danger w-full btn-sm" onclick="GS.logout()">' + GS.icon('logout', 15) + ' Keluar</button>' +
          '</div>' +
        '</aside>' +
        '<div class="portal-main">' +
          '<header class="portal-topbar">' +
            '<div class="topbar-left">' +
              '<button type="button" class="btn btn-outline btn-icon sidebar-mobile-toggle" onclick="GS.toggleSidebar(true)">' + GS.icon('menu', 18) + '</button>' +
              (u.foto_profil_url
                ? '<img src="' + GS.esc(u.foto_profil_url) + '" alt="PP" style="width:36px;height:36px;border-radius:999px;object-fit:cover;object-position:' + GS.esc((function () { try { return localStorage.getItem('gs_avatar_pos_' + (u.id_user || '')) || 'center center'; } catch (e) { return 'center center'; } })()) + ';border:2px solid #0D3B2E;box-shadow:0 1px 4px rgba(15,23,42,0.12);flex-shrink:0">'
                : '') +
              '<div class="topbar-title-wrap">' +
                '<div class="topbar-title">Halo, ' + GS.esc(u.nama_lengkap || 'Penghuni') + '</div>' +
                '<div class="topbar-sub">' + (locked ? 'Siap Survey • Unggah e-KTP untuk Booking' : (u.no_kamar_aktif ? ('Kamar ' + GS.esc(u.no_kamar_aktif) + ' • Penghuni Aktif') : 'Calon Penghuni Terverifikasi')) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="topbar-actions" data-tour="topbar-actions">' +
              (locked ? '<span class="badge badge-hold">' + GS.icon('calendar', 12) + ' Siap Survey (Booking: e-KTP)</span>' : (u.no_kamar_aktif ? '<span class="badge badge-avail">' + GS.icon('key', 12) + ' Kamar ' + GS.esc(u.no_kamar_aktif) + '</span>' : '<span class="badge badge-avail">' + GS.icon('check', 12) + ' e-KTP Terverifikasi</span>')) +
              '<a href="https://wa.me/6281333665524?text=' + encodeURIComponent('Halo Bu Ella, saya ' + (u.nama_lengkap || 'Penghuni') + (u.no_kamar_aktif ? (' (Kamar ' + u.no_kamar_aktif + ')') : '') + ' dari Grand Sujiva, izin bertanya...') + '" target="_blank" rel="noopener" class="btn btn-sm" style="background:#16A34A;color:#fff;border-color:#16A34A" title="Chat WhatsApp Bu Ella (Ibu Kos Grand Sujiva)">' + GS.icon('phone', 14) + ' WA Bu Ella</a>' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="GS.openBiometricModal()">' + GS.icon('fingerprint', 14) + ' Face ID</button>' +
              '<button type="button" class="btn btn-outline btn-sm" onclick="GS.openChangePassModal()">' + GS.icon('key', 14) + ' Sandi</button>' +
              '<button type="button" class="btn btn-outline btn-icon" title="Segarkan" onclick="GS.refreshResident(true)">' + GS.icon('refresh', 15) + '</button>' +
            '</div>' +
          '</header>' +
          '<div class="portal-content">' + contentHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  GS.renderResidentPortal = function (subTab) {
    const rd = getRes_();
    const locked = !isDocsComplete_(rd);
    const mustSign = !locked && needsMandatorySign_(rd);
    const reqTab = subTab || (locked ? 'booking' : 'beranda');
    if (mustSign && reqTab !== 'beranda') {
      location.hash = '#/penghuni/beranda';
      return renderResHome_(rd);
    }
    const tab = (locked && reqTab !== 'booking' && reqTab !== 'profil') ? 'profil' : reqTab;
    if (tab === 'beranda') return renderResHome_(rd);
    if (tab === 'tagihan') return renderResBills_(rd);
    if (tab === 'booking') return renderResBookings_(rd);
    if (tab === 'masukan') {
      if (!hasActiveRoom_(rd)) {
        return renderResidentShell_('masukan',
          '<h2 class="font-display mb-md" style="margin:0 0 16px;font-size:24px">Masukan Pengembangan</h2>' +
          '<div class="card"><div class="card-body"><div class="empty-state">' +
            '<div class="empty-icon">' + GS.icon('lock', 24) + '</div>' +
            '<p class="text-muted" style="max-width:420px;margin:0 auto 14px">Fitur Masukan Pengembangan hanya tersedia bagi penghuni yang memiliki <strong>kamar aktif</strong>. Silakan booking kamar terlebih dahulu.</p>' +
            '<a href="#/" class="btn btn-primary btn-sm">Jelajahi 42 Kamar</a>' +
          '</div></div></div>');
      }
      return renderResFeedback_(rd);
    }
    if (tab === 'keluhan') {
      if (!hasActiveRoom_(rd)) {
        return renderResidentShell_('keluhan',
          '<h2 class="font-display mb-md" style="margin:0 0 16px;font-size:24px">Keluhan &amp; Perbaikan Fasilitas</h2>' +
          '<div class="card"><div class="card-body"><div class="empty-state">' +
            '<div class="empty-icon">' + GS.icon('lock', 24) + '</div>' +
            '<p class="text-muted" style="max-width:420px;margin:0 auto 14px">Fitur Keluhan hanya tersedia bagi penghuni yang memiliki <strong>kamar aktif</strong>. Silakan booking kamar terlebih dahulu.</p>' +
            '<a href="#/" class="btn btn-primary btn-sm">Jelajahi 42 Kamar</a>' +
          '</div></div></div>');
      }
      return renderResComplaints_(rd);
    }
    if (tab === 'profil') return renderResProfile_(rd);
    if (tab === 'reward') return renderResReward_(rd);
    if (tab === 'perpanjangan') return renderResRenewal_(rd);
    return renderResHome_(rd);
  };

  function renderResHome_(rd) {
    const k = (rd.contract && rd.contract.status_kontrak !== 'Selesai') ? rd.contract : null;
    const pastContracts = (rd.contracts || []).filter(function (c) { return c.status_kontrak === 'Selesai'; });
    const unpaid = (rd.bills || []).filter(function (b) { return b.status_bayar !== 'Lunas' && b.status_bayar !== 'Dibatalkan'; });
    const unpaidTotal = unpaid.reduce(function (a, b) { return a + Number(b.nominal_tagihan || 0); }, 0);
    const daysToStart = k ? GS.calendarDayDiff(k.tgl_mulai) : null;
    const daysLeft = k ? GS.calendarDayDiff(k.tgl_selesai) : null;
    const notStartedYet = !!(k && daysToStart !== null && daysToStart > 0);
    const isNearEnd = !!(k && !notStartedYet && daysLeft !== null && daysLeft <= 7);
    const masaValHtml = !k
      ? '-'
      : (notStartedYet
          ? '<span style="color:var(--secondary-text)">Belum Berjalan</span>'
          : (daysLeft > 0 ? (daysLeft + ' Hari') : (daysLeft === 0 ? 'Hari Terakhir' : 'Jatuh Tempo')));
    const masaSubHtml = !k
      ? 'Belum memiliki kontrak aktif'
      : (notStartedYet
          ? ('Mulai huni: <strong>' + GS.fmtDate(k.tgl_mulai) + '</strong> (' + daysToStart + ' hari lagi) • s/d ' + GS.fmtDate(k.tgl_selesai))
          : ('Berakhir: ' + GS.fmtDate(k.tgl_selesai) + ' (' + GS.esc(k.nama_paket) + ')'));
    const rules = (rd.settings && Array.isArray(rd.settings.TATA_TERTIB)) ? rd.settings.TATA_TERTIB : [];
    const waManajemen = (rd.settings && rd.settings.WA_ADMIN) || (GS.state.publicData && GS.state.publicData.settings && GS.state.publicData.settings.WA_ADMIN) || '6281234567890';

    const body =
      '<div class="kpi-grid kpi-grid-3" data-tour="res-kpi">' +
        '<div class="kpi-card kpi-navy">' +
          '<div class="kpi-label">UNIT KAMAR AKTIF</div>' +
          '<div class="kpi-val">' + (rd.profile.no_kamar_aktif ? ('Kamar ' + GS.esc(rd.profile.no_kamar_aktif)) : 'Belum Ada') + '</div>' +
          '<div class="kpi-sub">' + (rd.room ? ('Lantai ' + GS.esc(GS.lantaiDariKamar(rd.room.no_kamar, rd.room.lantai)) + ' • ' + GS.tipeLantai(rd.room.lantai) + ' • ' + GS.esc(rd.room.ukuran)) : 'Pilih kamar di Katalog 42 Kamar') + '</div>' +
        '</div>' +
        '<div class="kpi-card"' + (isNearEnd ? ' style="background:linear-gradient(135deg,#FEF2F2,#FEE2E2);border:1.5px solid #EF4444"' : '') + '>' +
          '<div class="kpi-label"' + (isNearEnd ? ' style="color:#B91C1C;display:flex;align-items:center;justify-content:space-between;gap:6px"' : '') + '><span>MASA SEWA &amp; KONTRAK</span>' + (isNearEnd ? '<span style="background:#DC2626;color:#fff;font-size:10px;padding:2px 7px;border-radius:999px;font-weight:700;letter-spacing:.3px">H-' + Math.max(0, daysLeft) + '</span>' : '') + '</div>' +
          '<div class="kpi-val"' + (isNearEnd ? ' style="color:#DC2626"' : '') + '>' + masaValHtml + '</div>' +
          '<div class="kpi-sub"' + (isNearEnd ? ' style="color:#991B1B;font-weight:600"' : '') + '>' + masaSubHtml + '</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">TAGIHAN BELUM LUNAS</div>' +
          '<div class="kpi-val tabular-nums" style="color:' + (unpaidTotal > 0 ? 'var(--error)' : 'var(--primary)') + '">' + GS.rp(unpaidTotal) + '</div>' +
          '<div class="kpi-sub"><a href="#/penghuni/tagihan" style="color:var(--primary);font-weight:700">' + unpaid.length + ' Tagihan → Lihat &amp; Bayar</a></div>' +
        '</div>' +
      '</div>' +

      // Pengingat H-7 Masa Sewa Berakhir (Konfirmasi Perpanjangan / Pindah)
      (isNearEnd
        ? '<div style="background:linear-gradient(135deg,#FEF2F2,#FBF7EE);border:1.5px solid #DC2626;border-radius:14px;padding:14px 16px;margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
            '<div style="font-size:13px;color:#3E1B1B">' +
              '<strong style="color:#B91C1C;font-size:14px">' + GS.icon('clock', 14) + ' Pengingat Masa Sewa Kamar ' + GS.esc(k.no_kamar) + '</strong><br>' +
              (daysLeft > 0
                ? ('Masa sewa Anda akan berakhir <strong>' + daysLeft + ' hari lagi (' + GS.fmtDate(k.tgl_selesai) + ')</strong>. ')
                : ('Masa sewa Anda telah jatuh tempo pada <strong>' + GS.fmtDate(k.tgl_selesai) + '</strong>. ')) +
              'Silakan konfirmasi apakah ingin memperpanjang hunian' + (Number(k.harga_flat_bulanan || rd.profile.harga_flat_bulanan) > 0 ? (' (tarif flat tetap <strong>' + GS.rp(k.harga_flat_bulanan || rd.profile.harga_flat_bulanan) + '/bln</strong>)') : '') + ' atau check-out.' +
            '</div>' +
            '<div class="flex gap-xs flex-wrap">' +
              '<a href="#/penghuni/perpanjangan" class="btn btn-primary btn-sm">Ajukan Perpanjang / Tidak</a>' +
              '<a href="' + GS.waLink(waManajemen, 'Halo Manajemen Grand Sujiva, saya ' + (rd.profile.nama_lengkap || '') + ' (Kamar ' + k.no_kamar + ') ingin konfirmasi terkait perpanjangan masa sewa.') + '" target="_blank" rel="noopener" class="btn btn-sm" style="background:#16A34A;color:#fff;border-color:#16A34A">' + GS.icon('phone', 13) + ' WA Manajemen</a>' +
            '</div>' +
          '</div>'
        : '') +

      // Wajib Tanda Tangan E-Kontrak setelah Pelunasan Diverifikasi Admin
      (needsMandatorySign_(rd)
        ? '<div style="background:linear-gradient(135deg,#ECFDF5,#FEF9E7);border:2px solid var(--primary);border-radius:14px;padding:16px 18px;margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
            '<div style="font-size:13.5px;color:#0D3B2E">' +
              '<strong style="font-size:15px">' + GS.icon('check', 15) + ' Pelunasan Diverifikasi Admin — Wajib Tanda Tangan E-Kontrak</strong><br>' +
              'Pembayaran pelunasan <strong>Kamar ' + GS.esc(k.no_kamar) + '</strong> telah disetujui. Silakan centang persetujuan tata tertib &amp; bubuhkan tanda tangan digital pada kotak <strong>E-Kontrak</strong> di bawah untuk membuka seluruh menu Portal Penghuni.' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm" onclick="var el=document.getElementById(\'card-econtract\');if(el)el.scrollIntoView({behavior:\'smooth\',block:\'start\'})">Tanda Tangan Sekarang ↓</button>' +
          '</div>'
        : '') +

      // Wajib Isi Ulasan setelah Tanda Tangan E-Kontrak (minimal 1x, maksimal 2x per akun)
      ((k && !needsMandatorySign_(rd) && getResReviewCount_(rd) === 0)
        ? '<div style="background:linear-gradient(135deg,#FEF9E7,#ECFDF5);border:2px solid #D97706;border-radius:14px;padding:15px 18px;margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
            '<div style="font-size:13.5px;color:#0D3B2E">' +
              '<strong style="font-size:15px;color:#92400E">★ Wajib Isi Ulasan — Kamar ' + GS.esc(k.no_kamar) + ' Sudah Aktif!</strong><br>' +
              'Selamat atas kamar aktif Anda! Silakan isi ulasan pengalaman Anda di Grand Sujiva (kuota maksimal 2x per akun).' +
            '</div>' +
            '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal({mandatory:true})">★ Isi Ulasan Sekarang</button>' +
          '</div>'
        : '') +

      // Pengumuman (auto-rotate jika > 1 pengumuman)
      ((rd.pengumuman && rd.pengumuman.length)
        ? '<div class="notice-strip mt-md" id="res-ann-box">' +
            '<div class="flex items-center gap-sm" style="min-width:0;flex:1">' + GS.icon('megaphone', 18) +
              '<div style="min-width:0"><div class="notice-strip-title" id="res-ann-title">' + GS.esc(rd.pengumuman[0].judul) + '</div><div class="notice-strip-sub" id="res-ann-sub">' + GS.esc(rd.pengumuman[0].isi) + '</div></div>' +
            '</div>' +
            '<div class="flex items-center gap-xs" style="flex-shrink:0">' +
              (rd.pengumuman.length > 1
                ? '<div class="notice-dots" id="res-ann-dots">' + rd.pengumuman.map(function (_, i) { return '<button type="button" class="notice-dot' + (i === 0 ? ' active' : '') + '" data-rann-idx="' + i + '" aria-label="Pengumuman ' + (i + 1) + '"></button>'; }).join('') + '</div>'
                : '') +
              (k ? (getResReviewCount_(rd) >= 2
                ? '<span class="badge badge-avail">✓ Ulasan Lengkap (2/2)</span>'
                : '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal()">★ Tulis Ulasan (' + getResReviewCount_(rd) + '/2)</button>') : '') +
            '</div>' +
          '</div>'
        : (k ? (getResReviewCount_(rd) >= 2
            ? '<div class="notice-strip mt-md" style="background:#fff;border-color:var(--outline)"><div class="notice-strip-sub">Terima kasih! Kuota ulasan Anda sudah lengkap (2/2).</div><span class="badge badge-avail">✓ Ulasan Lengkap (2/2)</span></div>'
            : '<div class="notice-strip mt-md" style="background:#fff;border-color:var(--outline)"><div class="notice-strip-sub">Punya pengalaman berkesan tinggal di Grand Sujiva? Bagikan ulasan Anda!</div><button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal()">★ Tulis Ulasan (' + getResReviewCount_(rd) + '/2)</button></div>') : '')) +

      // E-Kontrak & Persetujuan Tata Tertib Digital
      '<div class="card mt-lg" id="card-econtract"' + (needsMandatorySign_(rd) ? ' style="border:2px solid var(--primary);box-shadow:0 8px 28px rgba(13,59,46,0.14)"' : '') + '><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
          '<div>' +
            '<h2 class="font-display" style="margin:0;font-size:22px">E-Kontrak &amp; Persetujuan Tata Tertib Digital</h2>' +
            '<p class="text-muted" style="margin:2px 0 0;font-size:13px">Dokumen perjanjian hunian resmi Grand Sujiva Malang dengan tanda tangan layar.</p>' +
          '</div>' +
          (k && k.setuju_tatib_at ? '<span class="badge badge-avail">' + GS.icon('check', 13) + ' Ditandatangani ' + GS.fmtDate(k.setuju_tatib_at) + '</span>' : '<span class="badge badge-hold">Menunggu Tanda Tangan</span>') +
        '</div>' +

        (!k
          ? '<div class="empty-state"><p class="text-muted">' + (pastContracts.length ? 'Masa hunian sebelumnya telah selesai (Check-out). Anda dapat mengajukan booking kamar baru kapan saja.' : 'E-Kontrak akan otomatis tersedia setelah booking kamar Anda disetujui Admin.') + '</p><a href="#/" class="btn btn-primary btn-sm">Jelajahi 42 Kamar</a></div>' +
            (pastContracts.length
              ? '<div style="margin-top:16px;border-top:1px solid var(--outline);padding-top:14px"><strong style="font-size:13px">Arsip Kontrak Sebelumnya (Selesai):</strong>' +
                pastContracts.map(function (pc) {
                  return '<div class="flex items-center justify-between flex-wrap gap-sm" style="padding:10px 12px;margin-top:8px;background:var(--surface);border-radius:10px;font-size:12.5px">' +
                    '<div><strong>' + GS.esc(pc.id_kontrak) + ' • Kamar ' + GS.esc(pc.no_kamar) + '</strong> (' + GS.esc(pc.nama_paket) + ')<br><span class="text-muted">' + GS.fmtDate(pc.tgl_mulai) + ' – ' + GS.fmtDate(pc.tgl_selesai) + '</span></div>' +
                    '<span class="badge badge-draft">Selesai</span>' +
                  '</div>';
                }).join('') + '</div>' : '')
          : '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:16px;max-height:200px;overflow-y:auto;font-size:13px;margin-bottom:16px">' +
              '<strong>PERJANJIAN SEWA KAMAR NO. ' + GS.esc(k.id_kontrak) + '</strong><br>' +
              'Penghuni: <strong>' + GS.esc(k.nama_penghuni) + '</strong> • Unit: <strong>Kamar ' + GS.esc(k.no_kamar) + '</strong> • Periode: <strong>' + GS.fmtDate(k.tgl_mulai) + ' s/d ' + GS.fmtDate(k.tgl_selesai) + '</strong><br><br>' +
              '<strong>Butir Tata Tertib Grand Sujiva:</strong>' +
              '<ol style="margin:6px 0 0;padding-left:18px">' + rules.map(function (r) { return '<li>' + GS.esc(r) + '</li>'; }).join('') + '</ol>' +
            '</div>' +
            (k.setuju_tatib_at
              ? '<div class="flex items-center justify-between flex-wrap gap-sm" style="background:var(--primary-tint);border:1px solid var(--primary-border);padding:14px 16px;border-radius:12px">' +
                  '<div><strong style="color:var(--primary)">E-Kontrak Resmi Aktif &amp; Terarsip</strong><div class="text-muted" style="font-size:12.5px">Disetujui pada ' + GS.fmtDateTime(k.setuju_tatib_at) + '</div></div>' +
                  '<button type="button" class="btn btn-gold" id="btn-dl-econtract">' + GS.icon('download', 15) + ' Unduh E-Kontrak PDF + QR</button>' +
                '</div>' +
                (function () {
                  const kBills = (rd.bills || []).filter(function (b) {
                    return String(b.id_kontrak || '') === String(k.id_kontrak || '') && b.status_bayar !== 'Dibatalkan';
                  }).slice().reverse();
                  const flatNom = Number(k.harga_flat_bulanan || (rd.profile && rd.profile.harga_flat_bulanan) || 0);
                  if (!kBills.length && !flatNom) return '';
                  return '<div style="margin-top:12px;padding:12px 14px;border:1px solid var(--outline);border-radius:12px;background:var(--surface)">' +
                    '<div class="flex items-center justify-between flex-wrap gap-xs" style="margin-bottom:8px">' +
                      '<strong style="font-size:13px;color:var(--primary)">Riwayat Periode &amp; Nominal Biaya E-Kontrak</strong>' +
                      (flatNom > 0 ? '<span class="badge badge-promo">Tarif Flat: ' + GS.rp(flatNom) + '/bln</span>' : '') +
                    '</div>' +
                    (kBills.length
                      ? '<div style="display:flex;flex-direction:column;gap:6px">' +
                          kBills.map(function (b, idx) {
                            return '<div class="flex items-center justify-between flex-wrap gap-xs" style="font-size:12.5px;padding:7px 10px;background:#fff;border:1px solid var(--outline);border-radius:8px">' +
                              '<div><strong>#' + (idx + 1) + ' • ' + GS.esc(b.jenis_tagihan) + '</strong> <span class="text-muted">(' + GS.fmtDate(k.tgl_mulai) + ' – ' + GS.fmtDate(k.tgl_selesai) + ')</span></div>' +
                              '<div class="flex items-center gap-xs"><strong class="tabular-nums">' + GS.rp(b.nominal_tagihan) + '</strong>' + GS.statusBadge(b.status_bayar) + '</div>' +
                            '</div>';
                          }).join('') +
                        '</div>'
                      : '<div class="text-muted" style="font-size:12.5px">Periode aktif: ' + GS.fmtDate(k.tgl_mulai) + ' – ' + GS.fmtDate(k.tgl_selesai) + '</div>') +
                  '</div>';
                })()
              : '<label class="flex items-center gap-sm mb-md" style="cursor:pointer;font-size:13.5px">' +
                  '<input type="checkbox" id="chk-tatib" style="width:18px;height:18px;accent-color:var(--primary)">' +
                  '<span>Saya telah membaca dan menyetujui seluruh <strong>Tata Tertib &amp; Kontrak Sewa Grand Sujiva</strong>.</span>' +
                '</label>' +
                '<div class="field"><label>Tanda Tangan Digital di Layar</label>' +
                  '<div class="sig-canvas-wrap"><canvas id="sig-pad" class="sig-canvas"></canvas></div>' +
                '</div>' +
                '<div class="flex gap-sm flex-wrap">' +
                  '<button type="button" class="btn btn-outline" id="btn-clear-sig">Hapus TTD</button>' +
                  '<button type="button" class="btn btn-primary" id="btn-save-sig">' + GS.icon('check', 16) + ' Simpan &amp; Terbitkan E-Kontrak PDF</button>' +
                '</div>'
            )
        ) +
      '</div></div>' +
      (k && pastContracts.length
        ? '<div class="card mt-md"><div class="card-body">' +
            '<h3 style="margin:0 0 8px;font-size:16px">Riwayat E-Kontrak Bulan Sebelumnya</h3>' +
            '<div style="display:flex;flex-direction:column;gap:8px">' +
              pastContracts.map(function (pc) {
                return '<div class="flex items-center justify-between flex-wrap gap-sm" style="padding:10px 12px;background:var(--surface);border:1px solid var(--outline);border-radius:10px;font-size:12.5px">' +
                  '<div><strong>' + GS.esc(pc.id_kontrak) + ' • Kamar ' + GS.esc(pc.no_kamar) + '</strong> (' + GS.esc(pc.nama_paket) + ')<br><span class="text-muted">' + GS.fmtDate(pc.tgl_mulai) + ' – ' + GS.fmtDate(pc.tgl_selesai) + '</span></div>' +
                  '<div class="flex items-center gap-xs">' +
                    '<span class="badge badge-draft">Selesai</span>' +
                    '<button type="button" class="btn btn-gold btn-sm" onclick="GS.printEContract(\'' + GS.esc(pc.id_kontrak) + '\')">' + GS.icon('download', 13) + ' Unduh PDF</button>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div></div>'
        : '');

    renderResidentShell_('beranda', body);

    if (GS._resAnnTimer) { clearInterval(GS._resAnnTimer); GS._resAnnTimer = null; }
    if (rd.pengumuman && rd.pengumuman.length > 1) {
      let rIdx = 0;
      const showResAnn_ = function (idx) {
        rIdx = ((idx % rd.pengumuman.length) + rd.pengumuman.length) % rd.pengumuman.length;
        const item = rd.pengumuman[rIdx];
        const boxEl = document.getElementById('res-ann-box');
        const tEl = document.getElementById('res-ann-title');
        const sEl = document.getElementById('res-ann-sub');
        if (!tEl || !sEl) { clearInterval(GS._resAnnTimer); GS._resAnnTimer = null; return; }
        if (boxEl) boxEl.classList.add('notice-fade-out');
        setTimeout(function () {
          tEl.textContent = item.judul || '';
          sEl.textContent = item.isi || '';
          document.querySelectorAll('#res-ann-dots .notice-dot').forEach(function (d, i) {
            d.classList.toggle('active', i === rIdx);
          });
          if (boxEl) boxEl.classList.remove('notice-fade-out');
        }, 220);
      };
      document.querySelectorAll('#res-ann-dots .notice-dot').forEach(function (d) {
        d.onclick = function () { showResAnn_(Number(d.getAttribute('data-rann-idx')) || 0); };
      });
      GS._resAnnTimer = setInterval(function () { showResAnn_(rIdx + 1); }, 5500);
    }

    if (needsMandatorySign_(rd)) {
      setTimeout(function () {
        const ec = document.getElementById('card-econtract');
        if (ec) ec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 180);
    } else if (k && getResReviewCount_(rd) === 0 && !GS._mandatoryRevAutoPrompted) {
      GS._mandatoryRevAutoPrompted = true;
      setTimeout(function () {
        if (!document.getElementById('gs-modal-bg') && typeof GS.openWriteReviewModal === 'function') {
          GS.openWriteReviewModal({ mandatory: true });
        }
      }, 320);
    }

    if (k && !k.setuju_tatib_at) {
      const sigEl = document.getElementById('sig-pad');
      const pad = GS.initSignaturePad(sigEl);
      if (sigEl) {
        sigEl.addEventListener('pointerdown', function () { sigEl.setAttribute('data-dirty', '1'); }, { passive: true });
      }
      document.getElementById('btn-clear-sig').onclick = function () { pad.clear(); if (sigEl) sigEl.removeAttribute('data-dirty'); };
      document.getElementById('btn-save-sig').onclick = async function () {
        if (!document.getElementById('chk-tatib').checked) return GS.toast('Centang persetujuan tata tertib terlebih dahulu.', 'warning');
        if (pad.isEmpty()) return GS.toast('Bubuhkan tanda tangan Anda pada area kanvas.', 'warning');
        const ttdData = pad.toDataURL();
        // Optimistic UI 0ms!
        k.setuju_tatib_at = new Date().toISOString();
        GS.renderResidentPortal('beranda');
        GS.toast('Menyimpan tanda tangan E-Kontrak...', 'info');
        const res = await GS.api('signEContract', { id_kontrak: k.id_kontrak, ttd_base64: ttdData });
        if (res.success) {
          if (res.data && res.data.qr_sig) k.qr_sig = res.data.qr_sig;
          GS.toast(res.message, 'success');
          await GS.refreshResident(false);
          if (getResReviewCount_(getRes_()) === 0 && typeof GS.openWriteReviewModal === 'function') {
            GS.openWriteReviewModal({ mandatory: true });
          }
        } else {
          GS.toast(res.message, 'error');
          GS.refreshResident(true);
        }
      };
    }

    GS.printEContract = function (idKontrak) {
      const rdNow = getRes_();
      const targetK = (rdNow.contracts || []).find(function (x) { return String(x.id_kontrak) === String(idKontrak); }) || k;
      if (!targetK) return;
      const rls = (rdNow.settings && Array.isArray(rdNow.settings.TATA_TERTIB)) ? rdNow.settings.TATA_TERTIB : rules;
      const baseUrl = window.location.origin + window.location.pathname;
      const vUrl = baseUrl + '#/verifikasi?type=KONTRAK&id=' + encodeURIComponent(targetK.id_kontrak) + '&sig=' + encodeURIComponent(targetK.qr_sig || 'VALID');
      const flatNom = Number(targetK.harga_flat_bulanan || (rdNow.profile && rdNow.profile.harga_flat_bulanan) || 0);
      const kBills = (rdNow.bills || []).filter(function (b) {
        return String(b.id_kontrak || '') === String(targetK.id_kontrak || '') && b.status_bayar !== 'Dibatalkan';
      });
      const mDur = String(targetK.nama_paket || '').match(/(\d+)\s*bulan/i);
      const dur = mDur ? Math.max(1, Number(mDur[1])) : (/tahunan/i.test(String(targetK.nama_paket || '')) ? 12 : 1);
      const pktNom = (kBills[0] && Number(kBills[0].nominal_tagihan)) || (flatNom * dur);
      const docHtml =
        '<div class="receipt-card" style="max-width:680px">' +
          '<div class="receipt-header">' +
            '<div class="brand-lockup"><img src="assets/logo.png" class="brand-logo"><div><div class="brand-name">GRAND SUJIVA</div><div class="brand-sub">Perjanjian Sewa Hunian Putri Eksklusif Malang</div></div></div>' +
            '<div class="receipt-stamp">' + (targetK.status_kontrak === 'Selesai' ? 'SELESAI' : 'AKTIF') + '</div>' +
          '</div>' +
          '<h2 class="font-display" style="text-align:center;margin:0 0 14px">E-KONTRAK HUNIAN (' + GS.esc(targetK.id_kontrak) + ')</h2>' +
          '<div class="receipt-grid mb-md">' +
            '<div><strong>Penghuni:</strong> ' + GS.esc(targetK.nama_penghuni) + '</div>' +
            '<div><strong>Unit Kamar:</strong> Kamar ' + GS.esc(targetK.no_kamar) + '</div>' +
            '<div><strong>Paket Sewa:</strong> ' + GS.esc(targetK.nama_paket) + '</div>' +
            '<div><strong>Masa Berlaku:</strong> ' + GS.fmtDate(targetK.tgl_mulai) + ' – ' + GS.fmtDate(targetK.tgl_selesai) + '</div>' +
            (flatNom > 0 ? '<div><strong>Tarif Flat Bulanan:</strong> ' + GS.rp(flatNom) + '/bln</div>' : '') +
            (pktNom > 0 ? '<div><strong>Biaya Paket Sewa:</strong> ' + GS.rp(pktNom) + '</div>' : '') +
          '</div>' +
          '<strong>Tata Tertib yang Disetujui:</strong><ol style="font-size:12px;line-height:1.5">' + rls.map(function (r) { return '<li>' + GS.esc(r) + '</li>'; }).join('') + '</ol>' +
          '<div class="receipt-qr-box">' +
            '<div class="gs-qr-slot"></div>' +
            '<div style="font-size:12px"><strong>Ditandatangani Secara Digital</strong><br>Waktu Persetujuan: ' + GS.fmtDateTime(targetK.setuju_tatib_at || targetK.created_at) + '<br>Pindai QR untuk verifikasi keaslian E-Kontrak di sistem Grand Sujiva.</div>' +
          '</div>' +
        '</div>';
      GS.printHtml(docHtml, [{ sel: '.gs-qr-slot', text: vUrl, size: 96 }]);
    };

    const btnDl = document.getElementById('btn-dl-econtract');
    if (btnDl && k) {
      btnDl.onclick = function () { GS.printEContract(k.id_kontrak); };
    }
  }

  function renderResBills_(rd) {
    const bills = rd.bills || [];
    const rek = GS.fmtRekening((rd.settings && rd.settings.REKENING_BANK) || '');

    const body =
      '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
        '<div><h2 class="font-display" style="margin:0;font-size:24px">Tagihan, Cicilan &amp; Kwitansi QR</h2><p class="text-muted" style="margin:2px 0 0;font-size:13px">Rekening resmi: <strong>' + GS.esc(rek) + '</strong></p></div>' +
      '</div>' +
      (!bills.length
        ? '<div class="empty-state"><div class="empty-icon">' + GS.icon('receipt', 24) + '</div><h3>Belum ada tagihan</h3><p class="text-muted">Seluruh riwayat tagihan &amp; kwitansi digital Anda akan muncul di sini.</p></div>'
        : '<div style="display:flex;flex-direction:column;gap:12px">' +
          bills.map(function (b) {
            const isCanc = b.status_bayar === 'Dibatalkan';
            const actionBtn = isCanc
              ? '<span class="text-muted" style="font-size:12.5px">Tagihan dibatalkan</span>'
              : (b.status_bayar === 'Lunas'
                  ? '<button type="button" class="btn btn-gold btn-sm w-full" onclick="GS.openResidentReceipt(\'' + GS.esc(b.id_tagihan) + '\')">' + GS.icon('qr', 14) + ' Unduh / Lihat Kwitansi QR</button>'
                  : '<button type="button" class="btn ' + (b.status_bayar === 'Menunggu Verifikasi' ? 'btn-outline' : 'btn-primary') + ' btn-sm w-full" onclick="GS.openUploadBillModal(\'' + GS.esc(b.id_tagihan) + '\')">' +
                      (b.status_bayar === 'Menunggu Verifikasi' ? 'Ubah Bukti Transfer' : (String(b.jenis_tagihan || '').indexOf('Pelunasan') !== -1 ? 'Unggah Bukti Pelunasan' : 'Unggah Bukti Pembayaran')) +
                    '</button>');
            return '<div class="card" style="' + (isCanc ? 'opacity:0.65' : '') + '"><div class="card-body" style="padding:14px 16px">' +
              '<div class="flex items-center justify-between flex-wrap gap-xs" style="margin-bottom:8px">' +
                '<div><strong style="font-size:15px;color:var(--dark)">' + GS.esc(b.jenis_tagihan) + '</strong><div class="text-muted" style="font-size:12px">' + GS.esc(b.id_tagihan) + ' • ' + GS.esc(GS.fmtPeriode(b.periode_bulan)) + '</div></div>' +
                GS.statusBadge(b.status_bayar) +
              '</div>' +
              '<div style="background:var(--surface);border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:10px;display:flex;flex-direction:column;gap:4px">' +
                '<div class="flex justify-between gap-sm"><span class="text-muted">Jatuh Tempo</span><span style="font-weight:600">' + GS.fmtDate(b.jatuh_tempo) + '</span></div>' +
                (b.potongan_promo_voucher > 0
                  ? '<div class="flex justify-between gap-sm"><span class="text-muted">Harga Asli</span><span class="tabular-nums">' + GS.rp(b.harga_asli || b.nominal_tagihan) + '</span></div>' +
                    '<div class="flex justify-between gap-sm" style="color:var(--secondary-text)"><span>Potongan Promo / Voucher</span><span class="tabular-nums">- ' + GS.rp(b.potongan_promo_voucher) + '</span></div>'
                  : '') +
                '<div class="flex justify-between gap-sm" style="border-top:1px solid var(--outline);padding-top:6px;margin-top:2px">' +
                  '<span style="font-weight:700">Total Tagihan</span>' +
                  '<span class="tabular-nums" style="font-weight:800;font-size:15px;color:var(--primary);' + (isCanc ? 'text-decoration:line-through' : '') + '">' + GS.rp(b.nominal_tagihan) + '</span>' +
                '</div>' +
              '</div>' +
              actionBtn +
            '</div></div>';
          }).join('') +
          '</div>');

    renderResidentShell_('tagihan', body);
  }

  GS.openResidentReceipt = function (idTagihan) {
    const b = (getRes_().bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (b) GS.openReceiptModal(b);
  };

  GS.openUploadBillModal = function (idTagihan) {
    const rd = getRes_();
    const b = (rd.bills || []).find(function (x) { return x.id_tagihan === idTagihan; });
    if (!b) return;
    const isPelunasan = String(b.jenis_tagihan || '').indexOf('Pelunasan') !== -1;
    GS.openModal(
      (isPelunasan ? 'Unggah Bukti Pelunasan (' : 'Unggah Bukti Pembayaran (') + b.id_tagihan + ')',
      '<div style="background:var(--surface);padding:12px 14px;border-radius:10px;margin-bottom:14px;font-size:13px">' +
        '<div>Jenis Tagihan: <strong>' + GS.esc(b.jenis_tagihan) + '</strong></div>' +
        '<div>Rekening Transfer: <strong>' + GS.esc((rd.settings && rd.settings.REKENING_BANK) || '') + '</strong></div>' +
        '<div>Total ' + (isPelunasan ? 'Pelunasan' : 'Tagihan') + ': <strong style="color:var(--primary);font-size:16px">' + GS.rp(b.nominal_tagihan) + '</strong></div>' +
      '</div>' +
      '<div class="field"><label>Foto / Screenshot Bukti Transfer ' + (isPelunasan ? 'Pelunasan' : '') + '</label>' +
        GS.mediaInputHtml({ id: 'up-bill-file', accept: 'image/*', hint: 'Pilih gambar dari galeri atau foto struk langsung lewat kamera.' }) +
      '</div>' +
      '<div class="field"><label>Catatan (Opsional)</label><input id="up-bill-note" class="input" placeholder="Misal: Transfer dari rekening a.n. ..."></div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-send-bill">' + (isPelunasan ? 'Kirim Bukti Pelunasan' : 'Kirim Bukti Pembayaran') + '</button>'
    );
    const billMedia = GS.bindMediaInput('up-bill-file', null, { cameraTitle: isPelunasan ? 'Foto Bukti Transfer Pelunasan' : 'Foto Bukti Transfer', facingMode: 'environment' });
    document.getElementById('btn-send-bill').onclick = async function () {
      await billMedia.waitReady();
      const b64 = billMedia.getValue();
      if (!b64) return GS.toast('Pilih atau ambil foto bukti transfer terlebih dahulu.', 'warning');
      const noteVal = document.getElementById('up-bill-note').value;
      // Optimistic UI 0ms! Langsung tandai Menunggu Verifikasi & tutup modal seketika
      b.status_bayar = 'Menunggu Verifikasi';
      GS.closeModal();
      const curTab = (location.hash.split('/')[2] || 'tagihan');
      GS.renderResidentPortal(curTab === 'booking' ? 'booking' : 'tagihan');
      GS.toast('Mengirim bukti transfer di latar belakang...', 'info');

      const res = await GS.api('uploadBillProof', { id_tagihan: idTagihan, bukti_base64: b64, catatan: noteVal });
      if (res.success) {
        GS.toast(res.message, 'success');
        GS.refreshResident(false);
      } else {
        GS.toast(res.message, 'error');
        GS.refreshResident(true);
      }
    };
  };

  function renderResBookings_(rd) {
    const bks = rd.bookings || [];
    const bills = rd.bills || [];
    const srvs = rd.surveys || [];
    const locked = !isDocsComplete_(rd);
    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 16px;font-size:24px">Booking &amp; Jadwal Survey Saya</h2>' +
      (locked
        ? '<div class="notice-strip mb-md" style="background:var(--secondary-tint);border-color:var(--secondary-border)">' +
            '<div class="flex items-center gap-sm">' +
              '<div style="color:var(--primary)">' + GS.icon('calendar', 20) + '</div>' +
              '<div>' +
                '<div class="notice-strip-title">Anda Sudah Bisa Jadwalkan Survey Lokasi Tanpa KTP!</div>' +
                '<div class="notice-strip-sub">Klik <strong>+ Jadwalkan Survey</strong> di bawah untuk melihat kamar dulu. Jika sudah cocok dan ingin <strong>Booking Kamar</strong>, silakan lengkapi 2 Dokumen Identitas di menu Profil.</div>' +
              '</div>' +
            '</div>' +
            '<a href="#/penghuni/profil" class="btn btn-primary btn-sm">Lengkapi 2 Dokumen →</a>' +
          '</div>' : '') +
      '<div class="card mb-lg"><div class="card-body">' +
        '<h3 style="margin:0 0 12px;font-size:16px">Riwayat Booking — Pembayaran DP &amp; Pelunasan Terpisah</h3>' +
        (!bks.length
          ? '<p class="text-muted">Belum ada pengajuan booking. <a href="#/" style="color:var(--primary);font-weight:700">Pilih kamar sekarang →</a></p>'
          : '<div style="display:flex;flex-direction:column;gap:14px">' +
            bks.map(function (b) {
              const relBills = bills.filter(function (x) { return String(x.catatan || '').indexOf(b.id_booking) !== -1; });
              const dpBill = relBills.find(function (x) { return String(x.jenis_tagihan || '').indexOf('DP Booking') !== -1; });
              const pelBill = relBills.find(function (x) { return String(x.jenis_tagihan || '').indexOf('Pelunasan') !== -1; });
              const sisaCalc = Math.max(0, (Number(b.total_bayar) || 0) - (Number(b.dp_nominal) || 0));

              let dpHtml = '';
              if (b.status_booking === 'Ditolak') {
                dpHtml = '<span class="badge badge-over">Dibatalkan</span>';
              } else if (dpBill && dpBill.status_bayar === 'Lunas') {
                dpHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px;color:#166534">' + GS.rp(dpBill.nominal_tagihan) + '</span><span class="badge badge-avail">✓ DP Lunas</span></div>' +
                  '<button type="button" class="btn btn-gold btn-sm w-full" style="margin-top:8px" onclick="GS.openResidentReceipt(\'' + GS.esc(dpBill.id_tagihan) + '\')">' + GS.icon('qr', 13) + ' Lihat Kwitansi DP</button>';
              } else if (b.status_booking === 'Menunggu Bayar') {
                dpHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px">' + GS.rp(b.dp_nominal) + '</span><span class="badge badge-hold">' + GS.fmtCountdown(b.hold_until) + '</span></div>' +
                  '<button type="button" class="btn btn-primary btn-sm w-full" style="margin-top:8px" onclick="GS.openUploadDpModal(\'' + GS.esc(b.id_booking) + '\')">Unggah Bukti DP</button>';
              } else {
                dpHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px">' + GS.rp(b.dp_nominal) + '</span><span class="badge badge-avail">✓ DP Terkirim</span></div>';
              }

              let pelHtml = '';
              if (b.status_booking === 'Ditolak') {
                pelHtml = '<span class="text-muted" style="font-size:12.5px">-</span>';
              } else if (pelBill) {
                if (pelBill.status_bayar === 'Lunas') {
                  pelHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px;color:#166534">' + GS.rp(pelBill.nominal_tagihan) + '</span><span class="badge badge-avail">✓ Lunas</span></div>' +
                    '<button type="button" class="btn btn-gold btn-sm w-full" style="margin-top:8px" onclick="GS.openResidentReceipt(\'' + GS.esc(pelBill.id_tagihan) + '\')">' + GS.icon('qr', 13) + ' Lihat Kwitansi Pelunasan</button>';
                } else if (pelBill.status_bayar === 'Menunggu Verifikasi') {
                  pelHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px">' + GS.rp(pelBill.nominal_tagihan) + '</span><span class="badge badge-hold">Menunggu Verifikasi</span></div>' +
                    '<button type="button" class="btn btn-outline btn-sm w-full" style="margin-top:8px" onclick="GS.openUploadBillModal(\'' + GS.esc(pelBill.id_tagihan) + '\')">Ubah Bukti Pelunasan</button>';
                } else {
                  pelHtml = '<div class="flex items-center justify-between flex-wrap gap-xs"><span class="tabular-nums" style="font-weight:700;font-size:15px;color:var(--primary)">' + GS.rp(pelBill.nominal_tagihan) + '</span><span class="badge badge-over">Belum Lunas</span></div>' +
                    '<button type="button" class="btn btn-primary btn-sm w-full" style="margin-top:8px" onclick="GS.openUploadBillModal(\'' + GS.esc(pelBill.id_tagihan) + '\')">Unggah Bukti Pelunasan</button>';
                }
              } else if (b.status_booking === 'Menunggu Bayar') {
                pelHtml = '<div class="tabular-nums text-muted" style="font-weight:700;font-size:14.5px">' + GS.rp(sisaCalc) + '</div><div class="text-muted" style="font-size:12px;margin-top:4px">Terbuka setelah DP diunggah &amp; diverifikasi</div>';
              } else {
                pelHtml = '<span class="text-muted" style="font-size:12.5px">-</span>';
              }

              return '<div style="border:1px solid var(--outline);border-radius:14px;padding:14px;background:#fff">' +
                '<div class="flex items-center justify-between flex-wrap gap-xs" style="padding-bottom:10px;border-bottom:1px solid var(--outline);margin-bottom:10px">' +
                  '<div><strong style="font-size:15.5px;color:var(--primary)">Kamar ' + GS.esc(b.no_kamar) + '</strong> <span class="text-muted" style="font-size:12px">• ' + GS.esc(b.id_booking) + '</span>' +
                    '<div style="font-size:12.5px;margin-top:2px">' + GS.esc(b.nama_paket) + ' • Total: <strong class="tabular-nums">' + GS.rp(b.total_bayar) + '</strong></div>' +
                    (b.kode_voucher ? '<div style="margin-top:4px"><span class="badge badge-promo">' + GS.esc(b.kode_voucher) + ' (-' + GS.rp(b.potongan_voucher) + ')</span></div>' : '') +
                  '</div>' +
                  GS.statusBadge(b.status_booking) +
                '</div>' +
                '<div class="form-grid-2" style="gap:10px">' +
                  '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:11px 12px">' +
                    '<div style="font-size:11px;font-weight:700;letter-spacing:.4px;color:var(--muted);text-transform:uppercase;margin-bottom:6px">1. Pembayaran DP</div>' +
                    dpHtml +
                  '</div>' +
                  '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:10px;padding:11px 12px">' +
                    '<div style="font-size:11px;font-weight:700;letter-spacing:.4px;color:var(--muted);text-transform:uppercase;margin-bottom:6px">2. Pelunasan Sisa</div>' +
                    pelHtml +
                  '</div>' +
                '</div>' +
              '</div>';
            }).join('') + '</div>') +
      '</div></div>' +
      '<div class="card"><div class="card-body">' +
        '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
          '<h3 style="margin:0;font-size:16px">Jadwal Survey &amp; Lapor Huni Offline</h3>' +
          '<div class="flex gap-xs flex-wrap">' +
            ((function () {
              const pubSt = GS.state.publicData && GS.state.publicData.settings;
              const v2 = pubSt && pubSt.OFFLINE_BOOKING_ENABLED;
              const v1 = rd.settings && rd.settings.OFFLINE_BOOKING_ENABLED;
              const val = v2 !== undefined ? v2 : (v1 !== undefined ? v1 : 'true');
              return String(val).toLowerCase() !== 'false' && val !== false;
            })()
              ? '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openOfflineBookingModal()">📝 Pesan Secara Offline</button>'
              : '') +
            '<a href="#/survey" class="btn btn-outline-primary btn-sm">+ Jadwalkan Survey</a>' +
          '</div>' +
        '</div>' +
        (!srvs.length ? '<p class="text-muted">Belum ada jadwal survey.</p>'
          : '<div style="display:flex;flex-direction:column;gap:10px">' +
            srvs.map(function (s) {
              return '<div style="border:1px solid var(--outline);border-radius:12px;padding:12px 14px;background:var(--surface);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">' +
                '<div><strong style="font-size:14px">' + GS.esc(s.no_kamar_minat) + '</strong> <span class="text-muted" style="font-size:11.5px">(' + GS.esc(s.id_survey) + ')</span>' +
                  '<div class="text-muted" style="font-size:12.5px;margin-top:2px">' + GS.fmtDate(s.tgl_survey) + ' • ' + GS.esc(s.jam_survey) + '</div>' +
                '</div>' +
                GS.statusBadge(s.status_survey) +
              '</div>';
            }).join('') +
            '</div>') +
      '</div></div>';
    renderResidentShell_('booking', body);
  }

  GS.openOfflineBookingModal = function () {
    const rd = getRes_();
    const p = rd.profile || {};
    GS.openModal(
      'Pesan Secara Offline (Penghuni Lama)',
      '<form id="form-offline-booking">' +
        '<div style="background:linear-gradient(135deg,#ECFDF5,#FEF9E7);border:1px solid var(--primary);border-radius:10px;padding:10px 12px;font-size:12.5px;color:#0D3B2E;margin-bottom:12px">' +
          'Khusus bagi Anda yang <strong>sudah menempati kamar lebih dulu</strong> sebelum integrasi ke website Grand Sujiva. Data ini akan disinkronkan oleh Admin.' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Nomor Kamar yang Ditempati</label><input id="off-kamar" class="input" required maxlength="10" placeholder="Misal: 101 / 205"></div>' +
          '<div class="field"><label>Durasi Sewa (Berapa Bulan)</label>' +
            '<select id="off-durasi" class="select">' +
              '<option value="1 Bulan">1 Bulan</option>' +
              '<option value="3 Bulan">3 Bulan</option>' +
              '<option value="6 Bulan">6 Bulan</option>' +
              '<option value="12 Bulan">12 Bulan (1 Tahun)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Tanggal Mulai Masuk</label><input id="off-tgl" type="date" class="input" required value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
          '<div class="field"><label>Status Pembayaran</label>' +
            '<select id="off-bayar" class="select">' +
              '<option value="Sudah Lunas">Sudah Lunas</option>' +
              '<option value="Baru DP (Uang Muka)">Baru DP (Uang Muka)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="field" id="off-dp-wrap" style="display:none"><label>Nominal DP yang Sudah Dibayar (Rp)</label><input id="off-dp" type="number" class="input" min="0" placeholder="Misal: 500000"></div>' +
        '<div class="field"><label>Nomor WhatsApp Aktif</label><input id="off-wa" class="input" required placeholder="08xxxxxxxxxx" value="' + GS.esc(p.no_wa || '') + '"></div>' +
        '<div class="field" style="margin-bottom:0"><label>Catatan Tambahan (Opsional)</label><textarea id="off-catatan" class="textarea" rows="2" placeholder="Misal: sudah bayar via transfer / tunai ke pengelola..."></textarea></div>' +
      '</form>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-save-offline">Kirim Data ke Admin</button>'
    );

    const bayarSel = document.getElementById('off-bayar');
    const dpWrap = document.getElementById('off-dp-wrap');
    if (bayarSel && dpWrap) {
      bayarSel.onchange = function () {
        dpWrap.style.display = bayarSel.value.indexOf('Lunas') === -1 ? 'block' : 'none';
      };
    }

    document.getElementById('btn-save-offline').onclick = async function () {
      const kamar = document.getElementById('off-kamar').value.trim();
      const durasi = document.getElementById('off-durasi').value;
      const tgl = document.getElementById('off-tgl').value;
      const bayar = document.getElementById('off-bayar').value;
      const wa = document.getElementById('off-wa').value.trim();
      const catatan = document.getElementById('off-catatan').value.trim();
      if (!kamar) return GS.toast('Masukkan nomor kamar yang Anda tempati.', 'warning');
      if (!tgl) return GS.toast('Pilih tanggal mulai masuk.', 'warning');
      const waClean = wa.replace(/[\s\-\(\)]/g, '');
      if (!/^(0|62|\+62)8[0-9]{8,12}$/.test(waClean)) return GS.toast('Masukkan nomor WhatsApp aktif yang valid (08/628...).', 'warning');

      const btn = this;
      btn.disabled = true; btn.textContent = 'Mengirim...';
      const res = await GS.api('submitOfflineResident', {
        no_kamar: kamar,
        durasi_bulan: Number(durasi) || 1,
        tgl_mulai: tgl,
        status_pembayaran: bayar,
        nominal_dp: bayar.indexOf('Lunas') === -1 ? (Number(document.getElementById('off-dp') && document.getElementById('off-dp').value) || 0) : 0,
        no_wa: wa,
        catatan: catatan
      });
      if (res && res.success) {
        GS.closeModal();
        GS.toast(res.message || 'Data huni offline berhasil dikirim ke Admin!', 'success');
        await GS.refreshResident(false);
        GS.renderResidentPortal('booking');
      } else {
        btn.disabled = false; btn.textContent = 'Kirim Data ke Admin';
        GS.toast((res && res.message) || 'Gagal mengirim data.', 'error');
      }
    };
  };

  GS.openUploadDpModal = function (idBooking) {
    GS.openModal(
      'Unggah Bukti Transfer DP (' + idBooking + ')',
      '<p class="text-muted" style="font-size:13px">Transfer ke: <strong>' + GS.esc((getRes_().settings || {}).REKENING_BANK || '') + '</strong></p>' +
      '<div class="field"><label>Foto Bukti Transfer DP</label>' +
        GS.mediaInputHtml({ id: 'dp-file', accept: 'image/*', hint: 'Pilih file bukti transfer atau foto langsung menggunakan kamera.' }) +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button><button type="button" class="btn btn-primary" id="btn-dp-send">Kirim Bukti DP</button>'
    );
    const dpMedia = GS.bindMediaInput('dp-file', null, { cameraTitle: 'Foto Bukti Transfer DP', facingMode: 'environment' });
    document.getElementById('btn-dp-send').onclick = async function () {
      await dpMedia.waitReady();
      const b64 = dpMedia.getValue();
      if (!b64) return GS.toast('Pilih atau ambil foto bukti transfer DP.', 'warning');
      const btn = this; btn.disabled = true; btn.textContent = 'Mengirim...';
      const res = await GS.api('uploadBookingProof', { id_booking: idBooking, bukti_base64: b64 });
      if (res.success) { GS.closeModal(); GS.toast(res.message, 'success'); await GS.refreshResident(false); GS.renderResidentPortal('booking'); }
      else { GS.toast(res.message, 'error'); btn.disabled = false; btn.textContent = 'Kirim Bukti DP'; }
    };
  };

  function renderResComplaints_(rd) {
    const list = rd.complaints || [];
    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 16px;font-size:24px">Keluhan &amp; Perbaikan Fasilitas</h2>' +
      '<div class="split-60-40">' +
        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 12px;font-size:16px">Riwayat Tiket Keluhan</h3>' +
          (!list.length
            ? '<div class="empty-state"><div class="empty-icon">' + GS.icon('check', 24) + '</div><p class="text-muted">Semua fasilitas kamar Anda dalam kondisi prima.</p></div>'
            : list.map(function (c) {
                const st = c.status;
                return '<div style="border:1px solid var(--outline);border-radius:12px;padding:14px;margin-bottom:12px;background:#fff">' +
                  '<div class="flex items-center justify-between flex-wrap gap-xs"><strong>' + GS.esc(c.id_keluhan) + ' • ' + GS.esc(c.kategori) + '</strong><span class="text-muted" style="font-size:11.5px">' + GS.fmtDateTime(c.created_at) + '</span></div>' +
                  '<p style="margin:8px 0;font-size:13.5px">' + GS.esc(c.deskripsi) + '</p>' +
                  '<div class="stepper">' +
                    '<span class="step-dot ' + (st === 'Dilaporkan' ? 'current' : 'done') + '">1. Dilaporkan</span>' +
                    '<span class="step-dot ' + (st === 'Diproses' ? 'current' : (st === 'Selesai' ? 'done' : '')) + '">2. Diproses</span>' +
                    '<span class="step-dot ' + (st === 'Selesai' ? 'done' : '') + '">3. Selesai</span>' +
                  '</div>' +
                  (c.tanggapan_admin ? '<div style="background:var(--surface);border-left:3px solid var(--secondary);padding:10px 12px;border-radius:6px;font-size:12.5px;margin-top:8px"><strong>Tanggapan Pengelola:</strong> ' + GS.esc(c.tanggapan_admin) + '</div>' : '') +
                '</div>';
              }).join('')) +
        '</div></div>' +
        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 12px;font-size:16px">Kirim Laporan Kendala</h3>' +
          '<form id="form-complaint">' +
            '<div class="field"><label>Kategori Fasilitas</label><select id="cl-kat" class="select"><option>AC</option><option>WiFi</option><option>Water Heater</option><option>Smart TV</option><option>Listrik / Air</option><option>Kebersihan</option><option>Lainnya</option></select></div>' +
            '<div class="field"><label>Deskripsi Kendala</label><textarea id="cl-desk" class="textarea" required placeholder="Jelaskan kendala di kamar Anda..."></textarea></div>' +
            '<div class="field"><label>Foto Kendala (Opsional)</label>' +
              GS.mediaInputHtml({ id: 'cl-foto', accept: 'image/*', hint: 'Ambil foto kendala langsung pakai kamera atau pilih dari galeri.' }) +
            '</div>' +
            '<button type="submit" class="btn btn-primary w-full">' + GS.icon('wrench', 15) + ' Kirim Laporan</button>' +
          '</form>' +
        '</div></div>' +
      '</div>';

    renderResidentShell_('keluhan', body);
    const clMedia = GS.bindMediaInput('cl-foto', null, { cameraTitle: 'Foto Kendala Fasilitas', facingMode: 'environment', maxW: 900, quality: 0.75 });
    document.getElementById('form-complaint').onsubmit = async function (e) {
      e.preventDefault();
      await clMedia.waitReady();
      const kat = document.getElementById('cl-kat').value;
      const desk = document.getElementById('cl-desk').value;
      const foto = clMedia.getValue();
      // Optimistic UI 0ms!
      const rdCur = getRes_();
      rdCur.complaints = [{ id_keluhan: 'KLH-BARU', kategori: kat, deskripsi: desk, status: 'Dilaporkan', tanggapan_admin: '', created_at: new Date().toISOString() }].concat(rdCur.complaints || []);
      GS.renderResidentPortal('keluhan');
      GS.toast('Mengirim laporan keluhan...', 'info');
      const res = await GS.api('createComplaint', { kategori: kat, deskripsi: desk, foto_base64: foto });
      if (res.success) { GS.toast(res.message, 'success'); GS.refreshResident(false); }
      else { GS.toast(res.message, 'error'); GS.refreshResident(true); }
    };
  }

  function renderResFeedback_(rd) {
    const list = rd.feedbacks || [];
    const stClr = { Baru: ['#FEF3C7', '#92400E'], Dibaca: ['#E0F2FE', '#075985'], Dipertimbangkan: ['#EDE9FE', '#5B21B6'], Dikerjakan: ['#DBEAFE', '#1E40AF'], Selesai: ['#DCFCE7', '#166534'], Ditolak: ['#F1F5F9', '#475569'] };
    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 6px;font-size:24px">Masukan Pengembangan</h2>' +
      '<p class="text-muted" style="margin:0 0 16px;font-size:13px">Punya ide atau saran untuk aplikasi maupun fasilitas Grand Sujiva? Sampaikan di sini — masukan Anda langsung diterima pengelola.</p>' +
      '<div class="split-60-40">' +
        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 12px;font-size:16px">Riwayat Masukan Saya</h3>' +
          (!list.length
            ? '<div class="empty-state"><div class="empty-icon">' + GS.icon('megaphone', 24) + '</div><p class="text-muted">Belum ada masukan. Yuk, ceritakan ide Anda!</p></div>'
            : list.map(function (f) {
                const c = stClr[f.status] || stClr.Baru;
                return '<div style="border:1px solid var(--outline);border-radius:12px;padding:14px;margin-bottom:12px;background:#fff">' +
                  '<div class="flex items-center justify-between flex-wrap gap-xs"><strong>' + GS.esc(f.judul) + '</strong><span style="background:' + c[0] + ';color:' + c[1] + ';font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px">' + GS.esc(f.status) + '</span></div>' +
                  '<div class="text-muted" style="font-size:11.5px;margin-top:2px">' + GS.esc(f.id_masukan) + ' • ' + GS.esc(f.kategori) + ' • ' + GS.fmtDateTime(f.created_at) + '</div>' +
                  '<p style="margin:8px 0;font-size:13.5px;white-space:pre-wrap">' + GS.esc(f.isi) + '</p>' +
                  (f.tanggapan_admin ? '<div style="background:var(--surface);border-left:3px solid var(--secondary);padding:10px 12px;border-radius:6px;font-size:12.5px"><strong>Tanggapan Pengelola:</strong> ' + GS.esc(f.tanggapan_admin) + '</div>' : '') +
                '</div>';
              }).join('')) +
        '</div></div>' +
        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 12px;font-size:16px">Kirim Masukan Baru</h3>' +
          '<form id="form-feedback">' +
            '<div class="field"><label>Kategori</label><select id="fb-kat" class="select"><option>Fitur Aplikasi</option><option>Fasilitas Kos</option><option>Layanan &amp; Kebersihan</option><option>Keamanan &amp; Kenyamanan</option><option>Lainnya</option></select></div>' +
            '<div class="field"><label>Judul Masukan</label><input id="fb-judul" class="input" required minlength="3" maxlength="120" placeholder="Contoh: Tambah fitur pesan laundry"></div>' +
            '<div class="field"><label>Isi Masukan</label><textarea id="fb-isi" class="textarea" required minlength="10" maxlength="2000" placeholder="Jelaskan ide atau saran Anda sedetail mungkin..."></textarea></div>' +
            '<button type="submit" id="btn-fb-send" class="btn btn-primary w-full">' + GS.icon('megaphone', 15) + ' Kirim Masukan</button>' +
          '</form>' +
        '</div></div>' +
      '</div>';

    renderResidentShell_('masukan', body);
    document.getElementById('form-feedback').onsubmit = async function (e) {
      e.preventDefault();
      const kat = document.getElementById('fb-kat').value;
      const judul = document.getElementById('fb-judul').value.trim();
      const isi = document.getElementById('fb-isi').value.trim();
      if (judul.length < 3) return GS.toast('Judul masukan minimal 3 karakter.', 'warning');
      if (isi.length < 10) return GS.toast('Isi masukan minimal 10 karakter.', 'warning');
      const btn = document.getElementById('btn-fb-send');
      btn.disabled = true; btn.textContent = 'Mengirim...';
      const res = await GS.api('createFeedback', { kategori: kat, judul: judul, isi: isi });
      if (res.success) {
        GS.toast(res.message, 'success');
        const rdCur = getRes_();
        rdCur.feedbacks = [res.data].concat(rdCur.feedbacks || []);
        GS.renderResidentPortal('masukan');
        GS.refreshResident(false);
      } else {
        GS.toast(res.message || 'Gagal mengirim masukan.', 'error');
        btn.disabled = false; btn.innerHTML = GS.icon('megaphone', 15) + ' Kirim Masukan';
      }
    };
  }

  function renderResProfile_(rd) {
    const p = rd.profile || {};
    const locked = !isDocsComplete_(rd);
    const inv = (rd.inventories || [])[0];
    let invItems = [];
    try { invItems = inv ? JSON.parse(inv.item_checklist_json || '[]') : []; } catch (e) {}

    const kd = (p.ktp_data && typeof p.ktp_data === 'object') ? p.ktp_data : null;
    const hasKtpInfo = !!(kd && (kd.nik || kd.nama));
    const isAdminUser = p.role === 'Admin';
    const roStyle = 'background:var(--surface);color:var(--ink);font-weight:600;cursor:default';
    const ttlInit = kd ? [kd.tempat_lahir, kd.tgl_lahir].filter(Boolean).join(', ') : '';
    const activeK = (rd.contract && rd.contract.status_kontrak !== 'Selesai') ? rd.contract : null;
    const rawNikInit = String((kd && kd.nik) || p.nik_ktp || '').replace(/[^\d]/g, '');
    const domisiliInit = kd ? [kd.kab_kota || kd.kecamatan || kd.alamat, kd.provinsi].filter(Boolean).join(', ') : '';
    const idCardVerified = !!(p.has_complete_docs || p.ktp_verified || hasKtpInfo);
    const idCardUnitTxt = p.no_kamar_aktif
      ? ('KAMAR ' + p.no_kamar_aktif)
      : (p.role === 'Admin' ? 'PENGELOLA RESMI' : (p.has_complete_docs ? 'CALON TERVERIFIKASI' : 'AKUN TERDAFTAR'));
    const idCardValidTxt = !idCardVerified
      ? '-'
      : ((p.created_at || p.tgl_mulai_huni) ? ('Sejak ' + GS.fmtDate(p.created_at || p.tgl_mulai_huni)) : 'Aktif');
    const idCardInnerHtml = GS.renderLuxuryIdCardHtml({
      cardId: 'gs-resident-idcard',
      qrSlotId: 'idc-qr-slot',
      allowEye: true,
      verified: idCardVerified,
      unitTxt: idCardUnitTxt,
      idUser: p.id_user || 'GS-MEMBER',
      nama: ((kd && kd.nama) || p.nama_lengkap || 'PENGHUNI GRAND SUJIVA').toUpperCase(),
      nikDisplay: GS.maskNik(rawNikInit),
      ttl: ttlInit || '-',
      validTxt: idCardValidTxt,
      domisili: domisiliInit || 'Menunggu scan e-KTP',
      plat: p.plat_nomor || 'Tidak ada'
    });

    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 14px;font-size:24px">Profil Identitas (e-KTP Wajib) &amp; Kontak Darurat Wali</h2>' +
      (locked
        ? '<div style="background:var(--st-over-surf);border:1.5px solid var(--st-over-bdr);border-radius:14px;padding:16px 18px;margin-bottom:18px;display:flex;gap:12px;align-items:flex-start">' +
            '<div style="color:var(--error);margin-top:2px">' + GS.icon('lock', 22) + '</div>' +
            '<div>' +
              '<strong style="color:#991B1B;font-size:14.5px">Verifikasi e-KTP untuk Booking &amp; Fitur Penghuni</strong>' +
              '<div style="font-size:13px;color:#7F1D1D;margin-top:3px">Anda sudah bisa langsung <a href="#/survey" style="text-decoration:underline;font-weight:700;color:#991B1B">Jadwalkan Survey lokasi</a> tanpa KTP. Untuk <strong>Booking Kamar</strong>, <strong>E-Kontrak</strong>, <strong>Tagihan</strong>, dan <strong>Keluhan</strong>, cukup unggah <strong>Dokumen 1 (Foto e-KTP Asli — nama sama dengan nama akun)</strong> dan isi <strong>Kontak Darurat Orang Tua/Wali</strong> lengkap. Dokumen 2 bersifat <strong>opsional</strong>.</div>' +
            '</div>' +
          '</div>' : '') +
      '<div class="split-50-50">' +
        '<div class="card"><div class="card-body">' +
          '<form id="form-profile">' +
            '<div style="display:flex;align-items:center;gap:14px;padding:12px 14px;background:var(--surface);border:1px solid var(--outline);border-radius:12px;margin-bottom:14px;flex-wrap:wrap">' +
              (function () {
                let pos = 'center center';
                try { pos = localStorage.getItem('gs_avatar_pos_' + (p.id_user || '')) || 'center center'; } catch (e) {}
                return p.foto_profil_url
                  ? '<img id="pr-avatar-preview" src="' + GS.esc(p.foto_profil_url) + '" alt="Foto Profil" style="width:68px;height:68px;border-radius:999px;object-fit:cover;object-position:' + GS.esc(pos) + ';border:2px solid #0D3B2E;box-shadow:0 2px 6px rgba(15,23,42,0.12);flex-shrink:0">'
                  : '<div id="pr-avatar-preview" style="width:68px;height:68px;border-radius:999px;background:var(--primary-tint);color:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:22px;border:2px dashed var(--primary);flex-shrink:0">' + GS.esc((p.nama_lengkap || 'P').charAt(0).toUpperCase()) + '</div>';
              })() +
              '<div style="flex:1;min-width:200px">' +
                '<div style="font-weight:700;font-size:13.5px;color:var(--primary);margin-bottom:4px">Foto Profil Penghuni ' + (p.foto_profil_url ? '<span class="badge badge-avail">✓ Terpasang</span>' : '<span class="badge badge-over">Wajib Saat Upload KTP</span>') + '</div>' +
                GS.mediaInputHtml({ id: 'pr-avatar', accept: 'image/*', hint: 'Wajib diisi saat verifikasi e-KTP. Bisa diganti, digeser &amp; di-zoom kapan saja.' }) +
              '</div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field">' +
                '<label>Nama Lengkap ' + ((!isAdminUser && (p.has_ktp || p.ktp_verified)) ? '<span class="badge badge-sand">' + GS.icon('lock', 11) + ' Terkunci e-KTP</span>' : '<span class="badge badge-avail">Bisa Diubah Sebelum Upload KTP</span>') + '</label>' +
                '<input id="pr-nama" class="input" required ' + ((!isAdminUser && (p.has_ktp || p.ktp_verified)) ? 'readonly style="' + roStyle + '"' : '') + ' value="' + GS.esc(p.nama_lengkap || '') + '">' +
                ((!isAdminUser && (p.has_ktp || p.ktp_verified))
                  ? '<span class="field-hint">Terkunci sesuai e-KTP terverifikasi (anti penyalahgunaan akun). Hubungi Admin bila perlu koreksi.</span>'
                  : '<span class="field-hint">Sesuaikan agar sama persis dengan nama di e-KTP Anda sebelum mengunggah foto e-KTP. Otomatis terkunci setelah e-KTP tersimpan.</span>') +
              '</div>' +
              '<div class="field"><label>Username (untuk Login)</label><input id="pr-username" class="input" placeholder="contoh: syifa101" value="' + GS.esc(p.username || '') + '"><span class="field-hint">Bisa dipakai masuk selain Email/WA (tanpa spasi).</span></div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field"><label>Email Aktif</label><input id="pr-email" type="email" class="input" placeholder="nama@email.com (untuk reset sandi OTP)" value="' + GS.esc(String(p.email || '').endsWith('@grandsujiva.local') ? '' : (p.email || '')) + '"></div>' +
              '<div class="field"><label>Nomor WhatsApp</label><input id="pr-wa" class="input" required placeholder="08xxxxxxxxxx" value="' + GS.esc(p.no_wa || '') + '"></div>' +
            '</div>' +
            '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:14px;margin-bottom:14px">' +
              '<div style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:10px">' + GS.icon('shield', 13) + ' Dokumen Identitas Penghuni (Privat — Hanya Admin)</div>' +
              '<div class="field">' +
                '<label>Dokumen 1 (Wajib): Foto e-KTP Asli <span class="badge badge-sand">Scan AI &amp; Isi Otomatis</span> ' + (p.has_ktp ? '<span class="badge badge-avail">✓ Sudah Diunggah</span>' : '<span class="badge badge-over">Wajib Diunggah</span>') + '</label>' +
                GS.mediaInputHtml({
                  id: 'pr-ktp', accept: 'image/*',
                  hint: p.has_ktp ? 'Tersimpan aman di Drive privat. Pilih foto e-KTP asli atau ambil kamera jika ingin memperbarui.' : 'Wajib foto kartu e-KTP asli milik sendiri (nama wajib sama dengan Nama Akun). Data KTP otomatis terisi setelah dipindai.'
                }) +
              '</div>' +
              '<div id="ktp-autofill-card" class="' + (hasKtpInfo ? '' : 'hidden') + '" style="background:#FFFFFF;border:1.5px solid var(--st-avail-tx);border-radius:12px;padding:14px;margin:10px 0 14px">' +
                '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
                  '<strong style="font-size:12.5px;color:var(--primary);text-transform:uppercase">' + GS.icon('check', 14) + ' Data e-KTP Terpindai Otomatis</strong>' +
                  '<span id="ktp-autofill-badge" class="badge badge-avail">✓ Cocok dengan Nama Akun</span>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>NIK (16 Digit)</label><input id="ktp-nik" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.nik) || p.nik_ktp || '') + '"></div>' +
                  '<div class="field"><label>Nama Lengkap (e-KTP)</label><input id="ktp-nama" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.nama) || '') + '"></div>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>Tempat / Tanggal Lahir</label><input id="ktp-ttl" class="input" readonly style="' + roStyle + '" value="' + GS.esc(ttlInit) + '"></div>' +
                  '<div class="field"><label>Jenis Kelamin</label><input id="ktp-jk" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.jenis_kelamin) || '') + '"></div>' +
                '</div>' +
                '<div class="field"><label>Alamat (Sesuai e-KTP)</label><input id="ktp-alamat" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.alamat) || '') + '"></div>' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>RT / RW</label><input id="ktp-rtrw" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.rt_rw) || '') + '"></div>' +
                  '<div class="field"><label>Kelurahan / Desa</label><input id="ktp-kel" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.kel_desa) || '') + '"></div>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>Kecamatan</label><input id="ktp-kec" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.kecamatan) || '') + '"></div>' +
                  '<div class="field"><label>Kabupaten / Kota</label><input id="ktp-kab" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.kab_kota) || '') + '"></div>' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="field"><label>Provinsi</label><input id="ktp-prov" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.provinsi) || '') + '"></div>' +
                  '<div class="field"><label>Agama</label><input id="ktp-agama" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.agama) || '') + '"></div>' +
                '</div>' +
                '<div class="form-grid-2" style="margin-bottom:0">' +
                  '<div class="field" style="margin-bottom:0"><label>Status Perkawinan</label><input id="ktp-status" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.status_perkawinan) || '') + '"></div>' +
                  '<div class="field" style="margin-bottom:0"><label>Pekerjaan</label><input id="ktp-kerja" class="input" readonly style="' + roStyle + '" value="' + GS.esc((kd && kd.pekerjaan) || '') + '"></div>' +
                '</div>' +
              '</div>' +
              '<div class="field" style="margin-bottom:0">' +
                '<label>Dokumen 2 (Opsional): Foto KTM / Kartu Kerja ' + (p.has_doc2 ? '<span class="badge badge-avail">✓ Sudah Diunggah</span>' : '<span class="badge badge-draft">Opsional</span>') + '</label>' +
                GS.mediaInputHtml({
                  id: 'pr-doc2', accept: 'image/*,.pdf',
                  hint: p.has_doc2 ? 'Tersimpan aman di Drive privat. Pilih file atau foto ulang jika ingin mengganti.' : 'Opsional — boleh dikosongkan. Unggah KTM/kartu kerja bila ingin melengkapi berkas pendukung.'
                }) +
              '</div>' +
            '</div>' +
            '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:14px;margin-bottom:14px">' +
              '<div style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:10px">' + GS.icon('camera', 13) + ' Informasi Kendaraan Penghuni (Opsional — untuk Keamanan Parkir)</div>' +
              '<div class="field">' +
                '<label>Plat Nomor Kendaraan</label>' +
                '<input id="pr-plat" class="input" style="text-transform:uppercase" placeholder="Contoh: N 1234 AB (Kosongkan jika tidak membawa kendaraan)" value="' + GS.esc(p.plat_nomor || '') + '">' +
              '</div>' +
              '<div class="field" style="margin-bottom:0">' +
                '<label>Foto Kendaraan (Terlihat Plat Nomor) ' + (p.has_kendaraan ? '<span class="badge badge-avail">✓ Sudah Diunggah</span>' : '<span class="badge badge-draft">Opsional</span>') + '</label>' +
                GS.mediaInputHtml({
                  id: 'pr-kendaraan', accept: 'image/*',
                  hint: p.has_kendaraan ? 'Foto kendaraan tersimpan aman di Drive privat. Unggah/foto ulang jika berganti kendaraan.' : 'Ambil foto motor/mobil langsung pakai kamera atau pilih file dari galeri.'
                }) +
              '</div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field"><label>Nama Orang Tua / Wali <span style="color:var(--error)">*Wajib</span></label><input id="pr-wali" class="input" required placeholder="Nama lengkap Ayah / Ibu / Wali" value="' + GS.esc(p.nama_wali || '') + '"></div>' +
              '<div class="field"><label>Hubungan</label><input id="pr-hub" class="input" required value="' + GS.esc(p.hubungan_wali || 'Orang Tua') + '"></div>' +
            '</div>' +
            '<div class="field"><label>No. WA Darurat Orang Tua / Wali <span style="color:var(--error)">*Wajib Lengkap</span></label><input id="pr-wa-wali" type="tel" inputmode="numeric" class="input" required minlength="10" maxlength="16" placeholder="08xxxxxxxxxx (10–14 digit aktif)" value="' + GS.esc(p.no_wa_wali || '') + '"><span class="field-hint">Wajib nomor HP/WA Indonesia aktif &amp; lengkap (diawali 08 atau 628, 10–14 digit). Tidak boleh angka singkat/asal.</span></div>' +
            '<button type="submit" id="btn-pr-save" class="btn btn-primary btn-lg w-full">' + GS.icon('check', 16) + ' Simpan Profil, Dokumen &amp; Kendaraan</button>' +
          '</form>' +
        '</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:18px">' +
          '<div class="idcard-shell">' +
            '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
              '<div>' +
                '<h3 style="margin:0;font-size:16px;color:var(--primary)">E-Sujiva — Kartu Identitas Digital</h3>' +
                '<div class="text-muted" style="font-size:12px">Otomatis tersinkron dari hasil pindai e-KTP resmi &amp; status hunian Anda.</div>' +
              '</div>' +
              '<span class="badge badge-promo">E-Sujiva Pass</span>' +
            '</div>' +
            idCardInnerHtml +
            '<div class="idcard-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btn-idc-dl">' + GS.icon('download', 14) + ' Unduh E-Sujiva</button>' +
              '<button type="button" class="btn btn-outline btn-sm" id="btn-idc-toggle-nik">' + GS.icon('eye', 14) + ' Tampilkan NIK</button>' +
            '</div>' +
          '</div>' +
          '<div class="card"><div class="card-body">' +
            '<div class="flex items-center justify-between flex-wrap gap-sm">' +
              '<div>' +
                '<h3 style="margin:0 0 4px;font-size:16px;display:flex;align-items:center;gap:7px;color:var(--primary)">' + GS.icon('fingerprint', 17) + ' Login Face ID / Sidik Jari</h3>' +
                '<div class="text-muted" style="font-size:12.5px">' + (p.passkey_count ? ('Aktif di <strong>' + p.passkey_count + ' perangkat</strong> — masuk 1-ketuk tanpa ketik sandi.') : 'Aktifkan login biometrik agar masuk ke Grand Sujiva cukup 1 ketuk.') + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.openBiometricModal()">' + GS.icon('fingerprint', 14) + ' Kelola Face ID</button>' +
            '</div>' +
          '</div></div>' +
          '<div class="card"><div class="card-body">' +
            '<h3 style="margin:0 0 10px;font-size:16px">Checklist Inventaris Serah Terima Kamar</h3>' +
            (!invItems.length ? '<p class="text-muted">Belum ada catatan serah terima inventaris kamar.</p>'
              : '<div class="text-muted mb-sm" style="font-size:12px">' + GS.esc(inv.jenis_cek) + ' • ' + GS.fmtDate(inv.tgl_cek) + '</div>' +
                invItems.map(function (it) {
                  return '<div class="flex justify-between" style="padding:8px 0;border-bottom:1px solid var(--outline);font-size:13px"><span>' + GS.esc(it.item) + '</span><span class="badge badge-avail">' + GS.esc(it.kondisi) + '</span></div>';
                }).join('')) +
          '</div></div>' +
        '</div>' +
      '</div>';

    renderResidentShell_('profil', body);
    if (typeof GS.initIdCardCarousel === 'function') {
      GS.initIdCardCarousel('gs-resident-idcard', { autoPreview: true });
    }

    let liveRawNik = rawNikInit;
    let showFullNik = false;

    const authNow = GS.Store.getAuth();
    let liveQrSig = p.id_qr_sig || (authNow && authNow.user && authNow.user.id_qr_sig) || '';

    function buildIdQrText_() {
      const baseUrl = window.location.origin + window.location.pathname;
      return baseUrl + '#/verifikasi?type=IDENTITAS&id=' + encodeURIComponent(p.id_user || '') + '&sig=' + encodeURIComponent(liveQrSig || '');
    }

    function refreshIdCardNik_() {
      const elNik = document.getElementById('idc-nik');
      const btnEye = document.getElementById('btn-idc-eye');
      const btnTxt = document.getElementById('btn-idc-toggle-nik');
      if (elNik) elNik.textContent = showFullNik ? (liveRawNik || 'BELUM TERPINDAI') : GS.maskNik(liveRawNik);
      if (btnEye) btnEye.innerHTML = GS.icon(showFullNik ? 'eyeOff' : 'eye', 13);
      if (btnTxt) btnTxt.innerHTML = GS.icon(showFullNik ? 'eyeOff' : 'eye', 14) + (showFullNik ? ' Samarkan NIK' : ' Tampilkan NIK');
    }

    function fetchLiveQrSig_() {
      const slot = document.getElementById('idc-qr-slot');
      if (!slot) return;
      slot.innerHTML = '<div style="width:78px;height:78px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#0D3B2E;font-weight:700;text-align:center">Memuat<br>QR...</div>';
      GS.api('residentBootstrap', { force: true }).then(function (r) {
        const curSlot = document.getElementById('idc-qr-slot');
        if (!curSlot) return;
        const freshProf = r && r.success && r.data && r.data.profile;
        if (freshProf && freshProf.id_qr_sig) {
          liveQrSig = freshProf.id_qr_sig;
          p.id_qr_sig = liveQrSig;
          GS.state.residentData = r.data;
          const a = GS.Store.getAuth();
          if (a) { a.user = Object.assign({}, a.user, freshProf); GS.Store.setAuth(a); }
          GS.Store.set('res_boot_' + p.id_user, r.data);
          GS.renderQrInto(curSlot, buildIdQrText_(), 78);
        } else {
          const errTxt = (r && !r.success && r.message) ? r.message : 'Signature QR belum tersedia dari server GAS. Pastikan FiturBisnis.gs sudah di-Deploy (Versi baru).';
          curSlot.innerHTML = '<button type="button" id="btn-retry-qr" style="width:78px;height:78px;border:none;background:#FEF2F2;color:#991B1B;font-size:9.5px;font-weight:700;border-radius:6px;padding:4px;line-height:1.25;cursor:pointer">↻ Coba<br>Muat QR</button>';
          const bRe = document.getElementById('btn-retry-qr');
          if (bRe) bRe.onclick = fetchLiveQrSig_;
          GS.toast(errTxt, 'warning');
        }
      });
    }

    const qrSlotEl = document.getElementById('idc-qr-slot');
    if (liveQrSig || GS.isDemoMode()) {
      GS.renderQrInto(qrSlotEl, buildIdQrText_(), 78);
    } else if (qrSlotEl) {
      fetchLiveQrSig_();
    }

    const toggleNikFn_ = function () {
      if (!liveRawNik) return GS.toast('Unggah & pindai foto e-KTP terlebih dahulu untuk menampilkan NIK.', 'info');
      showFullNik = !showFullNik;
      refreshIdCardNik_();
    };
    const btnIdcEye = document.getElementById('btn-idc-eye');
    const btnIdcToggle = document.getElementById('btn-idc-toggle-nik');
    if (btnIdcEye) btnIdcEye.onclick = toggleNikFn_;
    if (btnIdcToggle) btnIdcToggle.onclick = toggleNikFn_;

    const elPlat = document.getElementById('pr-plat');
    if (elPlat) {
      elPlat.addEventListener('input', function () {
        const elIdcPlat = document.getElementById('idc-plat');
        if (elIdcPlat) elIdcPlat.textContent = elPlat.value.trim().toUpperCase() || 'Tidak ada';
      });
    }

    const btnIdcDl = document.getElementById('btn-idc-dl');
    if (btnIdcDl) {
      btnIdcDl.onclick = async function () {
        if (!liveQrSig && !GS.isDemoMode()) {
          return GS.toast('Tunggu QR selesai dimuat terlebih dahulu.', 'warning');
        }
        btnIdcDl.disabled = true;
        btnIdcDl.textContent = 'Menyiapkan E-Sujiva...';
        try {
          await GS.downloadESujivaPng({
            verified: !!(p.has_complete_docs || p.ktp_verified || liveRawNik),
            unitTxt: idCardUnitTxt,
            idUser: p.id_user || 'GS-MEMBER',
            nama: (document.getElementById('idc-nama') && document.getElementById('idc-nama').textContent) || p.nama_lengkap,
            nikDisplay: showFullNik ? (liveRawNik || 'BELUM TERPINDAI') : GS.maskNik(liveRawNik),
            ttl: (document.getElementById('idc-ttl') && document.getElementById('idc-ttl').textContent) || '-',
            validTxt: idCardValidTxt,
            domisili: (document.getElementById('idc-dom') && document.getElementById('idc-dom').textContent) || 'Terdaftar di Grand Sujiva',
            plat: (document.getElementById('idc-plat') && document.getElementById('idc-plat').textContent) || 'Tidak ada',
            qrText: buildIdQrText_()
          });
        } finally {
          btnIdcDl.disabled = false;
          btnIdcDl.innerHTML = GS.icon('download', 14) + ' Unduh E-Sujiva';
        }
      };
    }

    function fillKtpFields_(ktp) {
      if (!ktp || typeof ktp !== 'object') return;
      const card = document.getElementById('ktp-autofill-card');
      if (card) card.classList.remove('hidden');
      const setV = function (id, val) { const el = document.getElementById(id); if (el) el.value = val || ''; };
      const ttlStr = [ktp.tempat_lahir, ktp.tgl_lahir].filter(Boolean).join(', ');
      const domStr = [ktp.kab_kota || ktp.kecamatan || ktp.alamat, ktp.provinsi].filter(Boolean).join(', ');
      setV('ktp-nik', ktp.nik || '');
      setV('ktp-nama', ktp.nama || '');
      setV('ktp-ttl', ttlStr);
      setV('ktp-jk', ktp.jenis_kelamin || '');
      setV('ktp-alamat', ktp.alamat || '');
      setV('ktp-rtrw', ktp.rt_rw || '');
      setV('ktp-kel', ktp.kel_desa || '');
      setV('ktp-kec', ktp.kecamatan || '');
      setV('ktp-kab', ktp.kab_kota || '');
      setV('ktp-prov', ktp.provinsi || '');
      setV('ktp-agama', ktp.agama || '');
      setV('ktp-status', ktp.status_perkawinan || '');
      setV('ktp-kerja', ktp.pekerjaan || '');

      // Sinkronkan live ke Kartu Identitas Digital Premium!
      liveRawNik = String(ktp.nik || '').replace(/[^\d]/g, '');
      const elNama = document.getElementById('idc-nama');
      const elTtl = document.getElementById('idc-ttl');
      const elDom = document.getElementById('idc-dom');
      const elPill = document.getElementById('idc-pill');
      if (elNama && ktp.nama) elNama.textContent = String(ktp.nama).toUpperCase();
      if (elTtl && ttlStr) elTtl.textContent = ttlStr;
      if (elDom && domStr) elDom.textContent = domStr;
      if (elPill) { elPill.classList.remove('pending'); elPill.textContent = '✓ TERVERIFIKASI AI'; }
      refreshIdCardNik_();
      GS.renderQrInto(document.getElementById('idc-qr-slot'), buildIdQrText_(), 78);
    }

    const ktpMedia = GS.bindMediaInput('pr-ktp', null, {
      cameraTitle: 'Foto e-KTP Asli (Dokumen 1)',
      facingMode: 'environment',
      guideFrame: 'ktp',
      maxW: 1100,
      quality: 0.82,
      onValidate: async function (dataUrl) {
        const curNama = (document.getElementById('pr-nama') ? document.getElementById('pr-nama').value.trim() : '');
        const res = await GS.api('validateKtp', { ktp_base64: dataUrl, nama_lengkap: curNama });
        if (res.success && res.data && res.data.valid) {
          if (res.data.ktp_data) {
            fillKtpFields_(res.data.ktp_data);
            GS.toast('Data e-KTP berhasil dipindai & diisi otomatis!', 'success');
          }
          return { valid: true, message: res.message || 'Terverifikasi e-KTP Indonesia asli.' };
        }
        return { valid: false, message: (res && res.message) || 'Foto Dokumen 1 ditolak: Wajib unggah foto kartu e-KTP Indonesia asli.' };
      }
    });
    const doc2Media = GS.bindMediaInput('pr-doc2', null, { cameraTitle: 'Foto Dokumen 2 (KTM / Kartu Kerja)', facingMode: 'environment', guideFrame: 'doc', maxW: 1000, quality: 0.76 });
    const kendMedia = GS.bindMediaInput('pr-kendaraan', null, { cameraTitle: 'Foto Kendaraan & Plat Nomor', facingMode: 'environment', guideFrame: 'vehicle', maxW: 1000, quality: 0.76 });
    let croppedAvatarB64 = '';
    const avatarMedia = GS.bindMediaInput('pr-avatar', function (dataUrl) {
      if (!dataUrl || typeof GS.openAvatarCropModal !== 'function') return;
      GS.openAvatarCropModal(dataUrl, function (cropped) {
        croppedAvatarB64 = cropped;
        const pv = document.getElementById('pr-avatar-preview');
        if (pv) {
          if (pv.tagName === 'IMG') { pv.src = cropped; }
          else {
            pv.outerHTML = '<img id="pr-avatar-preview" src="' + cropped + '" alt="Foto Profil" style="width:68px;height:68px;border-radius:999px;object-fit:cover;border:2px solid #0D3B2E;box-shadow:0 2px 6px rgba(15,23,42,0.12);flex-shrink:0">';
          }
        }
      });
    }, { cameraTitle: 'Foto Profil Penghuni', facingMode: 'user', maxW: 900, quality: 0.88 });

    document.getElementById('form-profile').onsubmit = async function (e) {
      e.preventDefault();
      const waSelfEl = document.getElementById('pr-wa');
      const waliNamaEl = document.getElementById('pr-wali');
      const waWaliEl = document.getElementById('pr-wa-wali');
      if (!isAdminUser) {
        if (!GS.isValidWa(waSelfEl.value)) {
          GS.toast('Nomor WhatsApp Anda tidak valid! Wajib nomor HP/WA Indonesia lengkap (diawali 08 atau 628, 10–14 digit).', 'error');
          waSelfEl.focus();
          return;
        }
        if (String(waliNamaEl.value || '').trim().length < 2) {
          GS.toast('Nama Orang Tua / Wali wajib diisi lengkap.', 'error');
          waliNamaEl.focus();
          return;
        }
        if (!GS.isValidWa(waWaliEl.value)) {
          GS.toast('Nomor WA Darurat Orang Tua / Wali tidak valid! Wajib nomor HP/WA lengkap (diawali 08 atau 628, 10–14 digit, contoh: 081234567890).', 'error');
          waWaliEl.focus();
          return;
        }
      }

      const btn = document.getElementById('btn-pr-save');
      btn.disabled = true; btn.textContent = 'Memproses file...';
      await Promise.all([ktpMedia.waitReady(), doc2Media.waitReady(), kendMedia.waitReady(), avatarMedia.waitReady()]);

      const ktpB64 = ktpMedia.getValue();
      const doc2B64 = doc2Media.getValue();
      const kendB64 = kendMedia.getValue();
      const avatarB64 = croppedAvatarB64 || avatarMedia.getValue();

      if (!p.has_ktp && !ktpB64) {
        btn.disabled = false; btn.innerHTML = GS.icon('check', 16) + ' Simpan Profil, Dokumen &amp; Kendaraan';
        return GS.toast('Dokumen 1 (Foto e-KTP Asli) wajib diunggah!', 'error');
      }
      if (!isAdminUser && !p.foto_profil_url && !avatarB64) {
        btn.disabled = false; btn.innerHTML = GS.icon('check', 16) + ' Simpan Profil, Dokumen &amp; Kendaraan';
        return GS.toast('Foto Profil wajib diunggah saat melengkapi verifikasi e-KTP!', 'error');
      }

      btn.textContent = 'Mengunggah ke Drive Privat...';
      const res = await GS.api('updateResidentProfile', {
        nama_lengkap: document.getElementById('pr-nama').value,
        username: document.getElementById('pr-username').value.trim().toLowerCase(),
        email: (document.getElementById('pr-email') ? document.getElementById('pr-email').value.trim().toLowerCase() : ''),
        no_wa: document.getElementById('pr-wa').value,
        nama_wali: document.getElementById('pr-wali').value,
        hubungan_wali: document.getElementById('pr-hub').value,
        no_wa_wali: document.getElementById('pr-wa-wali').value,
        plat_nomor: document.getElementById('pr-plat').value.trim().toUpperCase(),
        ktp_base64: ktpB64,
        doc2_base64: doc2B64,
        kendaraan_base64: kendB64,
        foto_profil_base64: avatarB64
      });
      if (res.success) {
        if (doc2B64 && !(res.data && res.data.profile && res.data.profile.has_doc2)) {
          GS.toast('Backend GAS Anda belum ter-update! Salin FiturBisnis.gs lalu Deploy → Manage deployments → Edit → New version.', 'error');
          btn.disabled = false; btn.innerHTML = GS.icon('check', 16) + ' Simpan Profil, Dokumen &amp; Kendaraan';
          return;
        }
        if (res.data && res.data.profile) {
          const auth = GS.Store.getAuth();
          if (auth) { auth.user = Object.assign({}, auth.user, res.data.profile); GS.Store.setAuth(auth); }
          if (GS.state.residentData) {
            GS.state.residentData.profile = res.data.profile;
            GS.Store.set('res_boot_' + res.data.profile.id_user, GS.state.residentData);
          }
        }
        GS.toast(res.message, 'success');
        location.hash = '#/penghuni/beranda';
        GS.renderResidentPortal('beranda');
      } else {
        GS.toast(res.message || 'Gagal menyimpan dokumen.', 'error');
        btn.disabled = false; btn.innerHTML = GS.icon('check', 16) + ' Simpan Profil, Dokumen &amp; Kendaraan';
      }
    };
  }

  function addMonthsIso_(isoDate, addM) {
    if (!isoDate) return '';
    const raw = String(isoDate).trim();
    let base = raw.slice(0, 10);
    if (raw.indexOf('T') !== -1) {
      const dObj = new Date(raw);
      if (!isNaN(dObj.getTime())) {
        base = dObj.getFullYear() + '-' + String(dObj.getMonth() + 1).padStart(2, '0') + '-' + String(dObj.getDate()).padStart(2, '0');
      }
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(base)) return '';
    return GS.addMonthsYMD(base, Number(addM) || 1);
  }

  function renderResRenewal_(rd) {
    const k = (rd.contract && rd.contract.status_kontrak !== 'Selesai') ? rd.contract : null;
    const rawPakets = (GS.state.publicData && GS.state.publicData.paket) || [];
    const rm = rd.room || null;
    const flatRate = Number((k && k.harga_flat_bulanan) || (rd.profile && rd.profile.harga_flat_bulanan) || 0);
    const roomPromo = !!(rm && (rm.is_promo_aktif === true || String(rm.is_promo_aktif).toLowerCase() === 'true') && Number(rm.harga_promo) > 0);
    const pakets = rawPakets.length ? rawPakets : [
      { id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', durasi_bulan: 1, harga_asli: flatRate || (rm ? Number(rm.harga_asli) : 1700000), harga_promo: flatRate || (roomPromo ? Number(rm.harga_promo) : (rm ? Number(rm.harga_asli) : 1500000)) }
    ];

    const pubRooms = (GS.state.publicData && Array.isArray(GS.state.publicData.rooms)) ? GS.state.publicData.rooms : [];
    let availRooms = pubRooms.filter(function (r) { return r.status === 'Kosong' && String(r.no_kamar) !== String(k && k.no_kamar); });
    let roomMode = 'same'; // 'same' | 'switch'
    let targetRoomNo = '';

    function getActiveRoomObj_() {
      if (roomMode === 'switch' && targetRoomNo) {
        return availRooms.find(function (r) { return String(r.no_kamar) === String(targetRoomNo); }) || rm;
      }
      return rm;
    }

    function calcPaketPrice_(p) {
      const dur = Number(p && p.durasi_bulan) || 1;
      const useRm = getActiveRoomObj_();
      const useRmPromo = !!(useRm && (useRm.is_promo_aktif === true || String(useRm.is_promo_aktif).toLowerCase() === 'true') && Number(useRm.harga_promo) > 0);
      const effFlat = roomMode === 'switch'
        ? (useRm ? (useRmPromo ? Number(useRm.harga_promo) : Number(useRm.harga_asli)) : flatRate)
        : flatRate;
      const hargaAsli = effFlat > 0
        ? (effFlat * dur)
        : (dur === 1 && useRm ? (Number(useRm.harga_asli) || Number(p.harga_asli) || 0) : (Number(p.harga_asli) || 0));
      const hargaSetelahPromo = effFlat > 0
        ? (effFlat * dur)
        : (dur === 1 && useRm
            ? (useRmPromo ? Number(useRm.harga_promo) : (Number(useRm.harga_asli) || Number(p.harga_asli) || 0))
            : (Number(p.harga_promo) > 0 ? Number(p.harga_promo) : (Number(p.harga_asli) || 0)));
      return {
        dur: dur,
        nama: (p && p.nama_paket) || ('Paket ' + dur + ' Bulan'),
        effFlat: effFlat,
        hargaAsli: hargaAsli,
        hargaSetelahPromo: hargaSetelahPromo,
        diskonPromo: Math.max(0, hargaAsli - hargaSetelahPromo)
      };
    }

    const has1B = pakets.some(function (p) { return Number(p.durasi_bulan) === 1; });
    const listPkt = has1B ? pakets : [{ id_paket: 'PKT-1B', nama_paket: 'Sewa 1 Bulan', durasi_bulan: 1, harga_asli: 1700000, harga_promo: 1700000, is_aktif: true }].concat(pakets);

    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 16px;font-size:24px">Perpanjangan Sewa &amp; Lapor Check-out</h2>' +
      (!k
        ? '<div class="empty-state"><p class="text-muted">Fitur ini aktif bagi penghuni dengan kontrak berjalan.</p></div>'
        : '<div class="split-50-50">' +
            '<div class="card"><div class="card-body">' +
              '<h3 style="margin:0 0 10px;font-size:17px">Ajukan Perpanjangan Sewa</h3>' +
              '<p class="text-muted" style="font-size:12.5px">Kontrak aktif Kamar ' + GS.esc(k.no_kamar) + ' berakhir pada <strong>' + GS.fmtDate(k.tgl_selesai) + '</strong>.</p>' +
              '<form id="form-renew">' +
                '<div class="field">' +
                  '<label>Pilihan Kamar Perpanjangan</label>' +
                  '<div class="form-grid-2" style="gap:8px">' +
                    '<button type="button" id="btn-rm-same" class="btn btn-primary btn-sm">' + GS.icon('home', 14) + ' Tetap di Kamar ' + GS.esc(k.no_kamar) + '</button>' +
                    '<button type="button" id="btn-rm-switch" class="btn btn-outline btn-sm">' + GS.icon('key', 14) + ' Pilih Kamar Lain</button>' +
                  '</div>' +
                '</div>' +
                '<div id="rn-switch-wrap" class="field" style="display:none">' +
                  '<label>Kamar Tujuan Pilihan Anda</label>' +
                  '<div id="rn-room-picked" style="background:var(--surface);border:1.5px solid var(--primary);border-radius:10px;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px"></div>' +
                  '<span class="field-hint">Kamar lama akan otomatis dilepas dan dialihkan ke kamar baru setelah perpanjangan disetujui Admin.</span>' +
                '</div>' +
                '<div class="field"><label>Pilih Paket Perpanjangan</label>' +
                  (function () {
                    const defId = (listPkt[0] && listPkt[0].id_paket) || 'PKT-1B';
                    return '<input type="hidden" id="rn-pkt" value="' + GS.esc(defId) + '">' +
                      '<div id="rn-pkt-btns" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px">' +
                        listPkt.map(function (p, idx) {
                          const pr = calcPaketPrice_(p);
                          const active = idx === 0;
                          return '<button type="button" class="rn-pkt-btn" data-pkt-id="' + GS.esc(p.id_paket) + '" style="text-align:left;padding:11px 13px;border-radius:12px;cursor:pointer;transition:all .15s;border:1.5px solid ' + (active ? '#0D3B2E' : 'var(--outline)') + ';background:' + (active ? '#0D3B2E' : '#fff') + ';color:' + (active ? '#fff' : 'var(--dark)') + '">' +
                            '<div style="font-weight:700;font-size:13.5px">' + GS.esc(pr.nama) + '</div>' +
                            '<div style="font-size:12.5px;margin-top:2px;opacity:' + (active ? '0.92' : '0.8') + '">' + GS.rp(pr.hargaSetelahPromo) + (pr.effFlat > 0 ? ' • Flat' : '') + '</div>' +
                          '</button>';
                        }).join('') +
                      '</div>';
                  })() +
                '</div>' +
                '<div class="field">' +
                  '<label>Kode Voucher Promo <span class="text-muted" style="font-weight:400">(Opsional)</span></label>' +
                  '<div class="flex gap-xs">' +
                    '<input id="rn-vc" class="input" placeholder="Kosongkan jika tanpa voucher" style="text-transform:uppercase">' +
                    '<button type="button" class="btn btn-gold" id="btn-rn-vc">Terapkan</button>' +
                  '</div>' +
                  '<div id="rn-vc-msg" class="field-hint">Opsional — masukkan kode voucher potongan bila tersedia lalu klik Terapkan.</div>' +
                '</div>' +
                '<div id="rn-summary" style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:14px 16px;font-size:13.5px;margin-bottom:14px"></div>' +
                '<div class="field"><label>Catatan</label><input id="rn-note" class="input" placeholder="Catatan tambahan..."></div>' +
                '<button type="submit" id="btn-rn-submit" class="btn btn-primary w-full">' + GS.icon('check', 16) + ' Ajukan Perpanjangan Sewa</button>' +
              '</form>' +
            '</div></div>' +
            '<div class="card"><div class="card-body">' +
              '<h3 style="margin:0 0 10px;font-size:17px;color:var(--error)">Lapor Rencana Check-out</h3>' +
              '<p class="text-muted" style="font-size:12.5px">Sampaikan minimal H-14 agar pengelola dapat menjadwalkan pemeriksaan Checklist Inventaris Kamar.</p>' +
              '<form id="form-moveout">' +
                '<div class="field"><label>Tanggal Rencana Keluar</label><input id="mo-tgl" type="date" class="input" required></div>' +
                '<div class="field"><label>Alasan / Catatan Check-out</label><textarea id="mo-alasan" class="textarea" placeholder="Misal: lulus kuliah / pindah kota..."></textarea></div>' +
                '<button type="submit" class="btn btn-outline-danger w-full">Kirim Laporan Rencana Check-out</button>' +
              '</form>' +
            '</div></div>' +
          '</div>');

    renderResidentShell_('perpanjangan', body);
    const fR = document.getElementById('form-renew');
    if (fR && k) {
      const pktEl = document.getElementById('rn-pkt');
      document.querySelectorAll('.rn-pkt-btn').forEach(function (btn) {
        btn.onclick = function () {
          const id = btn.getAttribute('data-pkt-id');
          if (pktEl) pktEl.value = id;
          document.querySelectorAll('.rn-pkt-btn').forEach(function (b) {
            const on = b.getAttribute('data-pkt-id') === id;
            b.style.borderColor = on ? '#0D3B2E' : 'var(--outline)';
            b.style.background = on ? '#0D3B2E' : '#fff';
            b.style.color = on ? '#fff' : 'var(--dark)';
          });
          if (pktEl && typeof pktEl.onchange === 'function') pktEl.onchange();
        };
      });
      const vcEl = document.getElementById('rn-vc');
      const vcMsgEl = document.getElementById('rn-vc-msg');
      const sumEl = document.getElementById('rn-summary');
      const btnSame = document.getElementById('btn-rm-same');
      const btnSwitch = document.getElementById('btn-rm-switch');
      const switchWrap = document.getElementById('rn-switch-wrap');
      const pickedBox = document.getElementById('rn-room-picked');
      let appliedVc = null;
      let allPubRooms = pubRooms.slice();

      function renderPickedRoomCard_() {
        if (!pickedBox) return;
        const chosen = availRooms.find(function (r) { return String(r.no_kamar) === String(targetRoomNo); });
        if (!chosen) {
          pickedBox.innerHTML =
            '<span class="text-muted" style="font-size:13px">Belum ada kamar tujuan yang dipilih.</span>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-rn-pick-map">' + GS.icon('grid', 14) + ' Buka Denah 42 Kamar</button>';
        } else {
          const pNet = (chosen.is_promo_aktif && Number(chosen.harga_promo) > 0) ? Number(chosen.harga_promo) : Number(chosen.harga_asli);
          pickedBox.innerHTML =
            '<div><strong style="color:var(--primary);font-size:14.5px">Kamar ' + GS.esc(chosen.no_kamar) + '</strong> <span class="badge badge-avail" style="margin-left:4px">Kosong</span>' +
              '<div class="text-muted" style="font-size:12px;margin-top:2px">' + GS.tipeLantai(chosen.lantai) + ' • ' + GS.esc(chosen.ukuran || '3 × 4 m') + ' • <strong>' + GS.rp(pNet) + '/bln</strong></div>' +
            '</div>' +
            '<button type="button" class="btn btn-outline-primary btn-sm" id="btn-rn-pick-map">' + GS.icon('grid', 14) + ' Ganti Kamar</button>';
        }
        const bMap = document.getElementById('btn-rn-pick-map');
        if (bMap) bMap.onclick = openSwitchRoomModal_;
      }

      function openSwitchRoomModal_() {
        const showModal_ = function (roomsList) {
          const mapHtml = [1, 2, 3].map(function (lt) {
            const flRooms = roomsList.filter(function (r) { return Number(r.lantai) === lt; });
            if (!flRooms.length) return '';
            const rng = 'Kamar ' + GS.roomRangeLabel(flRooms, ' s/d ');
            const kosongCnt = flRooms.filter(function (r) { return r.status === 'Kosong' && String(r.no_kamar) !== String(k.no_kamar); }).length;
            return '<div class="floor-section" style="margin-bottom:14px">' +
              '<div class="flex items-center justify-between flex-wrap gap-xs" style="margin-bottom:8px">' +
                '<strong style="font-size:14px">' + GS.tipeLantai(lt) + ' <span class="text-muted" style="font-weight:500">(' + rng + ')</span></strong>' +
                '<span class="badge badge-avail">' + kosongCnt + ' Kosong</span>' +
              '</div>' +
              '<div class="floor-grid">' +
                flRooms.map(function (r) {
                  const isMine = String(r.no_kamar) === String(k.no_kamar);
                  const isAvail = r.status === 'Kosong' && !isMine;
                  const isSel = isAvail && String(r.no_kamar) === String(targetRoomNo);
                  const hasPromo = isAvail && r.is_promo_aktif && Number(r.harga_promo) > 0 && Number(r.harga_promo) < Number(r.harga_asli);
                  const sub = isMine ? 'Kamar Anda' : (isAvail ? GS.rp(hasPromo ? r.harga_promo : r.harga_asli) : (r.status === 'Terisi' ? 'Sedang Dihuni' : r.status));
                  return '<button type="button" class="room-tile st-' + GS.esc(r.status) + '"' +
                    (isAvail ? (' data-pick-rm="' + GS.esc(r.no_kamar) + '"') : ' disabled') +
                    ' style="' + (isSel ? 'outline:2.5px solid var(--primary);box-shadow:0 0 0 3px rgba(13,59,46,0.18);' : '') + (!isAvail ? 'opacity:0.55;cursor:not-allowed;' : '') + '">' +
                    (hasPromo ? '<span class="room-tile-promo" title="Promo Aktif"></span>' : '') +
                    '<div class="room-tile-num">' + GS.esc(r.no_kamar) + '</div>' +
                    '<div class="room-tile-st">' + (isSel ? '✓ Dipilih' : (isMine ? 'Saat Ini' : GS.esc(r.status))) + '</div>' +
                    '<div class="room-tile-sub">' + GS.esc(sub) + '</div>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('');

          GS.openModal(
            'Pilih Kamar Tujuan Perpanjangan (Denah 42 Unit)',
            '<div class="text-muted" style="font-size:12.5px;margin-bottom:12px">Klik salah satu kamar berstatus <strong style="color:#166534">Kosong (hijau)</strong> di bawah ini untuk pindah kamar saat perpanjangan.</div>' +
            '<div style="max-height:66vh;overflow-y:auto;padding-right:2px">' + (mapHtml || '<p class="text-muted">Belum ada data kamar.</p>') + '</div>',
            '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>',
            true
          );

          document.querySelectorAll('[data-pick-rm]').forEach(function (btn) {
            btn.onclick = function () {
              targetRoomNo = btn.getAttribute('data-pick-rm');
              roomMode = 'switch';
              GS.closeModal();
              btnSame.className = 'btn btn-sm btn-outline';
              btnSwitch.className = 'btn btn-sm btn-primary';
              switchWrap.style.display = 'block';
              if (appliedVc) { appliedVc = null; vcMsgEl.textContent = 'Kamar tujuan berubah — klik Terapkan lagi bila ingin memakai voucher.'; }
              renderPickedRoomCard_();
              refreshPaketLabels_();
              renderRenewSummary_();
            };
          });
        };

        if (allPubRooms.length) {
          showModal_(allPubRooms);
        } else {
          GS.toast('Memuat denah 42 kamar...', 'info');
          GS.api('publicBootstrap', { _silent: true }).then(function (r) {
            if (r && r.success && r.data && Array.isArray(r.data.rooms)) {
              GS.state.publicData = r.data;
              allPubRooms = r.data.rooms.slice();
              availRooms = allPubRooms.filter(function (x) { return x.status === 'Kosong' && String(x.no_kamar) !== String(k.no_kamar); });
            }
            showModal_(allPubRooms);
          });
        }
      }

      function refreshPaketLabels_() {
        document.querySelectorAll('#rn-pkt-btns .rn-pkt-btn').forEach(function (btn) {
          const pid = btn.getAttribute('data-pkt-id');
          const p = listPkt.find(function (x) { return String(x.id_paket) === String(pid); });
          if (!p) return;
          const pr = calcPaketPrice_(p);
          const sub = btn.children[1];
          if (sub) sub.textContent = GS.rp(pr.hargaSetelahPromo) + (pr.effFlat > 0 ? ' • Flat' : '');
        });
      }

      function setRoomMode_(mode) {
        roomMode = mode;
        btnSame.className = 'btn btn-sm ' + (mode === 'same' ? 'btn-primary' : 'btn-outline');
        btnSwitch.className = 'btn btn-sm ' + (mode === 'switch' ? 'btn-primary' : 'btn-outline');
        switchWrap.style.display = mode === 'switch' ? 'block' : 'none';
        if (mode === 'switch') {
          renderPickedRoomCard_();
          openSwitchRoomModal_();
        }
        if (appliedVc) { appliedVc = null; vcMsgEl.textContent = 'Pilihan kamar berubah — klik Terapkan lagi bila ingin memakai voucher.'; }
        refreshPaketLabels_();
        renderRenewSummary_();
      }

      btnSame.onclick = function () { setRoomMode_('same'); };
      btnSwitch.onclick = function () { setRoomMode_('switch'); };

      function getSelectedCalc_() {
        const p = listPkt.find(function (x) { return String(x.id_paket) === String(pktEl.value); }) || listPkt[0];
        return calcPaketPrice_(p);
      }

      function renderRenewSummary_() {
        const pr = getSelectedCalc_();
        const potVc = appliedVc ? (Number(appliedVc.potongan) || 0) : 0;
        const total = Math.max(0, pr.hargaSetelahPromo - potVc);
        const estEnd = addMonthsIso_(k.tgl_selesai, pr.dur);
        sumEl.innerHTML =
          (roomMode === 'switch' && targetRoomNo
            ? '<div class="flex justify-between" style="margin-bottom:6px;padding-bottom:6px;border-bottom:1px dashed var(--outline)"><span>Pindah Unit Kamar</span><strong style="color:var(--primary)">Kamar ' + GS.esc(k.no_kamar) + ' → Kamar ' + GS.esc(targetRoomNo) + '</strong></div>'
            : '') +
          (pr.effFlat > 0
            ? '<div class="flex justify-between"><span>Subtotal (' + pr.dur + ' bln × ' + GS.rp(pr.effFlat) + ')</span><span class="tabular-nums">' + GS.rp(pr.hargaSetelahPromo) + '</span></div>'
            : '<div class="flex justify-between"><span class="text-muted">Harga Asli (' + GS.esc(pr.nama) + ')</span><span class="tabular-nums">' + GS.rp(pr.hargaAsli) + '</span></div>' +
              (pr.diskonPromo > 0 ? '<div class="flex justify-between" style="color:var(--secondary-text);margin-top:5px"><span>Diskon Harga Promo</span><span class="tabular-nums">- ' + GS.rp(pr.diskonPromo) + '</span></div>' : '')
          ) +
          (potVc > 0
            ? '<div class="flex justify-between" style="color:var(--secondary-text);margin-top:5px"><span>Potongan Voucher (' + GS.esc(appliedVc.kode_voucher) + ')</span><span class="tabular-nums">- ' + GS.rp(potVc) + '</span></div>'
            : '') +
          '<div class="flex justify-between items-center" style="border-top:1px solid var(--outline);padding-top:10px;margin-top:10px">' +
            '<span style="font-weight:700;font-size:15px;color:var(--text)">Total Tagihan Perpanjangan</span>' +
            '<span class="tabular-nums" style="font-weight:800;font-size:17px;color:var(--primary)">' + GS.rp(total) + '</span>' +
          '</div>' +
          (estEnd
            ? '<div class="flex justify-between text-muted" style="font-size:12.5px;margin-top:6px"><span>Estimasi Masa Sewa Baru</span><span style="font-weight:600;color:var(--text)">s/d ' + GS.fmtDate(estEnd) + '</span></div>' +
              '<div class="flex justify-between text-muted" style="font-size:12px;margin-top:3px"><span>Batas Pelunasan Perpanjangan</span><span style="font-weight:600;color:var(--primary)">Maks. H+3 setelah masa sewa berakhir</span></div>'
            : '') +
          (pr.effFlat > 0
            ? '<div style="background:var(--st-avail-bg);border-radius:8px;padding:9px 11px;margin-top:10px;font-size:12px;color:var(--st-avail-tx);line-height:1.45"><strong>✓ Jaminan Harga Flat:</strong> Tarif <strong>' + GS.rp(pr.effFlat) + '/bln</strong> terkunci tetap selama Anda menghuni hingga check-out.</div>'
            : '');
      }

      pktEl.onchange = function () {
        if (appliedVc) {
          appliedVc = null;
          vcMsgEl.textContent = 'Paket berubah — klik Terapkan lagi bila ingin memakai voucher.';
        }
        renderRenewSummary_();
      };

      vcEl.oninput = function () {
        if (appliedVc && vcEl.value.trim().toUpperCase() !== appliedVc.kode_voucher) {
          appliedVc = null;
          renderRenewSummary_();
        }
      };

      document.getElementById('btn-rn-vc').onclick = async function () {
        const code = vcEl.value.trim().toUpperCase();
        if (!code) {
          appliedVc = null;
          vcMsgEl.textContent = 'Voucher dikosongkan.';
          renderRenewSummary_();
          return;
        }
        const pr = getSelectedCalc_();
        const btnVc = this;
        btnVc.disabled = true; btnVc.textContent = 'Cek...';
        const vr = await GS.api('validateVoucher', { kode_voucher: code, subtotal: pr.hargaSetelahPromo });
        btnVc.disabled = false; btnVc.textContent = 'Terapkan';
        if (vr && vr.success && vr.data) {
          appliedVc = vr.data;
          vcEl.value = vr.data.kode_voucher;
          vcMsgEl.innerHTML = '<strong style="color:#166534">✓ Voucher ' + GS.esc(vr.data.kode_voucher) + ' diterapkan (potongan ' + GS.rp(vr.data.potongan) + ').</strong>';
        } else {
          appliedVc = null;
          vcMsgEl.innerHTML = '<span style="color:var(--error)">' + GS.esc((vr && vr.message) || 'Voucher tidak valid.') + '</span>';
        }
        renderRenewSummary_();
      };

      renderRenewSummary_();

      fR.onsubmit = async function (e) {
        e.preventDefault();
        if (roomMode === 'switch' && !targetRoomNo) {
          return GS.toast('Pilih kamar kosong tujuan terlebih dahulu atau pilih Tetap di Kamar ' + k.no_kamar + '.', 'warning');
        }
        const btnSub = document.getElementById('btn-rn-submit');
        const payload = {
          id_kontrak: k.id_kontrak,
          id_paket: pktEl.value,
          target_no_kamar: roomMode === 'switch' ? targetRoomNo : '',
          kode_voucher: vcEl.value.trim().toUpperCase(),
          catatan: document.getElementById('rn-note').value
        };
        btnSub.disabled = true;
        btnSub.textContent = 'Mengirim pengajuan...';
        const res = await GS.api('requestRenewal', payload);
        if (res.success) {
          k.status_kontrak = 'Pengajuan Perpanjang';
          GS.toast(res.message, 'success');
          location.hash = '#/penghuni/beranda';
          GS.renderResidentPortal('beranda');
          GS.refreshResident(false);
        } else {
          GS.toast(res.message || 'Gagal mengajukan perpanjangan.', 'error');
          btnSub.disabled = false;
          btnSub.innerHTML = GS.icon('check', 16) + ' Ajukan Perpanjangan Sewa';
        }
      };
    }
    const fM = document.getElementById('form-moveout');
    if (fM && k) {
      fM.onsubmit = async function (e) {
        e.preventDefault();
        const payload = { id_kontrak: k.id_kontrak, tgl_rencana_keluar: document.getElementById('mo-tgl').value, alasan: document.getElementById('mo-alasan').value };
        k.status_kontrak = 'Pengajuan Pindah';
        k.tgl_rencana_keluar = payload.tgl_rencana_keluar;
        location.hash = '#/penghuni/beranda';
        GS.renderResidentPortal('beranda');
        GS.toast('Mengirim laporan rencana check-out...', 'info');
        const res = await GS.api('requestMoveOut', payload);
        if (res.success) { GS.toast(res.message, 'success'); GS.refreshResident(false); }
        else { GS.toast(res.message, 'error'); GS.refreshResident(true); }
      };
    }
  }
  function renderResReward_(rd) {
    const p = rd.profile || {};
    const cfg = GS.getRewardConfig(rd.settings);
    const vCode = GS.getRewardVoucherCode(p.id_user);
    const k = (rd.contract && rd.contract.status_kontrak !== 'Selesai') ? rd.contract : null;
    const startRaw = (k && k.tgl_mulai) || p.tgl_mulai_huni || '';
    let allClaims = [];
    if (rd.settings && Array.isArray(rd.settings.REWARD_CLAIMS_JSON)) {
      allClaims = rd.settings.REWARD_CLAIMS_JSON;
    } else {
      try { allClaims = JSON.parse((rd.settings && rd.settings.REWARD_CLAIMS_JSON) || '[]') || []; } catch (e) { allClaims = []; }
    }
    const myClaims = allClaims.filter(function (c) { return String(c.id_user) === String(p.id_user); });

    const contractsForCalc = (Array.isArray(rd.contracts) && rd.contracts.length)
      ? rd.contracts.filter(function (c) { return c.status_kontrak !== 'Pengajuan Offline'; })
      : (k ? [k] : []);
    let totalMonths = 0;
    contractsForCalc.forEach(function (c) {
      const m1 = String(c.tgl_mulai || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const m2 = String(c.tgl_selesai || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m1 && m2) {
        let diff = (Number(m2[1]) - Number(m1[1])) * 12 + (Number(m2[2]) - Number(m1[2]));
        if (Number(m2[3]) < Number(m1[3])) diff -= 1;
        totalMonths += Math.max(1, diff);
      } else {
        const pm = String(c.nama_paket || '').match(/(\d+)\s*bulan/i);
        totalMonths += pm ? Number(pm[1]) : (/tahunan/i.test(String(c.nama_paket || '')) ? 12 : 1);
      }
    });
    const usedMonths = myClaims.reduce(function (acc, c) {
      return String(c.status) !== 'Ditolak' ? acc + (Number(c.tier) === 12 ? 12 : 6) : acc;
    }, 0);
    const sisaTabungan = Math.max(0, totalMonths - usedMonths);
    const req6 = usedMonths === 0 ? 7 : 6;
    const req12 = usedMonths === 0 ? 13 : 12;
    const elig6 = sisaTabungan >= req6;
    const elig12 = sisaTabungan >= req12;

    const body =
      '<h2 class="font-display mb-md" style="margin:0 0 6px;font-size:24px">' + GS.esc(cfg.title) + '</h2>' +
      '<p class="text-muted" style="font-size:13.5px;margin:0 0 18px">' + GS.esc(cfg.subtitle) + '</p>' +

      '<div class="kpi-grid kpi-grid-3 mb-lg">' +
        '<div class="kpi-card kpi-navy">' +
          '<div class="kpi-label">KODE VOUCHER E-SUJIVA ANDA</div>' +
          '<div class="kpi-val" style="font-family:monospace;letter-spacing:1px">' + GS.esc(vCode) + '</div>' +
          '<div class="kpi-sub"><button type="button" class="btn btn-gold btn-sm" style="margin-top:4px;height:26px;padding:0 10px;font-size:11.5px" onclick="navigator.clipboard&&navigator.clipboard.writeText(\'' + GS.esc(vCode) + '\');GS.toast(\'Kode voucher disalin!\',\'success\')">Salin Kode Voucher</button></div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">TABUNGAN MASA HUNI</div>' +
          '<div class="kpi-val">' + sisaTabungan + ' Bulan</div>' +
          '<div class="kpi-sub">Total huni: ' + totalMonths + ' bln' + (usedMonths > 0 ? (' • Terpakai: ' + usedMonths + ' bln') : '') + (startRaw ? (' • Mulai: ' + GS.fmtDate(startRaw)) : '') + '</div>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<div class="kpi-label">STATUS BENEFIT REWARD</div>' +
          '<div class="kpi-val" style="font-size:18px;color:' + (elig12 || elig6 ? 'var(--primary)' : 'var(--muted)') + '">' +
            (elig12 ? '✓ Aktif (6 &amp; 12 Bln)' : (elig6 ? '✓ Aktif (6 Bulan)' : 'Belum Aktif')) +
          '</div>' +
          '<div class="kpi-sub">' + (elig12 ? 'Benefit Free 100% siap diklaim!' : (elig6 ? 'Benefit 6 Bln (50%) aktif • Perlu ' + Math.max(0, req12 - sisaTabungan) + ' bln lagi untuk 12 Bln' : 'Aktif setelah selesai 6 bln &amp; perpanjang masuk bln ke-7')) + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="split-50-50">' +
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="card"><div class="card-body">' +
            '<div class="flex items-center justify-between gap-xs mb-sm">' +
              '<h3 style="margin:0;font-size:16.5px">Benefit Kos 6 Bulan</h3>' +
              '<span class="badge ' + (elig6 ? 'badge-avail' : 'badge-hold') + '">' + (elig6 ? '✓ Aktif (Free 50%)' : 'Free 50% • Bln ke-7') + '</span>' +
            '</div>' +
            '<ol style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.65">' +
              cfg.tier6.map(function (it) { return '<li>' + GS.esc(it) + '</li>'; }).join('') +
            '</ol>' +
          '</div></div>' +
          '<div class="card"><div class="card-body">' +
            '<div class="flex items-center justify-between gap-xs mb-sm">' +
              '<h3 style="margin:0;font-size:16.5px">Benefit Kos 12 Bulan</h3>' +
              '<span class="badge ' + (elig12 ? 'badge-avail' : 'badge-hold') + '">' + (elig12 ? '✓ Aktif (Free 100%)' : 'Free 100% • Bln ke-13') + '</span>' +
            '</div>' +
            '<ol style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.65">' +
              cfg.tier12.map(function (it) { return '<li>' + GS.esc(it) + '</li>'; }).join('') +
            '</ol>' +
          '</div></div>' +
        '</div>' +

        '<div class="card"><div class="card-body">' +
          '<h3 style="margin:0 0 8px;font-size:17px">Masukkan Kode Voucher Reward</h3>' +
          '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px">Lihat kode voucher di bagian <strong>atas QR Code kartu E-Sujiva</strong> (menu Profil). Kode otomatis aktif setelah Anda menyelesaikan 6 bulan (masuk bulan ke-7) atau 12 bulan (masuk bulan ke-13).</p>' +
          '<form id="form-claim-reward">' +
            '<div class="field"><label>Pilih Paket Benefit</label>' +
              '<select id="rw-tier" class="select">' +
                '<option value="6">Benefit Kos 6 Bulan (Free 50%)</option>' +
                '<option value="12">Benefit Kos 12 Bulan (Free 100%)</option>' +
              '</select>' +
            '</div>' +
            '<div class="field"><label>Pilih Benefit yang Ingin Digunakan</label>' +
              '<select id="rw-benefit" class="select">' +
                cfg.tier6.map(function (it) { return '<option value="' + GS.esc(it) + '">' + GS.esc(it) + '</option>'; }).join('') +
              '</select>' +
            '</div>' +
            '<div class="field"><label>Kode Voucher E-Sujiva</label>' +
              '<input id="rw-code" class="input" required placeholder="Contoh: ' + GS.esc(vCode) + '" style="text-transform:uppercase;font-family:monospace;font-weight:700">' +
            '</div>' +
            '<div id="rw-inline-msg" style="margin-bottom:12px;padding:10px 12px;border-radius:10px;font-size:12.5px;line-height:1.45;' +
              (elig6
                ? 'background:#ECFDF5;border:1px solid #10B981;color:#065F46'
                : 'background:#FEF2F2;border:1px solid #FCA5A5;color:#991B1B') + '">' +
              (elig6
                ? ('<strong>✓ Kode Voucher Aktif!</strong> Sisa tabungan masa huni Anda <strong>' + sisaTabungan + ' bulan</strong>. Silakan masukkan kode E-Sujiva Anda untuk klaim.')
                : ('<strong>Kode Voucher Belum Aktif.</strong> Tabungan masa huni Anda saat ini <strong>' + sisaTabungan + ' bulan</strong>. Perlu selesai 6 bulan &amp; aktifkan perpanjangan masuk bulan ke-7 (kurang <strong>' + Math.max(1, req6 - sisaTabungan) + ' bulan</strong> lagi) agar voucher 50% aktif.')) +
            '</div>' +
            '<button type="submit" id="btn-rw-submit" class="btn btn-primary w-full">' + GS.icon('check', 15) + ' Aktifkan &amp; Klaim Benefit</button>' +
          '</form>' +
        '</div></div>' +
      '</div>' +

      '<div class="card mt-lg"><div class="card-body">' +
        '<h3 style="margin:0 0 12px;font-size:17px">Riwayat Klaim Sujiva Reward Saya</h3>' +
        (!myClaims.length
          ? '<p class="text-muted" style="margin:0">Belum ada riwayat klaim benefit.</p>'
          : '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Tier</th><th>Benefit Dipilih</th><th>Kode</th><th>Status</th></tr></thead><tbody>' +
              myClaims.map(function (c) {
                return '<tr><td>' + GS.fmtDate(c.tgl_klaim) + '</td><td><strong>' + GS.esc(c.tier) + ' Bulan</strong></td><td>' + GS.esc(c.benefit) + (c.catatan ? '<br><span class="text-muted" style="font-size:11.5px">' + GS.esc(c.catatan) + '</span>' : '') + '</td><td><code>' + GS.esc(c.kode_voucher) + '</code></td><td>' + GS.statusBadge(c.status === 'Sudah Diberikan' ? 'Lunas' : (c.status === 'Ditolak' ? 'Dibatalkan' : 'Menunggu')) + ' <span style="font-size:12px">' + GS.esc(c.status) + '</span></td></tr>';
              }).join('') +
            '</tbody></table></div>') +
      '</div></div>';

    renderResidentShell_('reward', body);

    const tierEl = document.getElementById('rw-tier');
    const benEl = document.getElementById('rw-benefit');
    const msgEl = document.getElementById('rw-inline-msg');
    function updateInlineStatus_() {
      if (!tierEl || !msgEl) return;
      const t = Number(tierEl.value) === 12 ? 12 : 6;
      const req = t === 12 ? req12 : req6;
      const ok = sisaTabungan >= req;
      if (ok) {
        msgEl.style.background = '#ECFDF5';
        msgEl.style.borderColor = '#10B981';
        msgEl.style.color = '#065F46';
        msgEl.innerHTML = '<strong>✓ Kode Voucher Aktif untuk Benefit ' + t + ' Bulan!</strong> Tabungan masa huni Anda <strong>' + sisaTabungan + ' bulan</strong> (memenuhi syarat minimal ' + req + ' bln).';
      } else {
        msgEl.style.background = '#FEF2F2';
        msgEl.style.borderColor = '#FCA5A5';
        msgEl.style.color = '#991B1B';
        msgEl.innerHTML = '<strong>Kode Voucher Belum Aktif untuk Benefit ' + t + ' Bulan.</strong> Tabungan masa huni Anda saat ini <strong>' + sisaTabungan + ' bulan</strong>' + (usedMonths > 0 ? (' (terpotong ' + usedMonths + ' bln klaim sebelumnya)') : '') + '. Kurang <strong>' + (req - sisaTabungan) + ' bulan</strong> lagi agar voucher aktif.';
      }
    }
    if (tierEl && benEl) {
      tierEl.onchange = function () {
        const list = Number(tierEl.value) === 12 ? cfg.tier12 : cfg.tier6;
        benEl.innerHTML = list.map(function (it) { return '<option value="' + GS.esc(it) + '">' + GS.esc(it) + '</option>'; }).join('');
        updateInlineStatus_();
      };
    }

    const form = document.getElementById('form-claim-reward');
    if (form) {
      form.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById('btn-rw-submit');
        btn.disabled = true; btn.textContent = 'Memeriksa Kode...';
        const res = await GS.api('claimSujivaReward', {
          tier: Number(document.getElementById('rw-tier').value),
          benefit: document.getElementById('rw-benefit').value,
          kode_voucher: document.getElementById('rw-code').value.trim().toUpperCase()
        });
        btn.disabled = false; btn.innerHTML = GS.icon('check', 15) + ' Aktifkan &amp; Klaim Benefit';
        if (res && res.success) {
          GS.toast(res.message || 'Benefit berhasil diklaim!', 'success');
          await GS.refreshResident(true);
          renderResReward_(getRes_());
        } else {
          const errTxt = (res && res.message) || 'Kode voucher belum aktif atau tidak valid.';
          if (msgEl) {
            msgEl.style.background = '#FEF2F2';
            msgEl.style.borderColor = '#EF4444';
            msgEl.style.color = '#991B1B';
            msgEl.innerHTML = '<strong>⚠️ ' + GS.esc(errTxt) + '</strong>';
          } else {
            GS.toast(errTxt, 'error');
          }
        }
      };
    }
  }
})(window.GS);
