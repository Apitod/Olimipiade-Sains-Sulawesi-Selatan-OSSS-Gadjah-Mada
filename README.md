# OSSS 2027 — Olimpiade Sains Sulawesi Selatan

Website lomba + platform ujian untuk **TK/RA** dan **SD/MI Kelas 1** se-Sulawesi Selatan.
Diselenggarakan oleh **Gadjah Mada**.

Prototipe interaktif: situs publik (company profile), akun peserta, pendaftaran + pembayaran
Midtrans, dashboard, try out, ujian resmi, panel panitia, peringkat, dan sertifikat digital.

---

## Coba sekarang

```bash
cd prototype
python3 -m http.server 8765
```

Buka **http://localhost:8765**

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
mengarahkan semua URL ke folder `prototype/`.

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
- Kalau **Root Directory** diisi `prototype`, `vercel.json` di root diabaikan. Itu tetap
  jalan (semua file statis), tapi tanpa rewrite/cache header. Pilih salah satu, jangan dua-duanya.
- Data prototipe tersimpan di **localStorage masing-masing browser**. Pengunjung baru
  mulai dari kosong; akun demo di atas tidak otomatis ada di perangkat mereka.
- Semua URL bersih: `/` langsung menampilkan landing page, `/app.html?code=…` untuk ujian,
  dst. File fisiknya tetap di `prototype/` lewat rewrite — tanpa redirect, jadi tidak
  mungkin ada loop reload.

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
