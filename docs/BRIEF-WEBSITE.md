# OSSS 2027 — Brief Produk (Website)

> Dokumen ini adalah **deskripsi lengkap produk** yang bisa langsung dipakai sebagai konteks
> untuk AI perusahaan: apa ini, untuk siapa, kenapa ada, bagaimana cara kerjanya, apa aturannya,
> dan di mana batasnya.
>
> Status dokumen: mencerminkan **implementasi produksi** per 13 Desember 2026, bukan konsep awal.
> Sumber kebenaran teknis ada di repo (`web/`, `docs/db-schema.md`); dokumen ini adalah lapisan
> penjelasan produk.

---

## 0. Ringkasan satu menit

**OSSS 2027 (Olimpiade Sains Sulawesi Selatan 2027)** adalah website kompetisi sains daring untuk
siswa **SD/MI Kelas 1, 2, dan 3** se-Sulawesi Selatan, diselenggarakan oleh **Gadjah Mada**.

Website ini bukan sekadar halaman informasi. Ia menggabungkan empat hal dalam satu produk:

1. **Situs publik** — meyakinkan orang tua, guru, sekolah, dan dinas bahwa lomba ini kredibel.
2. **Dashboard orang tua** — tempat mendaftarkan anak, membayar, memantau status, dan melihat progres.
3. **Mesin latihan & ujian** — latihan soal bertahap (gamified) dan ujian resmi sekali jalan,
   semuanya dinilai di server.
4. **Panel panitia** — verifikasi pembayaran, kelola bank soal, buka/tutup pendaftaran,
   umumkan hasil.

Nilai intinya: **anak berlatih dulu, baru bertanding** — dan seluruh proses administrasi
(pendaftaran, pembayaran, verifikasi, sertifikat) berjalan digital tanpa grup WhatsApp manual.

Tagline kerja: **"Cerdas Mengamati, Berani Menemukan."**

---

## 1. Fakta kunci (untuk konsumsi cepat AI)

| Atribut | Nilai |
|---|---|
| Nama produk | OSSS 2027 — Olimpiade Sains Sulawesi Selatan 2027 |
| Penyelenggara | Gadjah Mada (panitia OSSS) |
| Wilayah | Sulawesi Selatan (24 kabupaten/kota), ujian daring serentak |
| Peserta | Siswa SD/MI **Kelas 1, 2, 3** |
| Kategori | `SD1` (Kelas 1), `SD2` (Kelas 2), `SD3` (Kelas 3) |
| Biaya | **Rp30.000 per anak** (bukan per akun) |
| Metode bayar | Tunai ke panitia, atau QRIS/transfer + unggah bukti |
| Jumlah soal ujian | 20 soal (K1) / 25 soal (K2) / 30 soal (K3) |
| Durasi ujian | 20 / 25 / 30 menit, sesuai kelas |
| Latihan soal | 4 milestone × 10 soal acak, dari bank 40 soal per kelas |
| Kesempatan ujian | **1 kali** (satu attempt per peserta) |
| Hasil | Disembunyikan sampai panitia mengumumkan |
| Sertifikat | Digital untuk semua peserta; sertifikat khusus untuk Juara 1–3 |
| Bahasa | Indonesia |
| Platform | Web (mobile-first), tidak ada aplikasi native |
| Stack | HTML/CSS/JS statis + Supabase (Postgres, Auth, Storage, RPC) + Vercel |

---

## 2. Masalah yang diselesaikan

Lomba sains anak tingkat daerah biasanya dijalankan dengan kombinasi Google Form, transfer bank
manual, spreadsheet panitia, dan grup WhatsApp. Pola itu menimbulkan masalah berulang:

