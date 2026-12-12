# OSSS 2027 — Olimpiade Sains Sulawesi Selatan

Website lomba + platform ujian untuk **TK/RA** dan **SD/MI Kelas 1** se-Sulawesi Selatan.
Diselenggarakan oleh **Gadjah Mada**.

Prototipe interaktif: situs publik (company profile), akun peserta, pendaftaran + pembayaran
Midtrans, dashboard, try out, ujian resmi, panel panitia, peringkat, dan sertifikat digital.

---

## Coba sekarang

Ada dua versi di repo ini:

| Folder | Isi | Data |
|---|---|---|
| `web/` | **versi produksi** — Supabase (auth, latihan soal, XP, papan skor) | Postgres + RLS |
| `prototype/` | demo lama, semua di browser | localStorage |

### Versi produksi (`web/`)

```bash
cd web
python3 -m http.server 8902
```

Buka **http://localhost:8902**

Konfigurasi Supabase ada di `web/js/config.js` (URL + publishable key, aman untuk publik).

Halaman: `index.html` (landing + maskot) · `auth.html` · `dashboard.html` ·
`latsol.html` (kartu milestone) · `latsol-play.html` (10 soal) · `leaderboard.html` ·
`daftar.html` (daftar + bayar) · `admin.html` (panel panitia).

### Akun demo (data papan skor sudah terisi)

| Peran | Email | Sandi |
|---|---|---|
| Panitia (admin) | `demo.panitia@osss2027.test` | `osss2027` |
| Peserta Kelas 1 | `demo+aisyah.putri@osss.test` | `demo1234` |
| Peserta Kelas 1 | `demo+rifqi.alfarizi@osss.test` | `demo1234` |
| Peserta Kelas 2 | `demo+bintang.pratama@osss.test` | `demo1234` |
| Peserta Kelas 3 | `demo+zahra.amelia@osss.test` | `demo1234` |

10 akun demo total (`demo+…@osss.test`), masing-masing punya profil anak dan riwayat latihan.
Hapus semuanya sebelum rilis:

```sql
delete from auth.users where email like 'demo+%' or email = 'demo.panitia@osss2027.test';
```

### Jadwal rilis milestone

Paket demo sengaja dipublish dengan tanggal 21 hari ke belakang supaya semua milestone bisa dicoba.
Saat mau rilis beneran, set ulang jadwalnya:

```sql
update public.question_packs set published_at = now() where status = 'published';
-- atau tarik dulu lewat panel admin (tombol Tarik), publish lagi saat hari-H
```

### Demo lama (`prototype/`)

```bash
cd prototype
python3 -m http.server 8765
```

> Wajib lewat `localhost`, jangan `file://` — kamera butuh secure context.

### Akun demo

| Peran | Email | Sandi |
|---|---|---|
| Orang tua / peserta | `wali@osss.id` | `osss2027` |
| Panitia | `panitia@osss.id` | `osss2027` |
| Kode undangan panitia | `OSSS2027` | |

Bisa juga daftar akun baru sendiri — datanya tersimpan di browser (localStorage).

---

## Deploy ke Vercel

Repo sudah disiapkan untuk deploy langsung tanpa build step. File `vercel.json` di root
mengarahkan halaman produksi ke folder `web/` (dan membiarkan `/prototype/*` tetap bisa dibuka sebagai demo).

