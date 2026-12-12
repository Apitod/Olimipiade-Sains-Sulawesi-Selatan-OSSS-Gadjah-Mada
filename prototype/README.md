# OSSS 2027 — Prototipe Website Lomba

Olimpiade Sains Sulawesi Selatan 2027 · diselenggarakan oleh **Gadjah Mada**.
Peserta: **TK/RA** dan **SD/MI Kelas 1**.

Ini situs lomba, bukan aplikasi try out. Try out adalah salah satu fitur di dalamnya.

## Cara buka

```bash
cd prototype
python3 -m http.server 8765
```

| Halaman | URL | Isi |
|---|---|---|
| **Situs publik** | `http://localhost:8765/` | company profile, jadwal, hadiah, FAQ |
| **Auth** | `/auth.html` | masuk & daftar akun |
| **Dashboard peserta** | `/dashboard.html` | status, jadwal, try out, profil anak |
| **Pendaftaran + bayar** | `/daftar.html` | pilih sesi → Midtrans → kode peserta |
| **Try out / mesin ujian** | `/app.html` | mesin ujian + audio (dipakai dari dashboard) |
| **Panel panitia** | `/admin.html` | bank soal, pembayaran, auth panitia |
| **Server pembayaran** | `server/` | Midtrans Snap + webhook (Express) |

> Wajib lewat `localhost`, jangan `file://` — kamera butuh secure context.

### Akun demo

| | Email | Sandi |
|---|---|---|
| Wali / peserta | `wali@osss.id` | `osss2027` |
| Panitia | `panitia@osss.id` | `osss2027` |
| Kode undangan panitia | `OSSS2027` | |

---

## Struktur produk (3 lapis + 1 mesin)

| Lapis | Audiens | Nada visual |
|---|---|---|
| Situs publik | orang tua, guru, sekolah, dinas, sponsor | kredibel, resmi |
| Dashboard peserta | wali yang sudah punya akun | ramah, jelas |
| Panel panitia | 8 peran panitia | padat, tabel |
| Mesin ujian | anak TK & SD1 | Duolingo penuh |

Dua bahasa visual, satu brand. Halaman uang & data harus tenang; halaman anak harus playful.

---

## Status build

| Fase | Isi | Status |
|---|---|---|
| **B1** | Landing + auth + dashboard shell | ✅ selesai |
| **B2** | Pendaftaran anak + sesi + Midtrans + kode peserta | ✅ selesai |
| **B3** | Try out terintegrasi (riwayat & progress) | ✅ selesai |
| **B4** | Admin: pendaftaran, sesi, kontrol lomba | ✅ selesai |
| **B5** | Ujian resmi via kode + monitor peserta | ✅ selesai |
| **B6** | Hasil, peringkat, sertifikat, pengumuman | ✅ selesai |

### Alur lengkap (B2 → B6)

```
Daftar → bayar → kode peserta
   ↓
Admin: Ujian → [Buka ujian]
   ↓
Peserta: dashboard → [Masuk Ujian] → app.html?code=KODE
   ↓
Persiapan (suara + kamera) → soal (tanpa feedback) → submit
   ↓
Attempt tersimpan (benar, waktu, jawaban)
   ↓
Admin: Hasil → [Umumkan hasil]
   ↓
Dashboard: kartu "Hasil Lomba" (nilai + peringkat)
   ↓
sertifikat.html?code=KODE → cetak / simpan PDF
```

### B3 — try out

- Setiap latihan selesai → tersimpan di `osss_tryouts`.
- Dashboard menampilkan `N× latihan · terbaik XX%` + bar progress per kategori.

### B5 — pembukaan ujian (3 tahap)

Sebelum soal pertama, peserta melewati layar pembukaan resmi:

| Tahap | Isi |
|---|---|
| **1. Tata Tertib** | 7 aturan wajib (dikerjakan sendiri, waktu tidak bisa dijeda, tombol bacakan, resume dengan kode, kamera presensi, larangan aplikasi lain, kirim final). Tombol **nonaktif** sampai checkbox "sudah membaca" dicentang. |
| **2. Cek Perangkat** | suara (coba), kamera opsional, status koneksi online/offline |
| **3. Siap Mulai** | kartu navy: nama peserta, sekolah, sesi, jumlah soal, durasi, peringatan waktu berjalan |
| **Mulai** | hitung mundur **3–2–1** layar penuh + bunyi, lalu soal pertama dengan audio otomatis |