| Masalah nyata | Dampak | Jawaban produk ini |
|---|---|---|
| Orang tua transfer nominal bulat yang sama → panitia tidak tahu siapa membayar | Rekonsiliasi manual, peserta komplain | **Nominal unik** per pendaftaran (Rp30.xxx) untuk mencocokkan transfer otomatis secara visual |
| Verifikasi bukti bayar lewat chat pribadi | Bukti hilang, tidak ada jejak, rawan salah | Bukti masuk bucket privat + **audit log** tiap keputusan panitia |
| "Sudah bayar, kok belum dapat kode?" | Kebingungan & beban admin | Status jelas + polling otomatis; **kode peserta hanya terbit setelah disetujui** |
| Anak belum pernah lihat format soal | Banyak peserta gagal karena kaget, bukan karena tidak mampu | **Latihan bertahap** sebelum hari-H, dengan soal bergambar & dibacakan |
| Soal ujian bocor / jawaban bisa diubah dari browser | Hasil lomba tidak sah | **Server-side scoring**, kunci jawaban tidak pernah dikirim ke browser |
| Hasil diumumkan sebelum siap, atau bocor tidak seragam | Kontroversi juara | Hasil digerbangi satu saklar `is_published` |
| Sertifikat dibuat manual satu per satu | Tidak scalable | Sertifikat digital otomatis, bisa dicetak/disimpan PDF |

---

## 3. Siapa penggunanya

Lima peran, masing-masing dengan kebutuhan berbeda:

| Peran | Siapa | Yang dia butuhkan | Yang dia lihat |
|---|---|---|---|
| **Orang tua / wali** | Pemilik akun, pengambil keputusan & pembayar | Kepastian harga, status, dan progres anak | Landing, auth, dashboard, pendaftaran, sertifikat |
| **Anak peserta** | Kelas 1–3 SD/MI | Antarmuka besar, ramah, bisa didengar | Layar latihan & ujian (di bawah akun orang tua) |
| **Panitia (admin)** | Pengelola lomba | Verifikasi cepat, kendali penuh, jejak audit | Panel panitia |
| **Guru / sekolah** | Pendukung, bukan pendaftar | Bukti kredibilitas & informasi jadwal | Situs publik, papan skor sekolah |
| **Publik / sponsor / dinas** | Pengamat | Kredibilitas penyelenggara | Landing, papan skor, halaman privasi |

Catatan penting: **tidak ada pendaftaran kolektif per sekolah**. Setiap anak didaftarkan oleh
orang tua/walinya sendiri. Sekolah hanya muncul sebagai atribut (nama sekolah) untuk papan skor
tingkat sekolah.

### Model akun

- Satu akun = satu orang tua/wali.
- Satu akun bisa punya **banyak anak** (profil anak terpisah: nama, sekolah, kelas, tanggal lahir).
- Setiap anak punya status pendaftaran, pembayaran, dan progres latihan sendiri.
- Anak **tidak punya email/password sendiri** — sengaja, karena usia 6–9 tahun.

---

## 4. Tujuan produk

### 4.1 Tujuan utama

1. **Menghapus friksi administrasi** — dari "daftar → bayar → verifikasi → dapat kode" jadi satu
   alur terpandu tanpa chat manual.
2. **Menaikkan kesiapan peserta** — latihan bertahap supaya hasil ujian mencerminkan kemampuan,
   bukan kebiasaan memakai aplikasi.
3. **Menjaga integritas lomba** — penilaian server, satu attempt, hasil digerbangi, jejak audit.
4. **Membangun kredibilitas penyelenggara** — situs publik yang terasa resmi, bukan Google Form.

### 4.2 Indikator yang layak dipantau

Bukan janji angka, tapi metrik yang memang tersedia di produk:

- **Konversi:** akun dibuat → anak didaftarkan → pembayaran disetujui.
- **Kualitas pembayaran:** rasio penolakan bukti bayar (indikator kejelasan instruksi).
- **Keterlibatan latihan:** persentase anak yang menyelesaikan ≥1 milestone sebelum ujian.
- **Penyelesaian ujian:** persentase attempt yang berstatus `submitted` dari yang dimulai.
- **Beban panitia:** rata-rata waktu dari bukti diunggah sampai diverifikasi.

### 4.3 Prinsip desain yang tidak boleh dilanggar

- **Jangan pernah buntu.** Setiap layar yang memblokir harus menawarkan jalan keluar
  (contoh: "Tambah anak" diblokir karena ada anak belum bayar → tampilkan tombol bayar anak itu).
