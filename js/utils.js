/**
 * ============================================================================
 * GRAND SUJIVA — UTILITAS RINGAN & INSTAN (js/utils.js)
 * Ikon SVG inline (tanpa beban CDN ikon), Formatter ID, Kompresor Foto Canvas,
 * Signature Pad (Mouse/Touch), QR Code Generator, Export Excel & Cetak PDF.
 * ============================================================================
 */
window.GS = window.GS || {};

(function (GS) {
  'use strict';

  const ICONS = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .7-.5l7-6a2 2 0 0 1 2.6 0l7 6a2 2 0 0 1 .7 1.5v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    grid: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    package: '<path d="M11 21.7a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7z"/><path d="M12 22V12M3.3 7 12 12l8.7-5"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    checkUser: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.7-3.7a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    tag: '<path d="M12 2H2v10l9.3 9.3a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4L12 2Z"/><path d="M7 7h.01"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.7 2.7L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.7-2.7L3 16M8 16H3v5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.1 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7 12.8 12.8 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5 12.8 12.8 0 0 0 2.8.7A2 2 0 0 1 22 16.9z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    checklist: '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    arrowUp: '<path d="m18 15-6-6-6 6"/>',
    fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>'
  };

  GS.icon = function (name, size) {
    const s = size || 16;
    const p = ICONS[name] || ICONS.home;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  };

  GS.esc = function (str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  GS.rp = function (num) {
    const n = Number(num) || 0;
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  };

  GS.fmtDate = function (val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val).slice(0, 10);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  GS.fmtPeriode = function (val) {
    if (!val) return '-';
    const s = String(val).trim();
    if (/^\d{4}-\d{2}$/.test(s)) {
      const p = s.split('-');
      const d = new Date(Number(p[0]), Number(p[1]) - 1, 1);
      return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
    }
    return s;
  };

  GS.fmtDateTime = function (val) {
    if (!val) return '-';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  GS.daysUntil = function (dateStr) {
    return GS.calendarDayDiff(dateStr);
  };

  GS.calendarDayDiff = function (dateStr) {
    if (!dateStr) return null;
    const raw = String(dateStr).trim();
    let ty, tm, td;
    if (raw.indexOf('T') !== -1) {
      const dObj = new Date(raw);
      if (isNaN(dObj.getTime())) return null;
      ty = dObj.getFullYear(); tm = dObj.getMonth(); td = dObj.getDate();
    } else {
      const m = raw.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      ty = Number(m[1]); tm = Number(m[2]) - 1; td = Number(m[3]);
    }
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(ty, tm, td);
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  };

  GS.fmtCountdown = function (iso) {
    if (!iso) return '-';
    const diff = new Date(iso).getTime() - Date.now();
    if (diff <= 0) return 'Kedaluwarsa';
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return hrs + ' jam ' + mins + ' menit';
  };

  GS.normalizeWa = function (wa) {
    let s = String(wa || '').replace(/[^\d]/g, '');
    if (!s) return '';
    if (s.startsWith('0')) s = '62' + s.slice(1);
    if (s.startsWith('8')) s = '62' + s;
    return s;
  };

  GS.isValidWa = function (raw) {
    const w = GS.normalizeWa(raw);
    if (!/^628\d{8,12}$/.test(w)) return false;
    if (/^628(\d)\1{7,}$/.test(w)) return false;
    return true;
  };

  GS.waLink = function (phone, message) {
    const num = GS.normalizeWa(phone || '6281234567890');
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(message || 'Halo Admin Grand Sujiva Malang, saya ingin bertanya.');
  };

  // Konversi otomatis segala bentuk link Google Maps / kode <iframe> menjadi URL embed yang valid
  GS.normalizeMapsEmbed = function (rawUrl, fallbackAddress) {
    let s = String(rawUrl || '').trim();
    // Jika admin menempel kode <iframe src="..."> penuh dari Google Maps, ambil nilai src-nya
    const srcMatch = s.match(/src=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) s = srcMatch[1].trim();

    if (/google\.[^/]+\/maps\/embed/i.test(s) || /[?&]output=embed\b/i.test(s)) {
      return s;
    }
    // Jika URL biasa mengandung koordinat @lat,lng -> konversi langsung ke embed koordinat akurat
    const coordMatch = s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch) {
      return 'https://maps.google.com/maps?q=' + coordMatch[1] + ',' + coordMatch[2] + '&z=16&output=embed';
    }
    // Fallback otomatis dari Alamat Lengkap properti (pasti tampil di iframe tanpa blokir X-Frame-Options!)
    const q = String(fallbackAddress || 'Jl. Indah Dieng D No. 6, Malang, Jawa Timur').trim();
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=16&output=embed';
  };

  GS.statusBadge = function (st) {
    const s = String(st || '');
    const map = {
      'Kosong': 'badge-avail', 'Lunas': 'badge-avail', 'Aktif': 'badge-avail', 'Disetujui': 'badge-avail', 'Selesai': 'badge-avail', 'Dikonfirmasi': 'badge-avail',
      'Dipesan': 'badge-hold', 'Baru': 'badge-hold', 'Dipertimbangkan': 'badge-hold', 'Dikerjakan': 'badge-occ', 'Dibaca': 'badge-draft', 'Menunggu': 'badge-hold', 'Menunggu Bayar': 'badge-hold', 'Menunggu Verifikasi': 'badge-hold', 'Pengajuan Perpanjang': 'badge-hold', 'Dilaporkan': 'badge-hold',
      'Terisi': 'badge-occ', 'Diproses': 'badge-occ',
      'Belum Lunas': 'badge-over', 'Ditolak': 'badge-over', 'Kedaluwarsa': 'badge-over', 'Pengajuan Pindah': 'badge-over', 'Batal': 'badge-over',
      'Perbaikan': 'badge-draft', 'Nonaktif': 'badge-draft', 'Dibatalkan': 'badge-draft'
    };
    return '<span class="badge ' + (map[s] || 'badge-draft') + '">' + GS.esc(s || '-') + '</span>';
  };

  GS.roomPhoto = function (room, idx) {
    const cfg = window.GRAND_SUJIVA_CONFIG || {};
    const list = (room && Array.isArray(room.fotos) && room.fotos.length) ? room.fotos : (cfg.DEFAULT_ROOM_IMGS || []);
    const n = Number(room && room.no_kamar) || 101;
    return list[(idx || 0) % list.length] || list[n % list.length] || '';
  };

  // Kompresi gambar di browser (HTML5 Canvas) -> jaga payload GAS < 350 KB
  GS.compressImage = function (file, maxW, quality) {
    maxW = maxW || 1100;
    quality = quality || 0.78;
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('File tidak dipilih'));
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('Gagal membaca berkas.')); };
      reader.onload = function (ev) {
        if (!file.type.startsWith('image/')) return resolve(ev.target.result);
        const img = new Image();
        img.onerror = function () { resolve(ev.target.result); };
        img.onload = function () {
          const scale = Math.min(1, maxW / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  GS.tipeLantai = function (lt) {
    const n = Number(lt);
    return n === 1 ? 'Tipe A' : (n === 2 ? 'Tipe B' : (n === 3 ? 'Tipe C' : ('Tipe ' + lt)));
  };

  // Lantai fisik selalu mengikuti angka awal nomor kamar (102 -> Lantai 1, 201 -> Lantai 2, 314 -> Lantai 3)
  GS.lantaiDariKamar = function (noKamar, fallback) {
    const s = String(noKamar || '').trim();
    const m = s.match(/^(\d)/);
    return m ? m[1] : String(fallback || '1');
  };

  // Hitung rentang nomor kamar aktual untuk sekelompok kamar (misal "101–108" atau "201–317")
  GS.roomRangeLabel = function (rooms, sep) {
    const list = (rooms || []).slice().sort(function (a, b) {
      return Number(a.no_kamar) - Number(b.no_kamar);
    });
    if (!list.length) return '0 Unit';
    if (list.length === 1) return String(list[0].no_kamar);
    return String(list[0].no_kamar) + (sep || '–') + String(list[list.length - 1].no_kamar);
  };

  // Kembalikan daftar tipe aktif (Tipe A/B/C) berdasarkan data kamar dari Admin (tipe kosong otomatis disembunyikan di umum)
  GS.activeRoomTypes = function (rooms) {
    return [1, 2, 3].map(function (lt) {
      const flRooms = (rooms || []).filter(function (r) { return Number(r.lantai) === lt; });
      return {
        lt: lt,
        label: GS.tipeLantai(lt),
        rooms: flRooms,
        count: flRooms.length,
        range: GS.roomRangeLabel(flRooms, '–')
      };
    }).filter(function (g) { return g.count > 0; });
  };

  GS.DEFAULT_FAS_KAMAR = ['AC', 'KM Dalam', 'Water Heater', 'Spring Bed', 'Lemari Pakaian', 'Meja & Kursi', 'Smart TV', 'Free WiFi & Air', 'Listrik Token (Non Listrik)'];
  GS.DEFAULT_FAS_PUBLIK = ['Pantry & Kulkas Tiap Lantai', 'Laundry Room & Mesin Cuci', 'Parkiran Aman & Luas', 'Akses Mobil', 'CCTV 24 Jam', 'Khusus Putri'];

  GS.parseRoomFacilities = function (raw) {
    const s = String(raw || '');
    const idx = s.indexOf('||FAS:');
    if (idx > -1) {
      try {
        const obj = JSON.parse(s.slice(idx + 6));
        return {
          kamar: Array.isArray(obj.kamar) ? obj.kamar : GS.DEFAULT_FAS_KAMAR.slice(),
          publik: Array.isArray(obj.publik) ? obj.publik : GS.DEFAULT_FAS_PUBLIK.slice()
        };
      } catch (e) {}
    }
    return {
      kamar: GS.DEFAULT_FAS_KAMAR.slice(),
      publik: GS.DEFAULT_FAS_PUBLIK.slice()
    };
  };

  GS.encodeRoomFacilities = function (kamarArr, publikArr) {
    const k = Array.isArray(kamarArr) ? kamarArr.filter(Boolean) : [];
    const p = Array.isArray(publikArr) ? publikArr.filter(Boolean) : [];
    const summary = k.length ? ('Full Fasilitas (' + k.join(', ') + ')') : 'Fasilitas Standar';
    return summary + ' ||FAS:' + JSON.stringify({ kamar: k, publik: p });
  };

  GS.roomFacilitySummary = function (raw) {
    const s = String(raw || '');
    const idx = s.indexOf('||FAS:');
    return (idx > -1 ? s.slice(0, idx) : s).trim();
  };

  GS.formatPaketAuto = function (p) {
    const dur = Math.max(1, Number(p && p.durasi_bulan) || 1);
    const asli = Math.max(0, Number(p && p.harga_asli) || 0);
    const promo = Math.max(0, Number(p && p.harga_promo) || 0);
    const hasPromo = promo > 0 && promo < asli;
    const finalPrice = hasPromo ? promo : asli;
    const hemat = hasPromo ? (asli - promo) : 0;
    const pct = (hasPromo && asli > 0) ? Math.round((hemat / asli) * 100) : 0;
    const perBulan = Math.round(finalPrice / dur);
    let desc = '';
    if (hasPromo) {
      desc = dur === 1
        ? ('Hemat ' + GS.rp(hemat) + ' (' + pct + '%) dari tarif normal — sudah termasuk WiFi & kebersihan area umum.')
        : ('Setara ' + GS.rp(perBulan) + '/bln • Hemat ' + GS.rp(hemat) + ' (' + pct + '%) untuk sewa langsung ' + dur + ' bulan.');
    } else {
      desc = dur === 1
        ? 'Pembayaran fleksibel per bulan, sudah termasuk WiFi & kebersihan area umum.'
        : ('Setara ' + GS.rp(perBulan) + '/bln untuk sewa langsung ' + dur + ' bulan, sudah termasuk WiFi & kebersihan area umum.');
    }
    return {
      dur: dur, asli: asli, promo: promo, hasPromo: hasPromo,
      finalPrice: finalPrice, hemat: hemat, pct: pct, perBulan: perBulan,
      badgeText: hasPromo ? ('HEMAT ' + pct + '% • ' + GS.rp(hemat)) : '',
      desc: desc
    };
  };

  // Branded Floating Loader Pill (Logo Grand Sujiva + Ring Emas Berputar)
  let _loaderCount = 0;
  let _loaderTimer = null;
  GS.showLoader = function (text) {
    _loaderCount++;
    const root = document.getElementById('gs-loader-root');
    if (!root) return;
    const label = text || 'Menyinkronkan data...';
    if (!root.firstElementChild) {
      root.innerHTML =
        '<div class="gs-loader-pill">' +
          '<div class="gs-loader-logo-wrap"><div class="gs-loader-ring"></div><img src="assets/logo.png" alt="" class="gs-loader-logo"></div>' +
          '<span id="gs-loader-text">' + GS.esc(label) + '</span>' +
        '</div>';
    } else {
      const txtEl = document.getElementById('gs-loader-text');
      if (txtEl) txtEl.textContent = label;
    }
    if (!root.classList.contains('show') && !_loaderTimer) {
      _loaderTimer = setTimeout(function () {
        _loaderTimer = null;
        if (_loaderCount > 0) root.classList.add('show');
      }, 220);
    }
  };
  GS.hideLoader = function () {
    _loaderCount = Math.max(0, _loaderCount - 1);
    if (_loaderCount > 0) return;
    if (_loaderTimer) { clearTimeout(_loaderTimer); _loaderTimer = null; }
    const root = document.getElementById('gs-loader-root');
    if (root) root.classList.remove('show');
  };

  // Toast Notifications
  GS.toast = function (message, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const t = type || 'info';
    const el = document.createElement('div');
    el.className = 'toast toast-' + t;
    const ic = t === 'success' ? 'check' : (t === 'error' ? 'alert' : (t === 'warning' ? 'clock' : 'megaphone'));
    el.innerHTML = '<div style="margin-top:2px">' + GS.icon(ic, 16) + '</div><div style="flex:1">' + GS.esc(message) + '</div>';
    root.appendChild(el);
    let sy = 0;
    el.addEventListener('touchstart', function (e) { sy = (e.touches && e.touches[0]) ? e.touches[0].clientY : 0; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!sy || !e.touches || !e.touches[0]) return;
      if (e.touches[0].clientY - sy < -18) {
        sy = 0;
        el.style.transition = 'transform 160ms, opacity 160ms';
        el.style.transform = 'translateY(-36px)';
        el.style.opacity = '0';
        setTimeout(function () { el.remove(); }, 160);
      }
    }, { passive: true });
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity 200ms';
      setTimeout(function () { el.remove(); }, 220);
    }, 3800);
  };

  // Modal & Drawer Helpers
  GS.openModal = function (title, bodyHtml, footHtml, isLarge) {
    const root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="modal-backdrop" id="gs-modal-bg">' +
        '<div class="modal-box ' + (isLarge ? 'modal-lg' : '') + '" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<h3 class="modal-title">' + GS.esc(title) + '</h3>' +
            '<button type="button" class="btn btn-ghost btn-icon" id="gs-modal-x" aria-label="Tutup">' + GS.icon('close', 18) + '</button>' +
          '</div>' +
          '<div class="modal-body">' + bodyHtml + '</div>' +
          (footHtml ? '<div class="modal-foot">' + footHtml + '</div>' : '') +
        '</div>' +
      '</div>';
    document.getElementById('gs-modal-x').onclick = GS.closeModal;
    document.getElementById('gs-modal-bg').onclick = function (e) { if (e.target.id === 'gs-modal-bg') GS.closeModal(); };
  };

  GS.closeModal = function () {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  };

  GS.openDrawer = function (title, bodyHtml, footHtml) {
    const root = document.getElementById('drawer-root');
    root.innerHTML =
      '<div class="drawer-backdrop" id="gs-drawer-bg">' +
        '<div class="drawer-panel" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<h3 class="modal-title">' + GS.esc(title) + '</h3>' +
            '<button type="button" class="btn btn-ghost btn-icon" id="gs-drawer-x" aria-label="Tutup">' + GS.icon('close', 18) + '</button>' +
          '</div>' +
          '<div class="modal-body" style="flex:1">' + bodyHtml + '</div>' +
          (footHtml ? '<div class="modal-foot">' + footHtml + '</div>' : '') +
        '</div>' +
      '</div>';
    document.getElementById('gs-drawer-x').onclick = GS.closeDrawer;
    document.getElementById('gs-drawer-bg').onclick = function (e) { if (e.target.id === 'gs-drawer-bg') GS.closeDrawer(); };
  };

  GS.closeDrawer = function () {
    const root = document.getElementById('drawer-root');
    if (root) root.innerHTML = '';
  };

  // Pintasan Keyboard Global: Enter = Simpan / Terapkan di Modal & Drawer, Esc = Tutup
  document.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    const camRoot = document.getElementById('camera-root');
    const modalRoot = document.getElementById('modal-root');
    const drawerRoot = document.getElementById('drawer-root');
    const hasCam = camRoot && camRoot.innerHTML.trim() !== '';
    const hasModal = modalRoot && modalRoot.innerHTML.trim() !== '';
    const hasDrawer = drawerRoot && drawerRoot.innerHTML.trim() !== '';

    if (e.key === 'Escape') {
      if (hasCam) { e.preventDefault(); GS.closeCameraModal(); }
      else if (hasModal) { e.preventDefault(); GS.closeModal(); }
      else if (hasDrawer) { e.preventDefault(); GS.closeDrawer(); }
      return;
    }

    if (e.key !== 'Enter') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    const isModKey = e.ctrlKey || e.metaKey;

    // Di dalam <textarea>, Enter tetap baris baru; tekan Ctrl+Enter untuk langsung simpan
    if (tag === 'TEXTAREA' && !isModKey) return;
    if (e.shiftKey) return;
    // Jangan ganggu tombol/tautan yang memang sedang fokus (biarkan klik bawaan berjalan)
    if (!isModKey && (tag === 'BUTTON' || tag === 'A')) return;

    if (hasCam) {
      const btnUse = document.getElementById('gs-cam-use');
      const btnSnap = document.getElementById('gs-cam-snap');
      if (btnUse && !btnUse.classList.contains('hidden') && !btnUse.disabled) { e.preventDefault(); btnUse.click(); }
      else if (btnSnap && !btnSnap.classList.contains('hidden') && !btnSnap.disabled) { e.preventDefault(); btnSnap.click(); }
      return;
    }

    if (hasModal) {
      const primaryBtn = modalRoot.querySelector('.modal-foot .btn-primary:not(:disabled), .modal-foot .btn-danger:not(:disabled), .modal-foot .btn-gold:not(:disabled)');
      if (primaryBtn) { e.preventDefault(); primaryBtn.click(); }
      return;
    }

    if (hasDrawer) {
      const primaryBtn = drawerRoot.querySelector('.modal-foot .btn-primary:not(:disabled), .modal-foot .btn-danger:not(:disabled), .modal-foot .btn-gold:not(:disabled)');
      if (primaryBtn) { e.preventDefault(); primaryBtn.click(); }
      return;
    }

    // Ctrl+Enter di <textarea> halaman biasa (Profil, Keluhan, Tata Tertib, Banner, WA) -> submit form
    if (isModKey && tag === 'TEXTAREA') {
      const f = e.target.closest('form');
      if (f) {
        e.preventDefault();
        if (typeof f.requestSubmit === 'function') f.requestSubmit();
        else {
          const sb = f.querySelector('button[type="submit"]:not(:disabled)');
          if (sb) sb.click();
        }
      }
    }
  });

  // Lazy Load External Lib (Chart.js / QRCode) hanya saat dibutuhkan (Prinsip 9)
  const _loadedScripts = {};
  GS.loadScriptOnce = function (url) {
    if (_loadedScripts[url]) return _loadedScripts[url];
    _loadedScripts[url] = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return _loadedScripts[url];
  };

  // Helper Kartu Identitas Digital Premium (dipakai di Profil Penghuni & Halaman Scan QR Verifikasi)
  GS.getRewardVoucherCode = function (idUser) {
    return String(idUser || 'GS-MEMBER').trim().toUpperCase();
  };

  GS.getDefaultRewardConfig = function () {
    return {
      title: 'Sujiva Reward — Benefit Eksklusif Member',
      subtitle: 'Klaim hadiah & benefit spesial sesuai lama masa huni Anda menggunakan Kode Voucher pada kartu E-Sujiva.',
      tier6: [
        'Trip Bromo / Pantai / Tumpak Sewu (Free 50%)',
        'Foto Graduation / Sidang 1 Jam (Free 50%)',
        'Papan Bunga Ucapan Sidang (Free 50%)'
      ],
      tier12: [
        'Trip Bromo / Pantai / Tumpak Sewu (Free 100%)',
        'Trip Wisata Lain (Free 100%)',
        'Foto Graduation / Sidang 1 Jam (Free 100%)',
        'Papan Bunga Ucapan Sidang (Free 100%)'
      ]
    };
  };

  GS.getRewardConfig = function (settings) {
    const def = GS.getDefaultRewardConfig();
    if (!settings || !settings.REWARD_CONFIG_JSON) return def;
    try {
      const parsed = typeof settings.REWARD_CONFIG_JSON === 'string'
        ? JSON.parse(settings.REWARD_CONFIG_JSON)
        : settings.REWARD_CONFIG_JSON;
      return {
        title: (parsed && parsed.title) || def.title,
        subtitle: (parsed && parsed.subtitle) || def.subtitle,
        tier6: (parsed && Array.isArray(parsed.tier6) && parsed.tier6.length) ? parsed.tier6 : def.tier6,
        tier12: (parsed && Array.isArray(parsed.tier12) && parsed.tier12.length) ? parsed.tier12 : def.tier12
      };
    } catch (e) {
      return def;
    }
  };

  GS.calcStayMonths = function (tglMulai) {
    let m = String(tglMulai || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (String(tglMulai || '').indexOf('T') !== -1) {
      const dObj = new Date(tglMulai);
      if (!isNaN(dObj.getTime())) {
        m = [null, String(dObj.getFullYear()), String(dObj.getMonth() + 1), String(dObj.getDate())];
      }
    }
    if (!m) return 0;
    const now = new Date();
    const sy = Number(m[1]), sm = Number(m[2]), sd = Number(m[3]);
    const ny = now.getFullYear(), nm = now.getMonth() + 1, nd = now.getDate();
    let months = (ny - sy) * 12 + (nm - sm);
    if (nd < sd) months -= 1;
    return Math.max(0, months);
  };

  GS.maskNik = function (nikStr) {
    const s = String(nikStr || '').replace(/[^\d]/g, '');
    if (!s) return 'BELUM TERPINDAI';
    if (s.length < 10) return s;
    return s.slice(0, 6) + ' •••••• ' + s.slice(-4);
  };

  GS.renderLuxuryIdCardHtml = function (opts) {
    opts = opts || {};
    const verified = !!opts.verified;
    const cardId = opts.cardId || 'gs-idcard-' + Math.random().toString(36).slice(2, 7);
    const stageId = cardId + '-stage';
    const qrSlotId = opts.qrSlotId || 'idc-qr-slot';
    const allowEye = !!opts.allowEye;
    const withBack = opts.withBack !== false;
    const frontHtml =
        '<div class="idcard" id="' + GS.esc(cardId) + '">' +
          '<div class="idcard-head">' +
            '<div class="idcard-brand">' +
              '<img src="assets/logo.png" alt="Logo Grand Sujiva" class="idcard-logo">' +
              '<div>' +
                '<div class="idcard-bname">GRAND SUJIVA</div>' +
                '<div class="idcard-bsub">E-SUJIVA • KARTU IDENTITAS PENGHUNI</div>' +
              '</div>' +
            '</div>' +
            '<span' + (allowEye ? ' id="idc-pill"' : '') + ' class="idcard-pill ' + (verified ? '' : 'pending') + '">' + (verified ? '✓ TERVERIFIKASI AI' : 'LENGKAPI DOKUMEN') + '</span>' +
          '</div>' +
          '<div class="idcard-chip-row">' +
            '<span class="idcard-unit">' + GS.icon('key', 11) + ' ' + GS.esc(opts.unitTxt || 'AKUN TERDAFTAR') + '</span>' +
            '<span class="idcard-uid">' + GS.esc(opts.idUser || 'GS-MEMBER') + '</span>' +
          '</div>' +
          '<div class="idcard-body">' +
            '<div class="idcard-info">' +
              '<div>' +
                '<div class="idcard-lbl">Nama Lengkap</div>' +
                '<div class="idcard-name"' + (allowEye ? ' id="idc-nama"' : '') + '>' + GS.esc(opts.nama || 'PENGHUNI GRAND SUJIVA') + '</div>' +
              '</div>' +
              '<div>' +
                '<div class="idcard-lbl">Nomor Induk Kependudukan (NIK)</div>' +
                '<div class="idcard-nik-row">' +
                  '<span class="idcard-nik tabular-nums"' + (allowEye ? ' id="idc-nik"' : '') + '>' + GS.esc(opts.nikDisplay || 'BELUM TERPINDAI') + '</span>' +
                  (allowEye ? '<button type="button" class="idcard-eye" id="btn-idc-eye" title="Tampilkan / Samarkan NIK">' + GS.icon('eye', 13) + '</button>' : '') +
                '</div>' +
              '</div>' +
              '<div class="idcard-meta-grid">' +
                '<div><div class="idcard-lbl">Tempat / Tgl Lahir</div><div class="idcard-val"' + (allowEye ? ' id="idc-ttl"' : '') + '>' + GS.esc(opts.ttl || '-') + '</div></div>' +
                '<div><div class="idcard-lbl">Keanggotaan</div><div class="idcard-val"' + (allowEye ? ' id="idc-valid"' : '') + '>' + GS.esc(opts.validTxt || 'Aktif') + '</div></div>' +
                '<div><div class="idcard-lbl">Domisili e-KTP</div><div class="idcard-val idcard-val-2"' + (allowEye ? ' id="idc-dom"' : '') + '>' + GS.esc(opts.domisili || 'Terdaftar di Grand Sujiva') + '</div></div>' +
                '<div><div class="idcard-lbl">Kendaraan / Plat</div><div class="idcard-val"' + (allowEye ? ' id="idc-plat"' : '') + '>' + GS.esc(opts.plat || 'Tidak ada') + '</div></div>' +
              '</div>' +
            '</div>' +
            '<div class="idcard-qr-col">' +
              '<div class="idcard-qr-vcode" title="Kode Voucher Sujiva Reward">' + GS.esc(GS.getRewardVoucherCode(opts.idUser)) + '</div>' +
              '<div class="idcard-qr-box" id="' + GS.esc(qrSlotId) + '"></div>' +
              '<div class="idcard-qr-cap">VERIFIED QR</div>' +
            '</div>' +
          '</div>' +
          '<div class="idcard-foot">' +
            '<span>Jl. Indah Dieng D No. 6, Malang</span>' +
            '<strong>Kos Putri Eksklusif • 42 Unit</strong>' +
          '</div>' +
        '</div>';

    if (!withBack) {
      return '<div class="idcard-stage">' + frontHtml + '</div>';
    }

    const backHtml =
      '<div class="idcard idcard-back">' +
        '<div class="idcard-head">' +
          '<div class="idcard-brand">' +
            '<img src="assets/logo.png" alt="Logo Grand Sujiva" class="idcard-logo">' +
            '<div>' +
              '<div class="idcard-bname">GRAND SUJIVA</div>' +
              '<div class="idcard-bsub">BENEFIT KARTU MEMBER E-SUJIVA</div>' +
            '</div>' +
          '</div>' +
          '<span class="idcard-pill">MEMBER PRIVILEGE</span>' +
        '</div>' +
        '<div class="idcard-benefit-grid">' +
          '<div class="idcard-benefit-box">' +
            '<div class="idcard-benefit-head">' +
              '<span class="idcard-benefit-tier">Kos 6 Bulan</span>' +
              '<span class="idcard-benefit-badge">FREE 50%</span>' +
            '</div>' +
            '<ol class="idcard-benefit-list">' +
              '<li>Trip Bromo / Pantai / Tumpak Sewu</li>' +
              '<li>Foto Graduation / Sidang 1 Jam</li>' +
              '<li>Papan Bunga Ucapan Sidang</li>' +
            '</ol>' +
          '</div>' +
          '<div class="idcard-benefit-box">' +
            '<div class="idcard-benefit-head">' +
              '<span class="idcard-benefit-tier">Kos 12 Bulan</span>' +
              '<span class="idcard-benefit-badge full">FREE 100%</span>' +
            '</div>' +
            '<ol class="idcard-benefit-list">' +
              '<li>Trip Bromo / Pantai / Tumpak Sewu</li>' +
              '<li>Trip Wisata Lain</li>' +
              '<li>Foto Graduation / Sidang 1 Jam</li>' +
              '<li>Papan Bunga Ucapan Sidang</li>' +
            '</ol>' +
          '</div>' +
        '</div>' +
        '<div class="idcard-foot">' +
          '<span>Berlaku khusus pemegang kartu aktif</span>' +
          '<strong>E-Sujiva • Grand Sujiva Malang</strong>' +
        '</div>' +
      '</div>';

    return '' +
      '<div class="idcard-stage" id="' + GS.esc(stageId) + '">' +
        '<div class="idcard-carousel-wrap">' +
          '<div class="idcard-track">' +
            '<div class="idcard-slide">' + frontHtml + '</div>' +
            '<div class="idcard-slide">' + backHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="idcard-nav">' +
          '<div class="idcard-dots">' +
            '<button type="button" class="idcard-dot active" data-side="0" aria-label="Sisi Depan"></button>' +
            '<button type="button" class="idcard-dot" data-side="1" aria-label="Sisi Belakang Benefit"></button>' +
          '</div>' +
          '<button type="button" class="idcard-flip-btn" data-flip="1">⇄ Lihat Benefit Member (Belakang)</button>' +
        '</div>' +
      '</div>';
  };

  GS.initIdCardCarousel = function (cardId, opts) {
    opts = opts || {};
    const stage = document.getElementById(cardId + '-stage');
    if (!stage) return;
    const wrap = stage.querySelector('.idcard-carousel-wrap');
    const track = stage.querySelector('.idcard-track');
    const dots = stage.querySelectorAll('.idcard-dot');
    const flipBtn = stage.querySelector('.idcard-flip-btn');
    if (!track) return;

    let isBack = false;
    let t1 = null, t2 = null;
    function cancelAuto_() {
      if (t1) { clearTimeout(t1); t1 = null; }
      if (t2) { clearTimeout(t2); t2 = null; }
    }
    function setSide_(back, userInitiated) {
      if (userInitiated) cancelAuto_();
      isBack = !!back;
      track.classList.toggle('is-back', isBack);
      if (dots[0]) dots[0].classList.toggle('active', !isBack);
      if (dots[1]) dots[1].classList.toggle('active', isBack);
      if (flipBtn) {
        flipBtn.textContent = isBack ? '⇄ Kembali ke Depan E-Sujiva' : '⇄ Lihat Benefit Member (Belakang)';
      }
    }

    if (dots[0]) dots[0].onclick = function () { setSide_(false, true); };
    if (dots[1]) dots[1].onclick = function () { setSide_(true, true); };
    if (flipBtn) flipBtn.onclick = function () { setSide_(!isBack, true); };

    if (wrap) {
      let sx = 0, sy = 0;
      wrap.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }, { passive: true });
      wrap.addEventListener('touchend', function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          setSide_(dx < 0, true);
        }
      }, { passive: true });
    }

    if (opts.autoPreview) {
      t1 = setTimeout(function () {
        if (!document.body.contains(stage)) return;
        setSide_(true, false);
        t2 = setTimeout(function () {
          if (!document.body.contains(stage)) return;
          setSide_(false, false);
        }, 3000);
      }, 3000);
    }
  };

  // Ekspor langsung gambar PNG E-Sujiva bersudut lengkung modern (CR80 85.6 : 54) dengan latar bingkai Ivory & bayangan elegan (aman dikirim via WhatsApp tanpa sudut putih kasar!)
  GS.downloadESujivaPng = async function (opts) {
    opts = opts || {};
    const W = 1016, H = 640;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');

    function rr_(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function fitText_(text, x, y, maxW, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      let t = String(text || '');
      while (t.length > 3 && ctx.measureText(t).width > maxW) {
        t = t.slice(0, -2) + '…';
      }
      ctx.fillText(t, x, y);
    }
    function fitText2Lines_(text, x, y, maxW, lineH, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      const words = String(text || '').trim().split(/\s+/);
      let line1 = '', idx = 0;
      while (idx < words.length) {
        const test = line1 ? (line1 + ' ' + words[idx]) : words[idx];
        if (ctx.measureText(test).width <= maxW || !line1) {
          line1 = test; idx++;
        } else {
          break;
        }
      }
      ctx.fillText(line1, x, y);
      if (idx < words.length) {
        let line2 = words.slice(idx).join(' ');
        while (line2.length > 3 && ctx.measureText(line2).width > maxW) {
          line2 = line2.slice(0, -2) + '…';
        }
        ctx.fillText(line2, x, y + lineH);
      }
    }
    function loadImg_(src) {
      return new Promise(function (resolve) {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = function () { resolve(im); };
        im.onerror = function () { resolve(null); };
        im.src = src;
      });
    }

    // 1. Latar kartu PNG transparan murni bersudut lengkung modern (CR80 1016x640)
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    rr_(2, 2, W - 4, H - 4, 34);
    ctx.clip();

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#07261D');
    bg.addColorStop(0.5, '#0D3B2E');
    bg.addColorStop(1, '#0F2942');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const g1 = ctx.createRadialGradient(W * 0.86, H * 0.14, 10, W * 0.86, H * 0.14, W * 0.45);
    g1.addColorStop(0, 'rgba(235, 210, 155, 0.28)');
    g1.addColorStop(1, 'rgba(13, 59, 46, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.1, H * 0.92, 10, W * 0.1, H * 0.92, W * 0.45);
    g2.addColorStop(0, 'rgba(198, 164, 99, 0.18)');
    g2.addColorStop(1, 'rgba(15, 41, 66, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Pola garis mikro diagonal halus
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)';
    ctx.lineWidth = 3;
    for (let d = -H; d < W + H; d += 22) {
      ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d - H, H); ctx.stroke();
    }
    ctx.restore();

    // Bingkai emas ganda mengikuti sudut melengkung kartu
    rr_(2, 2, W - 4, H - 4, 34);
    ctx.strokeStyle = 'rgba(198, 164, 99, 0.88)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    rr_(15, 15, W - 30, H - 30, 25);
    ctx.strokeStyle = 'rgba(198, 164, 99, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 2. Header + Logo resmi
    const logoImg = await loadImg_('assets/logo.png');
    if (logoImg) {
      ctx.save();
      rr_(46, 38, 74, 74, 18);
      ctx.clip();
      ctx.drawImage(logoImg, 46, 38, 74, 74);
      ctx.restore();
      rr_(46, 38, 74, 74, 18);
      ctx.strokeStyle = '#C6A463';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.textBaseline = 'top';
    fitText_('GRAND SUJIVA', 136, 44, 480, '700 32px Georgia, "Playfair Display", serif', '#FFFFFF');
    fitText_('E-SUJIVA • KARTU IDENTITAS PENGHUNI', 136, 84, 520, '700 17px "Plus Jakarta Sans", Arial, sans-serif', '#EBD29B');

    // Badge status kanan atas
    const pillTxt = opts.verified ? '✓ TERVERIFIKASI AI' : 'LENGKAPI DOKUMEN';
    ctx.font = '800 19px "Plus Jakarta Sans", Arial, sans-serif';
    const pw = Math.round(ctx.measureText(pillTxt).width + 44);
    const px = W - 46 - pw;
    rr_(px, 52, pw, 44, 22);
    if (opts.verified) {
      const pg = ctx.createLinearGradient(px, 52, px + pw, 96);
      pg.addColorStop(0, '#F3DFA8'); pg.addColorStop(1, '#C6A463');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.fillStyle = '#14221C';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245,230,196,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#F5E6C4';
    }
    ctx.textAlign = 'center';
    ctx.fillText(pillTxt, px + pw / 2, 64);
    ctx.textAlign = 'left';

    // Garis pemisah header
    ctx.strokeStyle = 'rgba(198, 164, 99, 0.36)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, 132); ctx.lineTo(W - 46, 132); ctx.stroke();

    // 3. Baris Unit & ID Anggota (tanpa chip)
    const unitTxt = String(opts.unitTxt || 'AKUN TERDAFTAR').toUpperCase();
    ctx.font = '800 20px "Plus Jakarta Sans", Arial, sans-serif';
    const uw = Math.round(ctx.measureText(unitTxt).width + 40);
    rr_(46, 152, uw, 40, 12);
    ctx.fillStyle = 'rgba(198, 164, 99, 0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(198, 164, 99, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#F5E6C4';
    ctx.fillText(unitTxt, 66, 162);

    ctx.textAlign = 'right';
    fitText_(opts.idUser || 'GS-MEMBER', W - 46, 162, 260, '600 21px Consolas, monospace', 'rgba(248, 245, 238, 0.78)');
    ctx.textAlign = 'left';

    // 4. Data Utama Identitas (Kiri)
    const leftMax = 685;
    fitText_('NAMA LENGKAP', 46, 214, leftMax, '700 16px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.88)');
    fitText_(String(opts.nama || 'PENGHUNI GRAND SUJIVA').toUpperCase(), 46, 236, leftMax, '700 37px Georgia, "Playfair Display", serif', '#FFFFFF');

    fitText_('NOMOR INDUK KEPENDUDUKAN (NIK)', 46, 294, leftMax, '700 16px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.88)');
    fitText_(opts.nikDisplay || 'BELUM TERPINDAI', 46, 318, leftMax, '700 29px Consolas, "Courier New", monospace', '#F5E6C4');

    // Grid 2x2 info detail (jarak aman di kiri QR)
    const col2X = 432;
    fitText_('TEMPAT / TGL LAHIR', 46, 376, 368, '700 15px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.86)');
    fitText_(opts.ttl || '-', 46, 398, 368, '600 21px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(248, 245, 238, 0.95)');

    fitText_('KEANGGOTAAN', col2X, 376, 305, '700 15px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.86)');
    fitText_(opts.validTxt || 'Aktif', col2X, 398, 305, '600 21px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(248, 245, 238, 0.95)');

    fitText_('DOMISILI E-KTP', 46, 444, 368, '700 15px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.86)');
    fitText2Lines_(opts.domisili || 'Terdaftar di Grand Sujiva', 46, 466, 368, 25, '600 19.5px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(248, 245, 238, 0.95)');

    fitText_('KENDARAAN / PLAT', col2X, 444, 305, '700 15px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(235, 210, 155, 0.86)');
    fitText_(opts.plat || 'Tidak ada', col2X, 466, 305, '600 20px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(248, 245, 238, 0.95)');

    // 5. QR Code Asli Tajam (Kanan)
    const qrBoxSize = 204;
    const qrX = W - 46 - qrBoxSize;
    const qrY = 278;
    rr_(qrX, qrY, qrBoxSize, qrBoxSize, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#C6A463';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Render modul QR langsung ke canvas agar 100% tajam (tanpa blur)
    let qrDrawn = false;
    try {
      await GS.loadScriptOnce('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js');
      if (typeof window.qrcode === 'function' && opts.qrText) {
        const qr = window.qrcode(0, 'M');
        qr.addData(String(opts.qrText));
        qr.make();
        const cnt = qr.getModuleCount();
        const pad = 16;
        const cell = (qrBoxSize - pad * 2) / cnt;
        ctx.fillStyle = '#0D3B2E';
        for (let r = 0; r < cnt; r++) {
          for (let c = 0; c < cnt; c++) {
            if (qr.isDark(r, c)) {
              ctx.fillRect(qrX + pad + c * cell, qrY + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
            }
          }
        }
        qrDrawn = true;
      }
    } catch (e) {}
    if (!qrDrawn) {
      ctx.fillStyle = '#0D3B2E';
      ctx.font = '700 16px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VERIFIED QR', qrX + qrBoxSize / 2, qrY + qrBoxSize / 2 - 8);
      ctx.textAlign = 'left';
    }
    ctx.textAlign = 'center';
    fitText_('VERIFIED QR', qrX + qrBoxSize / 2, qrY + qrBoxSize + 10, qrBoxSize, '700 16px "Plus Jakarta Sans", Arial, sans-serif', '#EBD29B');
    ctx.textAlign = 'left';

    // 6. Footer kartu
    ctx.strokeStyle = 'rgba(198, 164, 99, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, 548); ctx.lineTo(W - 46, 548); ctx.stroke();
    fitText_('Jl. Indah Dieng D No. 6, Malang', 46, 570, 520, '500 20px "Plus Jakarta Sans", Arial, sans-serif', 'rgba(248, 245, 238, 0.8)');
    ctx.textAlign = 'right';
    fitText_('Kos Putri Eksklusif • 42 Unit', W - 46, 570, 420, '700 20px "Plus Jakarta Sans", Arial, sans-serif', '#EBD29B');
    ctx.textAlign = 'left';

    const safeName = String(opts.nama || 'Penghuni').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Penghuni';
    const fileName = 'E-Sujiva_' + safeName + '.png';

    // Simpan / Bagikan PNG (Mendukung iPhone Share/Save Photos & Android/Desktop Direct Download)
    const blob = await new Promise(function (resolve) { cv.toBlob(resolve, 'image/png', 1.0); });
    const isTouchMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    if (blob && isTouchMobile && navigator.canShare && typeof File !== 'undefined') {
      try {
        const f = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [f] })) {
          await navigator.share({ files: [f], title: 'Kartu Identitas E-Sujiva' });
          return GS.toast('Kartu E-Sujiva siap disimpan ke galeri foto HP Anda!', 'success');
        }
      } catch (se) {
        if (se && se.name === 'AbortError') return;
      }
    }
    const url = blob ? URL.createObjectURL(blob) : cv.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (blob) setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    GS.toast('Gambar kartu ' + fileName + ' berhasil diunduh!', 'success');
  };

  // Render QR Code SVG Asli (via qrcode-generator lazy-load + fallback SVG matriks deterministik offline)
  GS.renderQrInto = function (containerEl, text, size) {
    size = size || 108;
    if (!containerEl) return;
    // Fallback instan 0ms agar tidak kosong saat menunggu script
    containerEl.innerHTML = GS.fallbackQrSvg(text, size);
    GS.loadScriptOnce('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js')
      .then(function () {
        if (typeof window.qrcode !== 'function') return;
        const qr = window.qrcode(0, 'M');
        qr.addData(String(text));
        qr.make();
        containerEl.innerHTML = qr.createSvgTag({ scalable: true, margin: 1 });
        const svg = containerEl.querySelector('svg');
        if (svg) { svg.setAttribute('width', size); svg.setAttribute('height', size); }
      }).catch(function () {});
  };

  GS.fallbackQrSvg = function (text, size) {
    const cells = 21, cell = size / cells;
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    let rects = '';
    const isFinder = function (r, c) {
      return (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);
    };
    const drawFinder = function (ox, oy) {
      rects += '<rect x="' + (ox * cell) + '" y="' + (oy * cell) + '" width="' + (7 * cell) + '" height="' + (7 * cell) + '" fill="#0D3B2E"/>';
      rects += '<rect x="' + ((ox + 1) * cell) + '" y="' + ((oy + 1) * cell) + '" width="' + (5 * cell) + '" height="' + (5 * cell) + '" fill="#fff"/>';
      rects += '<rect x="' + ((ox + 2) * cell) + '" y="' + ((oy + 2) * cell) + '" width="' + (3 * cell) + '" height="' + (3 * cell) + '" fill="#0D3B2E"/>';
    };
    drawFinder(0, 0); drawFinder(cells - 7, 0); drawFinder(0, cells - 7);
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if (isFinder(r, c)) continue;
        hash = (Math.imul(hash ^ (r * 31 + c), 16777619) >>> 0);
        if ((hash & 1) === 1) {
          rects += '<rect x="' + (c * cell) + '" y="' + (r * cell) + '" width="' + cell + '" height="' + cell + '" fill="#1A1E24"/>';
        }
      }
    }
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/>' + rects + '</svg>';
  };

  // Signature Pad (Mouse & Touch)
  GS.initSignaturePad = function (canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = (rect.width || 480) * ratio;
    canvas.height = (rect.height || 170) * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0D3B2E';

    let drawing = false;
    let hasInk = false;
    const pos = function (e) {
      const r = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: pt.clientX - r.left, y: pt.clientY - r.top };
    };
    const start = function (e) {
      e.preventDefault();
      drawing = true;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };
    const move = function (e) {
      if (!drawing) return;
      e.preventDefault();
      hasInk = true;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const end = function () { drawing = false; };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    return {
      clear: function () { ctx.clearRect(0, 0, canvas.width, canvas.height); hasInk = false; },
      isEmpty: function () { return !hasInk; },
      toDataURL: function () { return canvas.toDataURL('image/png'); }
    };
  };

  // Export CSV / Excel-Compatible UTF-8 BOM
  GS.exportCsvExcel = function (filename, headers, rows) {
    const escCsv = function (v) {
      const s = String(v === undefined || v === null ? '' : v).replace(/"/g, '""');
      return /[",\n\r;]/.test(s) ? '"' + s + '"' : s;
    };
    const lines = [headers.map(escCsv).join(',')].concat(
      rows.map(function (r) { return r.map(escCsv).join(','); })
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : filename + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    GS.toast('Laporan Excel (.csv) berhasil diunduh.', 'success');
  };

  // Cetak / Simpan PDF via Print Root
  GS.printHtml = function (html, qrTasks, docTitle) {
    const pr = document.getElementById('print-root');
    pr.innerHTML = html;
    if (Array.isArray(qrTasks)) {
      qrTasks.forEach(function (t) {
        const el = pr.querySelector(t.sel);
        if (el) GS.renderQrInto(el, t.text, t.size || 96);
      });
    }
    const prevTitle = document.title;
    const hText = (pr.querySelector('h1, h2') && pr.querySelector('h1, h2').textContent) || '';
    const autoName = (docTitle || hText || 'Dokumen Grand Sujiva').trim().replace(/[^\w\s\-]/g, '').replace(/\s+/g, '-');
    const finalTitle = autoName + '-' + new Date().toISOString().slice(0, 10);
    document.title = finalTitle;
    const isMob = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') || GS.isStandaloneApp();
    if (isMob) {
      (async function () {
        try {
          if (!window.html2pdf) {
            GS.toast('Menyiapkan file PDF...', 'info');
            await new Promise(function (resolve, reject) {
              const sc = document.createElement('script');
              sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
              sc.onload = resolve;
              sc.onerror = reject;
              document.head.appendChild(sc);
            });
          }
          if (window.html2pdf) {
            const htmlStr = '<div style="width:740px;background:#fff;padding:16px;font-family:sans-serif;color:#0F172A">' +
              '<style>.pdf-kpi-row,.kpi-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}table{width:100%!important;border-collapse:collapse}td:last-child,th:last-child{white-space:nowrap!important}</style>' +
              pr.innerHTML + '</div>';
            const pdfBlob = await window.html2pdf().set({
              margin: 8,
              filename: finalTitle + '.pdf',
              image: { type: 'jpeg', quality: 0.95 },
              html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
              jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            }).from(htmlStr).outputPdf('blob');
            const pdfFile = new File([pdfBlob], finalTitle + '.pdf', { type: 'application/pdf' });
            if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
              await navigator.share({ files: [pdfFile], title: finalTitle });
            } else {
              const u = URL.createObjectURL(pdfBlob);
              const a = document.createElement('a');
              a.href = u; a.download = finalTitle + '.pdf';
              document.body.appendChild(a); a.click(); document.body.removeChild(a);
            }
            document.title = prevTitle;
            return;
          }
        } catch (e) {}
        try {
          const fullHtml = '<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="' + location.origin + '/"><title>' + GS.esc(finalTitle) + '</title><link rel="stylesheet" href="css/style.css"><style>@page{size:A4 portrait;margin:10mm}body{background:#fff;padding:10px;margin:0;max-width:100%;overflow-x:hidden}.receipt-card,.print-doc{max-width:100%!important;width:100%!important;box-sizing:border-box;padding:12px!important}html body .pdf-kpi-row,html body .kpi-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}table{width:100%!important;border-collapse:collapse}th,td{word-wrap:break-word;overflow-wrap:break-word;font-size:9px!important;padding:5px 4px!important}td:last-child,th:last-child{white-space:nowrap!important}</style></head><body>' + pr.innerHTML + '<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script></body></html>';
          const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank');
        } catch (e2) {}
        document.title = prevTitle;
      })();
      return;
    }
    window.print();
    setTimeout(function () { document.title = prevTitle; }, 500);
  };

  // Build Printable Kwitansi Digital PDF + QR Verifikasi HMAC
  GS.openReceiptModal = function (bill) {
    const baseUrl = window.location.origin + window.location.pathname;
    const verifyUrl = baseUrl + '#/verifikasi?type=KWITANSI&id=' + encodeURIComponent(bill.id_tagihan) + '&sig=' + encodeURIComponent(bill.qr_token_hmac || 'DEMO');
    const cardHtml =
      '<div class="receipt-card">' +
        '<div class="receipt-header">' +
          '<div class="brand-lockup">' +
            '<img src="assets/logo.png" class="brand-logo" alt="Grand Sujiva">' +
            '<div>' +
              '<div class="brand-name">GRAND SUJIVA</div>' +
              '<div class="brand-sub">Kos Putri Eksklusif Malang • Jl. Indah Dieng D No. 6</div>' +
            '</div>' +
          '</div>' +
          '<div class="receipt-stamp">LUNAS</div>' +
        '</div>' +
        '<div style="text-align:center;margin-bottom:16px">' +
          '<div style="font-size:11px;letter-spacing:1.5px;color:#8B6B2B;font-weight:700">KWITANSI PEMBAYARAN RESMI</div>' +
          '<div style="font-family:var(--font-display);font-size:20px;font-weight:700;color:#0D3B2E">' + GS.esc(bill.id_tagihan) + '</div>' +
        '</div>' +
        '<div class="receipt-grid">' +
          '<div><span class="text-muted">Penghuni:</span><br><strong>' + GS.esc(bill.nama_penghuni) + '</strong></div>' +
          '<div><span class="text-muted">Unit Kamar:</span><br><strong>Kamar ' + GS.esc(bill.no_kamar) + '</strong></div>' +
          '<div><span class="text-muted">Jenis / Periode:</span><br><strong>' + GS.esc(bill.jenis_tagihan) + ' (' + GS.esc((function (p) {
            const s = String(p || '').trim();
            if (!s) return '-';
            const d = /^\d{4}-\d{2}$/.test(s) ? new Date(s + '-01T00:00:00+07:00') : new Date(s);
            if (!isNaN(d.getTime())) {
              return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
            }
            return s;
          })(bill.periode_bulan)) + ')</strong></div>' +
          '<div><span class="text-muted">Tanggal Lunas:</span><br><strong>' + GS.fmtDateTime(bill.tgl_lunas) + '</strong></div>' +
          '<div><span class="text-muted">Harga Asli:</span><br>' + GS.rp(bill.harga_asli || bill.nominal_tagihan) + '</div>' +
          '<div><span class="text-muted">Potongan Promo/Voucher:</span><br>- ' + GS.rp(bill.potongan_promo_voucher || 0) + '</div>' +
        '</div>' +
        '<div style="margin-top:16px;padding:14px 16px;background:#F8F5EE;border-radius:10px;display:flex;justify-content:space-between;align-items:center">' +
          '<span style="font-weight:600">TOTAL DIBAYAR</span>' +
          '<span style="font-size:22px;font-weight:800;color:#0D3B2E" class="tabular-nums">' + GS.rp(bill.nominal_tagihan) + '</span>' +
        '</div>' +
        '<div class="receipt-qr-box">' +
          '<div class="gs-qr-slot" style="flex-shrink:0"></div>' +
          '<div style="font-size:11.5px;color:#5C646D">' +
            '<strong style="color:#0D3B2E">Verifikasi Keaslian Digital (HMAC-SHA256)</strong><br>' +
            'Pindai QR Code ini untuk memvalidasi keaslian kwitansi langsung di sistem Grand Sujiva.<br>' +
            '<span style="font-family:monospace;font-size:10.5px;word-break:break-all">' + GS.esc(bill.qr_token_hmac || 'VERIFIED-SIGNATURE') + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    GS.openModal(
      'Kwitansi Digital Resmi',
      cardHtml,
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Tutup</button>' +
      '<button type="button" class="btn btn-primary" id="btn-print-rcpt">' + GS.icon('printer', 16) + ' Unduh PDF / Cetak</button>',
      true
    );
    const slot = document.querySelector('#modal-root .gs-qr-slot');
    if (slot) GS.renderQrInto(slot, verifyUrl, 96);
    document.getElementById('btn-print-rcpt').onclick = function () {
      GS.printHtml(cardHtml, [{ sel: '.gs-qr-slot', text: verifyUrl, size: 96 }]);
    };
  };

  // ==========================================================================
  // KAMERA LANGSUNG (WEBCAM DESKTOP & KAMERA HP) + FILE PICKER UNIVERSAL
  // ==========================================================================
  let _activeCamStream = null;
  function stopCamStream_() {
    if (_activeCamStream) {
      try { _activeCamStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      _activeCamStream = null;
    }
  }

  GS.closeCameraModal = function () {
    stopCamStream_();
    const root = document.getElementById('camera-root');
    if (root) root.innerHTML = '';
  };

  GS.fmtRekening = function (rek) {
    const s = String(rek || 'BCA 4400297270 a.n. Muhammad Syifaul Khoiri').trim();
    if (/1260007272593|mandiri/i.test(s)) return s;
    return s + '  •  Bank Mandiri 1260007272593 a.n. Muhammad Syifaul Khoiri';
  };

  GS.openAvatarCropModal = function (dataUrl, onDone) {
    GS.openModal(
      'Atur Posisi & Zoom Foto Profil',
      '<div style="display:flex;flex-direction:column;align-items:center;gap:14px">' +
        '<div id="av-crop-box" style="width:240px;height:240px;border-radius:50%;overflow:hidden;position:relative;border:3px solid var(--gold);background:#0f172a;touch-action:none;cursor:grab;user-select:none">' +
          '<img id="av-crop-img" src="' + dataUrl + '" alt="Crop" draggable="false" style="position:absolute;left:50%;top:50%;transform-origin:center center;max-width:none;pointer-events:none">' +
        '</div>' +
        '<div style="width:100%;max-width:280px">' +
          '<div class="flex items-center justify-between" style="font-size:12px;margin-bottom:4px"><span>Zoom</span><strong id="av-zoom-lbl">1.0x</strong></div>' +
          '<input id="av-zoom-rng" type="range" min="1" max="3" step="0.05" value="1" style="width:100%;accent-color:var(--primary)">' +
          '<div class="text-muted" style="font-size:11.5px;text-align:center;margin-top:4px">Geser foto dengan jari/mouse &amp; atur zoom sesuai keinginan.</div>' +
        '</div>' +
      '</div>',
      '<button type="button" class="btn btn-outline" onclick="GS.closeModal()">Batal</button>' +
      '<button type="button" class="btn btn-primary" id="btn-av-crop-ok">✓ Gunakan Foto Ini</button>'
    );

    const box = document.getElementById('av-crop-box');
    const img = document.getElementById('av-crop-img');
    const rng = document.getElementById('av-zoom-rng');
    const lbl = document.getElementById('av-zoom-lbl');
    let scale = 1, dx = 0, dy = 0, dragging = false, sx = 0, sy = 0, baseScale = 1;

    function apply_() {
      const s = baseScale * scale;
      img.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(' + s + ')';
    }
    img.onload = function () {
      const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
      baseScale = Math.max(240 / nw, 240 / nh);
      apply_();
    };
    if (img.complete) img.onload();

    rng.oninput = function () {
      scale = Number(rng.value) || 1;
      lbl.textContent = scale.toFixed(1) + 'x';
      apply_();
    };
    box.onpointerdown = function (e) {
      dragging = true; sx = e.clientX - dx; sy = e.clientY - dy;
      box.style.cursor = 'grabbing';
      try { box.setPointerCapture(e.pointerId); } catch (er) {}
    };
    box.onpointermove = function (e) {
      if (!dragging) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      apply_();
    };
    box.onpointerup = box.onpointercancel = function () {
      dragging = false; box.style.cursor = 'grab';
    };

    document.getElementById('btn-av-crop-ok').onclick = function () {
      const c = document.createElement('canvas');
      c.width = 400; c.height = 400;
      const ctx = c.getContext('2d');
      const s = baseScale * scale * (400 / 240);
      const nw = img.naturalWidth || 400, nh = img.naturalHeight || 400;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 400, 400);
      ctx.translate(200 + dx * (400 / 240), 200 + dy * (400 / 240));
      ctx.scale(s, s);
      ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
      const out = c.toDataURL('image/jpeg', 0.85);
      GS.closeModal();
      if (typeof onDone === 'function') onDone(out);
    };
  };

  GS.openCameraModal = function (onCapture, opts) {
    opts = opts || {};
    let facing = opts.facingMode || 'environment';
    const maxW = opts.maxW || 1000;
    const quality = opts.quality || 0.78;
    const title = opts.title || 'Ambil Foto dari Kamera';
    const guideFrame = opts.guideFrame || 'none';
    let capturedDataUrl = '';

    const root = document.getElementById('camera-root');
    if (!root) return;

    const guideCfg = guideFrame === 'ktp'
      ? { cls: 'cam-guide-ktp', txt: 'Posisikan kartu e-KTP penuh di dalam bingkai • Pastikan terang &amp; jelas' }
      : (guideFrame === 'doc'
        ? { cls: 'cam-guide-doc', txt: 'Posisikan dokumen / kartu / selfie di dalam bingkai • Pastikan jelas' }
        : (guideFrame === 'vehicle'
          ? { cls: 'cam-guide-wide', txt: 'Posisikan kendaraan &amp; plat nomor terlihat jelas di dalam bingkai' }
          : { cls: 'cam-guide-wide', txt: 'Posisikan objek / bukti transfer jelas di dalam bingkai' }));

    root.innerHTML =
      '<div class="cam-backdrop" id="gs-cam-bg">' +
        '<div class="cam-box" role="dialog" aria-modal="true">' +
          '<div class="cam-head">' +
            '<div class="flex items-center gap-xs">' + GS.icon('camera', 18) + '<h3>' + GS.esc(title) + '</h3></div>' +
            '<button type="button" class="btn btn-ghost btn-icon" style="color:#fff" id="gs-cam-x" aria-label="Tutup">' + GS.icon('close', 18) + '</button>' +
          '</div>' +
          '<div class="cam-stage">' +
            '<video id="gs-cam-video" class="cam-video" autoplay playsinline muted></video>' +
            ((guideFrame === 'ktp' || guideFrame === 'doc')
              ? '<div id="gs-cam-guide" class="cam-guide-wrap"><div class="' + guideCfg.cls + '"></div><div class="cam-guide-label">' + guideCfg.txt + '</div></div>'
              : '') +
            '<img id="gs-cam-prev" class="cam-preview hidden" alt="Hasil foto">' +
            '<div id="gs-cam-msg" class="cam-status">Mengaktifkan kamera perangkat...</div>' +
          '</div>' +
          '<div class="cam-foot">' +
            '<div class="flex gap-xs">' +
              '<button type="button" class="btn btn-glass btn-sm" id="gs-cam-flip">' + GS.icon('refresh', 14) + ' Tukar Kamera</button>' +
              '<input type="file" id="gs-cam-native" accept="image/*" capture="environment" class="media-picker-file">' +
              '<button type="button" class="btn btn-glass btn-sm" id="gs-cam-fallback">Kamera Bawaan</button>' +
            '</div>' +
            '<div class="flex gap-xs" id="gs-cam-actions">' +
              '<button type="button" class="btn btn-gold" id="gs-cam-snap">' + GS.icon('camera', 16) + ' Jepret Foto</button>' +
              '<button type="button" class="btn btn-glass hidden" id="gs-cam-retake">Ulangi</button>' +
              '<button type="button" class="btn btn-primary hidden" id="gs-cam-use">' + GS.icon('check', 16) + ' Pakai Foto Ini</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const video = document.getElementById('gs-cam-video');
    const prev = document.getElementById('gs-cam-prev');
    const guide = document.getElementById('gs-cam-guide');
    const msg = document.getElementById('gs-cam-msg');
    const btnSnap = document.getElementById('gs-cam-snap');
    const btnRetake = document.getElementById('gs-cam-retake');
    const btnUse = document.getElementById('gs-cam-use');
    const btnFlip = document.getElementById('gs-cam-flip');
    const nativeInput = document.getElementById('gs-cam-native');

    async function startStream_() {
      stopCamStream_();
      capturedDataUrl = '';
      prev.classList.add('hidden');
      video.classList.remove('hidden');
      if (guide) guide.classList.remove('hidden');
      btnSnap.classList.remove('hidden');
      btnRetake.classList.add('hidden');
      btnUse.classList.add('hidden');
      msg.classList.remove('hidden');
      msg.textContent = 'Mengaktifkan kamera...';

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        video.classList.add('hidden');
        btnSnap.classList.add('hidden');
        msg.innerHTML = 'Browser tidak mendukung pratinjau kamera langsung.<br><br>Klik tombol <strong>Kamera Bawaan</strong> di bawah untuk langsung memotret.';
        return;
      }
      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1280 } }, audio: false });
        } catch (err1) {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
        _activeCamStream = stream;
        video.srcObject = stream;
        video.classList.toggle('mirror', facing === 'user');
        await video.play();
        msg.classList.add('hidden');
      } catch (err) {
        video.classList.add('hidden');
        btnSnap.classList.add('hidden');
        msg.innerHTML = 'Akses kamera belum diizinkan atau tidak terdeteksi (' + GS.esc(err.name || 'Error') + ').<br><br>Pastikan izin kamera di browser aktif, atau klik <strong>Kamera Bawaan</strong> di bawah.';
      }
    }

    document.getElementById('gs-cam-x').onclick = GS.closeCameraModal;
    document.getElementById('gs-cam-bg').onclick = function (e) { if (e.target.id === 'gs-cam-bg') GS.closeCameraModal(); };

    btnFlip.onclick = function () {
      facing = facing === 'environment' ? 'user' : 'environment';
      startStream_();
    };

    document.getElementById('gs-cam-fallback').onclick = function () {
      nativeInput.setAttribute('capture', facing === 'user' ? 'user' : 'environment');
      nativeInput.click();
    };
    nativeInput.onchange = async function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const dataUrl = await GS.compressImage(f, maxW, quality);
      GS.closeCameraModal();
      if (typeof onCapture === 'function') onCapture(dataUrl, 'Foto Kamera');
    };

    btnSnap.onclick = function () {
      if (!video.videoWidth) return GS.toast('Kamera belum siap.', 'warning');
      const scale = Math.min(1, maxW / video.videoWidth);
      const w = Math.round(video.videoWidth * scale);
      const h = Math.round(video.videoHeight * scale);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.drawImage(video, 0, 0, w, h);
      capturedDataUrl = cv.toDataURL('image/jpeg', quality);
      stopCamStream_();
      prev.src = capturedDataUrl;
      video.classList.add('hidden');
      if (guide) guide.classList.add('hidden');
      prev.classList.remove('hidden');
      btnSnap.classList.add('hidden');
      btnRetake.classList.remove('hidden');
      btnUse.classList.remove('hidden');
    };

    btnRetake.onclick = function () { startStream_(); };
    btnUse.onclick = function () {
      const finalUrl = capturedDataUrl;
      GS.closeCameraModal();
      if (finalUrl && typeof onCapture === 'function') onCapture(finalUrl, 'Foto Kamera Langsung');
    };

    startStream_();
  };

  // HTML + Binding Helper: Pilih File + Ambil Foto Kamera + Thumbnail Preview
  GS.mediaInputHtml = function (cfg) {
    const id = cfg.id;
    const accept = cfg.accept || 'image/*';
    const hint = cfg.hint || 'Pilih file atau ambil foto langsung dari kamera.';
    return '<div class="media-picker">' +
      '<input id="' + id + '" type="file" accept="' + accept + '" class="media-picker-file">' +
      '<button type="button" class="btn btn-outline btn-sm" id="' + id + '-btn-file">' + GS.icon('file', 14) + ' Pilih File</button>' +
      '<button type="button" class="btn btn-outline-primary btn-sm" id="' + id + '-btn-cam">' + GS.icon('camera', 14) + ' Ambil Kamera</button>' +
    '</div>' +
    '<div id="' + id + '-prev" class="media-thumb-box">' +
      '<img id="' + id + '-img" class="media-thumb-img" alt="Pratinjau">' +
      '<div style="font-size:12px;flex:1" id="' + id + '-prev-txt"></div>' +
    '</div>' +
    '<span id="' + id + '-st" class="field-hint">' + hint + '</span>';
  };

  GS.bindMediaInput = function (id, onDataUrl, opts) {
    opts = opts || {};
    const maxW = opts.maxW || 1000;
    const quality = opts.quality || 0.78;
    let currentVal = '';
    let pendingJob = Promise.resolve();

    const fileEl = document.getElementById(id);
    const btnFile = document.getElementById(id + '-btn-file');
    const btnCam = document.getElementById(id + '-btn-cam');
    const stEl = document.getElementById(id + '-st');
    const prevBox = document.getElementById(id + '-prev');
    const prevImg = document.getElementById(id + '-img');
    const prevTxt = document.getElementById(id + '-prev-txt');

    function clearPreview_(errMsg) {
      currentVal = '';
      if (fileEl) fileEl.value = '';
      if (typeof onDataUrl === 'function') onDataUrl('');
      if (prevBox) prevBox.classList.remove('show');
      if (prevImg) prevImg.src = '';
      if (stEl) {
        stEl.innerHTML = errMsg
          ? '<div class="ktp-err-box"><strong>✕ ' + GS.esc(errMsg) + '</strong></div>'
          : '';
      }
    }

    function applyCandidate_(dataUrl, label) {
      if (typeof opts.onValidate === 'function') {
        currentVal = '';
        if (prevBox && prevImg && prevTxt) {
          if (String(dataUrl).startsWith('data:image/')) {
            prevImg.src = dataUrl;
            prevImg.style.display = 'block';
          }
          prevTxt.innerHTML = '<strong>' + GS.esc(label) + '</strong><br><span style="color:var(--primary);font-weight:600">⏳ Memeriksa keaslian e-KTP dengan AI...</span>';
          prevBox.classList.add('show');
        }
        if (stEl) stEl.innerHTML = '<strong style="color:var(--primary)">⏳ Memindai &amp; memverifikasi foto e-KTP...</strong>';
        return Promise.resolve(opts.onValidate(dataUrl)).then(function (v) {
          if (v && v.valid) {
            currentVal = dataUrl;
            if (typeof onDataUrl === 'function') onDataUrl(dataUrl);
            const okTxt = v.message || (label + ' terverifikasi & siap disimpan.');
            if (stEl) stEl.innerHTML = '<strong style="color:#166534">✓ ' + GS.esc(okTxt) + '</strong>';
            if (prevTxt) prevTxt.innerHTML = '<strong>' + GS.esc(label) + '</strong><br><span style="color:#166534;font-weight:600">✓ ' + GS.esc(okTxt) + '</span>';
          } else {
            const msg = (v && v.message) || 'Foto ditolak. Wajib unggah foto e-KTP asli yang jelas.';
            clearPreview_(msg);
            GS.toast(msg, 'error');
          }
        }).catch(function () {
          const msg = 'Gagal memverifikasi foto KTP. Silakan coba lagi.';
          clearPreview_(msg);
          GS.toast(msg, 'error');
        });
      }

      currentVal = dataUrl;
      if (typeof onDataUrl === 'function') onDataUrl(dataUrl);
      if (stEl) stEl.innerHTML = '<strong style="color:#166534">✓ ' + GS.esc(label) + ' siap disimpan.</strong>';
      if (prevBox && prevImg && prevTxt) {
        if (String(dataUrl).startsWith('data:image/')) {
          prevImg.src = dataUrl;
          prevImg.style.display = 'block';
        } else {
          prevImg.style.display = 'none';
        }
        prevTxt.innerHTML = '<strong>' + GS.esc(label) + '</strong><br><span class="text-muted">Siap diunggah saat Anda klik Simpan.</span>';
        prevBox.classList.add('show');
      }
      return Promise.resolve();
    }

    if (btnFile && fileEl) btnFile.onclick = function () { fileEl.click(); };
    if (fileEl) {
      fileEl.onchange = function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        if (stEl) stEl.textContent = 'Memproses berkas...';
        pendingJob = GS.compressImage(f, maxW, quality).then(function (dataUrl) {
          return applyCandidate_(dataUrl, f.name);
        });
      };
    }
    if (btnCam) {
      btnCam.onclick = function () {
        GS.openCameraModal(function (dataUrl, label) {
          pendingJob = applyCandidate_(dataUrl, label || 'Foto Kamera');
        }, {
          title: opts.cameraTitle || 'Ambil Foto Kamera',
          facingMode: opts.facingMode || 'environment',
          guideFrame: opts.guideFrame || '',
          maxW: maxW,
          quality: quality
        });
      };
    }

    return {
      waitReady: function () { return pendingJob; },
      getValue: function () { return currentVal; },
      clear: clearPreview_
    };
  };

  // ==========================================================================
  // AUTO TOGGLE MATA PASSWORD (Otomatis aktif di semua input type="password")
  // ==========================================================================
  function enhancePasswordInputs_(root) {
    const inputs = (root || document).querySelectorAll('input[type="password"]:not([data-pw-ready])');
    inputs.forEach(function (inp) {
      inp.setAttribute('data-pw-ready', '1');
      if (!inp.parentNode) return;
      const wrap = document.createElement('div');
      wrap.className = 'pw-wrap';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pw-toggle';
      btn.title = 'Tampilkan kata sandi';
      btn.setAttribute('aria-label', 'Tampilkan kata sandi');
      btn.innerHTML = GS.icon('eye', 17);
      btn.onclick = function () {
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.innerHTML = GS.icon(show ? 'eyeOff' : 'eye', 17);
        btn.title = show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';
        btn.setAttribute('aria-label', btn.title);
      };
      wrap.appendChild(btn);
    });
  }

  function initPwToggle_() {
    enhancePasswordInputs_(document);
    if (typeof MutationObserver !== 'undefined' && document.body) {
      const obs = new MutationObserver(function () { enhancePasswordInputs_(document); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPwToggle_);
  } else {
    initPwToggle_();
  }

  // ==========================================================================
  // KUNCI ANTI-ZOOM MOBILE (iOS Safari & Android Chrome — Seperti Aplikasi Native)
  // ==========================================================================
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evName) {
    document.addEventListener(evName, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  let _lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    const now = Date.now();
    if (now - _lastTouchEnd <= 280) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && tag !== 'CANVAS') {
        e.preventDefault();
      }
    }
    _lastTouchEnd = now;
  }, { passive: false });

  // ==========================================================================
  // PWA INSTALLER (SHORTCUT APLIKASI DI SEMUA HP: ANDROID, IPHONE & DESKTOP)
  // ==========================================================================
  let _deferredPwaPrompt = null;
  const PWA_DISMISS_KEY = 'gs_pwa_dismiss_ts';

  GS.isStandaloneApp = function () {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  };

  function isIosDevice_() {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function hidePwaBanner_(remember) {
    const root = document.getElementById('pwa-install-root');
    if (root) root.innerHTML = '';
    if (remember) {
      try { localStorage.setItem(PWA_DISMISS_KEY, String(Date.now())); } catch (e) {}
    }
  }

  function showPwaBanner_() {
    if (GS.isStandaloneApp()) return;
    try {
      const last = Number(localStorage.getItem(PWA_DISMISS_KEY) || 0);
      if (last && (Date.now() - last) < 5 * 86400000) return;
    } catch (e) {}
    const root = document.getElementById('pwa-install-root');
    if (!root || root.innerHTML) return;

    const isIos = isIosDevice_();
    if (!_deferredPwaPrompt && !isIos) return;

    root.innerHTML =
      '<div class="pwa-banner" role="region" aria-label="Pasang Aplikasi Grand Sujiva">' +
        '<img src="assets/icon-192.png" alt="Grand Sujiva" class="pwa-banner-ico">' +
        '<div class="pwa-banner-txt">' +
          '<div class="pwa-banner-title">Pasang Aplikasi Grand Sujiva</div>' +
          '<div class="pwa-banner-sub">' + (isIos ? 'Buka langsung dari Layar Utama iPhone seperti aplikasi.' : 'Tambahkan ke layar utama HP — buka 1 klik tanpa browser.') + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-gold btn-sm" id="btn-pwa-go">' + (isIos ? 'Cara Pasang' : 'Pasang') + '</button>' +
        '<button type="button" class="pwa-banner-x" id="btn-pwa-x" aria-label="Tutup">&times;</button>' +
      '</div>';

    document.getElementById('btn-pwa-x').onclick = function () { hidePwaBanner_(true); };
    document.getElementById('btn-pwa-go').onclick = function () { GS.promptInstallApp(); };
  }

  GS.promptInstallApp = async function () {
    if (GS.isStandaloneApp()) {
      return GS.toast('Aplikasi Grand Sujiva sudah terpasang & sedang dibuka langsung!', 'success');
    }
    if (_deferredPwaPrompt) {
      try {
        _deferredPwaPrompt.prompt();
        const choice = await _deferredPwaPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          GS.toast('Aplikasi Grand Sujiva sedang dipasang ke layar utama HP Anda!', 'success');
          hidePwaBanner_(false);
        }
        _deferredPwaPrompt = null;
        return;
      } catch (e) {}
    }

    const isIos = isIosDevice_();
    GS.openModal(
      'Pasang Shortcut Aplikasi Grand Sujiva',
      (isIos
        ? '<div style="font-size:13.5px;line-height:1.6">' +
            '<p style="margin:0 0 12px">Ikuti 3 langkah cepat di <strong>Safari iPhone / iPad</strong> agar Grand Sujiva muncul sebagai ikon aplikasi di layar utama:</p>' +
            '<ol style="padding-left:18px;margin:0;display:flex;flex-direction:column;gap:10px">' +
              '<li>Ketuk tombol <strong>Bagikan (Share)</strong> <strong>⬆️</strong> (ikon kotak dengan panah ke atas) di bagian bawah Safari.</li>' +
              '<li>Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama</strong> (<em>Add to Home Screen</em>).</li>' +
              '<li>Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas — ikon <strong>Grand Sujiva</strong> langsung muncul di layar utama HP Anda!</li>' +
            '</ol>' +
          '</div>'
        : '<div style="font-size:13.5px;line-height:1.6">' +
            '<p style="margin:0 0 12px">Ikuti langkah cepat berikut di <strong>Chrome / Browser HP Anda</strong> agar Grand Sujiva muncul seperti aplikasi di layar utama:</p>' +
            '<ol style="padding-left:18px;margin:0;display:flex;flex-direction:column;gap:10px">' +
              '<li>Ketuk menu <strong>titik tiga (⋮)</strong> di pojok kanan atas browser.</li>' +
              '<li>Pilih <strong>Tambahkan ke layar utama</strong> (<em>Add to Home screen</em>) atau <strong>Instal aplikasi</strong>.</li>' +
              '<li>Ketuk <strong>Instal / Tambah</strong> — ikon <strong>Grand Sujiva</strong> langsung tampil di layar HP dan terbuka layar penuh!</li>' +
            '</ol>' +
          '</div>'),
      '<button type="button" class="btn btn-primary" onclick="GS.closeModal()">Mengerti</button>'
    );
  };

  if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    _deferredPwaPrompt = e;
    setTimeout(showPwaBanner_, 1800);
  });
  window.addEventListener('appinstalled', function () {
    _deferredPwaPrompt = null;
    hidePwaBanner_(false);
    GS.toast('Aplikasi Grand Sujiva berhasil dipasang di layar utama!', 'success');
  });
  if (isIosDevice_() && !GS.isStandaloneApp()) {
    window.addEventListener('load', function () { setTimeout(showPwaBanner_, 2500); });
  }

  // ==========================================================================
  // FLOATING SCROLL-TO-TOP BUTTON (Muncul otomatis saat scroll > 320px)
  // ==========================================================================
  (function initScrollTopBtn_() {
    function mount_() {
      if (document.getElementById('scroll-top-btn')) return;
      const btn = document.createElement('button');
      btn.id = 'scroll-top-btn';
      btn.type = 'button';
      btn.className = 'scroll-top-btn';
      btn.setAttribute('aria-label', 'Kembali ke atas');
      btn.setAttribute('title', 'Kembali ke atas');
      btn.innerHTML = GS.icon('arrowUp', 22);
      btn.onclick = function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      document.body.appendChild(btn);

      function toggle_() {
        const y = window.scrollY || document.documentElement.scrollTop || 0;
        btn.classList.toggle('show', y > 320);
      }
      window.addEventListener('scroll', toggle_, { passive: true });
      window.addEventListener('hashchange', toggle_);
      toggle_();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount_);
    else mount_();
  })();

  // ==========================================================================
  // WEBAUTHN / PASSKEY — LOGIN BIOMETRIK (FACE ID / TOUCH ID / SIDIK JARI)
  // ==========================================================================
  const PK_LOCAL_KEY = 'gs_passkey_local_v1';

  function pkBufToB64u_(buf) {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function pkB64uToBuf_(b64u) {
    const s = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = s + '==='.slice(0, (4 - (s.length % 4)) % 4);
    const bin = atob(pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function pkFindPattern_(bytes, pat, start) {
    for (let i = start || 0; i <= bytes.length - pat.length; i++) {
      let ok = true;
      for (let j = 0; j < pat.length; j++) {
        if (bytes[i + j] !== pat[j]) { ok = false; break; }
      }
      if (ok) return i;
    }
    return -1;
  }

  function pkExtractAuthData_(resp) {
    if (typeof resp.getAuthenticatorData === 'function') {
      const ad = resp.getAuthenticatorData();
      if (ad && ad.byteLength >= 37) return new Uint8Array(ad);
    }
    // Fallback parsing dari attestationObject CBOR (cari key teks "authData" = 0x68 + ASCII)
    if (resp.attestationObject) {
      const raw = new Uint8Array(resp.attestationObject);
      const key = [0x68, 0x61, 0x75, 0x74, 0x68, 0x44, 0x61, 0x74, 0x61];
      const pos = pkFindPattern_(raw, key, 0);
      if (pos !== -1) {
        let p = pos + key.length;
        const head = raw[p++];
        const major = head >> 5;
        const ai = head & 0x1F;
        if (major === 2) {
          let len = ai;
          if (ai === 24) len = raw[p++];
          else if (ai === 25) { len = (raw[p] << 8) | raw[p + 1]; p += 2; }
          if (len >= 37 && p + len <= raw.length) return raw.slice(p, p + len);
        }
      }
    }
    return null;
  }

  function pkExtractP256Raw_(resp, authData) {
    // Metode A: WebAuthn Level 2 getPublicKey() -> SPKI DER (91 byte untuk P-256, 65 byte terakhir = 0x04||X||Y)
    if (typeof resp.getPublicKey === 'function') {
      try {
        const spkiBuf = resp.getPublicKey();
        if (spkiBuf && spkiBuf.byteLength >= 65) {
          const spki = new Uint8Array(spkiBuf);
          const raw65 = spki.slice(spki.length - 65);
          if (raw65[0] === 0x04) return raw65;
        }
      } catch (e) {}
    }
    // Metode B (Fallback): ekstrak X (-2: 0x21 0x58 0x20) & Y (-3: 0x22 0x58 0x20) dari COSE key dalam authData
    if (authData && authData.length > 55 && (authData[32] & 0x40)) {
      const credIdLen = (authData[53] << 8) | authData[54];
      const coseStart = 55 + credIdLen;
      const xPos = pkFindPattern_(authData, [0x21, 0x58, 0x20], coseStart);
      const yPos = pkFindPattern_(authData, [0x22, 0x58, 0x20], coseStart);
      if (xPos !== -1 && yPos !== -1 && xPos + 35 <= authData.length && yPos + 35 <= authData.length) {
        const out = new Uint8Array(65);
        out[0] = 0x04;
        out.set(authData.slice(xPos + 3, xPos + 35), 1);
        out.set(authData.slice(yPos + 3, yPos + 35), 33);
        return out;
      }
    }
    return null;
  }

  function pkGetLocal_() {
    try {
      const arr = JSON.parse(localStorage.getItem(PK_LOCAL_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter(function (x) { return x && x.id; }) : [];
    } catch (e) { return []; }
  }

  function pkSaveLocal_(arr) {
    try { localStorage.setItem(PK_LOCAL_KEY, JSON.stringify((arr || []).slice(0, 8))); } catch (e) {}
  }

  let _pkPrefetch = null;
  let _pkPrefetchPromise = null;

  GS.Passkey = {
    isSupported: function () {
      return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
    },
    isPlatformAvailable: async function () {
      if (!this.isSupported()) return false;
      try {
        if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
          return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        }
      } catch (e) {}
      return true;
    },
    getDeviceLabel: function () {
      const ua = navigator.userAgent || '';
      if (/iPhone/i.test(ua)) return 'iPhone (Face ID / Touch ID)';
      if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad (Face ID / Touch ID)';
      if (/Android/i.test(ua)) return 'Android (Sidik Jari / Wajah)';
      if (/Macintosh|Mac OS/i.test(ua)) return 'Mac (Touch ID)';
      if (/Windows/i.test(ua)) return 'Windows (Windows Hello)';
      return 'Perangkat Biometrik';
    },
    getLocalCreds: function () {
      const host = location.hostname;
      return pkGetLocal_().filter(function (c) { return !c.rpId || c.rpId === host; });
    },
    rememberLocal: function (id, label, username) {
      if (!id) return;
      const list = pkGetLocal_().filter(function (c) { return c.id !== id; });
      list.unshift({ id: id, label: label || this.getDeviceLabel(), username: username || '', rpId: location.hostname, at: Date.now() });
      pkSaveLocal_(list);
    },
    forgetLocal: function (id) {
      pkSaveLocal_(pkGetLocal_().filter(function (c) { return c.id !== id; }));
    },
    prefetchLogin: function () {
      if (!this.isSupported()) return;
      const localIds = this.getLocalCreds().map(function (c) { return c.id; });
      if (!localIds.length) return;
      if (_pkPrefetch && (Date.now() - _pkPrefetch.at) < 120000) return;
      if (_pkPrefetchPromise) return;
      _pkPrefetchPromise = GS.api('passkeyLoginOptions', {
        rpId: location.hostname,
        origin: location.origin,
        identifier: '',
        knownIds: localIds
      }).then(function (res) {
        if (res && res.success && res.data) {
          _pkPrefetch = { data: res.data, at: Date.now() };
        }
      }).catch(function () {}).finally(function () {
        _pkPrefetchPromise = null;
      });
    },
    register: async function (customLabel) {
      if (!this.isSupported()) {
        return { success: false, message: 'Browser/perangkat ini belum mendukung login Face ID / Sidik Jari (wajib HTTPS).' };
      }
      const rpId = location.hostname;
      const origin = location.origin;
      const optRes = await GS.api('passkeyRegOptions', { rpId: rpId, origin: origin });
      if (!optRes || !optRes.success || !optRes.data) {
        return { success: false, message: (optRes && optRes.message) || 'Gagal memulai pendaftaran biometrik.' };
      }
      const o = optRes.data;
      const pubKeyOpt = {
        challenge: pkB64uToBuf_(o.challenge),
        rp: { id: o.rp.id, name: o.rp.name || 'Grand Sujiva' },
        user: {
          id: pkB64uToBuf_(o.user.id),
          name: o.user.name,
          displayName: o.user.displayName
        },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required'
        },
        hints: ['client-device'],
        excludeCredentials: (o.excludeIds || []).map(function (id) {
          return { type: 'public-key', id: pkB64uToBuf_(id), transports: ['internal'] };
        }),
        timeout: 60000,
        attestation: 'none'
      };

      let cred;
      try {
        cred = await navigator.credentials.create({ publicKey: pubKeyOpt });
      } catch (err) {
        if (err && err.name === 'NotAllowedError') return { success: false, message: 'Verifikasi Face ID / Sidik Jari dibatalkan atau waktu habis.' };
        if (err && err.name === 'InvalidStateError') return { success: false, message: 'Perangkat ini sudah pernah didaftarkan untuk akun Anda.' };
        return { success: false, message: 'Perangkat tidak mendukung Face ID / Sidik Jari: ' + (err && err.message ? err.message : String(err)) };
      }
      if (!cred || !cred.response) return { success: false, message: 'Gagal membuat kunci biometrik pada perangkat.' };

      const authData = pkExtractAuthData_(cred.response);
      const pubRaw = pkExtractP256Raw_(cred.response, authData);
      if (!authData || !pubRaw) {
        return { success: false, message: 'Gagal membaca kunci publik ES256 dari browser. Pastikan Safari/Chrome versi terbaru.' };
      }

      const credId = pkBufToB64u_(cred.rawId);
      const label = String(customLabel || this.getDeviceLabel()).trim().slice(0, 60);
      const finRes = await GS.api('passkeyRegFinish', {
        challengeId: o.challengeId,
        credentialId: credId,
        clientDataJSON: pkBufToB64u_(cred.response.clientDataJSON),
        authenticatorData: pkBufToB64u_(authData),
        publicKeyRaw: pkBufToB64u_(pubRaw),
        label: label
      });
      if (finRes && finRes.success) {
        this.rememberLocal(credId, label, o.user.name);
      }
      return finRes;
    },
    login: async function (identifier) {
      if (!this.isSupported()) {
        return { success: false, message: 'Browser/perangkat ini belum mendukung login Face ID / Sidik Jari.' };
      }
      const rpId = location.hostname;
      const origin = location.origin;
      const localIds = this.getLocalCreds().map(function (c) { return c.id; });
      const idf = String(identifier || '').trim();

      // Gunakan challenge yang sudah di-prefetch agar navigator.credentials.get langsung jalan 0ms di dalam gestur klik!
      let o = null;
      if (!idf && _pkPrefetch && (Date.now() - _pkPrefetch.at) < 145000) {
        o = _pkPrefetch.data;
        _pkPrefetch = null;
      } else {
        _pkPrefetch = null;
        const optRes = await GS.api('passkeyLoginOptions', {
          rpId: rpId,
          origin: origin,
          identifier: idf,
          knownIds: localIds
        });
        if (!optRes || !optRes.success || !optRes.data) {
          return { success: false, message: (optRes && optRes.message) || 'Gagal memulai login biometrik.' };
        }
        o = optRes.data;
      }

      const getOpt = {
        challenge: pkB64uToBuf_(o.challenge),
        rpId: o.rpId || rpId,
        userVerification: 'required',
        hints: ['client-device'],
        timeout: 60000
      };
      if (Array.isArray(o.allowIds) && o.allowIds.length) {
        getOpt.allowCredentials = o.allowIds.map(function (id) {
          return { type: 'public-key', id: pkB64uToBuf_(id), transports: ['internal'] };
        });
      }

      let assertion;
      try {
        assertion = await navigator.credentials.get({ publicKey: getOpt });
      } catch (err) {
        // Siapkan ulang prefetch untuk percobaan berikutnya
        this.prefetchLogin();
        if (err && err.name === 'NotAllowedError') {
          return { success: false, message: localIds.length ? 'Verifikasi Face ID / Sidik Jari dibatalkan.' : 'Belum ada Face ID / Sidik Jari terdaftar di perangkat ini. Masuk dulu pakai sandi lalu aktifkan di tombol Face ID.' };
        }
        return { success: false, message: 'Login biometrik gagal: ' + (err && err.message ? err.message : String(err)) };
      }
      if (!assertion || !assertion.response) return { success: false, message: 'Respons biometrik tidak valid.' };

      const credId = pkBufToB64u_(assertion.rawId);
      const verRes = await GS.api('passkeyLoginVerify', {
        challengeId: o.challengeId,
        credentialId: credId,
        clientDataJSON: pkBufToB64u_(assertion.response.clientDataJSON),
        authenticatorData: pkBufToB64u_(assertion.response.authenticatorData),
        signature: pkBufToB64u_(assertion.response.signature)
      });
      if (verRes && verRes.success && verRes.data && verRes.data.user) {
        const u = verRes.data.user;
        this.rememberLocal(credId, this.getDeviceLabel(), u.username || u.email || u.nama_lengkap);
      } else {
        if (verRes && verRes.code === 'NO_PASSKEY') this.forgetLocal(credId);
        this.prefetchLogin();
      }
      return verRes;
    }
  };

  GS.addMonthsYMD = function (ymd, months) {
    const m = String(ymd || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(ymd || '');
    const y = Number(m[1]), mo = Number(m[2]) - 1, day = Number(m[3]);
    const targetMo = mo + (Number(months) || 1);
    const d = new Date(Date.UTC(y, targetMo, 1, 12, 0, 0));
    const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12, 0, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, lastDay));
    return d.toISOString().slice(0, 10);
  };

  // ============================================================================
  // TUR PANDUAN SPOTLIGHT INTERAKTIF (10 LANGKAH — MENYOROT TIAP BAGIAN)
  // ============================================================================
  GS.startTour = function (force) {
    if (!force) {
      try { if (localStorage.getItem('gs_tour_done_v2') === '1') return; } catch (e) {}
    }
    if (document.getElementById('gs-tour-root')) return;

    const userName = (GS.state && GS.state.auth && GS.state.auth.user && GS.state.auth.user.nama_lengkap)
      ? String(GS.state.auth.user.nama_lengkap).trim().split(/\s+/)[0]
      : 'Penghuni';

    const rawSteps = [
      {
        selector: null,
        title: 'Selamat datang, ' + userName + '! 👋',
        desc: 'Ikuti tur singkat (±1 menit) untuk mengenal letak & fungsi setiap menu di Portal Grand Sujiva. Kami akan menyorot tiap bagiannya langsung di layar Anda.'
      },
      {
        selector: '[data-tour="res-kpi"]',
        title: 'Ringkasan Hunian Anda 🏠',
        desc: 'Di sini tampil 3 info terpenting secara real-time: nomor kamar aktif, sisa masa sewa & kontrak berjalan, serta total tagihan yang belum lunas.'
      },
      {
        selector: '#card-econtract',
        title: 'E-Kontrak & Tata Tertib Digital 📝',
        desc: 'Setelah booking atau pengajuan disetujui Admin, baca tata tertib dan bubuhkan tanda tangan digital di kotak ini untuk membuka seluruh menu portal.'
      },
      {
        selector: '[data-tour="menu-tagihan"]',
        inSidebar: true,
        title: 'Tagihan & Kwitansi QR 🧾',
        desc: 'Cek tagihan sewa bulanan, pelunasan DP, atau cicilan Anda di sini. Anda bisa langsung unggah bukti transfer dan mengunduh kwitansi resmi ber-QR.'
      },
      {
        selector: '[data-tour="menu-booking"]',
        inSidebar: true,
        title: 'Booking & Survey Saya 📅',
        desc: 'Pantau seluruh riwayat pengajuan jadwal survey lokasi, pesanan kamar online, hingga pengajuan penghuni lama (offline) dalam satu tempat.'
      },
      {
        selector: '[data-tour="menu-profil"]',
        inSidebar: true,
        title: 'Profil & Verifikasi e-KTP 🪪',
        desc: 'Lengkapi foto profil, unggah e-KTP asli (otomatis dipindai AI untuk keamanan kos putri), kontak darurat wali, dan data kendaraan Anda di menu ini.'
      },
      {
        selector: '[data-tour="menu-keluhan"]',
        inSidebar: true,
        title: 'Keluhan Fasilitas & Masukan 🔧',
        desc: 'Ada kendala AC, WiFi, atau air di kamar? Laporkan langsung lewat menu Keluhan Fasilitas atau kirim saran lewat Masukan Pengembangan.'
      },
      {
        selector: '[data-tour="menu-perpanjangan"]',
        inSidebar: true,
        title: 'Perpanjang Sewa / Check-out 🔄',
        desc: 'Menjelang masa sewa berakhir, ajukan perpanjangan kamar (tarif flat tetap) atau konfirmasi rencana pindah (check-out) secara praktis di sini.'
      },
      {
        selector: '[data-tour="menu-katalog"]',
        inSidebar: true,
        title: 'Lihat Katalog 42 Kamar 🏢',
        desc: 'Klik menu ini kapan saja untuk melihat denah & ketersediaan 42 kamar Grand Sujiva (Tipe A, B, C), foto tiap kamar, dan promo terbaru.'
      },
      {
        selector: '[data-tour="topbar-actions"]',
        title: 'Aksi Cepat & Keamanan Akun 🔐',
        desc: 'Gunakan tombol di pojok kanan atas untuk chat WhatsApp langsung ke Bu Ella, mengaktifkan login cepat Face ID / Sidik Jari, ubah sandi, atau segarkan data.'
      }
    ];

    // Saring hanya langkah yang cocok (langkah intro selalu masuk; langkah ber-selector masuk jika ada di DOM atau berada di sidebar)
    const steps = rawSteps.filter(function (s) {
      if (!s.selector) return true;
      return !!document.querySelector(s.selector);
    });
    if (!steps.length) return;

    let idx = 0;
    const root = document.createElement('div');
    root.id = 'gs-tour-root';
    root.style.cssText = 'position:fixed;inset:0;z-index:9998;pointer-events:none;';

    // 4 panel penutup gelap agar area target tetap 100% terang & tajam
    const panelStyle = 'position:fixed;background:rgba(10,36,28,0.68);transition:all 0.22s ease;pointer-events:auto;';
    const pTop = document.createElement('div'); pTop.style.cssText = panelStyle;
    const pBot = document.createElement('div'); pBot.style.cssText = panelStyle;
    const pLeft = document.createElement('div'); pLeft.style.cssText = panelStyle;
    const pRight = document.createElement('div'); pRight.style.cssText = panelStyle;

    // Bingkai sorotan bercahaya di sekeliling target
    const ring = document.createElement('div');
    ring.style.cssText = 'position:fixed;border:2.5px solid #D4A853;border-radius:12px;box-shadow:0 0 0 4px rgba(212,168,83,0.28),0 8px 28px rgba(0,0,0,0.32);transition:all 0.22s ease;pointer-events:none;display:none;z-index:9999;';

    // Kartu popover tur
    const card = document.createElement('div');
    card.style.cssText = 'position:fixed;background:#0D3B2E;color:#F8FAFC;border:1.5px solid rgba(212,168,83,0.6);border-radius:16px;width:350px;max-width:calc(100vw - 24px);padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,0.45);z-index:10000;pointer-events:auto;transition:top 0.22s ease,left 0.22s ease;';

    root.appendChild(pTop);
    root.appendChild(pBot);
    root.appendChild(pLeft);
    root.appendChild(pRight);
    root.appendChild(ring);
    root.appendChild(card);
    document.body.appendChild(root);

    function setFullDim() {
      pTop.style.cssText = panelStyle + 'top:0;left:0;right:0;bottom:0;backdrop-filter:blur(2px);';
      pBot.style.display = 'none';
      pLeft.style.display = 'none';
      pRight.style.display = 'none';
      ring.style.display = 'none';
    }

    function positionCardCenter() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cw = Math.min(370, vw - 24);
      card.style.width = cw + 'px';
      const ch = card.offsetHeight || 200;
      card.style.left = Math.max(12, Math.round((vw - cw) / 2)) + 'px';
      card.style.top = Math.max(12, Math.round((vh - ch) / 2)) + 'px';
    }

    function positionSpotlight(el) {
      const pad = 6;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const top = Math.max(0, r.top - pad);
      const left = Math.max(0, r.left - pad);
      const right = Math.min(vw, r.right + pad);
      const bottom = Math.min(vh, r.bottom + pad);
      const w = Math.max(0, right - left);
      const h = Math.max(0, bottom - top);

      pTop.style.cssText = panelStyle + 'top:0;left:0;width:100vw;height:' + top + 'px;';
      pBot.style.cssText = panelStyle + 'top:' + bottom + 'px;left:0;width:100vw;height:' + Math.max(0, vh - bottom) + 'px;';
      pLeft.style.cssText = panelStyle + 'top:' + top + 'px;left:0;width:' + left + 'px;height:' + h + 'px;';
      pRight.style.cssText = panelStyle + 'top:' + top + 'px;left:' + right + 'px;width:' + Math.max(0, vw - right) + 'px;height:' + h + 'px;';

      ring.style.display = 'block';
      ring.style.top = top + 'px';
      ring.style.left = left + 'px';
      ring.style.width = w + 'px';
      ring.style.height = h + 'px';

      // Posisikan kartu popover di dekat elemen tanpa keluar layar
      const cw = Math.min(350, vw - 24);
      card.style.width = cw + 'px';
      const ch = card.offsetHeight || 190;
      const gap = 14;
      let cx, cy;

      if (vw > 768 && left < 280 && w < 320 && (right + gap + cw <= vw - 12)) {
        // Elemen di sidebar kiri desktop → taruh kartu di sebelah kanan elemen
        cx = right + gap;
        cy = Math.min(Math.max(12, top - 10), vh - ch - 12);
      } else if (bottom + gap + ch <= vh - 12) {
        // Muat di bawah elemen
        cx = Math.min(Math.max(12, left), vw - cw - 12);
        cy = bottom + gap;
      } else if (top - gap - ch >= 12) {
        // Muat di atas elemen
        cx = Math.min(Math.max(12, left), vw - cw - 12);
        cy = top - gap - ch;
      } else {
        // Fallback aman di bawah layar
        cx = Math.max(12, Math.round((vw - cw) / 2));
        cy = Math.max(12, vh - ch - 16);
      }
      card.style.left = Math.round(cx) + 'px';
      card.style.top = Math.round(cy) + 'px';
    }

    function updatePosition() {
      const s = steps[idx];
      if (!s || !s.selector) {
        setFullDim();
        positionCardCenter();
        return;
      }
      const el = document.querySelector(s.selector);
      if (!el) {
        setFullDim();
        positionCardCenter();
        return;
      }
      positionSpotlight(el);
    }

    function onKey(e) {
      if (e.key === 'Escape') closeTour();
      else if (e.key === 'ArrowRight') {
        if (idx >= steps.length - 1) closeTour();
        else { idx++; renderStep(); }
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        idx--; renderStep();
      }
    }

    function closeTour() {
      try { localStorage.setItem('gs_tour_done_v2', '1'); } catch (e) {}
      try { localStorage.setItem('gs_tour_done_v1', '1'); } catch (e) {}
      if (window.innerWidth <= 900 && GS.toggleSidebar) GS.toggleSidebar(false);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('keydown', onKey);
      if (root.parentNode) root.parentNode.removeChild(root);
    }

    function renderStep() {
      const s = steps[idx];
      const isFirst = idx === 0;
      const isLast = idx === steps.length - 1;
      const dots = steps.map(function (_, i) {
        return '<span style="width:' + (i === idx ? '16px' : '6px') + ';height:6px;border-radius:999px;background:' + (i === idx ? '#D4A853' : 'rgba(255,255,255,0.22)') + ';transition:all 0.2s"></span>';
      }).join('');

      card.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">' +
          '<div style="font-size:11px;font-weight:700;letter-spacing:0.07em;color:#D4A853;text-transform:uppercase">LANGKAH ' + (idx + 1) + ' DARI ' + steps.length + '</div>' +
          '<div style="display:flex;gap:4px;align-items:center">' + dots + '</div>' +
        '</div>' +
        '<div style="font-size:16.5px;font-weight:700;margin-bottom:8px;line-height:1.35;color:#FFFFFF">' + GS.esc(s.title) + '</div>' +
        '<p style="font-size:13px;color:rgba(241,245,249,0.85);margin:0 0 16px;line-height:1.55">' + GS.esc(s.desc) + '</p>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
          '<button type="button" id="gs-tour-skip" style="background:none;border:none;color:rgba(241,245,249,0.68);font-size:13px;font-weight:600;cursor:pointer;padding:6px 4px">Lewati</button>' +
          '<div style="display:flex;gap:8px">' +
            (!isFirst ? '<button type="button" id="gs-tour-prev" style="background:rgba(255,255,255,0.1);color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:8px;padding:7px 12px;font-size:12.5px;font-weight:600;cursor:pointer">← Kembali</button>' : '') +
            '<button type="button" id="gs-tour-next" style="background:#D4A853;color:#0B261E;border:none;border-radius:8px;padding:7px 15px;font-size:12.5px;font-weight:700;cursor:pointer">' + (isFirst ? 'Mulai Tur' : (isLast ? 'Selesai ✓' : 'Lanjut →')) + '</button>' +
          '</div>' +
        '</div>';

      document.getElementById('gs-tour-skip').onclick = closeTour;
      const prevBtn = document.getElementById('gs-tour-prev');
      if (prevBtn) prevBtn.onclick = function () { if (idx > 0) { idx--; renderStep(); } };
      document.getElementById('gs-tour-next').onclick = function () {
        if (isLast) closeTour();
        else { idx++; renderStep(); }
      };

      const isMobile = window.innerWidth <= 900;
      if (isMobile && GS.toggleSidebar) {
        GS.toggleSidebar(!!s.inSidebar);
      }

      if (s.selector) {
        const el = document.querySelector(s.selector);
        if (el) {
          try { el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } catch (e) {}
          setTimeout(updatePosition, isMobile ? 280 : 120);
          return;
        }
      }
      setTimeout(updatePosition, 20);
    }

    pTop.onclick = pBot.onclick = pLeft.onclick = pRight.onclick = closeTour;
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('keydown', onKey);
    renderStep();
  };
})(window.GS);
