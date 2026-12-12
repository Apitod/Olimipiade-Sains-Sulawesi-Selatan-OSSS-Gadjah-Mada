# OSSS 2027 — Konsep Produk v2

> Pergeseran konsep: dari **aplikasi try out** menjadi **website kompetisi**.
> Acuan: `Proposal OSM Makassar 2027` (diadopsi jadi OSSS, skala Sulawesi Selatan).
> Cakupan peserta: **TK/RA** dan **SD/MI Kelas 1** saja.

---

## 0. Reframe: 3 lapis + 1 mesin

Jangan dibayangkan "satu aplikasi". Ini empat hal yang berbeda audiensnya:

| Lapis | Audiens | Tujuan | Nada visual |
|---|---|---|---|
| **1. Situs publik** | Orang tua, guru, sekolah, dinas, sponsor | Meyakinkan & menjelaskan | Kredibel, resmi, rapi |
| **2. Dashboard peserta** | Orang tua/wali yang sudah daftar | Status, jadwal, latihan | Ramah, jelas, banyak status |
| **3. Panel panitia** | Panitia (7 peran) | Operasional lomba | Padat, tabel, aksi cepat |
| **4. Mesin ujian** | Anak TK & SD1 | Mengerjakan soal | Playful, besar, bersuara |

**Aturan desain yang paling penting: dua bahasa visual, satu brand.**

- Halaman publik & pendaftaran → **tenang dan meyakinkan**. Orang tua menyerahkan
  data anak dan uang di sini. Kalau terlalu kartun, terasa tidak serius.
- Halaman ujian & try out → **Duolingo penuh**: tombol 3D, maskot, bintang, suara.
  Ini ruang anak, bukan ruang orang tua.

Menyamakan keduanya adalah kesalahan paling umum di produk edukasi anak.
Brand tetap satu (biru + kuning), intensitasnya berbeda.

---

## 1. Identitas

- **Nama:** OSSS — Olimpiade Sains Sulawesi Selatan 2027
- **Payung:** *(perlu dikunci)* diselenggarakan oleh panitia OSSS bersama
  keluarga alumni UGM (KAGAMA) Sulawesi Selatan. Gadjah Mada dipakai sebagai
  kredibilitas penyelenggara, **bukan** bagian dari nama lomba.
- **Tagline kerja:** "Cerdas Mengamati, Berani Menemukan."
- **Wilayah:** 24 kabupaten/kota Sulawesi Selatan (ujian daring serentak).
- **Kategori:** A — TK/RA · B — SD/MI Kelas 1.
- **Biaya:** Rp20.000/peserta (early bird lebih murah, lihat §4).
- **Maskot:** satu karakter (mis. "Gajah kecil" — nyambung ke Gadjah Mada dan
  ikon Sulawesi). Muncul di area anak dan sebagai pemandu di landing.

---

## 2. Sitemap

```
PUBLIK
  /                     Beranda (company profile)
  /tentang              Tentang lomba, panitia, legalitas
  /kategori             A — TK, B — SD 1 (materi & contoh soal)
  /jadwal               Timeline + gelombang pendaftaran
  /hadiah               Piala, medali, sertifikat, sponsor
  /alur                 Cara daftar (4 langkah) + syarat
  /faq                  Pertanyaan umum
  /sekolah              Ajukan sekolah / unduh surat edaran
  /tryout               Halaman jualan try out gratis
  /masuk  /daftar       Auth

PESERTA (login)
  /dashboard            Ringkasan: status, jadwal, try out
  /dashboard/anak       Profil anak (+ tambah anak)
  /dashboard/anak/:id   Kartu peserta, kode, riwayat
  /dashboard/pendaftaran  Status & pembayaran
  /dashboard/jadwal      Sesi ujian
  /dashboard/tryout      Daftar paket latihan
  /dashboard/tryout/:id  Kerjakan (mesin ujian, mode latihan)
  /dashboard/hasil       Riwayat skor + pembahasan
  /dashboard/sertifikat  Unduh
  /dashboard/pengaturan  Profil, sandi, privasi

UJIAN (tanpa login akun)
  /ujian                 Masuk dengan KODE PESERTA
  /ujian/persiapan       Cek suara, kamera, koneksi
  /ujian/sesi            Soal (mode lomba)
  /ujian/selesai         "Jawaban terkirim"

PANITIA (login + peran)
  /admin                 Ringkasan hari ini
  /admin/pendaftaran     Verifikasi bukti bayar, koreksi data
  /admin/sekolah         Data sekolah, PIC, surat edaran
  /admin/gelombang       Harga, kuota, buka/tutup
  /admin/sesi            Slot ujian, token, kapasitas
  /admin/soal            Bank soal, paket, audio
  /admin/tryout          Monitor latihan + item analysis
  /admin/live            Monitor hari-H + helpdesk
  /admin/hasil           Skor, peringkat, skor sekolah, juara
  /admin/sertifikat      Generate & kirim
  /admin/konten          Banner, berita, FAQ, pengumuman
  /admin/pengguna        Akun panitia, peran, audit log
```