- **Harga hanya dari satu sumber** (`event_config.price`), tidak boleh hardcode di halaman.
- **Semua keputusan lomba terjadi di server**, bukan di browser.
- **Dua bahasa visual, satu brand:** halaman orang tua tenang & meyakinkan; halaman anak
  playful (maskot, warna, suara).

---

## 5. Ruang lingkup

### Termasuk

- Landing page publik dengan kategori, penjelasan latihan, biaya, FAQ.
- Registrasi akun orang tua (email + password).
- Profil anak (multi-anak per akun).
- Pendaftaran lomba per anak + pemilihan sesi ujian.
- Pembayaran manual (tunai / QRIS-transfer) dengan nominal unik dan unggah bukti.
- Verifikasi pembayaran oleh panitia + penerbitan kode peserta.
- Latihan soal gamified: 4 milestone, XP, streak, badge, bintang.
- Papan skor latihan (nasional & sekolah) — terpisah dari klasemen olimpiade.
- Ujian resmi: kode peserta, tata tertib, foto kehadiran, timer server, satu attempt.
- Pengumuman hasil + peringkat resmi.
- Sertifikat digital (semua peserta + juara).
- Panel panitia: verifikasi bayar, status lomba, bank soal, info pembayaran/pengumuman.
- Halaman privasi (perlindungan data anak).
- Backup harian database.

### Tidak termasuk (sengaja dipotong)

- Pendaftaran massal/grup per sekolah.
- Kategori TK/RA (ada di konsep awal, tidak dipakai di rilis ini).
- Aplikasi Android/iOS native.
- Pembayaran otomatis (payment gateway) — verifikasi tetap manual oleh panitia.
- Ujian susulan / attempt kedua (kebijakan: satu kali).
- Multi-bahasa.
- Live chat / helpdesk.

---

## 6. Arsitektur produk: empat lapis, satu mesin

| Lapis | Audiens | Tujuan | Nada visual |
|---|---|---|---|
| **1. Situs publik** | Orang tua, guru, sekolah, dinas, sponsor | Meyakinkan & menjelaskan | Kredibel, resmi, rapi |
| **2. Dashboard peserta** | Orang tua/wali terdaftar | Status, jadwal, progres, aksi | Ramah, jelas, banyak status |
| **3. Mesin latihan & ujian** | Anak | Mengerjakan soal | Playful, besar, bersuara |
| **4. Panel panitia** | Panitia | Operasional lomba | Padat, tabel, aksi cepat |

Yang menyatukan semuanya: satu **database** dengan aturan yang sama untuk semua lapis
(RLS + RPC), sehingga panel panitia, dashboard, dan mesin ujian tidak bisa "beda cerita".

---

## 7. Peta halaman & fitur

### 7.1 Publik

| Halaman | Isi |
|---|---|
| `index.html` | Hero + CTA, penjelasan 3 kategori, cara kerja latihan, gamifikasi, blok biaya & metode bayar, FAQ |
| `leaderboard.html` | Papan skor latihan. Tab Nasional / Sekolah saya, filter kelas. Tamu diarahkan untuk masuk |
| `auth.html` | Masuk & buat akun orang tua (dua tab) |
| `privasi.html` | Kebijakan data: apa yang dikumpulkan, kenapa, siapa yang bisa lihat |
| `sertifikat.html` | Cek & unduh sertifikat dengan kode peserta (bisa dicetak A4 landscape) |

### 7.2 Orang tua (butuh login)

| Halaman | Isi |
|---|---|
| `dashboard.html` | Daftar anak, status per anak (verified / menunggu verifikasi / ditolak + alasan), kode peserta, sesi ujian, XP/level/streak/badge, tombol bayar & tambah anak |
| `daftar.html` | Alur pendaftaran 4 langkah: pilih/buat anak → pilih sesi → ringkasan biaya & nominal unik → instruksi bayar (QRIS/tunai + unggah bukti) |

### 7.3 Anak (di dalam akun orang tua)

