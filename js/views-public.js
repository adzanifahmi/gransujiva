/**
 * ============================================================================
 * GRAND SUJIVA — HALAMAN PUBLIK, KATALOG 42 KAMAR, BOOKING VOUCHER & AUTH
 * (js/views-public.js) — Zero-Delay Client-Side Filtering (<1ms)
 * ============================================================================
 */
(function (GS) {
  'use strict';

  const pubState = {
    lantai: 'all',
    lantaiFisik: 'all',
    status: 'all',
    promoOnly: false,
    wideOnly: false,
    floorMapMode: false,
    search: '',
    activeTab: 'beranda',
    photoIdx: 0,
    galeriCat: 'all',
    appliedVoucher: null,
    selectedPaketId: ''
  };

  function getPub_() {
    return GS.state.publicData || { rooms: [], paket: [], vouchersTeaser: [], pengumuman: [], tempat: [], settings: {}, summary: { totalUnit: 42, kosong: 42 } };
  }

  function getDefaultPakets_() {
    return [
      { id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', durasi_bulan: 1, harga_asli: 1900000, harga_promo: 1700000, keterangan: 'Pembayaran fleksibel per bulan, sudah termasuk WiFi & kebersihan area umum.' },
      { id_paket: 'PKT-3B', nama_paket: 'Paket 3 Bulan', durasi_bulan: 3, harga_asli: 5700000, harga_promo: 4950000, keterangan: 'Hemat hingga Rp 750.000 untuk sewa langsung 3 bulan.' },
      { id_paket: 'PKT-6B', nama_paket: 'Paket 6 Bulan', durasi_bulan: 6, harga_asli: 11400000, harga_promo: 9600000, keterangan: 'Pilihan favorit mahasiswi per semester — hemat Rp 1.800.000.' },
      { id_paket: 'PKT-12B', nama_paket: 'Paket Tahunan', durasi_bulan: 12, harga_asli: 22800000, harga_promo: 18600000, keterangan: 'Harga paling eksklusif — bebas kenaikan tarif selama 1 tahun penuh.' }
    ];
  }

  function getActivePakets_(pub) {
    if (pub && Array.isArray(pub.paket) && pub.paket.length) return pub.paket;
    const admPk = (GS.state.adminData && Array.isArray(GS.state.adminData.packages))
      ? GS.state.adminData.packages.filter(function (p) { return p.is_aktif !== false && String(p.is_aktif).toLowerCase() !== 'false'; })
      : [];
    return admPk.length ? admPk : getDefaultPakets_();
  }

  function renderPublicHeader_(activeRoute) {
    const pub = getPub_();
    const s = pub.settings || {};
    const auth = GS.Store.getAuth();
    const portalHash = auth && auth.user ? (auth.user.role === 'Admin' ? '#/admin' : '#/penghuni') : '#/masuk';
    const portalLabel = auth && auth.user ? (auth.user.role === 'Admin' ? 'Dashboard Admin' : 'Portal Penghuni') : 'Masuk / Daftar';

    return '' +
      '<header class="pub-header">' +
        '<div class="container pub-header-inner">' +
          '<a href="#/" class="brand-lockup">' +
            '<img src="assets/logo.png" alt="Logo Grand Sujiva" class="brand-logo">' +
            '<div>' +
              '<div class="brand-name">' + GS.esc(s.NAMA_KOS || 'GRAND SUJIVA') + '</div>' +
              '<div class="brand-sub">' + GS.esc(s.TAGLINE || 'Kos Putri Eksklusif Malang') + '</div>' +
            '</div>' +
          '</a>' +
          '<nav class="pub-nav" aria-label="Navigasi Utama">' +
            '<a href="#/" class="' + (activeRoute === 'home' ? 'active' : '') + '">Beranda</a>' +
            '<a href="#/" onclick="GS.scrollToCatalog(event)">Katalog 42 Kamar</a>' +
            '<a href="#/" onclick="GS.scrollToSection(event,\'sec-paket\')">Paket &amp; Promo</a>' +
            '<a href="#/" onclick="GS.scrollToSection(event,\'sec-lokasi\')">Lokasi Sekitar</a>' +
            '<a href="#/survey" class="' + (activeRoute === 'survey' ? 'active' : '') + '">Tata Tertib &amp; Survey</a>' +
            '<a href="javascript:void(0)" onclick="GS.openGuideCenterModal()">Panduan</a>' +
          '</nav>' +
          '<div class="flex items-center gap-xs pub-header-actions">' +
            '<button type="button" class="btn btn-outline btn-icon" title="Segarkan Data" onclick="GS.refreshPublic(true)">' + GS.icon('refresh', 16) + '</button>' +
            '<a href="#/survey" class="btn btn-outline-primary btn-sm hide-xs">' + GS.icon('calendar', 14) + ' Survey</a>' +
            '<a href="' + portalHash + '" class="btn btn-gold btn-pill btn-sm">' + GS.icon('user', 14) + ' ' + GS.esc(portalLabel) + '</a>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function renderPublicFooter_() {
    const s = getPub_().settings || {};
    const waUrl = GS.waLink(s.WA_ADMIN, 'Halo Admin Grand Sujiva Malang, saya ingin menanyakan ketersediaan kamar.');
    return '' +
      '<section class="prefooter">' +
        '<div class="container">' +
          '<h2>Kenyamanan Eksklusif Anda Dimulai di Sini</h2>' +
          '<p style="color:rgba(248,245,238,0.88);max-width:560px;margin:0 auto 22px">Pilih kamar terbaik dari 42 unit full furnished di Jl. Indah Dieng D No. 6, Malang. Booking transparan dengan kunci kamar otomatis 24 jam.</p>' +
          '<div class="flex items-center flex-wrap gap-sm" style="justify-content:center">' +
            '<a href="#/masuk" class="btn btn-gold btn-lg btn-pill">Buat Akun &amp; Booking</a>' +
            '<a href="' + waUrl + '" target="_blank" rel="noopener" class="btn btn-glass btn-lg btn-pill">' + GS.icon('phone', 16) + ' Hubungi WA Admin</a>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<footer class="site-footer">' +
        '<div class="container">' +
          '<div class="footer-grid">' +
            '<div>' +
              '<div class="brand-lockup mb-sm">' +
                '<img src="assets/logo.png" alt="Logo Grand Sujiva" class="brand-logo">' +
                '<div><div class="brand-name" style="color:#C6A463">GRAND SUJIVA</div><div class="brand-sub" style="color:#A7B0B9">Kos Putri Eksklusif Malang</div></div>' +
              '</div>' +
              '<p style="font-size:13px;color:#A7B0B9;margin:10px 0 0">' + GS.esc(s.ALAMAT || 'Jl. Indah Dieng D No. 6, Malang, Jawa Timur') + '</p>' +
            '</div>' +
            '<div>' +
              '<div class="footer-h">Navigasi</div>' +
              '<ul class="footer-links">' +
                '<li><a href="#/">Katalog 42 Kamar</a></li>' +
                '<li><a href="#/survey">Jadwal Survey &amp; Tata Tertib</a></li>' +
                '<li><a href="javascript:void(0)" onclick="GS.openGuideCenterModal()">📖 Panduan &amp; Tutorial</a></li>' +
                '<li><a href="#/masuk">Masuk / Daftar Akun</a></li>' +
                '<li><a href="#/verifikasi">Verifikasi QR Kwitansi</a></li>' +
                (!GS.isStandaloneApp() ? '<li><a href="javascript:void(0)" onclick="GS.promptInstallApp()" style="color:#C6A463;font-weight:700">📲 Pasang Aplikasi di HP</a></li>' : '') +
              '</ul>' +
            '</div>' +
            '<div>' +
              '<div class="footer-h">Distribusi 42 Kamar</div>' +
              '<ul class="footer-links">' +
                (function () {
                  const pubRooms = (GS.state.publicData && GS.state.publicData.rooms) || [];
                  const groups = GS.activeRoomTypes(pubRooms);
                  if (!groups.length) {
                    return '<li>Tipe A: Kamar 101 – 108 (8 Unit)</li><li>Tipe B: Kamar 201 – 217 (17 Unit)</li><li>Tipe C: Kamar 301 – 317 (17 Unit)</li>';
                  }
                  return groups.map(function (g) {
                    return '<li>' + GS.esc(g.label) + ': Kamar ' + GS.esc(g.range.replace('–', ' – ')) + ' (' + g.count + ' Unit)</li>';
                  }).join('');
                })() +
              '</ul>' +
            '</div>' +
            '<div>' +
              '<div class="footer-h">Layanan Pengelola</div>' +
              '<ul class="footer-links">' +
                '<li>' + GS.esc(s.JAM_OPERASIONAL || 'Senin – Minggu, 08:00 – 20:00 WIB') + '</li>' +
                '<li><a href="' + waUrl + '" target="_blank" rel="noopener">WhatsApp: +' + GS.esc(s.WA_ADMIN || '6281234567890') + '</a></li>' +
                '<li><a href="' + GS.esc(s.MAPS_LINK_URL || '#') + '" target="_blank" rel="noopener">Petunjuk Arah Google Maps</a></li>' +
              '</ul>' +
            '</div>' +
          '</div>' +
          '<div class="footer-bottom">' +
            '<span>&copy; ' + new Date().getFullYear() + ' Grand Sujiva Malang. Seluruh hak cipta dilindungi.</span>' +
            '<span>Powered by GAS-PRO-API Turbo Architecture</span>' +
          '</div>' +
        '</div>' +
      '</footer>' +
      '<div class="mobile-bottom-bar">' +
        '<a href="#/survey" class="btn btn-outline-primary w-full">' + GS.icon('calendar', 15) + ' Jadwal Survey</a>' +
        '<a href="' + waUrl + '" target="_blank" rel="noopener" class="btn btn-primary w-full">' + GS.icon('phone', 15) + ' WA Admin</a>' +
      '</div>';
  }

  function filterRooms_(rooms) {
    const q = pubState.search.trim().toLowerCase();
    return (rooms || []).filter(function (r) {
      if (pubState.lantai !== 'all' && String(r.lantai) !== String(pubState.lantai)) return false;
      if (pubState.lantaiFisik !== 'all' && GS.lantaiDariKamar(r.no_kamar, r.lantai) !== String(pubState.lantaiFisik)) return false;
      if (pubState.status !== 'all' && r.status !== pubState.status) return false;
      if (pubState.promoOnly && !(r.is_promo_aktif && r.harga_promo > 0 && r.harga_promo < r.harga_asli)) return false;
      if (pubState.wideOnly && String(r.ukuran).indexOf('3,5') === -1 && String(r.ukuran).indexOf('3.5') === -1) return false;
      if (q) {
        const flNum = GS.lantaiDariKamar(r.no_kamar, r.lantai);
        const hay = (r.no_kamar + ' ' + r.ukuran + ' ' + r.fasilitas + ' lantai ' + flNum + ' ' + GS.tipeLantai(r.lantai)).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function renderCatalogCardsHtml_(rooms) {
    const filtered = filterRooms_(rooms);
    if (!filtered.length) {
      return '<div class="empty-state">' +
        '<div class="empty-icon">' + GS.icon('key', 24) + '</div>' +
        '<h3 style="margin:0 0 6px">Belum ada kamar yang sesuai filter</h3>' +
        '<p class="text-muted" style="margin:0 0 16px">Coba ubah pilihan lantai, status kamar, atau kata kunci pencarian.</p>' +
        '<button type="button" class="btn btn-outline-primary" onclick="GS.resetPubFilter()">Reset Semua Filter</button>' +
      '</div>';
    }

    if (pubState.floorMapMode) {
      return [1, 2, 3].map(function (lt) {
        const list = filtered.filter(function (r) { return Number(r.lantai) === lt; });
        if (!list.length) return '';
        const range = GS.roomRangeLabel(list, ' s/d ');
        return '<div class="floor-section">' +
          '<div class="flex items-center justify-between flex-wrap gap-sm">' +
            '<strong>' + GS.tipeLantai(lt) + ' <span class="text-muted">(Kamar ' + range + ')</span></strong>' +
            '<span class="badge badge-avail">' + list.filter(function (x) { return x.status === 'Kosong'; }).length + ' Kosong</span>' +
          '</div>' +
          '<div class="floor-grid">' +
            list.map(function (r) {
              const isOcc = r.status === 'Terisi';
              const tileSt = (isOcc && r.belum_mulai_huni) ? 'Dipesan' : r.status;
              const finalP = (r.is_promo_aktif && r.harga_promo > 0) ? r.harga_promo : r.harga_asli;
              return '<button type="button" class="room-tile st-' + GS.esc(tileSt) + '" onclick="location.hash=\'#/kamar/' + GS.esc(r.no_kamar) + '\'">' +
                (!isOcc && r.is_promo_aktif && r.harga_promo < r.harga_asli ? '<span class="room-tile-promo" title="Harga Promo"></span>' : '') +
                '<div class="room-tile-num">' + GS.esc(r.no_kamar) + '</div>' +
                '<div class="room-tile-st">' + GS.esc((isOcc && r.belum_mulai_huni) ? 'Dipesan' : r.status) + '</div>' +
                '<div class="room-tile-sub">' + (isOcc ? (r.belum_mulai_huni ? 'Akan Dihuni' : 'Sedang Dihuni') : GS.rp(finalP)) + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      }).join('');
    }

    return '<div class="room-grid">' + filtered.map(function (r) {
      const isOcc = r.status === 'Terisi';
      const hasPromo = !isOcc && r.is_promo_aktif && r.harga_promo > 0 && r.harga_promo < r.harga_asli;
      const finalPrice = hasPromo ? r.harga_promo : r.harga_asli;
      const discPct = hasPromo ? Math.round(((r.harga_asli - r.harga_promo) / r.harga_asli) * 100) : 0;
      const photoUrl = GS.roomPhoto(r, 0);
      const photoCnt = (r.fotos && r.fotos.length) ? r.fotos.length : 3;
      const canBook = r.status === 'Kosong';

      return '<article class="room-card">' +
        '<div class="room-thumb">' +
          '<img src="' + GS.esc(photoUrl) + '" alt="Kamar ' + GS.esc(r.no_kamar) + ' Grand Sujiva" loading="lazy">' +
          (hasPromo ? '<div class="room-badge-tl"><span class="badge badge-gold">PROMO -' + discPct + '%</span></div>' : '') +
          '<div class="room-badge-tr">' + GS.statusBadge(r.status) + '</div>' +
          '<div class="room-photo-cnt">' + GS.icon('camera', 12) + ' ' + photoCnt + ' Foto</div>' +
        '</div>' +
        '<div class="room-body">' +
          '<div class="room-title-row">' +
            '<h3 class="room-name">Kamar ' + GS.esc(r.no_kamar) + '</h3>' +
            '<div class="flex gap-xs">' +
              '<span class="badge badge-sand">Lantai ' + GS.esc(GS.lantaiDariKamar(r.no_kamar, r.lantai)) + ' • ' + GS.tipeLantai(r.lantai) + '</span>' +
              '<span class="badge ' + (String(r.ukuran).indexOf('3,5') > -1 ? 'badge-promo' : 'badge-sand') + '">' + GS.esc(r.ukuran) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="room-fas">' + GS.esc(GS.roomFacilitySummary(r.fasilitas)) + '</div>' +
          '<div class="room-price-row">' +
            (isOcc
              ? '<div class="text-muted" style="font-size:12.5px;font-weight:600">Unit Sedang Dihuni</div>'
              : '<div>' +
                  (hasPromo ? '<div class="price-orig tabular-nums">' + GS.rp(r.harga_asli) + '</div>' : '') +
                  '<div class="price-final tabular-nums">' + GS.rp(finalPrice) + '<span class="price-unit">/bln</span></div>' +
                '</div>') +
            '<div class="flex gap-xs">' +
              '<a href="#/kamar/' + GS.esc(r.no_kamar) + '" class="btn btn-outline btn-sm">Detail</a>' +
              (canBook
                ? '<a href="#/kamar/' + GS.esc(r.no_kamar) + '" class="btn btn-primary btn-sm">Booking</a>'
                : '<button type="button" class="btn btn-outline btn-sm" disabled>' + GS.esc(r.status) + '</button>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
  }

  // Update HANYA grid kamar saat filter berubah (0ms instan tanpa render ulang seluruh halaman!)
  GS.updatePublicCatalogOnly = function () {
    const pub = getPub_();
    const wrap = document.getElementById('pub-catalog-grid');
    if (wrap) wrap.innerHTML = renderCatalogCardsHtml_(pub.rooms);
    const cnt = document.getElementById('pub-filter-count');
    if (cnt) cnt.textContent = 'Menampilkan ' + filterRooms_(pub.rooms).length + ' dari ' + pub.rooms.length + ' unit kamar';
    document.querySelectorAll('.cat-pill[data-cat]').forEach(function (el) {
      const k = el.getAttribute('data-cat');
      const active =
        (k === 'lt1' && pubState.lantai === '1' && !pubState.floorMapMode) ||
        (k === 'lt2' && pubState.lantai === '2' && !pubState.floorMapMode) ||
        (k === 'lt3' && pubState.lantai === '3' && !pubState.floorMapMode) ||
        (k === 'promo' && pubState.promoOnly) ||
        (k === 'wide' && pubState.wideOnly) ||
        (k === 'map' && pubState.floorMapMode);
      el.classList.toggle('active', active);
    });
  };

  GS.applyPubCategory = function (cat) {
    pubState.promoOnly = false;
    pubState.wideOnly = false;
    pubState.floorMapMode = false;
    if (cat === 'lt1') pubState.lantai = pubState.lantai === '1' ? 'all' : '1';
    else if (cat === 'lt2') pubState.lantai = pubState.lantai === '2' ? 'all' : '2';
    else if (cat === 'lt3') pubState.lantai = pubState.lantai === '3' ? 'all' : '3';
    else if (cat === 'promo') { pubState.lantai = 'all'; pubState.promoOnly = true; }
    else if (cat === 'wide') { pubState.lantai = 'all'; pubState.wideOnly = true; }
    else if (cat === 'map') { pubState.lantai = 'all'; pubState.floorMapMode = true; }
    const selLt = document.getElementById('fs-lantai');
    if (selLt) selLt.value = pubState.lantai;
    GS.updatePublicCatalogOnly();
  };

  GS.applyPubFloor = function (fl) {
    pubState.lantaiFisik = (pubState.lantaiFisik === String(fl)) ? 'all' : String(fl);
    document.querySelectorAll('[data-pfloor]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-pfloor') === String(pubState.lantaiFisik));
    });
    GS.updatePublicCatalogOnly();
  };

  GS.resetPubFilter = function () {
    pubState.lantai = 'all'; pubState.lantaiFisik = 'all'; pubState.status = 'all'; pubState.promoOnly = false;
    document.querySelectorAll('[data-pfloor]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-pfloor') === 'all');
    });
    pubState.wideOnly = false; pubState.floorMapMode = false; pubState.search = '';
    ['fs-lantai', 'fs-status', 'fs-promo', 'fs-search'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.value = id === 'fs-search' ? '' : 'all';
    });
    GS.updatePublicCatalogOnly();
  };

  GS.scrollToCatalog = function (e) {
    if (e) e.preventDefault();
    if (location.hash !== '#/' && location.hash !== '') { location.hash = '#/'; setTimeout(function () { const el = document.getElementById('sec-katalog'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 80); return; }
    const el = document.getElementById('sec-katalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  GS.scrollToSection = function (e, id) {
    if (e) e.preventDefault();
    if (location.hash !== '#/' && location.hash !== '') { location.hash = '#/'; setTimeout(function () { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 80); return; }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  function renderPubGaleriHtml_(rawList) {
    const all = Array.isArray(rawList) ? rawList.filter(function (x) { return x && x.url; }) : [];
    if (!all.length) {
      return '<div class="card"><div class="card-body" style="text-align:center;padding:30px 18px">' +
        '<div style="color:var(--secondary);margin-bottom:8px">' + GS.icon('camera', 28) + '</div>' +
        '<div style="font-weight:700;color:var(--primary);margin-bottom:4px">Galeri Foto Grand Sujiva</div>' +
        '<p class="text-muted" style="margin:0;font-size:13px">Dokumentasi foto fasilitas bersama, suasana kamar &amp; lingkungan sedang disiapkan oleh pengelola.</p>' +
      '</div></div>';
    }
    const cats = [];
    all.forEach(function (g) {
      const c = String(g.kategori || 'Lainnya').trim();
      if (c && cats.indexOf(c) === -1) cats.push(c);
    });
    const activeCat = (pubState.galeriCat !== 'all' && cats.indexOf(pubState.galeriCat) === -1) ? 'all' : pubState.galeriCat;
    const shown = activeCat === 'all' ? all : all.filter(function (g) { return String(g.kategori || 'Lainnya').trim() === activeCat; });

    const tabsHtml = cats.length > 1
      ? '<div class="tabs" style="justify-content:center;margin-bottom:18px">' +
          '<button type="button" class="tab-btn ' + (activeCat === 'all' ? 'active' : '') + '" onclick="GS.setPubGaleriCat(\'all\')">Semua <span class="tab-count">' + all.length + '</span></button>' +
          cats.map(function (c) {
            const cnt = all.filter(function (g) { return String(g.kategori || 'Lainnya').trim() === c; }).length;
            return '<button type="button" class="tab-btn ' + (activeCat === c ? 'active' : '') + '" onclick="GS.setPubGaleriCat(\'' + GS.esc(c) + '\')">' + GS.esc(c) + ' <span class="tab-count">' + cnt + '</span></button>';
          }).join('') +
        '</div>'
      : '';

    return tabsHtml +
      '<div class="galeri-grid">' +
        shown.map(function (g, idx) {
          return '<button type="button" class="galeri-card" onclick="GS.openGaleriLightbox(' + idx + ')" aria-label="Lihat foto ' + GS.esc(g.judul || 'Galeri Sujiva') + '">' +
            '<img src="' + GS.esc(g.url) + '" alt="' + GS.esc(g.judul || 'Galeri Grand Sujiva') + '" loading="lazy">' +
            '<div class="galeri-overlay">' +
              (g.kategori ? '<div class="galeri-cat">' + GS.esc(g.kategori) + '</div>' : '') +
              (g.judul ? '<div class="galeri-cap">' + GS.esc(g.judul) + '</div>' : '') +
            '</div>' +
          '</button>';
        }).join('') +
      '</div>';
  }

  GS.setPubGaleriCat = function (cat) {
    pubState.galeriCat = cat || 'all';
    const wrap = document.getElementById('pub-galeri-wrap');
    if (wrap) wrap.innerHTML = renderPubGaleriHtml_((getPub_().settings || {}).GALERI_SUJIVA);
  };

  GS.openGaleriLightbox = function (startIdx) {
    const raw = (getPub_().settings || {}).GALERI_SUJIVA;
    const all = Array.isArray(raw) ? raw.filter(function (x) { return x && x.url; }) : [];
    const shown = pubState.galeriCat === 'all' ? all : all.filter(function (g) { return String(g.kategori || 'Lainnya').trim() === pubState.galeriCat; });
    if (!shown.length) return;
    let cur = Math.max(0, Math.min(Number(startIdx) || 0, shown.length - 1));

    function showAt_(idx) {
      cur = (idx + shown.length) % shown.length;
      const g = shown[cur];
      GS.openModal(
        (g.judul || 'Galeri Grand Sujiva') + ' (' + (cur + 1) + '/' + shown.length + ')',
        '<div style="text-align:center">' +
          '<img src="' + GS.esc(g.url) + '" alt="' + GS.esc(g.judul || 'Galeri Grand Sujiva') + '" style="max-width:100%;max-height:66vh;border-radius:12px;object-fit:contain;display:block;margin:0 auto">' +
          (g.kategori ? '<div style="margin-top:10px"><span class="badge badge-promo">' + GS.esc(g.kategori) + '</span></div>' : '') +
        '</div>',
        (shown.length > 1
          ? '<button type="button" class="btn btn-outline btn-sm" id="btn-gal-prev">← Sebelumnya</button>' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-gal-next">Berikutnya →</button>'
          : '') +
        '<button type="button" class="btn btn-primary btn-sm" onclick="GS.closeModal()">Tutup</button>',
        true
      );
      const bp = document.getElementById('btn-gal-prev');
      const bn = document.getElementById('btn-gal-next');
      if (bp) bp.onclick = function () { showAt_(cur - 1); };
      if (bn) bn.onclick = function () { showAt_(cur + 1); };
    }
    showAt_(cur);
  };

  // ==========================================================================
  // HALAMAN 1: LANDING PAGE LUXURY & KATALOG 42 KAMAR
  // ==========================================================================
  GS.renderPublicHome = function () {
    document.body.classList.add('has-mobile-bar');
    const pub = getPub_();
    const s = pub.settings || {};
    const cfg = window.GRAND_SUJIVA_CONFIG || {};
    const heroImg = s.HERO_IMAGE_URL || cfg.DEFAULT_HERO_IMG || '';
    const promoImg = s.PROMO_BANNER_IMAGE_URL || cfg.DEFAULT_PROMO_IMG || '';
    const kosongCnt = pub.rooms.filter(function (r) { return r.status === 'Kosong'; }).length;
    const totalCnt = pub.rooms.length || 42;
    const annList = Array.isArray(pub.pengumuman) ? pub.pengumuman : [];
    const latestAnn = annList[0];
    const revList = Array.isArray(pub.reviews) ? pub.reviews : [];
    const topVoucher = (pub.vouchersTeaser || [])[0];
    const auth = GS.Store.getAuth();
    const waUrl = GS.waLink(s.WA_ADMIN, 'Halo Admin Grand Sujiva Malang, saya tertarik dengan kamar yang tersedia.');

    const html = renderPublicHeader_('home') +
      '<main>' +
        // Full-Bleed Architectural Hero
        '<section class="hero-wrap">' +
          '<div class="hero-banner" style="background-image:url(\'' + GS.esc(heroImg) + '\')">' +
            '<div class="hero-overlay"></div>' +
            '<div class="container hero-content">' +
              '<div>' +
                '<div class="hero-kicker">' + GS.icon('shield', 14) + ' KOS PUTRI EKSKLUSIF MALANG</div>' +
                '<h1 class="hero-h1">' + GS.esc(s.HERO_HEADLINE || 'Hunian Putri Eksklusif di Jantung Kota Malang') + '</h1>' +
                '<div style="display:inline-flex;align-items:center;gap:7px;background:rgba(198,164,99,0.22);border:1px solid rgba(245,223,166,0.55);color:#F5DFA6;padding:6px 13px;border-radius:10px;font-size:13px;font-weight:700;margin-bottom:12px">' + GS.icon('check', 15) + ' Nikmati jaminan biaya flat tetap sampai check-out</div>' +
                '<p class="hero-sub">' + GS.esc(String(s.HERO_SUBTITLE || '42 Unit Full Furnished • Aman, Tenang & Strategis').replace(/^Jl\.[^•|]+?[•|]\s*/i, '')) + '</p>' +
                '<div class="hero-meta-row">' +
                  '<span class="hero-meta-item">' + GS.icon('home', 15) + ' Full Furnished (AC, Water Heater, Smart TV)</span>' +
                  '<span class="hero-meta-item">' + GS.icon('mapPin', 15) + ' Jl. Indah Dieng D No. 6, Malang</span>' +
                '</div>' +
                '<div class="flex flex-wrap gap-sm">' +
                  '<button type="button" class="btn btn-gold btn-lg btn-pill" onclick="GS.scrollToCatalog()">' + GS.esc(s.HERO_CTA_TEXT || 'Jelajahi 42 Kamar') + '</button>' +
                  '<a href="#/survey" class="btn btn-glass btn-lg btn-pill">' + GS.icon('calendar', 16) + ' Jadwalkan Survey</a>' +
                '</div>' +
              '</div>' +
              '<div class="hero-counter-card">' +
                '<div>' +
                  '<div class="hero-counter-label">KAMAR KOSONG</div>' +
                  '<div class="hero-counter-sub">Real-Time Update</div>' +
                '</div>' +
                '<div class="hero-counter-num tabular-nums">' + kosongCnt + '</div>' +
                '<div class="hero-counter-sub">dari ' + totalCnt + ' Unit</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          // Floating Glassmorphic Search & Filter Bar
          '<div class="container floating-search-wrap">' +
            '<div class="floating-search">' +
              '<div class="fs-col"><label for="fs-lantai">Pilih Tipe Kamar</label>' +
                '<select id="fs-lantai" class="select">' +
                  '<option value="all">Semua Tipe (' + totalCnt + ' Unit)</option>' +
                  GS.activeRoomTypes(pub.rooms).map(function (g) {
                    return '<option value="' + g.lt + '">' + GS.esc(g.label) + ' (' + GS.esc(g.range.replace('–', ' – ')) + ')</option>';
                  }).join('') +
                '</select>' +
              '</div>' +
              '<div class="fs-col"><label for="fs-status">Status Kamar</label>' +
                '<select id="fs-status" class="select">' +
                  '<option value="all">Semua Status</option>' +
                  '<option value="Kosong">Tersedia / Kosong</option>' +
                  '<option value="Dipesan">Dipesan (Hold 24 Jam)</option>' +
                  '<option value="Terisi">Terisi</option>' +
                '</select>' +
              '</div>' +
              '<div class="fs-col"><label for="fs-promo">Filter Promo</label>' +
                '<select id="fs-promo" class="select">' +
                  '<option value="all">Semua Tarif</option>' +
                  '<option value="promo">Sedang Promo</option>' +
                '</select>' +
              '</div>' +
              '<div class="fs-col"><label for="fs-search">Cari Kamar / Ukuran</label>' +
                '<input id="fs-search" class="input" type="search" placeholder="Contoh: 101, 204, 3,5 x 4..." value="' + GS.esc(pubState.search) + '">' +
              '</div>' +
              '<button type="button" class="btn btn-primary" onclick="GS.scrollToCatalog()">' + GS.icon('search', 16) + ' Cari Kamar</button>' +
            '</div>' +

            // Account Security & Announcement Strip
            '<div class="strip-stack">' +
              '<div class="notice-strip">' +
                '<div class="flex items-center gap-sm">' +
                  '<div style="color:var(--secondary-text)">' + GS.icon('shield', 22) + '</div>' +
                  '<div>' +
                    '<div class="notice-strip-title">Informasi Keamanan Booking &amp; Survey</div>' +
                    '<div class="notice-strip-sub">' + (auth ? ('Anda masuk sebagai <strong>' + GS.esc(auth.user.nama_lengkap) + '</strong>. Siap booking 24 jam atau survey!') : 'Buat akun terlebih dahulu untuk mengunci kamar (Auto-Lock 24 jam) atau menjadwalkan survey lokasi.') + '</div>' +
                  '</div>' +
                '</div>' +
                (auth
                  ? '<a href="' + (auth.user.role === 'Admin' ? '#/admin' : '#/penghuni') + '" class="btn btn-primary btn-sm">Buka Portal →</a>'
                  : '<a href="#/masuk" class="btn btn-gold btn-sm">Buat Akun →</a>') +
              '</div>' +
              '<div class="notice-strip" id="pub-ann-box" style="background:#fff;border-color:var(--outline)">' +
                '<div class="flex items-center gap-sm" style="min-width:0;flex:1">' +
                  '<div style="color:var(--primary);flex-shrink:0">' + GS.icon('megaphone', 20) + '</div>' +
                  '<div style="min-width:0">' +
                    '<div class="notice-strip-title" id="pub-ann-title">' + GS.esc(latestAnn ? latestAnn.judul : 'Pengumuman GRAND SUJIVA') + '</div>' +
                    '<div class="notice-strip-sub" id="pub-ann-sub">' + GS.esc(latestAnn ? latestAnn.isi : 'Selamat datang di portal resmi Grand Sujiva Malang.') + '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="flex items-center gap-xs" style="flex-shrink:0">' +
                  (annList.length > 1
                    ? '<div class="notice-dots" id="pub-ann-dots">' + annList.map(function (_, i) { return '<button type="button" class="notice-dot' + (i === 0 ? ' active' : '') + '" data-ann-idx="' + i + '" aria-label="Pengumuman ' + (i + 1) + '"></button>'; }).join('') + '</div>'
                    : '') +
                  (topVoucher ? '<span class="badge badge-promo" title="Klik kamar untuk memakai kode ini">' + GS.icon('tag', 12) + ' ' + GS.esc(topVoucher.kode_voucher) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // 5 Kotak Ulasan Warga Grand Sujiva (Auto-Looping jika > 5 ulasan)
        '<section id="sec-ulasan" class="section-tight" style="padding-bottom:8px">' +
          '<div class="container">' +
            '<div class="tabs mb-md" style="margin-top:-6px">' +
              '<button type="button" class="tab-btn ' + (pubState.lantaiFisik === 'all' ? 'active' : '') + '" data-pfloor="all" onclick="GS.applyPubFloor(\'all\')">Semua Lantai <span class="tab-count">' + totalCnt + '</span></button>' +
              Array.from(new Set((pub.rooms || []).map(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai); }))).sort().map(function (fl) {
                const flList = (pub.rooms || []).filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === fl; });
                const flKosong = flList.filter(function (r) { return r.status === 'Kosong'; }).length;
                return '<button type="button" class="tab-btn ' + (pubState.lantaiFisik === fl ? 'active' : '') + '" data-pfloor="' + fl + '" onclick="GS.applyPubFloor(\'' + fl + '\')">Lantai ' + GS.esc(fl) + ' <span class="tab-count">' + flKosong + ' Kosong</span></button>';
              }).join('') +
            '</div>' +

            '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
              '<div>' +
                '<div class="sec-kicker" style="text-align:left;margin-bottom:2px">PENGALAMAN WARGA SUJIVA</div>' +
                '<h2 class="font-display" style="margin:0;font-size:24px;color:var(--dark)">Ulasan Keluarga Grand Sujiva</h2>' +
              '</div>' +
              '<div class="flex items-center gap-xs flex-wrap">' +
                (revList.length > 5
                  ? '<button type="button" class="btn btn-outline btn-sm" id="btn-rev-prev" title="Ulasan sebelumnya">‹</button>' +
                    '<button type="button" class="btn btn-outline btn-sm" id="btn-rev-next" title="Ulasan berikutnya">›</button>'
                  : '') +
                '<button type="button" class="btn btn-gold btn-sm" onclick="GS.openWriteReviewModal()">★ Tulis Ulasan</button>' +
              '</div>' +
            '</div>' +
            '<div id="pub-reviews-wrap"></div>' +
          '</div>' +
        '</section>' +

        // Category Icon Pills + 42-Room Catalog
        '<section id="sec-katalog" class="section">' +
          '<div class="container">' +
            '<div class="sec-head">' +
              '<div class="sec-kicker">KATEGORI PILIHAN &amp; DENAH</div>' +
              '<h2 class="sec-title">Katalog 42 Kamar Grand Sujiva</h2>' +
              '<p class="sec-desc">Pilih lantai favorit Anda atau beralih ke mode Denah Visual untuk memantau seluruh 42 unit dalam sekali lihat.</p>' +
            '</div>' +

            '<div class="cat-grid mb-lg">' +
              GS.activeRoomTypes(pub.rooms).map(function (g) {
                return '<button type="button" class="cat-pill" data-cat="lt' + g.lt + '" onclick="GS.applyPubCategory(\'lt' + g.lt + '\')"><div class="cat-pill-icon">' + GS.icon('building', 18) + '</div><div class="cat-pill-title">' + GS.esc(g.label) + '</div><div class="cat-pill-sub">Kamar ' + GS.esc(g.range) + '</div></button>';
              }).join('') +
              '<button type="button" class="cat-pill" data-cat="promo" onclick="GS.applyPubCategory(\'promo\')"><div class="cat-pill-icon">' + GS.icon('tag', 18) + '</div><div class="cat-pill-title">Kamar Promo</div><div class="cat-pill-sub">Harga Spesial</div></button>' +
              '<button type="button" class="cat-pill" data-cat="galeri" onclick="GS.scrollToSection(event,\'sec-galeri\')"><div class="cat-pill-icon">' + GS.icon('camera', 18) + '</div><div class="cat-pill-title">Galeri Sujiva</div><div class="cat-pill-sub">Foto Hunian &amp; Area</div></button>' +
              '<button type="button" class="cat-pill" data-cat="map" onclick="GS.applyPubCategory(\'map\')"><div class="cat-pill-icon">' + GS.icon('grid', 18) + '</div><div class="cat-pill-title">Denah 42 Unit</div><div class="cat-pill-sub">Mode Peta Lantai</div></button>' +
            '</div>' +

            '<div class="tabs mb-md" style="margin-top:-6px">' +
              '<button type="button" class="tab-btn ' + (pubState.lantaiFisik === 'all' ? 'active' : '') + '" data-pfloor="all" onclick="GS.applyPubFloor(\'all\')">Semua Lantai <span class="tab-count">' + totalCnt + '</span></button>' +
              Array.from(new Set((pub.rooms || []).map(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai); }))).sort().map(function (fl) {
                const flList = (pub.rooms || []).filter(function (r) { return GS.lantaiDariKamar(r.no_kamar, r.lantai) === fl; });
                const flKosong = flList.filter(function (r) { return r.status === 'Kosong'; }).length;
                return '<button type="button" class="tab-btn ' + (pubState.lantaiFisik === fl ? 'active' : '') + '" data-pfloor="' + fl + '" onclick="GS.applyPubFloor(\'' + fl + '\')">Lantai ' + GS.esc(fl) + ' <span class="tab-count">' + flKosong + ' Kosong</span></button>';
              }).join('') +
            '</div>' +

            '<div class="flex items-center justify-between flex-wrap gap-sm mb-md">' +
              '<div id="pub-filter-count" class="text-muted" style="font-size:13px;font-weight:600">Menampilkan ' + filterRooms_(pub.rooms).length + ' dari ' + totalCnt + ' unit kamar</div>' +
              '<div class="flex gap-xs">' +
                '<button type="button" class="btn btn-outline btn-sm" onclick="GS.resetPubFilter()">Tampilkan Semua</button>' +
              '</div>' +
            '</div>' +

            '<div id="pub-catalog-grid">' + renderCatalogCardsHtml_(pub.rooms) + '</div>' +
          '</div>' +
        '</section>' +

        // Paket Sewa & Promo Voucher
        '<section id="sec-paket" class="section-tight">' +
          '<div class="container">' +
            '<div class="sec-head">' +
              '<div class="sec-kicker">PILIHAN DURASI &amp; HEMAT LEBIH BANYAK</div>' +
              '<h2 class="sec-title">Paket Sewa &amp; Voucher Eksklusif</h2>' +
              '<p class="sec-desc">Nikmati tarif promo paket jangka panjang dan tambahkan kode voucher saat pengajuan booking.</p>' +
            '</div>' +
            '<div class="why-grid mb-lg">' +
              getActivePakets_(pub).map(function (p) {
                const pk = GS.formatPaketAuto(p);
                return '<div class="card card-hover" style="cursor:pointer;display:flex;flex-direction:column" onclick="GS.openChooseRoomForPaket(\'' + GS.esc(p.id_paket) + '\')"><div class="card-body" style="display:flex;flex-direction:column;flex:1">' +
                  '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
                    '<span class="badge badge-sand">' + pk.dur + ' Bulan</span>' +
                    (pk.hasPromo ? '<span class="badge badge-promo">' + GS.esc(pk.badgeText) + '</span>' : '') +
                  '</div>' +
                  '<h3 style="margin:0 0 6px;font-size:18px">' + GS.esc(p.nama_paket) + '</h3>' +
                  (pk.hasPromo ? '<div class="price-orig tabular-nums">' + GS.rp(pk.asli) + '</div>' : '') +
                  '<div class="price-final tabular-nums" style="font-size:22px;margin-bottom:8px">' + GS.rp(pk.finalPrice) + '</div>' +
                  '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px;line-height:1.5;flex:1">' + GS.esc(pk.desc) + '</p>' +
                  '<button type="button" class="btn btn-outline-primary btn-sm w-full" style="margin-top:auto">Pilih Paket &amp; Kamar →</button>' +
                '</div></div>';
              }).join('') +
            '</div>' +

            // Mid-Page Luxury Promo Banner
            '<div class="promo-banner" style="background-image:url(\'' + GS.esc(promoImg) + '\')">' +
              '<div class="promo-banner-inner">' +
                '<div class="hero-kicker" style="margin-bottom:10px">' + GS.icon('tag', 14) + ' PENAWARAN SPESIAL GRAND SUJIVA</div>' +
                '<h2 class="font-display" style="font-size:32px;margin:0 0 10px">' + GS.esc(s.PROMO_BANNER_TITLE || 'Nikmati Harga Promo & Kode Voucher Spesial') + '</h2>' +
                '<p style="color:rgba(248,245,238,0.88);margin:0 0 20px">' + GS.esc(s.PROMO_BANNER_SUBTITLE || '') + '</p>' +
                (pub.vouchersTeaser && pub.vouchersTeaser.length
                  ? '<div class="flex flex-wrap gap-sm mb-md" style="justify-content:center">' +
                      pub.vouchersTeaser.map(function (v) {
                        return '<span class="banner-chip">Kode: <strong>' + GS.esc(v.kode_voucher) + '</strong> (' + (v.tipe_diskon === 'Persen' ? (v.nilai_diskon + '%') : GS.rp(v.nilai_diskon)) + ')</span>';
                      }).join('') +
                    '</div>' : '') +
                '<button type="button" class="btn btn-gold btn-lg btn-pill" onclick="GS.scrollToCatalog()">Pilih Kamar &amp; Pakai Voucher</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // Why Choose Grand Sujiva
        '<section class="section">' +
          '<div class="container">' +
            '<div class="sec-head">' +
              '<div class="sec-kicker">STANDAR HUNIAN BOUTIQUE</div>' +
              '<h2 class="sec-title">Mengapa Memilih Grand Sujiva?</h2>' +
              '<p class="sec-desc">Fasilitas kamar premium dipadukan dengan fasilitas bersama yang lengkap, aman, dan nyaman untuk keseharian Anda.</p>' +
            '</div>' +
            '<div class="why-grid">' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('home', 24) + '</div><h3 class="why-title">Full Furnished Premium</h3><p class="why-desc">AC, kamar mandi dalam, water heater, Smart TV, spring bed, lemari pakaian &amp; meja belajar siap huni.</p></div>' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('building', 24) + '</div><h3 class="why-title">Pantry &amp; Kulkas Tiap Lantai</h3><p class="why-desc">Tersedia area pantry bersama beserta lemari es di setiap lantai (Lt. 1, 2 &amp; 3) untuk kenyamanan penghuni.</p></div>' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('refresh', 24) + '</div><h3 class="why-title">Laundry Room &amp; Mesin Cuci</h3><p class="why-desc">Dilengkapi ruang laundry khusus dan mesin cuci bersama yang bersih serta praktis digunakan kapan saja.</p></div>' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('zap', 24) + '</div><h3 class="why-title">Free Air &amp; WiFi Kencang</h3><p class="why-desc">Sudah termasuk gratis air bersih dan WiFi berkecepatan tinggi. Listrik menggunakan sistem token mandiri (non listrik).</p></div>' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('shield', 24) + '</div><h3 class="why-title">Parkir Luas, Akses Mobil &amp; CCTV</h3><p class="why-desc">Parkiran aman dan luas dengan akses masuk mobil yang mudah, pantauan CCTV 24 jam, serta khusus hunian putri.</p></div>' +
              '<div class="why-card"><div class="why-icon">' + GS.icon('qr', 24) + '</div><h3 class="why-title">Booking Aman &amp; E-Kontrak QR</h3><p class="why-desc">Sistem Auto-Lock 24 jam anti pemesanan ganda, kontrak tanda tangan digital, serta kwitansi PDF resmi ber-QR.</p></div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        // Galeri Sujiva (Dokumentasi Foto Hunian & Fasilitas — dikelola langsung dari Dashboard Admin)
        '<section id="sec-galeri" class="section-tight">' +
          '<div class="container">' +
            '<div class="sec-head">' +
              '<div class="sec-kicker">DOKUMENTASI HUNIAN &amp; FASILITAS</div>' +
              '<h2 class="sec-title">Galeri Sujiva</h2>' +
              '<p class="sec-desc">Potret nyata suasana kamar, fasilitas bersama, area parkir, dan lingkungan tenang Grand Sujiva Malang.</p>' +
            '</div>' +
            '<div id="pub-galeri-wrap">' + renderPubGaleriHtml_(s.GALERI_SUJIVA) + '</div>' +
          '</div>' +
        '</section>' +

        // Prime Locations / Tempat Kebutuhan Bento Grid
        '<section id="sec-lokasi" class="section-tight">' +
          '<div class="container">' +
            '<div class="sec-head">' +
              '<div class="sec-kicker">PRIME LOCATIONS DIENG MALANG</div>' +
              '<h2 class="sec-title">Lokasi Strategis &amp; Tempat Kebutuhan</h2>' +
              '<p class="sec-desc">Dikelilingi kampus ternama, pusat belanja, kafe belajar, minimarket, dan layanan kesehatan.</p>' +
            '</div>' +
            '<div class="bento-grid">' +
              (pub.tempat || []).map(function (t, idx) {
                const span = idx < 2 ? 'bento-span-6' : 'bento-span-4';
                const img = t.url_foto || (cfg.DEFAULT_PLACE_IMGS || [])[idx % 3] || '';
                return '<a href="' + GS.esc(t.link_maps || '#') + '" target="_blank" rel="noopener" class="bento-card ' + span + '" style="background-image:url(\'' + GS.esc(img) + '\')">' +
                  '<div class="bento-cat">' + GS.esc(t.kategori) + ' • ' + GS.esc(t.jarak_waktu) + '</div>' +
                  '<div class="bento-title">' + GS.esc(t.nama_tempat) + '</div>' +
                  '<div class="bento-meta">' + GS.esc(t.deskripsi) + '</div>' +
                '</a>';
              }).join('') +
            '</div>' +

            // Support Cards
            '<div class="split-50-50 mt-lg">' +
              '<div class="card"><div class="card-body flex items-center justify-between flex-wrap gap-md">' +
                '<div><h3 style="margin:0 0 4px">Hubungi Pengelola Grand Sujiva</h3><p class="text-muted" style="margin:0;font-size:13px">Konsultasi cepat seputar tipe kamar, jadwal survey, atau promo aktif.</p></div>' +
                '<a href="' + waUrl + '" target="_blank" rel="noopener" class="btn btn-primary">' + GS.icon('phone', 16) + ' Chat WA Admin</a>' +
              '</div></div>' +
              '<div class="card"><div class="card-body flex items-center justify-between flex-wrap gap-md">' +
                '<div><h3 style="margin:0 0 4px">Tata Tertib &amp; Peta Lokasi</h3><p class="text-muted" style="margin:0;font-size:13px">' + GS.esc(s.ALAMAT || 'Jl. Indah Dieng D No. 6, Malang') + '</p></div>' +
                '<a href="#/survey" class="btn btn-outline-gold">' + GS.icon('mapPin', 16) + ' Lihat Tata Tertib &amp; Maps</a>' +
              '</div></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</main>' +
      renderPublicFooter_();

    document.getElementById('app-shell').innerHTML = html;

    // Bind filter listeners (0ms lokal dengan debounce 120ms untuk search)
    const elLt = document.getElementById('fs-lantai');
    const elSt = document.getElementById('fs-status');
    const elPr = document.getElementById('fs-promo');
    const elSr = document.getElementById('fs-search');
    if (elLt) { elLt.value = pubState.lantai; elLt.onchange = function () { pubState.lantai = elLt.value; GS.updatePublicCatalogOnly(); }; }
    if (elSt) { elSt.value = pubState.status; elSt.onchange = function () { pubState.status = elSt.value; GS.updatePublicCatalogOnly(); }; }
    if (elPr) { elPr.value = pubState.promoOnly ? 'promo' : 'all'; elPr.onchange = function () { pubState.promoOnly = elPr.value === 'promo'; GS.updatePublicCatalogOnly(); }; }
    if (elSr) {
      let t = null;
      elSr.oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () { pubState.search = elSr.value; GS.updatePublicCatalogOnly(); }, 120);
      };
    }

    // 1) Auto-Rotate Pengumuman bila > 1 pengumuman aktif (Fade 5.5 detik)
    if (GS._pubAnnTimer) { clearInterval(GS._pubAnnTimer); GS._pubAnnTimer = null; }
    if (annList.length > 1) {
      let annIdx = 0;
      const showAnn_ = function (idx) {
        annIdx = ((idx % annList.length) + annList.length) % annList.length;
        const item = annList[annIdx];
        const boxEl = document.getElementById('pub-ann-box');
        const tEl = document.getElementById('pub-ann-title');
        const sEl = document.getElementById('pub-ann-sub');
        if (!tEl || !sEl) { clearInterval(GS._pubAnnTimer); GS._pubAnnTimer = null; return; }
        if (boxEl) boxEl.classList.add('notice-fade-out');
        setTimeout(function () {
          tEl.textContent = item.judul || 'Pengumuman GRAND SUJIVA';
          sEl.textContent = item.isi || '';
          document.querySelectorAll('#pub-ann-dots .notice-dot').forEach(function (d, i) {
            d.classList.toggle('active', i === annIdx);
          });
          if (boxEl) boxEl.classList.remove('notice-fade-out');
        }, 220);
      };
      document.querySelectorAll('#pub-ann-dots .notice-dot').forEach(function (d) {
        d.onclick = function () { showAnn_(Number(d.getAttribute('data-ann-idx')) || 0); };
      });
      GS._pubAnnTimer = setInterval(function () { showAnn_(annIdx + 1); }, 5500);
    }

    // 2) Render 5 Kotak Ulasan Warga Sujiva + Auto-Looping Slide-Left Merge (7.3 detik)
    if (GS._pubRevTimer) { clearInterval(GS._pubRevTimer); GS._pubRevTimer = null; }
    let revOffset = 0;
    const renderReviewsWindow_ = function (dir) {
      const wrap = document.getElementById('pub-reviews-wrap');
      if (!wrap) { if (GS._pubRevTimer) { clearInterval(GS._pubRevTimer); GS._pubRevTimer = null; } return; }
      if (!revList.length) {
        wrap.innerHTML =
          '<div class="card"><div class="card-body" style="padding:18px;text-align:center">' +
            '<p class="text-muted" style="margin:0 0 10px;font-size:13px">Belum ada ulasan warga. Penghuni Grand Sujiva dapat membagikan pengalaman tinggal di sini!</p>' +
            '<button type="button" class="btn btn-outline-primary btn-sm" onclick="GS.openWriteReviewModal()">★ Jadi yang Pertama Mengulas</button>' +
          '</div></div>';
        return;
      }
      const count = Math.min(5, revList.length);
      const shown = [];
      for (let i = 0; i < count; i++) {
        shown.push(revList[(revOffset + i) % revList.length]);
      }
      const animCls = dir === 'prev' ? ' is-sliding-prev' : (dir === 'next' ? ' is-sliding' : '');
      wrap.innerHTML = '<div class="review-grid-5' + animCls + '">' +
        shown.map(function (r, idx) {
          const st = Math.min(5, Math.max(1, Number(r.rating) || 5));
          const stars = '★'.repeat(st) + '☆'.repeat(5 - st);
          const isLong = String(r.kesan || '').length > 105;
          return '<div class="review-card" data-rev-idx="' + idx + '" style="cursor:pointer" title="Klik untuk membaca ulasan lengkap">' +
            '<div class="review-stars" title="' + st + ' dari 5 bintang">' + stars + '</div>' +
            '<div class="review-text">“' + GS.esc(r.kesan) + '”</div>' +
            (isLong ? '<div style="font-size:11px;font-weight:700;color:var(--primary);margin-top:4px">Baca selengkapnya →</div>' : '') +
            '<div class="review-author">' +
              '<div class="review-name">' + GS.esc(r.nama) + '</div>' +
              '<div class="review-origin">' + GS.esc(r.asal) + '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
      Array.prototype.forEach.call(wrap.querySelectorAll('.review-card[data-rev-idx]'), function (cardEl) {
        cardEl.onclick = function () {
          const r = shown[Number(cardEl.getAttribute('data-rev-idx'))];
          if (r && typeof GS.openReviewDetailModal === 'function') GS.openReviewDetailModal(r);
        };
      });
    };
    renderReviewsWindow_('');
    if (revList.length > 5) {
      const bPrev = document.getElementById('btn-rev-prev');
      const bNext = document.getElementById('btn-rev-next');
      if (bPrev) bPrev.onclick = function () { revOffset = (revOffset - 1 + revList.length) % revList.length; renderReviewsWindow_('prev'); };
      if (bNext) bNext.onclick = function () { revOffset = (revOffset + 1) % revList.length; renderReviewsWindow_('next'); };
      GS._pubRevTimer = setInterval(function () {
        revOffset = (revOffset + 1) % revList.length;
        renderReviewsWindow_('next');
      }, 7300);
    }
  };

  GS.openReviewDetailModal = function (r) {
    if (!r) return;
    const st = Math.min(5, Math.max(1, Number(r.rating) || 5));
    const stars = '★'.repeat(st) + '☆'.repeat(5 - st);
    GS.openModal(
      'Ulasan Warga Grand Sujiva',
      '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:14px;padding:16px 18px">' +
        '<div style="color:#D97706;font-size:18px;letter-spacing:2px;margin-bottom:10px">' + stars + '</div>' +
        '<p style="font-size:14.5px;line-height:1.65;color:var(--ink);margin:0 0 14px;white-space:pre-line">“' + GS.esc(r.kesan || '') + '”</p>' +
        '<div style="border-top:1px solid var(--outline);padding-top:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">' +
          '<div>' +
            '<div style="font-weight:700;font-size:14px;color:var(--primary)">' + GS.esc(r.nama || 'Warga Sujiva') + '</div>' +
            '<div class="text-muted" style="font-size:12.5px">' + GS.esc(r.asal || '') + '</div>' +
          '</div>' +
          (r.created_at ? '<span class="text-muted" style="font-size:12px">' + GS.fmtDate(r.created_at) + '</span>' : '') +
        '</div>' +
      '</div>',
      '<button type="button" class="btn btn-primary" onclick="GS.closeModal()">Tutup</button>'
    );
  };

  GS.openGuideCenterModal = function () {
    const guides = [
      {
        no: 1,
        title: 'Panduan Integrasi Akun Penghuni Lama',
        desc: 'Khusus penghuni yang sudah menempati kamar sebelum integrasi website (7 langkah sampai akun aktif & TTD E-Kontrak).',
        url: 'panduan-penghuni-lama.html',
        badge: 'Tersedia • PDF Siap Cetak'
      },
      {
        no: 2,
        title: 'Panduan Pasang Aplikasi di HP (Android & iOS)',
        desc: 'Langkah mudah memasang Grand Sujiva ke layar utama HP Android (Chrome) dan iPhone/iPad (Safari).',
        url: 'panduan-pasang-aplikasi.html',
        badge: 'Tersedia • PDF Siap Cetak'
      }
    ];
    GS.openModal(
      'Pusat Panduan & Tutorial Grand Sujiva',
      '<div style="display:flex;flex-direction:column;gap:10px">' +
        guides.map(function (g) {
          return '<a href="' + GS.esc(g.url) + '" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border:1.5px solid var(--outline);border-radius:12px;background:var(--surface);text-decoration:none;color:inherit">' +
            '<div>' +
              '<div style="font-weight:700;font-size:14.5px;color:var(--primary)">' + g.no + '. ' + GS.esc(g.title) + '</div>' +
              '<div class="text-muted" style="font-size:12.5px;margin-top:3px">' + GS.esc(g.desc) + '</div>' +
              '<span class="badge badge-avail" style="margin-top:6px">' + GS.esc(g.badge) + '</span>' +
            '</div>' +
            '<span class="btn btn-primary btn-sm" style="flex-shrink:0">Buka →</span>' +
          '</a>';
        }).join('') +
        '<div style="font-size:12px;color:var(--muted);padding:8px 12px;border-radius:10px;background:#fff;border:1px dashed var(--outline)">' +
          'Panduan lainnya (seperti Cara Perpanjang Sewa, Lupa Kata Sandi, dll.) akan ditambahkan di daftar ini secara bertahap.' +
        '</div>' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>'
    );
  };

  GS.getMyReviewCount = function (uid) {
    const rd = GS.state && GS.state.residentData;
    if (rd && typeof rd.my_review_count === 'number') return rd.my_review_count;
    const id = uid || (GS.Store.getAuth() && GS.Store.getAuth().user && GS.Store.getAuth().user.id_user) || '';
    if (!id) return 0;
    try { return Math.max(0, Number(localStorage.getItem('gs_my_rev_cnt_' + id) || 0) || 0); } catch (e) { return 0; }
  };

  function setMyReviewCount_(uid, cnt) {
    const val = Math.max(0, Number(cnt) || 0);
    if (GS.state && GS.state.residentData) GS.state.residentData.my_review_count = val;
    if (uid) {
      try { localStorage.setItem('gs_my_rev_cnt_' + uid, String(val)); } catch (e) {}
    }
  }

  GS.openWriteReviewModal = function (opts) {
    opts = opts || {};
    const mandatory = !!opts.mandatory;
    const auth = GS.Store.getAuth();
    if (!auth || !auth.user) {
      GS.toast('Silakan masuk terlebih dahulu untuk menulis ulasan.', 'warning');
      location.hash = '#/masuk';
      return;
    }
    const uid = auth.user.id_user || '';
    const usedCount = GS.getMyReviewCount(uid);
    if (usedCount >= 2) {
      GS.toast('Kuota ulasan Anda sudah habis (maksimal 2 kali per akun). Terima kasih!', 'info');
      return;
    }
    const remaining = Math.max(1, 2 - usedCount);
    let pickedRating = 5;
    const isCalonDef = auth.user.role === 'Calon' || !auth.user.no_kamar_aktif;
    GS.openModal(
      mandatory ? 'Wajib Isi Ulasan — Kamar Aktif!' : 'Tulis Ulasan Warga Grand Sujiva',
      '<form id="form-pub-review">' +
        (mandatory
          ? '<div style="background:linear-gradient(135deg,#ECFDF5,#FEF9E7);border:1.5px solid var(--primary);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;color:#0D3B2E">' +
              '<strong>🌟 Selamat! Kamar Anda Telah Aktif</strong><br>' +
              'Anda wajib mengisi ulasan pengalaman di Grand Sujiva terlebih dahulu. (Maksimal <strong>2x</strong> per akun • tersisa <strong>' + remaining + 'x</strong>)' +
            '</div>'
          : '<div style="font-size:12px;color:var(--muted);margin-bottom:10px">Kuota ulasan akun Anda: <strong>' + usedCount + '/2</strong> (tersisa <strong>' + remaining + 'x</strong> lagi).</div>') +
        '<div class="form-grid-2">' +
          '<div class="field"><label>Nama Anda</label><input id="rv-nama" class="input" required maxlength="80" value="' + GS.esc(auth.user.nama_lengkap || '') + '"></div>' +
          '<div class="field"><label>Asal / Kampus / Kota</label><input id="rv-asal" class="input" required maxlength="80" placeholder="Misal: Mahasiswi UB • Surabaya"></div>' +
        '</div>' +
        '<div class="field"><label>Status Pengalaman Anda</label>' +
          '<select id="rv-tahap" class="select">' +
            '<option value="proses"' + (isCalonDef ? ' selected' : '') + '>Sedang Proses Menjadi Warga Kos (Survey / Booking / E-Kontrak)</option>' +
            '<option value="huni"' + (!isCalonDef ? ' selected' : '') + '>Sedang / Pasca Menghuni di Grand Sujiva</option>' +
          '</select>' +
        '</div>' +
        '<div class="field"><label>Penilaian Pengalaman (Bintang)</label>' +
          '<div id="rv-stars-wrap" class="flex gap-xs items-center">' +
            [1, 2, 3, 4, 5].map(function (n) {
              return '<button type="button" data-rstar="' + n + '" style="font-size:26px;background:none;border:none;cursor:pointer;padding:2px 4px;color:#D97706">★</button>';
            }).join('') +
            '<span id="rv-star-lbl" class="text-muted" style="font-size:12.5px;margin-left:6px">5 / 5 — Sangat Memuaskan</span>' +
          '</div>' +
        '</div>' +
        '<div class="field"><label>Kesan Tinggal di Grand Sujiva</label>' +
          '<div style="position:relative">' +
            '<textarea id="rv-kesan" class="textarea" required minlength="8" maxlength="500" style="min-height:118px;padding-bottom:44px" placeholder="Ceritakan pengalaman Anda sebagai warga Grand Sujiva..."></textarea>' +
            '<button type="button" id="btn-rv-ai" class="btn btn-gold btn-sm" style="position:absolute;right:10px;bottom:10px;height:30px;padding:0 11px;font-size:11.5px;border-radius:999px;box-shadow:0 2px 8px rgba(13,59,46,0.14)" title="Buat draf ulasan otomatis dengan AI">✨ Generate AI</button>' +
          '</div>' +
        '</div>' +
      '</form>',
      (mandatory ? '' : '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>') +
      '<button type="button" class="btn btn-primary" id="btn-rv-send">' + (mandatory ? '★ Kirim Ulasan &amp; Lanjutkan' : '★ Kirim Ulasan') + '</button>'
    );

    if (mandatory) {
      const xBtn = document.getElementById('gs-modal-x');
      const bgEl = document.getElementById('gs-modal-bg');
      const warnMandatory_ = function () { GS.toast('Kamar Anda telah aktif — silakan isi & kirim ulasan terlebih dahulu.', 'warning'); };
      if (xBtn) xBtn.style.display = 'none';
      if (bgEl) bgEl.onclick = function (e) { if (e.target.id === 'gs-modal-bg') warnMandatory_(); };
    }

    const lblMap = { 1: '1 / 5 — Kurang', 2: '2 / 5 — Cukup', 3: '3 / 5 — Baik', 4: '4 / 5 — Memuaskan', 5: '5 / 5 — Sangat Memuaskan' };
    const paintStars_ = function () {
      document.querySelectorAll('[data-rstar]').forEach(function (b) {
        const n = Number(b.getAttribute('data-rstar'));
        b.textContent = n <= pickedRating ? '★' : '☆';
        b.style.color = n <= pickedRating ? '#D97706' : '#CBD5E1';
      });
      const lbl = document.getElementById('rv-star-lbl');
      if (lbl) lbl.textContent = lblMap[pickedRating] || '';
    };
    document.querySelectorAll('[data-rstar]').forEach(function (b) {
      b.onclick = function () { pickedRating = Number(b.getAttribute('data-rstar')) || 5; paintStars_(); };
    });

    const btnAi = document.getElementById('btn-rv-ai');
    if (btnAi) {
      btnAi.onclick = async function () {
        const asalVal = (document.getElementById('rv-asal') && document.getElementById('rv-asal').value.trim()) || '';
        const draftVal = (document.getElementById('rv-kesan') && document.getElementById('rv-kesan').value.trim()) || '';
        const tahapVal = (document.getElementById('rv-tahap') && document.getElementById('rv-tahap').value) || 'huni';
        btnAi.disabled = true;
        btnAi.textContent = '✨ Menyusun...';
        const res = await GS.api('generateReviewAi', { rating: pickedRating, asal: asalVal, draft: draftVal, tahap: tahapVal });
        btnAi.disabled = false;
        btnAi.textContent = '✨ Generate AI';
        let genText = (res && res.success && res.data && res.data.text) ? res.data.text : '';
        if (!genText) {
          const localPool = tahapVal === 'proses'
            ? [
                'Proses booking di Grand Sujiva super praktis dan transparan! Mulai dari jadwal survey, fitur Auto-Lock 24 jam, sampai verifikasi berkas & E-Kontraknya cepat banget. Pengelolanya juga ramah dan responsif.',
                'Kesan pertama saat proses daftar jadi warga Grand Sujiva benar-benar memuaskan. Info kamar real-time jelas, alur DP & pelunasan rapi, plus jaminan biaya flat sampai check-out bikin makin yakin!'
              ]
            : [
                'Selama dan pasca menghuni di Grand Sujiva, suasananya benar-benar nyaman dan tenang. Kamar full furnished (AC, water heater, Smart TV lengkap), WiFi kencang, dan lingkungannya aman khusus putri.',
                'Pengalaman ngekos paling berkesan selama di Malang! Lokasi strategis di kawasan Dieng, fasilitas pantry & laundry sangat membantu, plus sistem pembayaran dan E-Kontraknya rapi sekali.'
              ];
          genText = localPool[Math.floor(Math.random() * localPool.length)];
        }
        const ta = document.getElementById('rv-kesan');
        if (ta) { ta.value = genText; ta.focus(); }
        GS.toast('Draf ulasan berhasil dibuat! Anda bisa langsung kirim atau edit seperlunya.', 'success');
      };
    }

    document.getElementById('btn-rv-send').onclick = async function () {
      const nama = document.getElementById('rv-nama').value.trim();
      const asal = document.getElementById('rv-asal').value.trim();
      const kesan = document.getElementById('rv-kesan').value.trim();
      if (nama.length < 2) return GS.toast('Nama wajib diisi.', 'warning');
      if (asal.length < 2) return GS.toast('Asal / kampus / kota wajib diisi.', 'warning');
      if (kesan.length < 8) return GS.toast('Kesan minimal 8 karakter.', 'warning');
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(kesan); } catch (e) {}
      const pub = getPub_();
      const mapsUrl = (pub.settings && pub.settings.MAPS_LINK_URL) || 'https://maps.google.com/?q=Jl.+Indah+Dieng+D+No.+6,+Malang';
      const btn = this;
      btn.disabled = true; btn.textContent = 'Mengirim...';

      // Update tampilan beranda & tutup modal seketika, lalu buka Google Maps langsung (tanpa about:blank agar tombol Back tidak blank putih)
      const tempRev = { id_ulasan: 'ULS-' + Date.now(), nama: nama, asal: asal, rating: pickedRating, kesan: kesan, created_at: new Date().toISOString() };
      pub.reviews = [tempRev].concat(pub.reviews || []);
      GS.Store.set('public_boot', pub);
      setMyReviewCount_(uid, usedCount + 1);
      GS.closeModal();
      document.body.style.overflow = '';
      if (location.hash === '' || location.hash === '#/' || location.hash === '#') GS.renderPublicHome();
      else if (location.hash.indexOf('#/penghuni') === 0 && typeof GS.renderResidentPortal === 'function') {
        GS.renderResidentPortal(location.hash.split('/')[2] || 'beranda');
      }

      let opened = null;
      try { opened = window.open(mapsUrl, '_blank', 'noopener,noreferrer'); } catch (e) {}
      GS.toast('Ulasan tersimpan & teks disalin!' + (opened ? ' Silakan tempel di Google Maps.' : ''), 'success');

      GS.api('createReview', { nama: nama, asal: asal, rating: pickedRating, kesan: kesan }).then(function (res) {
        if (res && res.success && res.data) {
          const pNow = getPub_();
          pNow.reviews = (pNow.reviews || []).map(function (r) { return r.id_ulasan === tempRev.id_ulasan ? res.data : r; });
          GS.Store.set('public_boot', pNow);
          const srvCnt = res.data.my_review_count !== undefined ? res.data.my_review_count : res.my_review_count;
          if (srvCnt !== undefined) setMyReviewCount_(uid, srvCnt);
          if (location.hash.indexOf('#/penghuni') === 0 && typeof GS.renderResidentPortal === 'function') GS.renderResidentPortal(location.hash.split('/')[2] || 'beranda');
        } else if (res && !res.success) {
          const pNow = getPub_();
          pNow.reviews = (pNow.reviews || []).filter(function (r) { return r.id_ulasan !== tempRev.id_ulasan; });
          GS.Store.set('public_boot', pNow);
          if (String(res.message || '').indexOf('maksimal 2 kali') !== -1) setMyReviewCount_(uid, 2);
          else setMyReviewCount_(uid, usedCount);
          if (location.hash.indexOf('#/penghuni') === 0 && typeof GS.renderResidentPortal === 'function') GS.renderResidentPortal(location.hash.split('/')[2] || 'beranda');
          GS.toast(res.message || 'Gagal menyimpan ulasan ke server.', 'error');
        }
      });
    };
  };

  // ==========================================================================
  // HALAMAN 2: DETAIL KAMAR, BOOKING AUTO-LOCK 24 JAM & CHECKOUT VOUCHER
  // ==========================================================================
  GS.openChooseRoomForPaket = function (idPaket) {
    const pub = getPub_();
    const pakets = getActivePakets_(pub);
    const chosen = pakets.find(function (p) { return String(p.id_paket) === String(idPaket); }) || pakets[0];
    if (!chosen) return;
    pubState.selectedPaketId = chosen.id_paket;
    const pk = GS.formatPaketAuto(chosen);
    let availRooms = (pub.rooms || []).filter(function (r) { return r.status === 'Kosong'; });
    let curFloor = 'all';

    function renderModalList_() {
      const list = curFloor === 'all'
        ? availRooms
        : availRooms.filter(function (r) { return String(r.lantai) === String(curFloor); });
      const listEl = document.getElementById('pk-room-list');
      if (!listEl) return;
      if (!list.length) {
        listEl.innerHTML = '<div class="empty-state" style="padding:24px"><p class="text-muted" style="margin:0 0 10px">Belum ada kamar kosong pada lantai ini.</p></div>';
        return;
      }
      listEl.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:10px;max-height:50vh;overflow-y:auto;padding-right:2px">' +
        list.map(function (r) {
          return '<button type="button" class="card card-hover" style="text-align:left;padding:12px;cursor:pointer;border:1px solid var(--outline)" onclick="GS.pickRoomWithPaket(\'' + GS.esc(r.no_kamar) + '\',\'' + GS.esc(chosen.id_paket) + '\')">' +
            '<div class="flex items-center justify-between gap-xs">' +
              '<strong style="font-size:15px;color:var(--primary)">Kamar ' + GS.esc(r.no_kamar) + '</strong>' +
              '<span class="badge badge-avail" style="font-size:10px;padding:2px 6px">Kosong</span>' +
            '</div>' +
            '<div class="text-muted" style="font-size:11.5px;margin-top:4px">Lantai ' + GS.esc(GS.lantaiDariKamar(r.no_kamar, r.lantai)) + ' • ' + GS.tipeLantai(r.lantai) + ' • ' + GS.esc(r.ukuran || '3 × 4 m') + '</div>' +
            '<div style="font-size:12px;font-weight:700;color:var(--secondary-text);margin-top:8px">Booking →</div>' +
          '</button>';
        }).join('') +
      '</div>';
    }

    GS.openModal(
      'Pilih Kamar — ' + chosen.nama_paket,
      '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;margin-bottom:14px">' +
        '<div class="flex items-center justify-between flex-wrap gap-xs">' +
          '<strong style="color:var(--primary);font-size:15px">' + GS.esc(chosen.nama_paket) + ' — ' + GS.rp(pk.finalPrice) + '</strong>' +
          (pk.hasPromo ? '<span class="badge badge-promo">' + GS.esc(pk.badgeText) + '</span>' : '<span class="badge badge-sand">' + pk.dur + ' Bulan</span>') +
        '</div>' +
        '<div class="text-muted" style="font-size:12px;margin-top:4px">' + GS.esc(pk.desc) + '</div>' +
      '</div>' +
      (!availRooms.length
        ? '<div class="empty-state" style="padding:20px"><p class="text-muted">Saat ini seluruh 42 unit sedang terisi/dipesan. Silakan jadwalkan survey atau hubungi Admin untuk waiting list.</p><a href="#/survey" onclick="GS.closeModal()" class="btn btn-primary btn-sm">Jadwalkan Survey</a></div>'
        : '<div class="flex items-center justify-between flex-wrap gap-xs mb-sm">' +
            '<span style="font-size:12.5px;font-weight:700;color:var(--dark)">Pilih Kamar Tersedia (<span id="pk-avail-cnt">' + availRooms.length + '</span> Unit Kosong):</span>' +
            '<div class="flex gap-xs" id="pk-fl-tabs">' +
              ['all', '1', '2', '3'].map(function (fl) {
                return '<button type="button" class="btn btn-sm ' + (fl === 'all' ? 'btn-primary' : 'btn-outline') + '" data-pkfl="' + fl + '">' + (fl === 'all' ? 'Semua' : GS.tipeLantai(fl)) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div id="pk-room-list"></div>'),
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>',
      true
    );

    if (availRooms.length) {
      renderModalList_();
      Array.prototype.forEach.call(document.querySelectorAll('[data-pkfl]'), function (btn) {
        btn.onclick = function () {
          curFloor = btn.getAttribute('data-pkfl');
          Array.prototype.forEach.call(document.querySelectorAll('[data-pkfl]'), function (b2) {
            b2.classList.toggle('btn-primary', b2 === btn);
            b2.classList.toggle('btn-outline', b2 !== btn);
          });
          renderModalList_();
        };
      });
    }

    // Sinkronkan status kamar terbaru dari server agar tidak tabrakan dengan booking/penghuni lain
    if (!GS.isDemoMode()) {
      GS.api('publicBootstrap', { force: true, _silent: true }).then(function (r) {
        if (r && r.success && r.data && Array.isArray(r.data.rooms)) {
          GS.Store.set('public_boot', r.data);
          availRooms = r.data.rooms.filter(function (x) { return x.status === 'Kosong'; });
          const cntEl = document.getElementById('pk-avail-cnt');
          if (cntEl) cntEl.textContent = String(availRooms.length);
          renderModalList_();
        }
      });
    }
  };

  GS.pickRoomWithPaket = function (noKamar, idPaket) {
    pubState.selectedPaketId = idPaket || '';
    GS.closeModal();
    location.hash = '#/kamar/' + encodeURIComponent(noKamar);
  };

  GS.renderRoomDetail = function (noKamar) {
    document.body.classList.add('has-mobile-bar');
    const pub = getPub_();
    const room = (pub.rooms || []).find(function (r) { return String(r.no_kamar) === String(noKamar); });
    if (!room) {
      GS.toast('Kamar ' + noKamar + ' tidak ditemukan.', 'error');
      location.hash = '#/';
      return;
    }

    pubState.photoIdx = 0;
    pubState.appliedVoucher = null;
    const auth = GS.Store.getAuth();
    const docsOk = !!(auth && auth.user && (auth.user.role === 'Admin' || auth.user.has_complete_docs || auth.user.has_ktp));
    const s = pub.settings || {};
    const fotos = (room.fotos && room.fotos.length) ? room.fotos : (window.GRAND_SUJIVA_CONFIG.DEFAULT_ROOM_IMGS || []);
    const isOcc = room.status === 'Terisi';
    const hasPromo = !isOcc && room.is_promo_aktif && room.harga_promo > 0 && room.harga_promo < room.harga_asli;
    const dpMinPct = Math.max(50, Number(s.DP_MIN_PERSEN) || 50);
    const needPaketReload = !(pub.paket && pub.paket.length);
    function ensureMonthlyPaket_(arr) {
      const list = Array.isArray(arr) ? arr.slice() : [];
      if (!list.some(function (p) { return Number(p.durasi_bulan) === 1; })) {
        list.unshift({ id_paket: 'PKT-1B', nama_paket: 'Sewa Bulanan', durasi_bulan: 1, harga_asli: room.harga_asli, harga_promo: hasPromo ? room.harga_promo : room.harga_asli });
      }
      return list;
    }
    let paketList = ensureMonthlyPaket_(getActivePakets_(pub));
    const parsedFas = GS.parseRoomFacilities(room.fasilitas);
    const fasKamarList = parsedFas.kamar;
    const fasBersamaList = parsedFas.publik;
    const defaultStart = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

    const html = renderPublicHeader_('detail') +
      '<main class="section-tight"><div class="container">' +
        '<div class="mb-md"><a href="#/" class="text-muted" style="font-size:13px;font-weight:600">← Kembali ke Katalog 42 Kamar</a></div>' +
        '<div class="split-60-40">' +
          // Kiri: Galeri Foto & Spesifikasi
          '<div>' +
            '<div class="card" style="overflow:hidden">' +
              '<div style="position:relative;aspect-ratio:16/10;background:var(--surface-shimmer)">' +
                '<img id="rd-main-img" src="' + GS.esc(fotos[0] || '') + '" alt="Kamar ' + GS.esc(room.no_kamar) + '" style="width:100%;height:100%;object-fit:cover">' +
                '<div class="room-badge-tr">' + GS.statusBadge(room.status) + '</div>' +
                (hasPromo ? '<div class="room-badge-tl"><span class="badge badge-gold">HARGA PROMO AKTIF</span></div>' : '') +
              '</div>' +
              '<div class="flex gap-sm" style="padding:12px;overflow-x:auto">' +
                fotos.map(function (u, i) {
                  return '<img src="' + GS.esc(u) + '" onclick="document.getElementById(\'rd-main-img\').src=this.src" style="width:88px;height:60px;object-fit:cover;border-radius:8px;cursor:pointer;border:2px solid var(--outline);flex-shrink:0">';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="card mt-md"><div class="card-body">' +
              '<div class="flex items-center justify-between flex-wrap gap-sm mb-sm">' +
                '<h1 class="font-display" style="margin:0;font-size:30px">Kamar ' + GS.esc(room.no_kamar) + '</h1>' +
                  '<div class="flex gap-xs"><span class="badge badge-sand">Lantai ' + GS.esc(GS.lantaiDariKamar(room.no_kamar, room.lantai)) + ' • ' + GS.tipeLantai(room.lantai) + '</span><span class="badge badge-promo">' + GS.esc(room.ukuran) + '</span></div>' +
              '</div>' +
              '<p class="text-muted" style="margin:0 0 16px">' + GS.esc(room.deskripsi) + '</p>' +
              '<h3 style="margin:0 0 10px;font-size:15px">Fasilitas Lengkap Kamar</h3>' +
              '<div class="flex flex-wrap gap-xs mb-md">' +
                fasKamarList.map(function (f) {
                  return '<span class="badge badge-sand">' + GS.icon('check', 12) + ' ' + GS.esc(f) + '</span>';
                }).join('') +
              '</div>' +
              '<h3 style="margin:0 0 10px;font-size:15px">Fasilitas Bersama &amp; Keamanan</h3>' +
              '<div class="flex flex-wrap gap-xs mb-lg">' +
                fasBersamaList.map(function (f) {
                  return '<span class="badge badge-avail">' + GS.icon('shield', 12) + ' ' + GS.esc(f) + '</span>';
                }).join('') +
              '</div>' +
              (isOcc
                ? '<div style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:14px 16px;font-size:13px;color:var(--muted)">' +
                    '<strong style="color:var(--primary)">Unit Sedang Dihuni</strong><br>Display tarif disembunyikan selama kamar berstatus Terisi untuk penyesuaian harga terbaru saat unit tersedia kembali. Silakan pilih kamar kosong lainnya.' +
                  '</div>'
                : '<h3 style="margin:0 0 10px;font-size:15px">Perbandingan Harga Asli &amp; Promo Paket Sewa</h3>' +
                  '<div class="form-grid-2">' +
                    paketList.map(function (p) {
                      const orig = p.durasi_bulan === 1 ? room.harga_asli : p.harga_asli;
                      const net = p.durasi_bulan === 1 ? (hasPromo ? room.harga_promo : room.harga_asli) : (p.harga_promo || p.harga_asli);
                      return '<div style="border:1px solid var(--outline);border-radius:10px;padding:12px;background:var(--surface)">' +
                        '<div style="font-weight:700">' + GS.esc(p.nama_paket) + '</div>' +
                        (net < orig ? '<div class="price-orig">' + GS.rp(orig) + '</div>' : '') +
                        '<div class="price-final" style="font-size:16px">' + GS.rp(net) + '</div>' +
                      '</div>';
                    }).join('') +
                  '</div>') +
            '</div></div>' +
          '</div>' +

          // Kanan: Sticky Form Booking Auto-Lock 24 Jam + Voucher
          '<div class="sticky-panel">' +
            '<div class="card"><div class="card-body">' +
              '<h2 class="font-display" style="margin:0 0 6px;font-size:22px">Ajukan Booking Kamar ' + GS.esc(room.no_kamar) + '</h2>' +
              '<div class="badge badge-hold mb-md" style="display:flex;padding:8px 12px;border-radius:10px;white-space:normal">' +
                GS.icon('lock', 15) + '<span><strong>Auto-Lock ' + (s.HOLD_JAM || 24) + ' Jam:</strong> Kamar terkunci otomatis setelah booking dikirim agar tidak terjadi double-booking.</span>' +
              '</div>' +

              (room.status !== 'Kosong'
                ? '<div class="empty-state" style="padding:24px"><p style="margin:0 0 12px">Kamar ' + GS.esc(room.no_kamar) + ' saat ini berstatus <strong>' + GS.esc(room.status) + '</strong>.</p><a href="#/" class="btn btn-primary btn-sm">Pilih Kamar Kosong Lain</a></div>'
                : (!auth
                  ? '<div style="padding:18px;border-radius:12px;background:var(--secondary-tint);border:1px solid var(--secondary-border);text-align:center">' +
                      '<p style="margin:0 0 12px;font-size:13.5px"><strong>Masuk / Daftar Terlebih Dahulu</strong><br>Demi keamanan hunian putri, calon penghuni wajib memiliki akun dan memverifikasi e-KTP asli sebelum mengunci kamar.</p>' +
                      '<a href="#/masuk" class="btn btn-primary w-full">Masuk / Daftar Sekarang</a>' +
                    '</div>'
                  : (!docsOk
                    ? '<div style="padding:18px;border-radius:12px;background:var(--st-over-surf);border:1.5px solid var(--st-over-bdr);text-align:center">' +
                        '<div style="color:var(--error);margin-bottom:8px">' + GS.icon('lock', 26) + '</div>' +
                        '<strong style="color:#991B1B;font-size:14.5px">Booking Terkunci — Verifikasi e-KTP Wajib</strong>' +
                        '<p style="margin:6px 0 12px;font-size:13px;color:#7F1D1D">Ingin lihat lokasi dulu? Anda bisa langsung <a href="#/survey" style="text-decoration:underline;font-weight:700">Jadwalkan Survey tanpa KTP</a>. Untuk mengunci / Booking kamar, unggah <strong>Dokumen 1 (Foto e-KTP Asli)</strong> &amp; isi kontak darurat wali terlebih dahulu.</p>' +
                        '<div class="flex gap-xs mb-md" style="justify-content:center;flex-wrap:wrap">' +
                          '<span class="badge ' + (auth.user.has_ktp ? 'badge-avail' : 'badge-over') + '">Dok 1 (e-KTP): ' + (auth.user.has_ktp ? 'Lengkap' : 'Belum') + '</span>' +
                        '</div>' +
                        '<a href="#/penghuni/profil" class="btn btn-primary w-full">' + GS.icon('shield', 15) + ' Unggah e-KTP Sekarang →</a>' +
                      '</div>'
                    : '<form id="form-booking">' +
                      '<div class="field"><label for="bk-paket">Pilih Paket Sewa</label>' +
                        '<select id="bk-paket" class="select">' +
                          paketList.map(function (p) { return '<option value="' + GS.esc(p.id_paket) + '"' + (pubState.selectedPaketId === p.id_paket ? ' selected' : '') + '>' + GS.esc(p.nama_paket) + ' (' + p.durasi_bulan + ' bln)</option>'; }).join('') +
                        '</select>' +
                      '</div>' +
                      '<div class="field"><label for="bk-tgl">Tanggal Rencana Mulai Huni</label>' +
                        '<input id="bk-tgl" type="date" class="input" required value="' + defaultStart + '">' +
                      '</div>' +
                      '<div class="field"><label for="bk-voucher">Kode Voucher Promo (Opsional)</label>' +
                        '<div class="flex gap-xs">' +
                          '<input id="bk-voucher" type="text" class="input" placeholder="Contoh: SUJIVA200" style="text-transform:uppercase">' +
                          '<button type="button" class="btn btn-gold" id="btn-cek-voucher">Terapkan</button>' +
                        '</div>' +
                        '<div id="bk-voucher-msg" class="field-hint">Coba kode promo aktif di halaman beranda untuk potongan tambahan.</div>' +
                      '</div>' +

                      '<div style="border-top:1px solid var(--outline);padding-top:14px;margin-top:12px">' +
                        '<div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:10px;text-transform:uppercase">' + GS.icon('shield', 13) + ' Identitas &amp; Kontak Darurat (e-KTP Terverifikasi)</div>' +
                        '<div class="badge badge-avail mb-sm">' + GS.icon('check', 12) + ' Dokumen 1 (e-KTP) Tersimpan Aman</div>' +
                        '<div class="form-grid-2">' +
                          '<div class="field"><label for="bk-wali">Nama Orang Tua / Wali <span style="color:var(--error)">*Wajib</span></label><input id="bk-wali" class="input" required placeholder="Nama Ayah/Ibu" value="' + GS.esc(auth.user.nama_wali || '') + '"></div>' +
                          '<div class="field"><label for="bk-hub">Hubungan</label><select id="bk-hub" class="select"><option>Ayah</option><option>Ibu</option><option>Wali</option></select></div>' +
                        '</div>' +
                        '<div class="field"><label for="bk-wa-wali">No. WhatsApp Darurat Wali <span style="color:var(--error)">*Wajib Lengkap</span></label><input id="bk-wa-wali" type="tel" inputmode="numeric" class="input" required minlength="10" maxlength="16" placeholder="08xxxxxxxxxx (10–14 digit aktif)" value="' + GS.esc(auth.user.no_wa_wali || '') + '"></div>' +
                      '</div>' +

                      '<div id="bk-summary" style="background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:14px;margin:14px 0;font-size:13px"></div>' +

                      '<div style="background:var(--secondary-tint);border:1.5px solid var(--secondary-border);border-radius:12px;padding:14px;margin-bottom:14px">' +
                        '<div style="font-size:12px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:8px">' + GS.icon('receipt', 13) + ' Pembayaran DP Booking (Wajib untuk Kunci Kamar)</div>' +
                        '<div style="font-size:12.5px;margin-bottom:10px;line-height:1.55">' +
                          '<div>Rekening Resmi: <strong>' + GS.esc(s.REKENING_BANK || 'Hubungi Admin') + '</strong></div>' +
                          '<div>Nominal DP (' + dpMinPct + '%): <strong id="bk-dp-val" style="color:var(--primary);font-size:14px">-</strong></div>' +
                          '<div class="text-muted">Sisa Pelunasan (<span id="bk-sisa-val">-</span>) diunggah terpisah di menu <strong>Booking / Tagihan</strong>.</div>' +
                        '</div>' +
                        '<div class="field" style="margin-bottom:0">' +
                          '<label>Unggah Bukti Transfer DP (Wajib)</label>' +
                          GS.mediaInputHtml({ id: 'bk-dp-file', accept: 'image/*', hint: 'Unggah screenshot transfer atau foto struk DP langsung lewat kamera. DP otomatis tercatat masuk laporan.' }) +
                        '</div>' +
                      '</div>' +

                      '<button type="submit" id="btn-submit-bk" class="btn btn-primary btn-lg w-full">' + GS.icon('lock', 16) + ' Ajukan Booking &amp; Kirim Bukti DP</button>' +
                    '</form>')
                )
              ) +
            '</div></div>' +
          '</div>' +
        '</div>' +
      '</div></main>' +
      renderPublicFooter_();

    document.getElementById('app-shell').innerHTML = html;

    const form = document.getElementById('form-booking');
    if (!form) return;

    let ktpBase64 = '';
    const selPaket = document.getElementById('bk-paket');
    const dpPersen = dpMinPct;
    if (needPaketReload && selPaket) {
      GS.api('publicBootstrap', { force: true, _silent: true }).then(function (r) {
        if (r && r.success && r.data && Array.isArray(r.data.paket) && r.data.paket.length) {
          GS.state.publicData = r.data;
          GS.Store.set('public_boot', r.data);
          paketList = ensureMonthlyPaket_(r.data.paket);
          const elNow = document.getElementById('bk-paket');
          if (elNow) {
            elNow.innerHTML = paketList.map(function (p) { return '<option value="' + GS.esc(p.id_paket) + '"' + (pubState.selectedPaketId === p.id_paket ? ' selected' : '') + '>' + GS.esc(p.nama_paket) + ' (' + p.durasi_bulan + ' bln)</option>'; }).join('');
            calcSummary_();
          }
        }
      });
    }

    function calcSummary_() {
      const pk = paketList.find(function (p) { return p.id_paket === selPaket.value; }) || paketList[0];
      if (!pk) return { total: 0, dp: 0, hargaNet: 0 };
      const hargaAsli = pk.durasi_bulan === 1 ? room.harga_asli : pk.harga_asli;
      const hargaNet = pk.durasi_bulan === 1 ? (hasPromo ? room.harga_promo : room.harga_asli) : (pk.harga_promo || pk.harga_asli);
      const diskonPaket = Math.max(0, hargaAsli - hargaNet);
      const potVoucher = pubState.appliedVoucher ? pubState.appliedVoucher.potongan : 0;
      const total = Math.max(0, hargaNet - potVoucher);
      const dp = Math.round(total * dpPersen / 100);
      const sisa = Math.max(0, total - dp);
      const flatBln = pk.durasi_bulan === 1 ? hargaNet : Math.round(hargaNet / (Number(pk.durasi_bulan) || 1));
      document.getElementById('bk-summary').innerHTML =
        '<div class="flex justify-between mb-sm"><span class="text-muted">Harga Asli (' + GS.esc(pk.nama_paket) + ')</span><span class="tabular-nums">' + GS.rp(hargaAsli) + '</span></div>' +
        (diskonPaket > 0 ? '<div class="flex justify-between mb-sm"><span class="text-secondary">Diskon Harga Promo</span><span class="text-secondary tabular-nums">- ' + GS.rp(diskonPaket) + '</span></div>' : '') +
        (potVoucher > 0 ? '<div class="flex justify-between mb-sm"><span class="text-primary">Voucher (' + GS.esc(pubState.appliedVoucher.kode_voucher) + ')</span><span class="text-primary tabular-nums">- ' + GS.rp(potVoucher) + '</span></div>' : '') +
        '<div class="flex justify-between" style="border-top:1px solid var(--outline);padding-top:8px;font-weight:700;font-size:15px"><span>Total Sewa</span><span class="text-primary tabular-nums">' + GS.rp(total) + '</span></div>' +
        '<div class="flex justify-between mt-sm" style="font-size:12.5px"><span class="text-muted">DP Booking (' + dpPersen + '% — dibayar sekarang)</span><strong class="tabular-nums" style="color:var(--primary)">' + GS.rp(dp) + '</strong></div>' +
        '<div class="flex justify-between" style="font-size:12.5px"><span class="text-muted">Sisa Pelunasan (wajib maks. hari H huni)</span><strong class="tabular-nums">' + GS.rp(sisa) + '</strong></div>' +
        '<div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:var(--st-avail-bg);color:var(--st-avail-tx);font-size:11.5px;font-weight:600">✓ Jaminan Harga Flat: Tarif ' + GS.rp(flatBln) + '/bln terkunci tetap selama Anda menghuni hingga check-out.</div>';
      const elDpVal = document.getElementById('bk-dp-val');
      const elSisaVal = document.getElementById('bk-sisa-val');
      if (elDpVal) elDpVal.textContent = GS.rp(dp);
      if (elSisaVal) elSisaVal.textContent = GS.rp(sisa);
      return { total: total, dp: dp, sisa: sisa, hargaNet: hargaNet };
    }

    calcSummary_();
    selPaket.onchange = function () { pubState.appliedVoucher = null; document.getElementById('bk-voucher-msg').textContent = 'Paket berubah — klik Terapkan lagi jika memakai voucher.'; calcSummary_(); };

    const dpMedia = GS.bindMediaInput('bk-dp-file', null, { cameraTitle: 'Foto Bukti Transfer DP', facingMode: 'environment', maxW: 1000, quality: 0.78 });

    const elBkKtp = document.getElementById('bk-ktp');
    if (elBkKtp) {
      elBkKtp.onchange = async function (e) {
        const f = e.target.files[0];
        if (!f) return;
        document.getElementById('bk-ktp-info').textContent = 'Mengompresi gambar...';
        ktpBase64 = await GS.compressImage(f, 1000, 0.75);
        document.getElementById('bk-ktp-info').innerHTML = '<strong style="color:#166534">✓ Foto KTP/KTM siap diunggah dengan aman.</strong>';
      };
    }

    const elBkVoucher = document.getElementById('bk-voucher');
    if (elBkVoucher) {
      elBkVoucher.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.getElementById('btn-cek-voucher').click();
        }
      });
    }

    document.getElementById('btn-cek-voucher').onclick = async function () {
      const code = document.getElementById('bk-voucher').value.trim();
      const { hargaNet } = calcSummary_();
      const msgEl = document.getElementById('bk-voucher-msg');
      msgEl.textContent = 'Memvalidasi voucher...';
      const res = await GS.api('validateVoucher', { kode_voucher: code, subtotal: hargaNet });
      if (res.success) {
        pubState.appliedVoucher = res.data;
        msgEl.innerHTML = '<span style="color:#166534;font-weight:600">✓ ' + GS.esc(res.data.nama_promo) + ' aktif — Hemat ' + GS.rp(res.data.potongan) + '!</span>';
      } else {
        pubState.appliedVoucher = null;
        msgEl.innerHTML = '<span class="field-err">' + GS.esc(res.message) + '</span>';
      }
      calcSummary_();
    };

    form.onsubmit = async function (e) {
      e.preventDefault();
      const bkWaliWaEl = document.getElementById('bk-wa-wali');
      if (!GS.isValidWa(bkWaliWaEl.value)) {
        GS.toast('Nomor WA Darurat Orang Tua / Wali tidak valid! Wajib nomor HP/WA Indonesia lengkap (diawali 08 atau 628, 10–14 digit).', 'error');
        bkWaliWaEl.focus();
        return;
      }
      const btn = document.getElementById('btn-submit-bk');
      btn.disabled = true; btn.textContent = 'Memproses bukti DP...';
      await dpMedia.waitReady();
      const dpB64 = dpMedia.getValue();
      if (!dpB64) {
        btn.disabled = false; btn.innerHTML = GS.icon('lock', 16) + ' Ajukan Booking &amp; Kirim Bukti DP';
        return GS.toast('Wajib unggah bukti transfer DP terlebih dahulu untuk mengunci kamar!', 'error');
      }
      btn.textContent = 'Mengirim Booking & Mencatat DP...';
      const res = await GS.api('createBooking', {
        no_kamar: room.no_kamar,
        id_paket: selPaket.value,
        tgl_rencana_huni: document.getElementById('bk-tgl').value,
        kode_voucher: pubState.appliedVoucher ? pubState.appliedVoucher.kode_voucher : '',
        nama_wali: document.getElementById('bk-wali').value,
        hubungan_wali: document.getElementById('bk-hub').value,
        no_wa_wali: document.getElementById('bk-wa-wali').value,
        ktp_base64: ktpBase64,
        bukti_dp_base64: dpB64
      });
      if (res.success) {
        GS.toast(res.message || 'Booking & DP berhasil dikirim!', 'success');
        await Promise.all([GS.refreshPublic(false), GS.refreshResident(false)]);
        location.hash = '#/penghuni/booking';
      } else {
        GS.toast(res.message || 'Booking gagal.', 'error');
        btn.disabled = false; btn.innerHTML = GS.icon('lock', 16) + ' Ajukan Booking &amp; Kirim Bukti DP';
      }
    };
  };

  // ==========================================================================
  // HALAMAN 3: JADWAL SURVEY, TATA TERTIB & LOKASI
  // ==========================================================================
  GS.renderSurveyRules = function () {
    document.body.classList.add('has-mobile-bar');
    const pub = getPub_();
    const s = pub.settings || {};
    const auth = GS.Store.getAuth();
    const rules = Array.isArray(s.TATA_TERTIB) ? s.TATA_TERTIB : [];
    const emptyRooms = (pub.rooms || []).filter(function (r) { return r.status === 'Kosong'; });
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const html = renderPublicHeader_('survey') +
      '<main class="section-tight"><div class="container">' +
        '<div class="sec-head" style="text-align:left;margin:0 0 24px">' +
          '<div class="sec-kicker">KUNJUNGAN &amp; PERATURAN HUNIAN</div>' +
          '<h1 class="sec-title">Jadwal Survey, Tata Tertib &amp; Lokasi</h1>' +
          '<p class="sec-desc">' + GS.esc(s.ALAMAT || 'Jl. Indah Dieng D No. 6, Malang, Jawa Timur') + '</p>' +
        '</div>' +

        '<div class="split-50-50">' +
          '<div class="card"><div class="card-body">' +
            '<h2 class="font-display" style="margin:0 0 12px;font-size:22px">Jadwalkan Survey Lokasi</h2>' +
            (!auth
              ? '<div style="padding:18px;border-radius:12px;background:var(--secondary-tint);border:1px solid var(--secondary-border)">' +
                  '<p style="margin:0 0 12px">Silakan masuk atau daftar akun terlebih dahulu untuk mengatur jadwal kunjungan survey ke Grand Sujiva (<strong>tanpa perlu unggah KTP untuk survey</strong>).</p>' +
                  '<a href="#/masuk" class="btn btn-primary">Masuk / Daftar Akun</a>' +
                '</div>'
              : '<div style="background:var(--secondary-tint);border:1px solid var(--secondary-border);border-radius:10px;padding:10px 12px;font-size:12.5px;margin-bottom:14px;color:var(--primary)">' +
                  GS.icon('check', 13) + ' <strong>Bebas Survey Tanpa KTP:</strong> Cukup pilih jadwal kunjungan di bawah ini. Unggah 2 dokumen identitas hanya diwajibkan jika nanti Anda cocok dan ingin <strong>Booking Kamar</strong>.' +
                '</div>' +
                '<form id="form-survey">' +
                  '<div class="form-grid-2">' +
                    '<div class="field"><label>Nama Lengkap</label><input id="sv-nama" class="input" required value="' + GS.esc(auth.user.nama_lengkap) + '"></div>' +
                    '<div class="field"><label>No. WhatsApp Aktif <span style="color:var(--error)">*Wajib</span></label><input id="sv-wa" type="tel" inputmode="numeric" class="input" required minlength="9" placeholder="08xxxxxxxxxx" value="' + GS.esc(auth.user.no_wa || '') + '"><span class="field-hint">Wajib diisi agar Admin dapat langsung menghubungi Anda saat jadwal dikirim.</span></div>' +
                  '</div>' +
                  '<div class="field"><label>Kamar yang Diminati (Opsional)</label>' +
                    '<select id="sv-kamar" class="select"><option value="Rekomendasi Admin">Bebas / Rekomendasi Admin</option>' +
                      emptyRooms.map(function (r) { return '<option value="' + GS.esc(r.no_kamar) + '">Kamar ' + GS.esc(r.no_kamar) + ' (Lantai ' + GS.esc(GS.lantaiDariKamar(r.no_kamar, r.lantai)) + ' • ' + GS.tipeLantai(r.lantai) + ' • ' + GS.esc(r.ukuran) + ')</option>'; }).join('') +
                    '</select>' +
                  '</div>' +
                  '<div class="form-grid-2">' +
                    '<div class="field"><label>Tanggal Survey</label><input id="sv-tgl" type="date" class="input" required value="' + tomorrow + '"></div>' +
                    '<div class="field"><label>Jam Kunjungan</label><select id="sv-jam" class="select"><option>09:00 WIB</option><option>10:00 WIB</option><option>11:00 WIB</option><option>13:00 WIB</option><option>14:00 WIB</option><option>15:00 WIB</option><option>16:00 WIB</option></select></div>' +
                  '</div>' +
                  '<div class="field"><label>Catatan Tambahan</label><textarea id="sv-note" class="textarea" placeholder="Misal: datang bersama orang tua, ingin melihat kamar lantai 1..."></textarea></div>' +
                  '<button type="submit" id="btn-sv-submit" class="btn btn-primary w-full">' + GS.icon('calendar', 16) + ' Kirim Jadwal Survey</button>' +
                '</form>'
            ) +
          '</div></div>' +

          '<div>' +
            '<div class="card mb-md" style="overflow:hidden">' +
              '<iframe title="Peta Lokasi Grand Sujiva" src="' + GS.esc(GS.normalizeMapsEmbed(s.MAPS_EMBED_URL, s.ALAMAT)) + '" style="width:100%;height:260px;border:0;display:block" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>' +
              '<div class="card-body flex items-center justify-between flex-wrap gap-sm">' +
                '<div><strong>Grand Sujiva Malang</strong><div class="text-muted" style="font-size:12.5px">' + GS.esc(s.ALAMAT || 'Jl. Indah Dieng D No. 6, Malang') + '</div></div>' +
                '<a href="' + GS.esc(s.MAPS_LINK_URL || '#') + '" target="_blank" rel="noopener" class="btn btn-outline-gold btn-sm">' + GS.icon('mapPin', 14) + ' Buka Google Maps</a>' +
              '</div>' +
            '</div>' +

            '<div class="card"><div class="card-body">' +
              '<h2 class="font-display" style="margin:0 0 12px;font-size:22px">Tata Tertib Grand Sujiva</h2>' +
              '<ol style="padding-left:18px;margin:0;display:flex;flex-direction:column;gap:10px;font-size:13.5px">' +
                rules.map(function (r) { return '<li>' + GS.esc(r) + '</li>'; }).join('') +
              '</ol>' +
            '</div></div>' +
          '</div>' +
        '</div>' +
      '</div></main>' +
      renderPublicFooter_();

    document.getElementById('app-shell').innerHTML = html;

    const form = document.getElementById('form-survey');
    if (form) {
      const svWaEl = document.getElementById('sv-wa');
      if (svWaEl && !svWaEl.value.trim()) {
        svWaEl.style.borderColor = 'var(--secondary)';
        svWaEl.focus();
      }
      form.onsubmit = async function (e) {
        e.preventDefault();
        const waRaw = document.getElementById('sv-wa').value;
        const waVal = GS.normalizeWa(waRaw);
        if (!GS.isValidWa(waRaw)) {
          GS.toast('Nomor WhatsApp tidak valid! Wajib isi nomor HP/WA Indonesia lengkap (diawali 08 atau 628, 10–14 digit, misal 081234567890).', 'error');
          if (svWaEl) svWaEl.focus();
          return;
        }
        const btnSv = document.getElementById('btn-sv-submit');
        if (btnSv) { btnSv.disabled = true; btnSv.textContent = 'Mengirim Jadwal Survey...'; }
        const res = await GS.api('createSurvey', {
          nama: document.getElementById('sv-nama').value,
          no_wa: waVal,
          no_kamar_minat: document.getElementById('sv-kamar').value,
          tgl_survey: document.getElementById('sv-tgl').value,
          jam_survey: document.getElementById('sv-jam').value,
          catatan: document.getElementById('sv-note').value
        });
        if (res.success) {
          // Sinkronkan No. WA yang diisi ke sesi & profil lokal agar langsung tersimpan
          const curAuth = GS.Store.getAuth();
          if (curAuth && curAuth.user && !curAuth.user.no_wa) {
            curAuth.user.no_wa = waVal;
            GS.Store.setAuth(curAuth);
          }
          if (GS.state.residentData) {
            if (GS.state.residentData.profile && !GS.state.residentData.profile.no_wa) {
              GS.state.residentData.profile.no_wa = waVal;
            }
            if (res.data) {
              GS.state.residentData.surveys = [res.data].concat(GS.state.residentData.surveys || []);
            }
          }
          GS.toast(res.message, 'success');
          GS.refreshResident(false);
          location.hash = '#/penghuni/booking';
        } else {
          GS.toast(res.message || 'Gagal mengirim jadwal survey.', 'error');
          if (btnSv) { btnSv.disabled = false; btnSv.innerHTML = GS.icon('calendar', 16) + ' Kirim Jadwal Survey'; }
        }
      };
    }
  };

  // ==========================================================================
  // HALAMAN 4: AUTENTIKASI (MASUK / DAFTAR)
  // ==========================================================================
  GS.renderAuthPage = function () {
    document.body.classList.remove('has-mobile-bar');
    const isDemo = GS.isDemoMode();
    const bioSupported = !!(GS.Passkey && GS.Passkey.isSupported());
    const localPasskeys = GS.Passkey ? GS.Passkey.getLocalCreds() : [];
    const lastBioUser = localPasskeys.length && localPasskeys[0].username ? localPasskeys[0].username : '';
    const html =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--surface)">' +
        '<div style="width:100%;max-width:440px">' +
          '<div class="mb-md"><a href="#/" class="text-muted" style="font-size:13px;font-weight:600">← Kembali ke Beranda Grand Sujiva</a></div>' +
          '<div class="card"><div class="card-body" style="padding:28px">' +
            '<div style="text-align:center;margin-bottom:20px">' +
              '<img src="assets/logo.png" alt="Logo Grand Sujiva" style="width:56px;height:56px;border-radius:14px;border:1.5px solid var(--secondary);margin:0 auto 10px">' +
              '<h1 class="font-display" style="margin:0;font-size:26px;color:var(--primary)">GRAND SUJIVA</h1>' +
              '<p class="text-muted" style="margin:4px 0 0;font-size:13px">Portal Penghuni, Calon Customer &amp; Pengelola</p>' +
            '</div>' +

            '<div class="tabs" id="auth-tabs" style="justify-content:center;margin-bottom:18px">' +
              '<button type="button" class="tab-btn active" id="tab-login">Masuk</button>' +
              '<button type="button" class="tab-btn" id="tab-reg">Daftar Akun Baru</button>' +
            '</div>' +

            '<form id="form-login">' +
              '<div class="field"><label>Username / Email / No. WhatsApp</label><input id="lg-id" class="input" required placeholder="syifa101, nama@email.com, atau 08xxx"></div>' +
              '<div class="field" style="margin-bottom:8px"><label>Kata Sandi</label><input id="lg-pass" type="password" class="input" required placeholder="••••••••"></div>' +
              '<div style="text-align:right;margin-bottom:14px">' +
                '<button type="button" id="btn-forgot-open" style="background:none;border:none;padding:0;color:var(--primary);font-size:12.5px;font-weight:600;cursor:pointer;text-decoration:underline">Lupa Kata Sandi?</button>' +
              '</div>' +
              '<button type="submit" id="btn-lg" class="btn btn-primary btn-lg w-full">Masuk ke Akun</button>' +
              ((bioSupported || isDemo)
                ? '<div style="display:flex;align-items:center;gap:10px;margin:14px 0 12px">' +
                    '<div style="flex:1;height:1px;background:var(--outline)"></div>' +
                    '<span class="text-muted" style="font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.05em">atau</span>' +
                    '<div style="flex:1;height:1px;background:var(--outline)"></div>' +
                  '</div>' +
                  '<button type="button" id="btn-lg-bio" class="btn btn-outline-primary btn-lg w-full" style="border-color:var(--secondary);color:var(--primary);background:linear-gradient(135deg,#FBF8F1,#F4ECDA)">' +
                    GS.icon('fingerprint', 18) + ' <span>Masuk dengan Face ID / Sidik Jari</span>' +
                  '</button>' +
                  (lastBioUser
                    ? '<div class="text-muted" style="text-align:center;font-size:11.5px;margin-top:6px">Perangkat ini siap login 1-ketuk untuk <strong>@' + GS.esc(lastBioUser) + '</strong></div>'
                    : '<div class="text-muted" style="text-align:center;font-size:11.5px;margin-top:6px">Aktifkan terlebih dahulu lewat tombol <strong>Face ID</strong> setelah masuk</div>')
                : '') +
              (isDemo
                ? '<div style="margin-top:16px;padding:12px;border-radius:10px;background:var(--secondary-tint);border:1px solid var(--secondary-border);font-size:12px">' +
                    '<strong style="color:var(--secondary-text)">Mode Pratinjau Lokal — Masuk Instan 1-Klik:</strong>' +
                    '<div class="flex gap-xs mt-sm">' +
                      '<button type="button" class="btn btn-primary btn-sm w-full" id="btn-demo-admin">Masuk Admin (16 Menu)</button>' +
                      '<button type="button" class="btn btn-gold btn-sm w-full" id="btn-demo-res">Masuk Penghuni (Kmr 101)</button>' +
                    '</div>' +
                  '</div>' : '') +
            '</form>' +

            '<div id="box-reset" class="hidden">' +
              '<div class="flex items-center justify-between mb-sm">' +
                '<strong style="color:var(--primary);font-size:15px">Reset Kata Sandi (OTP Email)</strong>' +
                '<button type="button" id="btn-forgot-back" style="background:none;border:none;padding:0;color:var(--muted);font-size:12.5px;font-weight:600;cursor:pointer">← Kembali</button>' +
              '</div>' +
              '<form id="form-rst-req">' +
                '<p class="text-muted" style="font-size:12.5px;margin:0 0 12px">Masukkan Email, Username, atau No. WhatsApp yang terdaftar. Kami akan mengirimkan kode verifikasi 6 digit ke email akun Anda.</p>' +
                '<div class="field"><label>Username / Email / No. WhatsApp Terdaftar</label><input id="rst-id" class="input" required placeholder="syifa101, nama@email.com, atau 08xxx"></div>' +
                '<button type="submit" id="btn-rst-send" class="btn btn-primary btn-lg w-full">' + GS.icon('mail', 15) + ' Kirim Kode Verifikasi (OTP)</button>' +
              '</form>' +
              '<form id="form-rst-cfm" class="hidden">' +
                '<div id="rst-info" style="background:var(--st-avail-bg);color:var(--st-avail-tx);border-radius:10px;padding:10px 12px;font-size:12.5px;margin-bottom:14px"></div>' +
                '<div class="field"><label>Kode Verifikasi (6 Digit dari Email)</label>' +
                  '<input id="rst-otp" class="input" inputmode="numeric" maxlength="6" required placeholder="000000" autocomplete="one-time-code" style="text-align:center;font-size:22px;font-weight:800;letter-spacing:8px">' +
                '</div>' +
                '<div class="field"><label>Kata Sandi Baru (Min. 6 Karakter)</label><input id="rst-pass1" type="password" class="input" required minlength="6" placeholder="Minimal 6 karakter"></div>' +
                '<div class="field"><label>Konfirmasi Kata Sandi Baru</label><input id="rst-pass2" type="password" class="input" required minlength="6" placeholder="Ketik ulang sandi baru"></div>' +
                '<button type="submit" id="btn-rst-ok" class="btn btn-gold btn-lg w-full">' + GS.icon('check', 16) + ' Verifikasi &amp; Simpan Sandi Baru</button>' +
                '<div style="text-align:center;margin-top:12px">' +
                  '<button type="button" id="btn-rst-resend" class="btn btn-ghost btn-sm" style="font-size:12.5px">Kirim Ulang Kode OTP</button>' +
                '</div>' +
              '</form>' +
            '</div>' +

            '<form id="form-reg" class="hidden">' +
              '<div style="background:var(--secondary-tint);border:1px solid var(--secondary-border);border-radius:10px;padding:10px 12px;font-size:12px;color:var(--primary);margin-bottom:14px">' +
                '<strong>Daftar Cepat untuk Survey:</strong> Cukup isi <strong>Nama, Username &amp; Kata Sandi</strong>. Data Anda langsung masuk ke Admin &amp; akan dihubungi otomatis. Email, No. WA &amp; 2 Dokumen cukup dilengkapi nanti jika lanjut Booking kamar.' +
              '</div>' +
              '<div class="field"><label>Nama Lengkap (Sesuai e-KTP)</label><input id="rg-nama" class="input" required placeholder="Nama lengkap Anda"><span class="field-hint">Gunakan nama sesuai e-KTP agar lancar bila nanti lanjut Booking kamar.</span></div>' +
              '<div class="field"><label>Username (untuk Login)</label><input id="rg-username" class="input" required minlength="3" placeholder="contoh: syifa101" autocomplete="username"><span class="field-hint">Huruf kecil, angka, titik, atau garis bawah tanpa spasi (min. 3 karakter).</span></div>' +
              '<div class="field"><label>Buat Kata Sandi (Min. 6 Karakter)</label><input id="rg-pass" type="password" class="input" required minlength="6" placeholder="Minimal 6 karakter"></div>' +
              '<button type="submit" id="btn-rg" class="btn btn-gold btn-lg w-full">Daftar Akun Sekarang</button>' +
            '</form>' +
          '</div></div>' +
        '</div>' +
      '</div>';

    document.getElementById('app-shell').innerHTML = html;

    // Pre-fetch challenge WebAuthn diam-diam saat halaman Masuk terbuka agar tap Face ID jalan 0ms!
    if (bioSupported && localPasskeys.length && !isDemo) {
      GS.Passkey.prefetchLogin();
    }

    const authTabs = document.getElementById('auth-tabs');
    const tabL = document.getElementById('tab-login');
    const tabR = document.getElementById('tab-reg');
    const fL = document.getElementById('form-login');
    const fR = document.getElementById('form-reg');
    const boxReset = document.getElementById('box-reset');
    const fRstReq = document.getElementById('form-rst-req');
    const fRstCfm = document.getElementById('form-rst-cfm');
    let rstIdentifier = '';
    let rstTimer = null;

    function showLoginTab_() {
      if (rstTimer) { clearInterval(rstTimer); rstTimer = null; }
      authTabs.classList.remove('hidden');
      boxReset.classList.add('hidden');
      tabL.classList.add('active'); tabR.classList.remove('active');
      fL.classList.remove('hidden'); fR.classList.add('hidden');
    }

    tabL.onclick = showLoginTab_;
    tabR.onclick = function () {
      authTabs.classList.remove('hidden');
      boxReset.classList.add('hidden');
      tabR.classList.add('active'); tabL.classList.remove('active');
      fR.classList.remove('hidden'); fL.classList.add('hidden');
    };

    document.getElementById('btn-forgot-open').onclick = function () {
      authTabs.classList.add('hidden');
      fL.classList.add('hidden');
      fR.classList.add('hidden');
      boxReset.classList.remove('hidden');
      fRstReq.classList.remove('hidden');
      fRstCfm.classList.add('hidden');
      const curId = document.getElementById('lg-id').value.trim();
      if (curId) document.getElementById('rst-id').value = curId;
      document.getElementById('rst-id').focus();
    };
    document.getElementById('btn-forgot-back').onclick = showLoginTab_;

    function startResendCooldown_() {
      const btnRe = document.getElementById('btn-rst-resend');
      if (!btnRe) return;
      if (rstTimer) clearInterval(rstTimer);
      let sec = 60;
      btnRe.disabled = true;
      btnRe.textContent = 'Kirim ulang kode dalam ' + sec + ' detik';
      rstTimer = setInterval(function () {
        sec--;
        if (sec <= 0) {
          clearInterval(rstTimer); rstTimer = null;
          btnRe.disabled = false;
          btnRe.textContent = 'Kirim Ulang Kode OTP';
        } else {
          btnRe.textContent = 'Kirim ulang kode dalam ' + sec + ' detik';
        }
      }, 1000);
    }

    async function requestResetOtp_(idf) {
      const btnSend = document.getElementById('btn-rst-send');
      const btnRe = document.getElementById('btn-rst-resend');
      if (btnSend) { btnSend.disabled = true; btnSend.textContent = 'Mengirim OTP ke Email...'; }
      if (btnRe) { btnRe.disabled = true; btnRe.textContent = 'Mengirim ulang...'; }
      const res = await GS.api('authRequestReset', { identifier: idf });
      if (btnSend) { btnSend.disabled = false; btnSend.innerHTML = GS.icon('mail', 15) + ' Kirim Kode Verifikasi (OTP)'; }
      if (res.success && res.data) {
        rstIdentifier = idf;
        fRstReq.classList.add('hidden');
        fRstCfm.classList.remove('hidden');
        document.getElementById('rst-info').innerHTML =
          '<strong>✓ Kode OTP 6 digit terkirim ke ' + GS.esc(res.data.masked_email || 'email Anda') + '</strong>' +
          (res.data.via_wa ? ' &amp; WhatsApp terdaftar' : '') +
          '. Berlaku <strong>' + (res.data.expires_min || 10) + ' menit</strong> — cek Kotak Masuk atau folder Spam.';
        GS.toast(res.message || 'Kode OTP terkirim!', 'success');
        startResendCooldown_();
        document.getElementById('rst-otp').focus();
      } else {
        GS.toast((res && res.message) || 'Gagal mengirim kode OTP.', 'error');
        if (btnRe) { btnRe.disabled = false; btnRe.textContent = 'Kirim Ulang Kode OTP'; }
      }
    }

    fRstReq.onsubmit = function (e) {
      e.preventDefault();
      requestResetOtp_(document.getElementById('rst-id').value.trim());
    };
    document.getElementById('btn-rst-resend').onclick = function () {
      if (rstIdentifier) requestResetOtp_(rstIdentifier);
    };

    fRstCfm.onsubmit = async function (e) {
      e.preventDefault();
      const otp = document.getElementById('rst-otp').value.replace(/[^\d]/g, '').trim();
      const p1 = document.getElementById('rst-pass1').value;
      const p2 = document.getElementById('rst-pass2').value;
      if (otp.length !== 6) return GS.toast('Masukkan 6 digit angka kode OTP dari email.', 'warning');
      if (p1.length < 6) return GS.toast('Kata sandi baru minimal 6 karakter.', 'warning');
      if (p1 !== p2) return GS.toast('Konfirmasi kata sandi baru tidak cocok.', 'error');

      const btn = document.getElementById('btn-rst-ok');
      btn.disabled = true; btn.textContent = 'Memverifikasi OTP...';
      const res = await GS.api('authConfirmReset', { identifier: rstIdentifier, otp: otp, new_password: p1 });
      if (res.success) {
        GS.toast(res.message || 'Kata sandi berhasil direset! Silakan masuk.', 'success');
        document.getElementById('rst-otp').value = '';
        document.getElementById('rst-pass1').value = '';
        document.getElementById('rst-pass2').value = '';
        document.getElementById('lg-id').value = rstIdentifier;
        document.getElementById('lg-pass').value = '';
        showLoginTab_();
        document.getElementById('lg-pass').focus();
      } else {
        GS.toast((res && res.message) || 'Reset kata sandi gagal.', 'error');
      }
      btn.disabled = false; btn.innerHTML = GS.icon('check', 16) + ' Verifikasi &amp; Simpan Sandi Baru';
    };

    function completeLoginSession_(data) {
      GS.Store.setAuth({ token: data.token, user: data.user });
      // Bootstrap langsung dari respons login (Prinsip 3: 1 Round-Trip!)
      if (data.user.role === 'Admin') {
        GS.state.adminData = data.bootstrap;
        GS.Store.set('admin_boot', data.bootstrap);
        GS.toast('Selamat datang di Dashboard Pengelola Grand Sujiva!', 'success');
        location.hash = '#/admin';
      } else {
        GS.state.residentData = data.bootstrap;
        GS.Store.set('res_boot_' + data.user.id_user, data.bootstrap);
        GS.toast('Selamat datang, ' + data.user.nama_lengkap + '!', 'success');
        location.hash = '#/penghuni';
      }
    }

    async function doLogin_(identifier, password) {
      const btn = document.getElementById('btn-lg');
      btn.disabled = true; btn.textContent = 'Memverifikasi...';
      const res = await GS.api('authLogin', { identifier: identifier, password: password });
      if (res.success && res.data) {
        completeLoginSession_(res.data);
      } else {
        GS.toast(res.message || 'Gagal masuk.', 'error');
        btn.disabled = false; btn.textContent = 'Masuk ke Akun';
      }
    }

    fL.onsubmit = function (e) {
      e.preventDefault();
      doLogin_(document.getElementById('lg-id').value, document.getElementById('lg-pass').value);
    };

    const btnBio = document.getElementById('btn-lg-bio');
    if (btnBio) {
      btnBio.onclick = async function () {
        const origHtml = btnBio.innerHTML;
        btnBio.disabled = true;
        btnBio.innerHTML = GS.icon('fingerprint', 18) + ' <span>Memindai Face ID / Sidik Jari...</span>';
        try {
          if (isDemo && (!GS.Passkey || !GS.Passkey.isSupported())) {
            const dr = await GS.api('passkeyLoginVerify', { demo: true });
            if (dr && dr.success && dr.data) { completeLoginSession_(dr.data); return; }
          }
          const typedId = (document.getElementById('lg-id').value || '').trim();
          const res = await GS.Passkey.login(typedId);
          if (res && res.success && res.data) {
            completeLoginSession_(res.data);
          } else {
            GS.toast((res && res.message) || 'Login biometrik gagal.', 'error');
            btnBio.disabled = false;
            btnBio.innerHTML = origHtml;
          }
        } catch (err) {
          GS.toast('Login biometrik gagal: ' + (err && err.message ? err.message : String(err)), 'error');
          btnBio.disabled = false;
          btnBio.innerHTML = origHtml;
        }
      };
    }

    const btnDA = document.getElementById('btn-demo-admin');
    const btnDR = document.getElementById('btn-demo-res');
    if (btnDA) btnDA.onclick = function () { doLogin_('admin@grandsujiva.my.id', 'demo'); };
    if (btnDR) btnDR.onclick = function () { doLogin_('aulia@grandsujiva.my.id', 'demo'); };

    fR.onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('btn-rg');
      btn.disabled = true; btn.textContent = 'Mendaftarkan...';
      const res = await GS.api('authRegister', {
        nama_lengkap: document.getElementById('rg-nama').value,
        username: document.getElementById('rg-username').value.trim().toLowerCase(),
        password: document.getElementById('rg-pass').value
      });
      if (res.success && res.data) {
        GS.Store.setAuth({ token: res.data.token, user: res.data.user });
        GS.state.residentData = res.data.bootstrap;
        GS.toast(res.message || 'Akun berhasil dibuat! Silakan jadwalkan kunjungan survey Anda.', 'success');
        location.hash = '#/survey';
      } else {
        GS.toast(res.message || 'Pendaftaran gagal.', 'error');
        btn.disabled = false; btn.textContent = 'Daftar Akun Sekarang';
      }
    };
  };

  // ==========================================================================
  // HALAMAN 5: VERIFIKASI PUBLIK QR KWITANSI / E-KONTRAK (HMAC-SHA256)
  // ==========================================================================
  GS.renderQrVerify = async function (queryStr) {
    document.body.classList.remove('has-mobile-bar');
    const params = new URLSearchParams(queryStr || '');
    const type = params.get('type') || 'KWITANSI';
    const id = params.get('id') || '';
    const sig = params.get('sig') || '';

    document.getElementById('app-shell').innerHTML = renderPublicHeader_('verify') +
      '<main class="section"><div class="container" style="max-width:640px">' +
        '<div class="card"><div class="card-body" id="qr-verify-box" style="text-align:center;padding:28px 22px">' +
          '<h1 class="font-display" style="margin:0 0 8px">Verifikasi Dokumen Resmi</h1>' +
          '<p class="text-muted">Memeriksa tanda tangan digital HMAC-SHA256...</p>' +
        '</div></div>' +
      '</div></main>' + renderPublicFooter_();

    const box = document.getElementById('qr-verify-box');
    if (!id) {
      box.innerHTML =
        '<h1 class="font-display" style="margin:0 0 8px">Verifikasi Keaslian QR Grand Sujiva</h1>' +
        '<p class="text-muted mb-md">Masukkan nomor Kartu Identitas, Kwitansi, atau Kontrak beserta kode tanda tangan digital untuk verifikasi.</p>' +
        '<form id="form-vqr" style="text-align:left">' +
          '<div class="field"><label>Jenis Dokumen</label><select id="vq-t" class="select"><option value="IDENTITAS">Kartu Identitas Penghuni</option><option value="KWITANSI">Kwitansi Pembayaran</option><option value="KONTRAK">E-Kontrak Digital</option></select></div>' +
          '<div class="field"><label>Nomor Dokumen / ID Anggota</label><input id="vq-id" class="input" required placeholder="Contoh: USR-xxxx atau INV-261101"></div>' +
          '<div class="field"><label>Kode Signature HMAC</label><input id="vq-sig" class="input" required placeholder="Kode di bawah QR"></div>' +
          '<button type="submit" class="btn btn-primary w-full">Verifikasi Sekarang</button>' +
        '</form>';
      document.getElementById('form-vqr').onsubmit = function (e) {
        e.preventDefault();
        location.hash = '#/verifikasi?type=' + encodeURIComponent(document.getElementById('vq-t').value) +
          '&id=' + encodeURIComponent(document.getElementById('vq-id').value) +
          '&sig=' + encodeURIComponent(document.getElementById('vq-sig').value);
      };
      return;
    }

    const needPub = !(GS.state.publicData && GS.state.publicData.settings && GS.state.publicData.settings.WA_ADMIN);
    const [res, pubRes] = await Promise.all([
      GS.api('verifyQr', { type: type, id: id, sig: sig }),
      needPub ? GS.api('publicBootstrap', { force: false }) : Promise.resolve(null)
    ]);
    if (pubRes && pubRes.success && pubRes.data) {
      GS.state.publicData = pubRes.data;
      GS.Store.set('public_boot', pubRes.data);
    }
    const pubSet = (GS.state.publicData && GS.state.publicData.settings) || {};
    const alamatKos = pubSet.ALAMAT || 'Jl. Indah Dieng D No. 6, Sumberjo, Kalisongo, Kec. Dau, Kabupaten Malang, Jawa Timur 65151';
    const mapsLink = pubSet.MAPS_LINK_URL || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(alamatKos));
    const mapsEmbed = GS.normalizeMapsEmbed(pubSet.MAPS_EMBED_URL, pubSet.MAPS_LINK_URL, alamatKos);

    if (res.success && res.data && res.data.valid) {
      const d = res.data;
      if (d.isIdCard && d.card) {
        const c = d.card;
        const unitTxt = c.no_kamar
          ? ('KAMAR ' + c.no_kamar)
          : (c.role === 'Admin' ? 'PENGELOLA RESMI' : (c.verified_ai ? 'CALON TERVERIFIKASI' : 'AKUN TERDAFTAR'));
        const validTxt = !c.verified_ai
          ? '-'
          : (c.created_at ? ('Sejak ' + GS.fmtDate(c.created_at)) : 'Aktif');
        const cardHtml = GS.renderLuxuryIdCardHtml({
          qrSlotId: 'verify-id-qr-slot',
          allowEye: false,
          verified: !!c.verified_ai,
          unitTxt: unitTxt,
          idUser: c.id_user || d.docId,
          nama: c.nama || d.nama_penghuni,
          nikDisplay: c.nik_masked || 'TERVERIFIKASI',
          ttl: c.ttl || '-',
          validTxt: validTxt,
          domisili: c.domisili || 'Terdaftar di Grand Sujiva',
          plat: c.plat_nomor || 'Tidak ada'
        });
        const waFoundMsg = 'Halo Manajemen Grand Sujiva Malang, saya memindai kartu E-Sujiva atas nama ' +
          (c.nama || d.nama_penghuni || '-') + ' (ID: ' + (c.id_user || d.docId) +
          (c.no_kamar ? ', Kamar ' + c.no_kamar : '') + '). Saya menemukan kartu ini / ingin menghubungi manajemen terkait pemilik kartu.';
        const waMgmtUrl = GS.waLink(pubSet.WA_ADMIN || '6285139163105', waFoundMsg);

        box.innerHTML =
          '<div style="width:54px;height:54px;border-radius:50%;background:var(--st-avail-bg);color:var(--st-avail-tx);display:flex;align-items:center;justify-content:center;margin:0 auto 10px">' + GS.icon('check', 28) + '</div>' +
          '<span class="badge badge-avail mb-sm">KARTU IDENTITAS ASLI &amp; TERVERIFIKASI</span>' +
          '<h2 class="font-display" style="margin:6px 0 16px;font-size:22px">' + GS.esc(d.docType) + '</h2>' +
          '<div style="text-align:left;max-width:480px;margin:0 auto 14px">' + cardHtml + '</div>' +
          '<div style="text-align:left;max-width:480px;margin:0 auto 14px;background:var(--surface);border:1px solid var(--outline);border-radius:12px;padding:12px 14px;font-size:12.5px">' +
            '<div><strong>Status Terdaftar:</strong> ' + GS.esc(d.status) + '</div>' +
            '<div><strong>Keamanan:</strong> Tanda tangan kriptografi HMAC-SHA256 valid • NIK disamarkan demi privasi penghuni.</div>' +
          '</div>' +
          '<div style="text-align:left;max-width:480px;margin:0 auto 14px;background:var(--secondary-tint);border:1.5px solid var(--secondary-border);border-radius:14px;padding:14px 16px">' +
            '<div style="font-weight:700;color:var(--primary);font-size:13.5px;display:flex;align-items:center;gap:6px;margin-bottom:4px">' + GS.icon('shield', 15) + ' Menemukan Kartu Ini atau Butuh Bantuan?</div>' +
            '<p class="text-muted" style="font-size:12.5px;margin:0 0 12px;line-height:1.5">Jika Anda menemukan kartu <strong>E-Sujiva</strong> ini hilang/tertinggal atau perlu menghubungi pengelola terkait pemilik kartu, silakan klik tombol di bawah untuk langsung terhubung ke Manajemen Grand Sujiva:</p>' +
            '<div class="flex gap-xs flex-wrap">' +
              '<a href="' + waMgmtUrl + '" target="_blank" rel="noopener" class="btn btn-primary btn-sm" style="flex:1;min-width:190px">' + GS.icon('phone', 14) + ' Hubungi Manajemen (WA)</a>' +
              '<a href="' + GS.esc(mapsLink) + '" target="_blank" rel="noopener" class="btn btn-outline-gold btn-sm" style="flex:1;min-width:165px">' + GS.icon('mapPin', 14) + ' Buka Google Maps</a>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:left;max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid var(--outline);border-radius:14px;overflow:hidden">' +
            '<iframe title="Lokasi Grand Sujiva Malang" src="' + GS.esc(mapsEmbed) + '" style="width:100%;height:200px;border:0;display:block" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
            '<div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
              '<div style="min-width:0;flex:1">' +
                '<div style="font-weight:700;font-size:13px;color:var(--primary)">Grand Sujiva — Kos Putri Eksklusif Malang</div>' +
                '<div class="text-muted" style="font-size:12px;margin-top:2px">' + GS.esc(alamatKos) + '</div>' +
              '</div>' +
              '<a href="' + GS.esc(mapsLink) + '" target="_blank" rel="noopener" class="btn btn-outline btn-sm">' + GS.icon('mapPin', 13) + ' Petunjuk Arah</a>' +
            '</div>' +
          '</div>';
        const curUrl = window.location.origin + window.location.pathname + '#/verifikasi?type=IDENTITAS&id=' + encodeURIComponent(id) + '&sig=' + encodeURIComponent(sig);
        GS.renderQrInto(document.getElementById('verify-id-qr-slot'), curUrl, 76);
      } else {
        box.innerHTML =
          '<div style="width:60px;height:60px;border-radius:50%;background:var(--st-avail-bg);color:var(--st-avail-tx);display:flex;align-items:center;justify-content:center;margin:0 auto 14px">' + GS.icon('check', 30) + '</div>' +
          '<span class="badge badge-avail mb-sm">DOKUMEN ASLI &amp; TERVERIFIKASI</span>' +
          '<h2 class="font-display" style="margin:6px 0 16px">' + GS.esc(d.docType) + '</h2>' +
          '<div style="text-align:left;background:var(--surface);border-radius:12px;padding:16px;font-size:13.5px">' +
            '<div><strong>Nomor:</strong> ' + GS.esc(d.docId) + '</div>' +
            '<div><strong>Penghuni:</strong> ' + GS.esc(d.nama_penghuni) + (d.no_kamar ? ' (Kamar ' + GS.esc(d.no_kamar) + ')' : '') + '</div>' +
            (d.nominal_tagihan ? '<div><strong>Nominal Lunas:</strong> ' + GS.rp(d.nominal_tagihan) + '</div>' : '') +
            (d.tgl_lunas ? '<div><strong>Tanggal Lunas:</strong> ' + GS.fmtDateTime(d.tgl_lunas) + '</div>' : '') +
            '<div><strong>Status:</strong> ' + GS.esc(d.status) + '</div>' +
          '</div>';
      }
    } else {
      box.innerHTML =
        '<div style="width:60px;height:60px;border-radius:50%;background:var(--st-over-bg);color:var(--st-over-tx);display:flex;align-items:center;justify-content:center;margin:0 auto 14px">' + GS.icon('alert', 28) + '</div>' +
        '<h2 class="font-display" style="margin:6px 0">Dokumen Tidak Valid</h2>' +
        '<p class="text-muted">' + GS.esc((res && res.message) || 'Tanda tangan digital HMAC tidak cocok atau dokumen belum lunas.') + '</p>' +
        '<a href="#/verifikasi" class="btn btn-outline mt-md">Cek Dokumen Lain</a>';
    }
  };
})(window.GS);