Mode latihan melewati tahap 1 (langsung cek perangkat) karena tata tertib hanya berlaku untuk lomba.

### B4/B5 — panel admin

| Menu | Isi |
|---|---|
| Pendaftaran | daftar peserta, cari, batalkan, export CSV |
| Ujian | total terdaftar / sudah submit / belum, kapasitas sesi, **toggle buka ujian & umumkan hasil**, daftar submit + reset attempt |
| Hasil | peringkat TK & SD1 (benar → waktu), tombol umumkan |
| Pengumuman | teks bebas yang muncul di dashboard peserta |

### B6 — sertifikat

`sertifikat.html?code=XXX` — A4 landscape, siap cetak/PDF.
Predikat otomatis: **Juara 1–3** kalau masuk 3 besar kategori, selain itu **Peserta**.
Belum bisa dibuka sebelum panitia menekan "Umumkan hasil".

### Menjalankan lomba

1. Admin → **Ujian** → nyalakan **Buka ujian**.
2. Peserta masuk lewat dashboard (tombol berubah jadi "Masuk Ujian").
3. Setelah semua submit → **Umumkan hasil**.
4. Peserta melihat nilai, peringkat, dan tombol sertifikat.

### Alur pendaftaran (B2)

```
Dashboard → [Daftarkan →] pada kartu anak
   ↓
/daftar.html
   1. Konfirmasi peserta (nama, sekolah, kategori otomatis)
   2. Pilih sesi ujian (kuota tersisa tampil, sesi difilter per kategori)
   3. Ringkasan Rp20.000
   ↓  Bayar
   ├─ Midtrans Snap  (kalau config.js → midtransClientKey terisi)
   └─ Mode simulasi  (QRIS/VA palsu + tombol "Simulasikan Berhasil")
   ↓
Kode peserta 6 karakter terbit → tersimpan di localStorage
   ↓
Dashboard: chip "Terdaftar" + kode + sesi
Admin → Pembayaran: baris baru masuk otomatis (Terverifikasi)
```

### Mode pembayaran

| | Kapan | Perilaku |
|---|---|---|
| **Simulasi** | `config.js` → `midtransClientKey` kosong | modal QRIS/VA palsu, tombol simulasikan, kode tetap terbit |
| **Midtrans sandbox** | `midtransClientKey` diisi + `server/` jalan | `snap.pay()` sungguhan, kode terbit dari callback `onSuccess` |

Untuk mengaktifkan sandbox: jalankan `server/`, lalu isi Client Key di `config.js`.
Detail di `server/README.md`.

### Penyimpanan (prototipe)

Semua di `localStorage` (satu origin, jadi dashboard & admin saling lihat):

| Key | Isi |
|---|---|
| `osss_accounts` | akun wali |
| `osss_user` | sesi login aktif |
| `osss_children` | profil anak |
| `osss_registrations` | pendaftaran + kode peserta + status bayar |
| `osss_tryouts` | riwayat latihan (skor, waktu, kategori) |
| `osss_attempts` | hasil ujian resmi (benar, waktu, jawaban) |
| `osss_event` | konfigurasi lomba: buka ujian, umumkan hasil, sesi, pengumuman |

Di produksi: ganti ke PostgreSQL; `osss_registrations` → tabel `registrations`
dengan `order_id` unik dari Midtrans.

### Banyak anak dalam satu akun

Akun orang tua **bukan** identitas peserta ujian. Modelnya:

| Benda | Fungsi |
|---|---|
| Akun (email + sandi) | administrasi: daftar, bayar, lihat hasil |
| **Kode peserta** (6 karakter, per anak) | identitas saat masuk ujian |

Jadi 5 anak = 5 kode, dan ujian tidak memakai akun sama sekali. Konsekuensinya:
5 anak bisa ujian **bersamaan di 5 perangkat berbeda**.

Kalau perangkat cuma satu, anak harus bergiliran — karena itu tiap anak boleh
memilih **sesi berbeda**. `daftar.html` otomatis memberi peringatan kalau dua anak
di akun yang sama jatuh di sesi yang sama, lalu memilihkan sesi lain.

Aturan produksi yang harus dijaga:
- kode peserta unik **global**, bukan per akun
- 1 kode = 1 attempt aktif (login kedua → tolak atau flag)
- masuk ulang dengan kode yang sama setelah koneksi putus harus bisa (resume)