---

## 3. Peran & akun

**Kuncinya: akun milik orang dewasa, peserta adalah profil anak.**

| Peran | Bisa apa |
|---|---|
| Pengunjung | Lihat situs, coba try out **tanpa akun**, daftar |
| **Wali** (orang tua) | 1 akun, banyak anak; daftar, bayar, lihat hasil |
| **Sekolah** (guru/PIC) | Daftarkan banyak siswa sekaligus, 1 invoice, unduh kartu |
| Peserta (anak) | **Tidak punya akun.** Masuk ujian pakai kode 6 karakter |
| Panitia | 7 peran di §7 |
| Juri | Lihat hasil, tandai pelanggaran, putuskan tie-break |

Alasan:
- Anak TK tidak akan pernah bisa mengelola akun. Orang tua yang pegang.
- Satu orang tua sering punya 2 anak (TK + SD1) → 1 akun, 2 profil.
- Login ujian pakai **kode peserta**, bukan email — supaya bisa dicetak di kartu
  dan tidak salah ketik.
- Sekolah butuh jalur sendiri: guru mendaftarkan 20 anak sekaligus. Ini jalur
  **utama** di Sulawesi Selatan, bukan jalur tambahan.

---

## 4. Gelombang — ini yang paling sering bikin bingung

Ada **dua "gelombang" berbeda**. Pisahkan namanya di seluruh UI:

### 4.1 Gelombang Pendaftaran (harga & kuota)

| Gelombang | Periode | Harga | Kuota | Status |
|---|---|---|---|---|
| **Early Bird** | 1 Mar – 31 Mar | Rp15.000 | 1.000 | dibuka |
| **Gelombang 1** | 1 Apr – 30 Apr | Rp20.000 | 3.000 | belum |
| **Gelombang 2** | 1 Mei – 20 Mei | Rp25.000 | 6.000 | belum |
| **Penutupan** | setelah kuota penuh | — | — | otomatis |

Aturan teknis:
- Harga terkunci saat pembayaran **dibuat**, bukan saat diverifikasi.
- Kuota dihitung dari pendaftaran `verified` + `pending` (bukan hanya lunas) —
  kalau tidak, kuota bisa jebol.
- Gelombang tutup otomatis saat tanggal lewat **atau** kuota habis.
- Kalau peserta bayar di harga gelombang lama tapi transfernya telat →
  tetap dihormati, jangan minta selisih. (Aturan ini harus ditulis di FAQ.)

### 4.2 Sesi Ujian (slot waktu)

| Sesi | Waktu (WITA) | Kategori | Kapasitas |
|---|---|---|---|
| Sesi 1 | 08.00–08.30 | A — TK | 2.000 |
| Sesi 2 | 09.30–10.00 | B — SD 1 | 2.000 |
| Sesi 3 | 13.00–13.30 | A — TK | 2.000 |
| Sesi 4 | 14.30–15.00 | B — SD 1 | 2.000 |

Peserta memilih sesi saat mendaftar (sisa kuota tampil real-time). Ini yang
memecah beban server dan menghindari "serentak 10.000 anak".

**Di UI, selalu tulis lengkap:** "Gelombang Pendaftaran: Early Bird" dan
"Sesi Ujian: Sesi 1 (08.00 WITA)". Jangan pernah cuma "Gelombang 1".

---

## 5. Alur pendaftaran (jalur wali)

```
Landing → Daftar akun (email/Google/WA OTP)
   ↓
Tambah profil anak (nama, sekolah, kelas, tgl lahir)
   ↓
Pilih kategori (otomatis dari kelas) + pilih Sesi Ujian
   ↓
Ringkasan biaya (harga gelombang aktif + kode unik)
   ↓
Pembayaran (Midtrans: QRIS/VA) — atau transfer manual + upload bukti
   ↓
Status: menunggu bayar → menunggu verifikasi → TERVERIFIKASI
   ↓
Kode peserta terbit + kartu peserta PDF + kirim WA/email
   ↓
Dashboard aktif: jadwal, try out, kartu
```

