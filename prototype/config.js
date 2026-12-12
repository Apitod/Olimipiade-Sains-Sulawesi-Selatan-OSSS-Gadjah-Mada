/**
 * Konfigurasi prototipe OSSS 2027.
 *
 * Untuk memakai Midtrans sandbox sungguhan:
 *   1. jalankan server/  (lihat server/README.md)
 *   2. isi midtransClientKey di bawah dengan Client Key sandbox (SB-Mid-client-...)
 *
 * Kalau midtransClientKey dikosongkan, prototipe memakai MODE SIMULASI:
 * pembayaran tetap bisa diselesaikan dan kode peserta tetap terbit.
 */
window.OSSS_CONFIG = {
  apiBase: 'http://127.0.0.1:8787',
  midtransClientKey: '',
  midtransEnv: 'sandbox',      // 'sandbox' | 'production'
  price: 20000
};
