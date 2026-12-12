/**
 * ============================================================================
 * GRAND SUJIVA — KONFIGURASI FRONTEND BERSIH (Aturan R11)
 * PENTING: Dilarang menaruh token, API key, kata sandi, atau rahasia di file ini.
 * File ini HANYA menyimpan URL Web App Google Apps Script (/exec) dan aset publik.
 * ============================================================================
 */
window.GRAND_SUJIVA_CONFIG = {
  // Ganti nilai di bawah dengan URL Web App GAS hasil Deploy (/exec) Anda.
  // Selama masih berisi placeholder ini, aplikasi berjalan otomatis dalam
  // "Mode Pratinjau Lokal" agar Anda dapat menguji seluruh 42 kamar & 16 menu Admin secara instan.
  GAS_URL: 'https://script.google.com/macros/s/AKfycbzYhyKLRzITAxTgTdF42Ord2QpkjDPXwFfJb-R3cy9kGUOrhmX89kB2ErObAS-nqb3V/exec',

  // Fitur sementara: tombol "Edit Nominal" di menu Tagihan. Ubah ke false untuk menonaktifkan.
  FITUR_EDIT_NOMINAL: true,

  APP_NAME: 'GRAND SUJIVA',
  APP_TAGLINE: 'Kos Putri Eksklusif Malang',
  CACHE_NAMESPACE: 'grand_sujiva:v2:',
  DEFAULT_HERO_IMG: 'https://lh3.googleusercontent.com/aida/ALJJyrBqDClGIgbz8CDnfEaAhY49qL5KuCS7uNxcTuIWhv0v3bG0jcOWrByX4FbPDkOtzxUv4_-s0otJ_lVYL7n6AX4k5Sn1OBKflXBFZRFFXjKJjsnmVx7fkKq2EVztqeKwrCxnsaSe9eez9XNlZv5Nrmy0XGgNoU3FOuDRZtPUxx8Kh-n9m06pbi-NLfLMSHKCW2DTUQoQO15tU7bcegMxf1DEnKPCl6raxw0NtcZ5dU2bstJoGLg',
  DEFAULT_ROOM_IMGS: [
    'https://lh3.googleusercontent.com/aida/ALJJyrB6GhIB4XWIwj737BVsOhEhsiyYSlm3NSr4YgxtqgxjrcKaCI5mml0LFkQQdilxZgCLm_4UEQGtrVZA-AM4JfKj4FECzkaKuDvV0S10bvzk9V6QbZW7FkvVIg4cqHuJkl1mSwLEC8R7PbPj20ikL6dDv3pyq1u30DLgNba6HXkdN0wHiqnncnGOGC31REmbdxONX-WE3YcqLNcmndAnwDUGomSx6NIWUnsoj-iPwYMlHTA',
    'https://lh3.googleusercontent.com/aida/ALJJyrBmu10JoIQVVrMpSm-XFUiWhgAqIiidj83N-Y6avGOkB-rwQC-f91UMR-UDx7v_cH82TmmbHz_0hCg_dD6Hrc92WgJzFeCGa11Z7OVQfN2owwfpfnfTa2UgRSwSqn9Rxry8W1jzJWXy1A0dDPnS3BWYwpOySVAAbJj_gBfJQi2pffOHV9mjevobQAHQbtvAEi8QSkJVI9V3d1vySc0LXtO9FtMccXpxSHDk11Cay28J3w0',
    'https://lh3.googleusercontent.com/aida/ALJJyrDcwCQJRcucDzPXc1lKx6kF5MCPY1Eb1WtiP6BQGKCiMUuWNO-Uf7kqHlmKBsHslbNed-wwOsc3apUKC3ue3QCUh4pUPTVeBsQo5ltBGU6u_zI3FVWRrCGevXyPDvVtbr6BjfAvYfwUrv8tUY4undxPBVAKqG1BMXN2yoFCj3-H6du1Xs6t-CXDMfwocrstHvrVzXAdJofzAbPxqy74rQb7cUpLh1kA121ewOtZs13EeQg'
  ],
  DEFAULT_PROMO_IMG: 'https://lh3.googleusercontent.com/aida/ALJJyrCTRkc6ynOEkzWk9y-JZwAO9LXcjr7IZD6pD9A2JVAsp-vw3qp28hNuUFonnSXkFI9xs4Bat4cXCWL8xLC3z7nsmw07eAk-tcAre8JiXtxICQcvn3kegakiIyP637xC8Gdlykp1oeTPm82uYx4-SfBqLHonMDWGg9sK2EKEnzs7iq8KWznB14HYSDyu7NdyJGxufSzlyu17Tyl-ufG2NBNFpdbIcwZUHxuu2Sx6AXJH0Vq3vfNh',
  DEFAULT_PLACE_IMGS: [
    'https://lh3.googleusercontent.com/aida/ALJJyrAeMzceGuZJOjye_zXPhZSfB_rdRIaUK3ci9Vb15-IjwKOvGCoRfQlNKtTHslCOfjY7BEtiZMUoJrK_jnUFbIWf6CrnRpfZKVc7AsLKceEcSESmtLmAYmra525UuBf8sd8sqh8EwUHnGLR_JIgcv6_vzF2MUuXlbhTZgqzd3uVBrMtEUl8aSntY-UB18t4j1PM5BQFADqzuIKUW_eE5D2r6SCr9hRJt7iLyIjM7LYgM-CXSck-wq7YXuQ',
    'https://lh3.googleusercontent.com/aida/ALJJyrBq3-wLyW1Ol-RCZGNWrg8Z-3kUcO2JyZryVHP6QPFdm13QDSqH0fqSLuMHEka_jdJA6n1Zwn0UTX7Zenff4g3DS1GDMHFcyAR15k7NxItybqZKJk_cGDj4655PlCRfLw4f83aJokBJBGTdMe6Iz2n2q6OpPBgBZ2705T8KYojyQd1DrivHfd-6UlJ-LJ-DjX_Ca7yoA2FeQpC9YVPNmxHGOPV55Xzn6WFhrdreQgd7u6rIQZSp4EU',
    'https://lh3.googleusercontent.com/aida/ALJJyrCTRkc6ynOEkzWk9y-JZwAO9LXcjr7IZD6pD9A2JVAsp-vw3qp28hNuUFonnSXkFI9xs4Bat4cXCWL8xLC3z7nsmw07eAk-tcAre8JiXtxICQcvn3kegakiIyP637xC8Gdlykp1oeTPm82uYx4-SfBqLHonMDWGg9sK2EKEnzs7iq8KWznB14HYSDyu7NdyJGxufSzlyu17Tyl-ufG2NBNFpdbIcwZUHxuu2Sx6AXJH0Vq3vfNh'
  ]
};