| Halaman | Isi |
|---|---|
| `latsol.html` | Kartu 4 milestone per anak: terkunci / terbuka / selesai, bintang, sisa percobaan |
| `latsol-play.html` | 10 soal per milestone, satu soal per layar, tombol 🔊 Bacakan, jawaban tersimpan lokal |
| `exam.html` | Pintu masuk ujian: input kode peserta, nama anak, sesi, durasi, tata tertib, status hasil |
| `exam-play.html` | Layar ujian: kamera & foto kehadiran, timer server, navigasi soal, kumpulkan |

### 7.4 Panitia

| Halaman | Isi |
|---|---|
| `admin.html` | Status lomba (buka/tutup pendaftaran, umumkan/tarik hasil), antrean verifikasi pembayaran, kelola paket soal, kartu "Info pembayaran & pengumuman" (teks pengumuman, kontak tunai, tanggal ujian, unggah QRIS) |

---

## 8. Alur utama end-to-end

### 8.1 Alur pendaftaran & pembayaran (orang tua)

1. Buat akun (email + password) di `auth.html`.
2. Dashboard → **Tambah anak**: isi nama, sekolah, kelas (K1/K2/K3), tanggal lahir, persetujuan orang tua.
3. `daftar.html` → pilih anak → pilih **sesi ujian** (slot waktu).
4. Sistem menghitung **nominal unik**: Rp30.000 + kode 3 digit (contoh Rp30.216) agar transfer
   bisa dicocokkan tanpa tanya-tanya.
5. Orang tua memilih metode:
   - **QRIS/transfer** → pindai QRIS panitia, transfer sesuai nominal unik, unggah bukti (≤5 MB).
   - **Tunai** → bayar langsung ke panitia, kontak panitia tampil di halaman.
6. Status berubah jadi **menunggu verifikasi**.
7. Panitia membuka antrean di panel → **Setujui** (kode peserta otomatis terbit) atau
   **Tolak** (alasan wajib; pendaftaran kembali ke "belum bayar").
8. Orang tua melihat hasilnya; dashboard memantau status otomatis (polling), tidak perlu refresh.
9. Setelah disetujui: **kode peserta** tampil dan dipakai untuk masuk ujian.

### 8.2 Alur latihan (anak)

1. Dashboard/latsol → pilih anak → pilih milestone yang terbuka.
2. Sistem mengambil **10 soal acak** dari bank 40 soal kelas tersebut (acak ulang tiap percobaan).
3. Anak menjawab satu per satu; tersedia **🔊 Bacakan** (audio bahasa Indonesia pra-render).
4. Jawaban tersimpan lokal di perangkat, jadi tidak hilang kalau terputus.
5. Kumpulkan → **server** menilai, menghitung benar/salah, XP, streak, badge, bintang, pembahasan.
6. Milestone berikutnya terbuka setelah milestone sebelumnya selesai (dan setelah jeda rilis 7 hari).
7. Poin papan skor latihan = `jawaban benar × 10 + milestone selesai × 50`.

### 8.3 Alur ujian resmi (anak + orang tua)

1. Panitia membuka pendaftaran/ujian (`is_open`), mengisi **tanggal ujian**, dan mempublikasikan paket ujian.
2. Orang tua membuka `exam.html`, memasukkan **kode peserta** → sistem menampilkan nama anak,
   kelas, sesi, durasi, dan tata tertib.
3. Sistem memvalidasi: kode terdaftar & sudah diverifikasi, pemiliknya benar, jendela waktu sesi
   masih terbuka, paket siap, belum pernah mengumpulkan.
4. Mulai ujian → **foto kehadiran** diambil lewat kamera (disimpan di bucket privat), lalu attempt dibuat.
5. Timer berjalan dari **deadline server**, bukan jam perangkat. Waktu habis = jawaban otomatis dikumpulkan.
6. Jumlah soal 20/25/30 sesuai kelas, diacak dari bank soal ujian.
7. Setelah dikumpulkan: attempt terkunci (satu kali). Skor **tidak** ditampilkan.
8. Saat panitia mengumumkan (`is_published`), hasil + peringkat resmi muncul, dan sertifikat bisa diakses.

---

## 9. Aturan bisnis yang tidak bisa dilanggar

Ini kontrak produk — jika sebuah perubahan melanggar salah satunya, perubahan itu salah.