### Yang sudah jalan di B1

- **Landing**: hero + maskot Gama, countdown pembukaan pendaftaran, statistik,
  kategori A/B, alur 4 langkah, timeline jadwal + tabel sesi, hadiah,
  band try out, section sekolah, FAQ, footer. Responsif.
- **Auth**: login email+sandi, daftar dengan validasi (email, WA, sandi ≥8,
  konfirmasi, consent orang tua), tab via hash `#daftar`, password toggle,
  sesi `localStorage`, redirect ke dashboard.
- **Dashboard**: sapaan personal, countdown pendaftaran, kartu try out,
  tambah profil anak (tersimpan), pengumuman, jadwal, bantuan, bottom nav mobile,
  tombol keluar.
- **Mesin ujian** (`app.html`): tetap utuh — 5 soal, audio MP3 neural,
  auto-baca, mode latihan & lomba, kamera, timer.
- **Responsif desktop**: mulai 900px, layar soal berubah jadi dua kolom —
  stimulus & pertanyaan di kiri, pilihan jawaban jadi daftar di kanan,
  tombol aksi di bawah (maks 560px, rata tengah). Lembar feedback jadi kartu
  760px di tengah bawah, bukan sheet selebar layar. Beranda & hasil ikut
  menyesuaikan (kategori 2 kolom, ulasan jawaban 2 kolom).
- **Tombol kembali**: panah kembali di beranda ujian (ke dashboard kalau sudah
  login, ke situs kalau belum) dan tombol "Kembali ke Dashboard" di layar hasil.

### Yang masih pura-pura

- Belum ada backend: akun, anak, dan sesi disimpan di `localStorage`.
- Pendaftaran lomba + pembayaran belum aktif (dibuka 1 Maret 2027 di narasi).
- Bank soal di admin masih data contoh.
- **Midtrans**: dua mode — `server/` untuk sandbox sungguhan (Snap + webhook
  signature SHA-512), atau mode simulasi bawaan kalau server belum jalan.
  Pendaftaran yang dibuat di prototipe langsung muncul di panel admin.

---

## Midtrans

`server/` berisi backend minimal yang **benar** secara alur:

- `POST /api/orders` → buat transaksi Snap, balikan token
- `POST /api/midtrans/webhook` → verifikasi signature SHA-512 + transisi status
- `GET /api/orders/:id` → cek status

Setup, contoh `curl`, dan snippet `snap.pay()` ada di `server/README.md`.
Butuh `npm install` + server key sandbox. Daftar yang wajib diganti sebelum
produksi juga ditulis di sana (DB, auth, rate limit, idempotensi).

---

## Prinsip desain yang dipegang

1. **Biru = aksi, hijau = benar, merah = salah, kuning = "dengar".**
2. **Navy + gold = area resmi**, biru langit = area anak.
3. **Target sentuh ≥ 56px**; area anak ≥ 64px.
4. **Tanpa nyawa/hearts** — tidak ada mekanik yang mengunci anak dari ujian.
5. **Audio ter-cache** (`audio/*.mp3`), bukan TTS runtime.
6. **Font & audio di-host lokal** supaya tampilan konsisten di jaringan jelek.

## Struktur file

```
index.html          landing / company profile
auth.html           masuk & daftar
dashboard.html      dashboard peserta
daftar.html         pendaftaran + pembayaran + kode peserta
app.html            mesin ujian + try out
sertifikat.html     sertifikat digital (cetak / PDF)
admin.html          panel panitia (6 modul)
store.js            store bersama (localStorage) untuk semua halaman
config.js           konfigurasi Midtrans (client key, api base, harga)
audio/*.mp3         27 file suara (neural, id-ID)
fonts/*.woff2       Baloo 2 + Nunito (variable, latin)
tools/gen-audio.py  generator audio
server/             backend Midtrans (Express, Snap + webhook)
```

## Langkah berikutnya (B2)

1. Halaman pendaftaran: pilih anak → kategori otomatis → pilih sesi → ringkasan.
2. Sambungkan `server/` ke UI (`snap.pay`), status order di dashboard.
3. Terbitkan kode peserta setelah `paid` + kartu peserta PDF.
4. Admin: verifikasi & rekap pendaftaran.