State pendaftaran: `draft → awaiting_payment → awaiting_verification →
verified → (checked_in → in_exam → submitted → scored)`.
Plus cabang: `expired`, `rejected`, `refunded`, `cancelled`.

Jalur sekolah: upload Excel → satu invoice kolektif → verifikasi sekali →
kode per siswa + kartu PDF per kelas.

---

## 6. Dashboard peserta (isi konkret)

Urutan dari atas ke bawah, mobile-first:

1. **Kartu status** — warna mengikuti state. "Pembayaran terverifikasi ✓",
   tombol **Lihat Kartu Peserta**. Kalau belum bayar: countdown + tombol Bayar.
2. **Countdown lomba** — "Ujian dimulai dalam 12 hari 4 jam".
3. **Sesi ujian** — tanggal, jam, kategori, tombol "Masuk Ujian" (aktif H-0
   sampai batas).
4. **Try Out** — 2 kartu (TK / SD1), progress bintang, skor terakhir,
   tombol "Latihan Lagi". Gratis, tanpa batas.
5. **Anak saya** — kartu per anak: nama, kategori, sekolah, kode peserta,
   status. Tombol "Tambah Anak".
6. **Pengumuman** — dari panitia (banner).
7. **Bantuan** — WA helpdesk, FAQ.

Mobile: bottom nav 3 tab — Beranda · Latihan · Akun.

---

## 7. Panel panitia — dibagi per peran (mengikuti proposal §13)

| Peran | Tugas harian di sistem |
|---|---|
| **Superadmin** | Semua + kelola akun panitia, audit log |
| **Pendaftaran & Data** | Verifikasi bukti, koreksi data anak/sekolah, terbitkan kode, bulk import |
| **Keuangan** | Rekap penerimaan, rekonsiliasi kode unik, refund, laporan |
| **Kurikulum & Soal** | Bank soal, paket, audio, review item analysis |
| **Aplikasi & Infra** | Buka/tutup sesi, token, monitor server, reset sesi |
| **Pelaksanaan & Helpdesk** | Live monitor, tambah waktu, reset attempt, tiket |
| **Juri** | Validasi hasil, flag kecurangan, tie-break, keputusan final |
| **Humas & Publikasi** | Banner, berita, FAQ, pengumuman, sertifikat |

Layar admin yang paling sering dipakai (urutan prioritas build):

1. **Pendaftaran** — tabel + filter status + aksi verifikasi massal.
2. **Live Monitor hari-H** — angka besar: terdaftar / check-in / sedang ujian /
   submit / gagal; feed flag; tombol helpdesk.
3. **Sesi & Gelombang** — buka/tutup, kuota terpakai.
4. **Hasil** — peringkat, skor sekolah, tombol "Umumkan".
5. **Soal** — bank + audio + item analysis.

Prinsip: **setiap aksi yang mengubah nilai peserta wajib punya alasan + audit log.**
Juri butuh bukti kalau ada protes.

---

## 8. Try out — bukan fitur sampingan

Tiga fungsi sekaligus, semuanya penting:

1. **Funnel** — gratis, tanpa akun, langsung main. Setelah selesai:
   "Daftarkan anakmu untuk lomba →". Konversi.
2. **Persiapan teknis** — anak & orang tua sudah kenal tombolnya sebelum hari-H.
   Ini yang menurunkan jumlah tiket helpdesk drastis.
3. **Kalibrasi soal** — item analysis: soal dijawab salah >80% kemungkinan
   soalnya ambigu, bukan sulit.

Aturan:
- Try out **tanpa akun** maksimal 1 sesi (biar tidak jadi ajang farming).
- Login → simpan riwayat, progress, bintang.
- Try out tidak pernah memakai kamera, tidak pernah menahan hasil.

---

## 9. Desain

### 9.1 Token
```
Biru aksi   #1CB0F6 / #0B6FC2      Kuning "dengar"  #FFC800
Benar       #58CC02                Salah            #FF4B4B
Navy resmi  #0A3D62                Gold             #FFC800
Bg          #F7FAFF   Card #FFF    Line #E5E9EE
Font        Baloo 2 (judul) + Nunito (teks)
```
Aturan lama tetap: biru = aksi, hijau = benar, merah = salah. Jangan campur.

### 9.2 Tingkat playful