1. **Harga adalah satu angka** yang hidup di konfigurasi event, ditampilkan identik di semua halaman.
2. **Biaya per anak**, bukan per akun. Dua anak = dua pembayaran.
3. **Kode peserta hanya terbit setelah pembayaran disetujui** — bukan saat mendaftar.
4. **Nominal unik** dipakai untuk mencocokkan transfer manual; tidak boleh dibulatkan.
5. **Bukti bayar wajib** untuk metode QRIS/transfer; bukti disimpan privat, tidak pernah publik.
6. **Akun dengan anak yang belum lunas tidak boleh menambah anak baru** sampai diselesaikan —
   tetapi harus diberi jalan keluar (tombol bayar anak tersebut), bukan pesan buntu.
7. **Kunci jawaban tidak pernah sampai ke browser.** Soal dikirim tanpa kolom jawaban benar.
8. **Penilaian 100% di server.** Klien hanya mengirim pilihan jawaban.
9. **Ujian satu kali.** Satu attempt per peserta; tidak ada reset mandiri.
10. **Deadline ujian dari server.** Manipulasi jam perangkat tidak berpengaruh.
11. **Hasil dan peringkat tertutup** sampai panitia mengumumkan. Sebelum itu, semua tampilan
    skor/peringkat harus kosong atau "belum diumumkan".
12. **Kode peserta hanya bisa dipakai pemilik anak** (atau panitia).
13. **Setiap keputusan pembayaran tercatat** (diajukan / disetujui / ditolak + siapa pelakunya).
14. **Papan skor latihan ≠ klasemen olimpiade.** Dua sistem peringkat terpisah dan tidak boleh dicampur.

---

## 10. Gamifikasi (mengapa anak mau berlatih)

| Elemen | Cara kerja | Tujuan |
|---|---|---|
| **Milestone** | 4 tahap per kelas, 10 soal per tahap | Membuat latihan terasa pendek, bukan ujian besar |
| **Bintang** | 1–3 bintang per milestone berdasarkan jumlah benar | Umpan balik cepat, alasan mengulang |
| **XP & level** | XP dari jawaban benar; level dengan gelar (Pemula → …) | Rasa kemajuan jangka panjang |
| **Streak** | Hari berturut-turut latihan | Kebiasaan |
| **Badge** | Penghargaan untuk pencapaian tertentu | Koleksi & motivasi |
| **Papan skor** | Peringkat nasional & sekolah | Kompetisi sosial yang sehat |
| **Retry** | Boleh ulang, tapi XP dipotong | Tetap adil: usaha pertama lebih bernilai |

Prinsip: gamifikasi **hanya untuk latihan**. Ujian resmi sengaja dibuat tenang, tanpa bintang
dan tanpa XP — supaya anak fokus.

---

## 11. Arsitektur teknis

### 11.1 Stack

| Lapis | Teknologi | Catatan |
|---|---|---|
| Frontend | HTML + CSS + JavaScript vanilla (tanpa framework) | Statis, cepat, mudah dirawat, tanpa build step |
| Auth | Supabase Auth (email + password) | Satu akun per wali |
| Database | PostgreSQL 17 (Supabase) | 17 tabel, RLS aktif di semua tabel |
| Logika bisnis | RPC Postgres (`SECURITY DEFINER`) | 21 fungsi; penilaian & validasi di server |
| Storage | Supabase Storage (3 bucket) | `bukti-bayar` (privat), `foto-hadir` (privat), `publik` (QRIS) |
| Hosting | Vercel (static) | Rewrite root → `web/` |
| Audio soal | MP3 pra-render (edge-tts, suara neural Indonesia) | 1 file per soal, fallback ke Web Speech API |
| Backup | Snapshot harian di dalam DB + push ke URL eksternal | Retensi 14 hari |

### 11.2 Mengapa tanpa framework

Audiens akhir adalah anak SD dan orang tua di jaringan seluler daerah. Halaman statis + RPC
menghasilkan bundle kecil, waktu muat cepat, dan permukaan serangan minimal. Tidak ada state
klien yang dipercaya.