1. Buka [vercel.com/new](https://vercel.com/new) → **Import Git Repository** →
   pilih `Apitod/Olimipiade-Sains-Sulawesi-Selatan-OSSS-Gadjah-Mada`.
2. Isi form:
   - **Framework Preset**: `Other`
   - **Root Directory**: biarkan **kosong** (jangan diisi `prototype`)
   - **Build Command**: kosongkan
   - **Output Directory**: kosongkan
3. Klik **Deploy**. Selesai — URL `https://<nama-project>.vercel.app` langsung hidup.

Yang perlu diketahui:

- Kamera (foto kehadiran) butuh HTTPS — Vercel sudah menyediakannya otomatis.
- Kalau **Root Directory** diisi `prototype`, `vercel.json` di root diabaikan.
- Data produksi ada di **Supabase**, bukan di browser. Akun demo lama tidak berlaku di versi baru.
- Domain `olimipiade-sains-sulawesi-selatan-o-one.vercel.app` sekarang menyajikan `web/`.

### Pembayaran (manual)

Biaya Rp30.000 per peserta. Dua metode:

- **QRIS / Transfer** — peserta unggah bukti ke Storage (`bukti-bayar`, privat), panitia buka lewat link tanda tangan 5 menit lalu setujui.
- **Tunai (Cash)** — peserta kirim pendaftaran, panitia verifikasi saat uang diterima.

Nominal dibuat unik (Rp30.xxx) supaya transfer mudah dicocokkan. QRIS masih placeholder:
ganti `web/assets/qris-placeholder.svg` dengan gambar QRIS resmi panitia.

Kode peserta baru terbit setelah `admin_review_payment` menyetujui.

### Menjadikan akun sebagai panitia

Setelah panitia mendaftar di situs, jalankan di SQL editor Supabase:

```sql
update public.profiles set role = 'admin' where email = 'email-panitia@contoh.id';
```

### Alternatif: GitHub Pages

Kalau mau pakai Pages, aktifkan manual di **Settings → Pages → Source: Deploy from a branch
→ `main` / root**, lalu buka `https://apitod.github.io/Olimipiade-Sains-Sulawesi-Selatan-OSSS-Gadjah-Mada/`.
Tidak perlu `vercel.json` untuk mode ini.

---

## Alur yang bisa dicoba

```
Landing → Daftar akun → Tambah anak → Daftarkan (Rp20.000)
   ↓ pilih sesi ujian → bayar (QRIS simulasi / Midtrans sandbox)
   ↓ kode peserta 6 karakter terbit
Dashboard → [Masuk Ujian]
   ↓ Tata Tertib (wajib dicentang) → Cek perangkat → Siap mulai
   ↓ hitung mundur 3-2-1 → soal bergambar + audio
   ↓ submit
Admin → Ujian [Buka ujian] → Hasil [Umumkan hasil]
   ↓
Dashboard peserta: nilai + peringkat + sertifikat (cetak/PDF)
```

---

## Isi

| Halaman | Fungsi |
|---|---|
| `prototype/index.html` | Landing / company profile: hero, kategori, jadwal, sesi, hadiah, FAQ |
| `prototype/auth.html` | Masuk & daftar akun (email + sandi) |
| `prototype/dashboard.html` | Status, try out, profil anak, hasil, sertifikat |
| `prototype/daftar.html` | Pendaftaran + pilih sesi + pembayaran |
| `prototype/app.html` | Mesin ujian: mode latihan & lomba, audio, kamera |
| `prototype/sertifikat.html` | Sertifikat A4 landscape (cetak / simpan PDF) |
| `prototype/admin.html` | Panel panitia: soal, pendaftaran, pembayaran, ujian, hasil, pengumuman |
| `prototype/server/` | Backend Midtrans (Express + Snap + webhook) |
| `docs/` | Dokumen konsep produk |

---

## Fitur utama

**Peserta**
- Satu akun untuk banyak anak; kode peserta per anak
- Try out gratis dengan riwayat & progress
- Soal bergambar dengan tombol **Bacakan Soal** (audio neural, bukan TTS runtime)
- Resume: putus koneksi → masuk lagi dengan kode yang sama
- Ujian dibuka/ditutup panitia; tidak ada feedback di tengah ujian

**Panitia**
- Bank soal + item analysis
- Verifikasi pembayaran + rekap penerimaan
- Kapasitas sesi, toggle buka ujian, monitor peserta yang submit
- Peringkat per kategori (benar → waktu), tombol umumkan hasil
- Pengumuman ke dashboard peserta

**Pembayaran**
- Mode simulasi (tanpa server) → QRIS/VA palsu, kode tetap terbit
- Mode Midtrans sandbox → Snap + webhook signature SHA-512 (`server/`)

---

## Desain

Dua bahasa visual, satu brand:

- **Halaman publik & uang** → tenang, kredibel, resmi (navy + gold)
- **Halaman anak** → playful, tombol 3D, audio, bintang (biru langit + kuning)

Aturan warna: biru = aksi, hijau = benar, merah = salah, **kuning = "dengar"**.
Tidak ada mekanik nyawa/hearts — tidak ada yang mengunci anak dari ujian.

---

## Catatan prototipe

- Data disimpan di **localStorage** (akun, anak, pendaftaran, hasil, konfigurasi lomba).
  Membersihkan cache browser = reset semua.
- Timer ujian masih berjalan di klien. Produksi: server-authoritative.
- Bank soal baru 5 contoh, dipakai kedua kategori.
- Backend Midtrans di `server/` masih scaffold: `Map` di memori, tanpa auth/rate-limit.
  Checklist produksi ada di `prototype/server/README.md`.

---

## Teknis

Tanpa build step. HTML + CSS + JavaScript vanilla, font & audio di-host lokal
(Baloo 2 + Nunito variable, 27 file MP3 neural id-ID).

```
store.js      store bersama (localStorage) untuk semua halaman
config.js     konfigurasi Midtrans (client key, api base, harga)
tools/        generator audio (edge-tts)
server/       Express + midtrans-client
```

## Ujian olimpiade & sertifikat

- Masuk lewat `exam.html` dengan **kode peserta** 6 karakter (wajib login).
- 20/25/30 soal sesuai kelas, waktu berjalan di server (`deadline_at`), satu percobaan per kode.
- Jawaban dikirim ke `exam_submit`; nilai **tidak** dikirim ke browser selama `event_config.is_published = false`.
- Panitia membuka hasil dari panel admin (**Umumkan/Tarik hasil**) → nilai + peringkat + sertifikat aktif.
- `sertifikat.html?code=…` merender sertifikat A4 landscape (semua peserta; juara 1–3 dapat label juara) dan bisa dicetak/PDF.

Paket ujian dibuat dari panel admin: tombol **Buat paket ujian** menyalin paket latihan menjadi `kind = 'exam'` (draft).
Ganti soalnya sebelum dipublish — salinan awal isinya sama dengan paket latihan.