| Area | Playful | Bukti |
|---|---|---|
| Landing hero | 60% | maskot, ilustrasi, tombol 3D |
| Landing isi (jadwal, biaya, syarat) | 20% | kartu rapi, tabel jelas |
| Dashboard wali | 30% | kartu status, badge, progress |
| Area anak (try out, ujian) | 100% | tombol 3D, bintang, suara, auto-baca |
| Admin | 5% | tabel, angka, aksi |

### 9.3 Detail yang tidak boleh hilang
- Target sentuh ≥ 56px (area anak ≥ 64px).
- Auto-baca soal + tap pilihan = dengar namanya.
- Timer server-authoritative.
- Tidak ada hati/nyawa. Tidak ada hukuman.
- Kontras AA, font 16px minimum untuk teks wali.

---

## 10. Data model (inti)

```
accounts(id, email, password_hash, name, phone, role, verified_at)
children(id, account_id, full_name, school_id, grade, birth_date,
         category, participant_code, session_id)
schools(id, name, npsn, kabupaten, kecamatan, pic_name, pic_phone)
waves(id, name, opens_at, closes_at, price, quota, status)
sessions(id, name, starts_at, ends_at, category, capacity, token, status)
registrations(id, child_id, wave_id, session_id, price, unique_code,
              status, proof_url, verified_by, verified_at, expires_at)
exams(id, title, mode, category, session_id, duration_sec, config)
questions / question_options / exam_questions
attempts(id, registration_id, exam_id, state, started_at, deadline_at,
         score, correct_count, active_ms, flags_count)
answers / attempt_events / integrity_snapshots
results(id, attempt_id, rank_category, rank_school, published_at)
content(id, type, title, body, image, published_at)
admin_users(id, account_id, role)  +  audit_logs(id, actor, action, target, reason)
```

---

## 11. Yang dipotong di v1

Sengaja **tidak** dibangun dulu, walau terlihat keren:

- Ranking publik real-time (bikin drama, butuh validasi juri dulu)
- Multi-bahasa
- Pembayaran cicilan / voucher sekolah
- Aplikasi mobile native (PWA cukup)
- Live video proctoring (cukup presensi foto)
- Gamifikasi lintas sekolah / leaderboard publik anak (risiko privasi)

---

## 12. Keputusan yang perlu dikunci

1. **Payung "Gadjah Mada"** — KAGAMA Sulsel, atau nama lain? (perlu teks resmi)
2. **Harga bertingkat** 15/20/25rb atau flat 20rb? (rekomendasi: bertingkat —
   mendorong daftar awal)
3. **Akun** — email+password, atau WhatsApp OTP? (rekomendasi: email+password +
   login Google; WA OTP mahal dan lambat)
4. **Pembayaran** — Midtrans sejak awal, atau manual dulu? (rekomendasi:
   Midtrans QRIS; manual hanya untuk jalur sekolah)
5. **Gelombang** — 3 gelombang atau 1? (rekomendasi: 3, dengan early bird 2 minggu)
6. **Sertifikat** — semua peserta atau hanya finalis? (rekomendasi: semua peserta,
   digital, agar biaya cetak nol)

---

## 13. Urutan build

| Fase | Isi | Output |
|---|---|---|
| **B1** | Landing + auth + dashboard shell | Bisa dilihat, bisa daftar akun |
| **B2** | Pendaftaran anak + gelombang + sesi + pembayaran | Alur uang jalan |
| **B3** | Try out di dashboard (mesin ujian mode latihan) | Funnel + gladi |
| **B4** | Admin: pendaftaran, gelombang, sesi | Operasional dasar |
| **B5** | Ujian resmi + live monitor + helpdesk | Hari-H |
| **B6** | Hasil, juara, sertifikat, pengumuman | Pasca-lomba |

---

## 14. Risiko

- **Dua arti "gelombang"** → disambiguasi di semua teks (lihat §4).
- **Kuota bocor** kalau hanya menghitung yang lunas → hitung pending juga.
- **Guru mendaftarkan 20 anak dengan 1 email** → akun sekolah harus bisa
  banyak anak tanpa email masing-masing.
- **Orang tua kirim bukti transfer ke WA pribadi panitia** → wajib upload di
  sistem, jangan pernah terima via WA.
- **Anak TK tidak bisa login sendiri** → kode peserta dicetak, orang tua yang
  memasukkan.
- **Data anak** → minimal, consent wali, foto presensi auto-hapus 14 hari.