### 11.3 Prinsip keamanan

- **Server-authoritative**: skor, XP, streak, badge, kode peserta, dan validasi sesi semuanya
  dihitung di database.
- **RLS di semua tabel**: orang tua hanya bisa membaca/menulis data anaknya sendiri.
- **Bucket privat** untuk bukti bayar dan foto kehadiran; akses lewat kebijakan, bukan URL publik.
- **Role tidak bisa dinaikkan sendiri** (trigger penjaga pada profil).
- **Grant fungsi minimal**: fungsi internal tidak dapat dipanggil publik.
- **Data anak minimal**: nama, sekolah, kelas, tanggal lahir, persetujuan orang tua — tidak ada
  NIK, alamat, atau nomor telepon anak.

### 11.4 Model data ringkas

| Kelompok | Tabel | Isi |
|---|---|---|
| Identitas | `profiles`, `children` | Akun wali & profil anak |
| Lomba | `registrations`, `payments`, `payment_audit_log`, `exam_sessions` | Pendaftaran, pembayaran, jejak audit, slot sesi |
| Soal & latihan | `question_packs`, `questions`, `latsol_assignments`, `latsol_attempts` | Bank soal, penugasan milestone, attempt latihan |
| Gamifikasi | `xp_ledger`, `streaks`, `badges`, `child_badges` | XP, streak, badge |
| Ujian | `exam_attempts`, `exam_answers` | Attempt ujian & jawaban |
| Operasional | `event_config`, `backup_snapshots` | Harga/status lomba, snapshot backup |

---

## 12. Desain & pengalaman

### 12.1 Dua bahasa visual

- **Ruang orang tua** (landing, auth, dashboard, pendaftaran, sertifikat): tenang, resmi,
  tipografi rapi, dominan biru navy. Orang tua menyerahkan data dan uang di sini — kesan
  "mainan" akan mengurangi kepercayaan.
- **Ruang anak** (latihan, ujian): tombol besar, warna cerah, maskot gajah, audio, animasi ringan.

### 12.2 Aksesibilitas & keterbacaan

- Kontras warna memenuhi standar aksesibilitas pada seluruh halaman.
- Semua soal punya jalur audio (**🔊 Bacakan**) — penting untuk Kelas 1 yang belum lancar membaca.
- Target sentuh besar, satu soal per layar, teks pendek.
- Struktur navigasi konsisten di semua halaman.

### 12.3 Maskot

Satu karakter (gajah kecil) sebagai pemandu di landing dan penghibur di area anak. Alasan
pemilihan: terhubung ke identitas penyelenggara dan mudah digambar ulang untuk media sosial.

---

## 13. Status implementasi (per 13 Desember 2026)

### Sudah jalan di produksi

- Landing, auth, dashboard, pendaftaran + pembayaran manual, verifikasi panitia, kode peserta.
- Latihan 4 milestone dengan bank 320 soal (K1–K3), audio MP3 untuk seluruh soal.
- Papan skor latihan nasional & sekolah.
- Ujian resmi: validasi kode, foto kehadiran, timer server, satu attempt, penilaian server.
- Sertifikat digital (peserta & juara), gerbang pengumuman hasil.
- Panel panitia: verifikasi bayar + audit log, status lomba, paket soal, pengumuman/QRIS/kontak tunai.
- Kebijakan privasi, backup harian otomatis.
- Audit alur pengguna: 14 temuan usability sudah diperbaiki dan diverifikasi.

### Perlu diselesaikan sebelum peluncuran publik

- Mengunggah **QRIS resmi** panitia dan mengisi kontak pembayaran tunai.
- Menetapkan **tanggal ujian** (jendela waktu sesi belum aktif sampai tanggal diisi).
- Mengganti soal paket ujian (saat ini masih salinan paket latihan) dan menjadwalkan rilis paket.
- Menghapus akun demo dan mereset data uji.
- Mengaktifkan domain resmi & email pengirim (SMTP) untuk verifikasi/pemulihan akun.
- Menyetel pembatasan laju login di penyedia auth.

---

## 14. Risiko & mitigasi

| Risiko | Dampak | Mitigasi yang sudah ada |
|---|---|---|
| Orang tua transfer nominal bulat | Pembayaran sulit dicocokkan | Nominal unik per pendaftaran |
| Bukti bayar palsu / salah unggah | Peserta tidak sah | Verifikasi panitia + alasan penolakan + audit log |
| Koneksi internet anak putus saat ujian | Jawaban hilang | Timer server, jawaban dikirim bertahap, auto-submit saat waktu habis |
| Anak membuka aplikasi lain | Kecurangan | Tata tertib, foto kehadiran, satu attempt, hasil digerbangi |
| Soal bocor sebelum hari-H | Lomba tidak sah | Kunci jawaban tidak pernah ke klien, paket ujian dipisah dari latihan |
| Data anak disalahgunakan | Risiko etika & hukum | Data minimal, bucket privat, halaman privasi, akses berbasis kepemilikan |
| Panitia kewalahan memverifikasi | Pendaftaran macet | Antrean terpusat, status jelas, keputusan satu klik |
| Kehilangan data | Lomba gagal | Backup harian + retensi 14 hari |

---

## 15. Roadmap yang masuk akal

Urutan ini menjaga produk tetap jujur pada tujuannya:

1. **Peluncuran bersih** — QRIS asli, tanggal ujian, paket ujian final, hapus data demo.
2. **Operasional hari-H** — mode ujian stabil, pemantauan attempt, jalur bantuan darurat.
3. **Pasca-lomba** — publikasi hasil, distribusi sertifikat, rekap statistik peserta per sekolah.
4. **Iterasi berikutnya** (opsional, perlu keputusan bisnis): kategori TK/RA, pembayaran
   otomatis (payment gateway), pendaftaran per sekolah, laporan untuk dinas pendidikan,
   multi-tahun (OSSS 2028) dengan data historis.

---

## 16. Glosarium

| Istilah | Arti |
|---|---|
| **OSSS** | Olimpiade Sains Sulawesi Selatan |
| **Kategori / SD1-SD2-SD3** | Kelas 1 / 2 / 3 SD-MI |
| **Latsol** | Latihan soal (bukan ujian, tidak menentukan juara) |
| **Milestone** | Satu bab latihan berisi 10 soal; ada 4 bab per kelas |
| **Kode peserta** | 6 karakter unik, terbit setelah pembayaran disetujui, dipakai masuk ujian |
| **Nominal unik** | Rp30.000 + 3 digit pembeda (contoh Rp30.216) untuk mencocokkan transfer |
| **Sesi ujian** | Slot waktu pengerjaan (contoh Sesi 2 · 09.00–09.25 WITA) |
| **Attempt** | Satu percobaan mengerjakan (latihan: bisa diulang; ujian: sekali) |
| **Gerbang pengumuman** | Saklar panitia yang membuka hasil & peringkat |
| **Papan skor** | Peringkat latihan (terpisah dari klasemen olimpiade) |

---

## 17. Cara memakai dokumen ini

Jika dokumen ini dipakai sebagai konteks untuk AI:

- Anggap **bagian 9 (Aturan bisnis)** sebagai *hard constraint* — jangan usulkan fitur yang
  melanggarnya (misalnya menampilkan skor ujian sebelum diumumkan, atau membuat kode peserta
  terbit otomatis tanpa verifikasi).
- Anggap **bagian 5 (Ruang lingkup)** sebagai pagar: fitur di luar daftar "Termasuk" adalah
  keputusan bisnis baru, bukan detail teknis.
- Untuk pekerjaan teknis, sumber kebenaran tambahan ada di `docs/db-schema.md` (tabel, RPC,
  RLS, storage) dan `web/` (implementasi halaman).
- Jika ada pertentangan antara dokumen lama (`docs/konsep-osss-v2.md` menyebut TK/RA dan
  Rp20.000) dan dokumen ini, **dokumen ini yang berlaku** karena mencerminkan implementasi
  yang berjalan.

---

*Dokumen ini ditulis untuk dibaca manusia dan mesin. Perbarui bila aturan bisnis berubah,
bukan hanya bila kode berubah.*
