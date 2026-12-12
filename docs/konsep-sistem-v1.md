> **Dokumen lama.** Digantikan oleh `konsep-osss-v2.md`.
> Catatan: rencana pendaftaran massal per sekolah di dokumen ini **dibatalkan** —
> v1 hanya mendukung pendaftaran mandiri oleh orang tua/wali.

# OSM Makassar 2027 — Konsep Sistem Ujian

> Dokumen kerja v1. Fokus: **mesin ujian & admin**. Referensi: `Proposal_OSM_Makassar_2027.pdf`.

---

## 0. Prinsip Desain (jangan dilanggar)

1. **Anak TK/SD 1–3 bukan user biasa.** Mereka belum bisa baca instruksi panjang, belum bisa login email, dan panik kalau ada popup. Semua desain diukur dari "anak 5 tahun bisa selesai tanpa nangis".
2. **Orang tua adalah co-user.** Bukan musuh. Mereka yang pegang HP, mereka yang kasih izin, mereka yang baca tombol.
3. **Server yang pegang waktu, bukan HP.** Timer klien cuma hiasan.
4. **Jangan pernah kehilangan jawaban.** WiFi sekolah jelek. Setiap jawaban harus tersimpan walau koneksi putus.
5. **Pengawasan = pencegahan, bukan penindakan.** Verifikasi pemenang, bukan 5.000 anak.

---

## 1. Dua Mode, Satu Engine

Ini keputusan produk paling penting. Pisahkan:

| | **Mode Latihan (Try Out)** | **Mode Lomba (Resmi)** |
|---|---|---|
| Akses | Terbuka, siapa saja | Undangan / kode peserta |
| Biaya | Gratis | Rp20.000 (via sekolah/panitia) |
| Pengulangan | Bisa berkali-kali | 1x |
| Jadwal | Kapan saja | Serentak / per gelombang |
| Hasil | Langsung + pembahasan | Ditahan sampai pengumuman |
| Kamera | Off | Opsional (lihat §5) |
| Anti-cheat | Acak soal saja | Berlapis (§6) |
| Tujuan | Funnel pendaftaran + uji beban | Kompetisi |

Kenapa penting:
- **Funnel.** Try out gratis = mesin pendaftaran. Anak coba → orang tua lihat skor & rapor → yakin daftar lomba Rp20k. Konversi jauh lebih tinggi daripada poster.
- **Load test gratis.** Ribuan anak latihan = data nyata kapasitas server sebelum hari-H.
- **Kualitas soal.** Item analysis dari mode latihan langsung nunjuk soal yang ambigu.
- **Gladi.** Proposal §6 poin 4 minta simulasi pra-lomba. Mode "Gladi" = engine sama, soal dummy, hasil dibuang.

Satu codebase, satu tabel `exams` dengan flag `mode: practice | official | rehearsal`.

---

## 2. Alur Peserta

```
[Orang tua/sekolah]
   daftar (bulk Excel atau form) → bayar → terima KODE PESERTA (6–8 karakter)
        │
        ▼
[Anak buka link] ──► HALAMAN SAMBUTAN (nama + avatar, tombol besar "MULAI")
        │
        ▼
   PERSIAPAN (preflight)  ── cek: suara nyala? kamera? koneksi? layar penuh?
        │                     + "GERBANG ORANG TUA" (lihat §7)
        ▼
   INSTRUKSI (audio + gambar, 15 detik) → hitung mundur 3-2-1
        │
        ▼
   SOAL 1..N  ──► tiap soal: [Gambar] [🔊 Bacakan] [pilihan gambar besar]
        │              jawaban langsung tersimpan (autosave)
        │              progress = bintang, bukan "12/20"
        ▼
   KONFIRMASI SELESAI (2x, dengan bahasa anak)
        │
        ▼
   SKOR (mode latihan) / "Terima kasih!" (mode lomba)
```

**Login anak:** JANGAN email+password. Cukup **kode peserta** (tanpa karakter ambigu: `0/O`, `1/l/I` dibuang). Plus QR di kartu yang dicetak sekolah. Sekolah bisa bulk-generate kartu PDF.

**Resume:** kalau anak keluar/koneksi putus → login ulang dengan kode → langsung balik ke soal terakhir, timer jalan terus (server yang hitung).

---

## 3. Engine Ujian — Keputusan Teknis

### 3.1 Server-authoritative time
```
attempts.started_at, duration_sec, deadline = started_at + duration_sec
grace_sec = 45s  (untuk submit terakhir di koneksi lambat)
```
- Klien tidak pernah kirim "sisa waktu". Klien terima `remaining_ms` + `server_now` tiap heartbeat (15–20 detik) dan koreksi drift.
- Setiap POST jawaban divalidasi `now() <= deadline + grace`, kalau lewat → tolak + paksa submit.
- Worker/cron tiap 30 detik: autosubmit attempt yang lewat deadline.
- **Jangan** pakai `setTimeout` di klien sebagai otoritas. Anak bisa ganti jam HP.

### 3.2 Autosave per jawaban (bukan per halaman)
- 1 jawaban = 1 `POST /attempts/:id/answers` dengan `idempotency_key` (UUID dari klien).
- Klien simpan di `localStorage` dulu → kirim → tandai terkirim. Gagal → retry exponential backoff (1s, 2s, 4s, 8s, max 30s).
- Indikator kecil "✓ tersimpan" di pojok. Kalau offline: "Menunggu koneksi…" (jangan panik-kan anak, jangan pakai ikon merah).
- Boleh ganti jawaban selama waktu masih ada (anak sering berubah pikiran). Simpan `revision` + `answer_events` untuk forensik.

### 3.3 Tipe soal untuk usia dini
MVP cukup **3 tipe**, sisanya nanti:

| Tipe | Kegunaan | Catatan |
|---|---|---|
| `single_choice_image` | 90% soal TK–SD1 | Pilihan berupa gambar besar + label kecil |
| `single_choice_text` | SD2–SD3 | Teks pendek, max 8 kata |
| `listen_choice` | Soal mendengarkan | Audio sebagai soal, pilihan gambar |

Hindari dulu: drag-drop, isian bebas, menjodohkan. Semua itu menambah kompleksitas penilaian & sentuhan (dan anak TK gagal drag-drop di trackpad).

### 3.4 Skema soal (payload ke klien)
```json
{
  "id": "q_12",
  "type": "single_choice_image",
  "prompt_text": "Mana yang termasuk benda hidup?",
  "prompt_audio": "https://cdn.osm/q12.mp3",
  "image": "https://cdn.osm/q12.webp",
  "options": [
    { "id": "a", "label": "Kucing", "image": "https://cdn.osm/q12a.webp", "audio": "https://cdn.osm/q12a.mp3" },
    { "id": "b", "label": "Batu",   "image": "https://cdn.osm/q12b.webp", "audio": "https://cdn.osm/q12b.mp3" }
  ],
  "points": 1
}
```
Audio per pilihan itu nilai tambah besar: anak tap gambar → dengar namanya. Bikin soal "mengenal benda" jadi bisa dikerjakan tanpa baca.

### 3.5 Prefetch
Saat anak di soal 5, klien sudah download aset soal 6. Tapi **jangan** preload 30 soal sekaligus (boros kuota orang tua + bikin HP low-end nge-lag).

### 3.6 Skala
5.000 peserta × 1 jawaban/60 detik ≈ **83 write/detik**. Heartbeat 20 detik ≈ 250/detik. Ini **kecil**. Satu VPS 4 vCPU + Postgres + Redis cukup. Yang berat cuma dua:
1. **Thundering herd** saat start serentak → pecah jadi gelombang per sekolah (proposal sudah mengizinkan).
2. **Bandwidth audio/gambar** → wajib CDN (Cloudflare gratis sudah cukup), aset `.webp` + `.mp3` terkompresi.
Jangan tergoda Kubernetes. Bukan masalahnya.

---

## 4. Fitur "Bacakan Soal"

Ini fitur pembeda produknya. Detail yang menentukan berhasil/gagal:

### 4.1 Sumber suara
| Opsi | Kualitas | Biaya | Rekomendasi |
|---|---|---|---|
| **Rekaman manusia** (1 suara guru, logat Makassar, hangat) | Terbaik, dipercaya orang tua | 1 sesi rekaman | **Untuk mode Lomba** |
| **TTS server** (ElevenLabs/Google) | Bagus, konsisten | per karakter | Cadangan / bank soal baru |
| **Web Speech API** (`speechSynthesis`) | Gratis, tapi **tidak konsisten** | 0 | **Hanya fallback** |

**Penting:** Web Speech API di Android sering tidak punya voice `id-ID`, dan suaranya bisa terdengar robotik/menakutkan untuk anak. Wajib deteksi:
```js
const hasID = speechSynthesis.getVoices().some(v => v.lang.startsWith('id'))
```
Kalau tidak ada → pakai MP3 dari server. Jadi **selalu ada MP3 per soal**, TTS cuma pelengkap.

### 4.2 UX tombol
- Tombol besar (min 64px) dengan ikon speaker + label "Bacakan" (bukan cuma ikon — orang tua harus paham tanpa nebak).
- **Auto-play** saat pindah soal *kalau* audio sudah pernah di-unlock oleh gesture pertama (aturan autoplay browser). Kalau belum → tombol berdenyut pelan.
- Boleh diulang **tanpa batas** selama ujian. Ini bukan curang, ini akomodasi.
- Sedang bicara → tombol berubah jadi "Berhenti". Klik lagi = ulang.
- Kecepatan 0.9x untuk TK (anak butuh jeda), 1.0x untuk SD3.
- Instruksi & tombol juga dibacakan, bukan cuma soal.
- Setting volume/suara ada di preflight, dengan tombol "Coba suara" (putar contoh).

### 4.3 Aksesibilitas
- `aria-label` di semua tombol, navigasi keyboard (untuk anak dengan kebutuhan khusus).
- Teks soal tetap ada (orang tua bisa baca), tapi bukan satu-satunya jalur.

---

## 5. Kamera — Rekomendasi Jujur

Ini bagian yang perlu lo dengar mentah-mentah.

### 5.1 Masalahnya
1. **TK tidak bisa dites "mandiri".** Proposal sendiri bilang orang dewasa boleh bantu buka aplikasi & baca instruksi. Anak 5 tahun yang dikasih tablet dan ditinggal = dia main kamera, bukan ngerjain soal.
2. **Kamera tidak membuktikan apa-apa kalau orang tua duduk di samping (di luar frame) atau di belakang kamera.** Deteksi "ada 2 wajah" gampang diakali: orang tua mundur 50cm.
3. **Live video 5.000 anak** = biaya bandwidth besar, risiko privasi besar, dan tim panitia tidak akan sanggup menonton 5.000 stream. Tidak ada ROI.
4. **UU PDP 27/2022**: data anak = kategori spesifik, wajib consent orang tua, minimisasi, ada masa retensi. Rekaman wajah anak adalah data paling sensitif yang bisa lo kumpulkan.
5. **Efek psikologis.** "Kamera menatapmu selama ujian" untuk anak TK itu menakutkan. Bisa bikin anak nangis / orang tua marah di grup WA.

### 5.2 Yang gue sarankan: bertingkat, bukan toggle on/off

**Tier 0 — Mode Latihan: kamera OFF total.** Nol risiko.

**Tier 1 — Mode Lomba (default, rekomendasi gue): "Presensi Visual"**
- 1 foto saat mulai (dengan izin eksplisit orang tua di layar yang sama).
- 2–4 foto acak selama ujian, resolusi kecil (320×240, JPEG q0.6, ±20KB), diambil di klien, **bukan stream**.
- Tujuan: bukti kehadiran & konteks, bukan pengawasan real-time.
- Foto dienkripsi, akses panitia saja via signed URL, **auto-hapus 14 hari** setelah lomba.
- Biaya bandwidth: 5.000 × 5 foto × 20KB = **500MB total**. Nol masalah.

**Tier 2 — Hanya untuk final/verifikasi pemenang:** snapshot lebih sering + opsi live view **hanya untuk sesi yang sudah ter-flag**. Maksimal puluhan, bukan ribuan.

**Klaim ke publik:** "Pengawasan Ringan" / "Pemeriksaan Kehadiran", bukan "diawasi kamera". Framing menentukan penerimaan orang tua.

### 5.3 Insight utama: verifikasi pemenang, bukan semua peserta
Lo tidak perlu mengawasi 5.000 anak. Lo perlu memverifikasi **~30 anak** yang menang (juara 1–3 × 4 kategori).

Kontrol yang jauh lebih efektif dan murah:
- Foto awal + foto acak sebagai **bukti** kalau ada protes.
- **Item analysis**: anak yang jawab 30 soal dalam 45 detik dengan benar semua → flag untuk ditinjau.
- **Wawancara/tie-break round** untuk juara 1 tiap kategori (proposal sudah menyediakan tie-break).
- **Pola jawaban identik** antar peserta (dua anak di sekolah sama, jawaban & waktu hampir identik) → flag.

Ini yang benar-benar menangkap "dibantu orang tua", dan tidak menghukum anak yang WiFi-nya jelek.

---

## 6. Anti-Cheat Berlapis (yang benar-benar bekerja)

Urut dari paling efektif:

1. **Acak urutan soal + acak urutan pilihan** (deterministik per peserta, seed = `attempt_id`). Membunuh sharing jawaban "nomor 5 jawabannya B" di grup WA. Effort: nyaris nol.
2. **Beberapa varian soal dari pool** (misal 3 form per kategori). Effort sedang, dampak besar.
3. **Event log integritas** (bukan auto-diskualifikasi):
   - `blur`, `visibility_hidden`, `fullscreen_exit`, `copy`, `paste`, `contextmenu`, `devtools_hint`, `offline`, `multi_session`
   - Dicatat dengan timestamp, ditampilkan sebagai badge di admin.
   - **Jangan pernah auto-DQ anak.** WiFi putus ≠ curang. Guru yang keliling kelas juga bikin blur.
4. **Anomali waktu**: waktu per soal < 3 detik atau total selesai < 40% durasi → flag.
5. **Multi-session**: 1 kode dipakai 2 device bersamaan → tolak device kedua (atau flag + izinkan dengan catatan, karena HP sering di-share).
6. **Review manual top-N** sebelum pengumuman (§5.3).

Prinsip: **sistem menandai, manusia memutuskan.** Semua keputusan DQ ada di admin dengan alasan tertulis + audit log. Proposal bilang "keputusan juri final" — lo butuh bukti untuk itu.

---

## 7. UI Anak & Gerbang Orang Tua

### 7.1 Layar soal
- **1 soal = 1 layar.** Tanpa scroll.
- Pilihan jawaban = kartu besar (min 120px tinggi, 2 kolom), gambar dominan, label kecil.
- Target sentuh min 64px, jarak antar tombol min 16px (anak sering salah tap).
- Progress = **bintang/jejak** (`●●●○○`), bukan "Soal 8 dari 25". Angka bikin cemas.
- Timer: **jangan tampilkan angka besar** untuk TK. Tampilkan bar yang menyusut pelan. Peringatan halus (bunyi lembut + "5 menit lagi") hanya di 5 menit terakhir.
- Tidak ada tombol "back" browser yang membawa keluar ujian (pakai `beforeunload` + konfirmasi).
- Warna: kontras tinggi, tanpa animasi berat, tanpa video. HP low-end harus 60fps.
- Uji wajib di: Android 360px lebar, tablet 1024×600, Chrome. Itu device mayoritas.

### 7.2 Gerbang Orang Tua (Parent Gate)
Sebelum ujian mulai, layar yang **hanya bisa dilewati orang dewasa**:
> "Bagian ini untuk orang tua/wali. Ketik 4 angka yang muncul: **7 2 9 4**"

Fungsinya tiga sekaligus:
1. **Consent** privasi + kamera (checkbox + teks singkat, bukan 3 halaman).
2. **Mencegah anak masuk mode lomba tanpa sengaja.**
3. **Bukti persetujuan** tercatat (timestamp + versi kebijakan), penting untuk UU PDP.

Sekalian di layar ini: penjelasan aturan dalam 3 kalimat + tombol "Saya mengerti, mulai".

---

## 8. Admin — Modul & Prioritas

Fokus hari ini: yang dipakai **panitia**, bukan yang kelihatan keren.

### 8.1 Bank Soal (inti)
- Hierarki: `Kategori (A–D) → Topik (sains/logika/alam) → Soal`.
- Editor soal dengan upload gambar + audio per soal & per pilihan, preview **persis seperti yang dilihat anak** (tombol "Lihat sebagai anak").
- **Import Excel/CSV** (panitia soal pasti kerja di spreadsheet) + template.
- Status: `draft → review → approved → retired`. Versioning (jangan edit soal yang sudah dipakai ujian — buat versi baru).
- Tag kesulitan (`easy/normal/hard`) untuk komposisi paket.
- **Item analysis otomatis** setelah ujian: % benar, rata-rata waktu, daya beda. Soal dengan % benar < 20% atau > 95% di-flag "tinjau ulang".

### 8.2 Paket Ujian (exam builder)
- Pilih soal dari bank (manual atau acak sesuai komposisi: 40% easy, 40% normal, 20% hard).
- Set: durasi, jumlah soal, nilai, acak soal/pilihan, `mode` (practice/official/rehearsal), jadwal buka-tutup, gelombang.
- Generate **token sesi** & kode peserta.
- Duplicate paket (bikin varian gampang).

### 8.3 Peserta & Sekolah
- Sekolah: nama, kecamatan, PIC, kontak.
- Siswa: nama, kategori/kelas, sekolah, tahun lahir. **Data seminimal mungkin.** Tanpa NISN, tanpa alamat, tanpa foto profil.
- Registrasi: bulk Excel per sekolah **atau** form individu.
- Status pembayaran (Midtrans VA/QRIS) → verifikasi → auto-issue kode.
- **Generate kartu peserta PDF** (nama, kode, QR, jadwal) → dicetak sekolah.
- Import/export, koreksi data (anak salah kelas adalah kasus paling umum).

### 8.4 Hari-H / Live Monitor
Ini layar yang panitia buka di proyektor saat lomba:
- Jumlah peserta: terdaftar / check-in / sedang ujian / submit / gagal.
- Progress per sekolah (bar).
- **Feed flag** real-time: blur, offline, kamera ditolak, multi-session.
- **Helpdesk actions** (dengan alasan + audit log):
  - `+5 menit` (tambah waktu)
  - `reset attempt` (mulai ulang, jawaban lama disimpan sebagai arsip)
  - `force submit`
  - `unlock / pindah device`
- Antrian tiket dari peserta ("saya keluar sendiri", "HP mati").

### 8.5 Hasil & Peringkat
- Nilai = jumlah benar (bobot opsional per soal).
- **Ranking:** nilai desc → **waktu aktif** asc → skor tie-break desc.
  - Pakai *waktu aktif* (total waktu di layar soal), bukan wall-clock. Adil untuk yang koneksinya sempat putus.
- Tie-break round untuk juara 1 (soal lebih sulit, 5 menit) — lebih adil & lebih seru daripada murni waktu.
- **Skor Sekolah** (harus diumumkan sebelum lomba, sesuai proposal §8):
  ```
  Skor Sekolah = 0.6 × (rata-rata nilai siswa ternormalisasi 0–100)
               + 0.3 × (proporsi peserta sekolah yang masuk 10 besar kategori)
               + 0.1 × min(peserta_sekolah / 10, 1)
  ```
- Export Excel/CSV, rapor per siswa (PDF, bahasa orang tua), sertifikat massal (nama + kategori + tanda tangan).
- **Hold/publish** hasil: tombol "Umumkan" — sebelum itu peserta mode lomba tidak lihat apa pun.

### 8.6 Audit & Support
- Audit log semua aksi admin (siapa, kapan, apa, alasan).
- Kebijakan privasi & versi consent.
- Pengaturan retensi data (auto-purge foto & log).

---

## 9. Data Model (sketsa)

```
schools(id, name, kecamatan, pic_name, pic_phone)
students(id, school_id, full_name, category, grade, birth_year)
registrations(id, student_id, exam_id, code UNIQUE, payment_status, consent_at, consent_version)
exams(id, title, mode, category, duration_sec, opens_at, closes_at, config_json, status)
exam_questions(exam_id, question_id, position, points, variant_group)
questions(id, category, topic, type, difficulty, prompt_text, image_url, audio_url, status, version)
question_options(id, question_id, label, image_url, audio_url, is_correct, position)
attempts(id, registration_id, exam_id, state, started_at, deadline_at, submitted_at,
         score, correct_count, active_ms, flags_count)
answers(attempt_id, question_id, value_json, is_correct, answered_at, revision)
attempt_events(id, attempt_id, type, payload_json, client_ts, server_ts)
integrity_snapshots(id, attempt_id, storage_key, taken_at, delete_after)
admin_users(id, name, role)          -- role: superadmin | soal | peserta | helpdesk | juri
audit_logs(id, actor_id, action, target, reason, created_at)
```

`attempts.state`: `registered → checked_in → in_progress → submitted → scored → published` (+ `reset`, `dq`, `abandoned`).

---

## 10. Stack Rekomendasi

```
Frontend/Backend : Next.js (App Router) — satu repo, satu deploy
DB               : PostgreSQL (VPS, bukan Supabase kalau mau data anak di Indonesia)
Cache/timer/RL   : Redis (session, heartbeat, rate limit, autosubmit queue)
Storage media    : S3-compatible (Cloudflare R2 / MinIO lokal) + CDN Cloudflare
Queue            : BullMQ (scoring, sertifikat, purge foto) — Redis-based
Auth admin       : session cookie + 2FA TOTP (panitia login dari laptop sekolah)
Pembayaran       : Midtrans (VA/QRIS, rekonsiliasi per sekolah)
Deploy           : systemd + nginx di VPS Ubuntu, Cloudflare di depan
```

Alasan singkat: lo sudah familiar Node + Postgres + systemd, dan 5.000 peserta **bukan** beban besar. Yang mahal itu media (CDN) dan jam-H (ops manusia), bukan CPU.

**Halaman ujian dibuat seringan mungkin** — hindari bundle admin ikut ke halaman anak. Target < 150KB JS.

---

## 11. Roadmap (realistis, 1 orang)

| Fase | Isi | Estimasi |
|---|---|---|
| **F1 — Fondasi** | Auth admin, bank soal + import, exam builder, engine ujian (timer server, autosave, resume), halaman anak + audio | 3–4 minggu |
| **F2 — Peserta** | Sekolah/siswa, registrasi bulk, kode peserta, kartu PDF, mode latihan publik | 2 minggu |
| **F3 — Hari-H** | Live monitor, helpdesk actions, event log integritas, autosubmit worker | 2 minggu |
| **F4 — Hasil** | Scoring, ranking, skor sekolah, rapor, sertifikat, hold/publish | 2 minggu |
| **F5 — Kamera & privasi** | Parent gate + consent, presensi visual, retensi, audit | 1–2 minggu |
| **F6 — Hardening** | Load test 5.000 (k6), uji device murah, simulasi panitia | 1 minggu |

Total ± 11–13 minggu kerja fokus. Bisa dipangkas: F5 bisa setelah F1–F4 jalan (kamera bukan blocker lomba).

**Uji beban wajib sebelum lomba:** k6 / Artillery, 1.000 virtual user dulu, naik ke 5.000. Ukur p95 latensi POST jawaban (< 300ms) dan error rate (< 0.1%).

---

## 12. Keputusan yang Perlu Dikunci

1. **Kamera:** Tier 0/1/2? (rekomendasi: Tier 1, framing "presensi", bukan pengawasan)
2. **Mode latihan publik** ikut di v1 atau nanti? (rekomendasi: ikut — ini funnel-nya)
3. **Pembayaran** di sistem atau manual transfer + verifikasi admin? (rekomendasi: Midtrans, tapi sediakan jalur manual)
4. **Jumlah soal & durasi final** per kategori (usul: TK 20 soal/20m, SD1 25/25m, SD2 30/30m, SD3 35/35m)
5. **Suara:** rekam guru (kualitas) vs TTS (cepat)? (rekomendasi: MP3 rekaman untuk lomba, TTS untuk soal baru)
6. **Penyimpanan data anak:** VPS Indonesia (wajib, untuk kepatuhan & kepercayaan orang tua)
7. **Hosting media:** R2 vs lokal (rekomendasi: R2 + Cloudflare CDN)

---

## 13. Risiko & Lubang yang Sering Dilupakan

- **Orang tua pakai 1 HP untuk 2 anak.** Sistem harus izinkan multi-akun di 1 device secara berurutan, dan jangan pakai device-fingerprint sebagai satu-satunya identitas.
- **Kode peserta hilang / salah ketik.** Butuh "cari kode dengan nama + sekolah" dan helpdesk reset.
- **Anak keluar aplikasi lalu tidak bisa masuk lagi karena timer habis.** Wajib ada kebijakan resmi: reset dengan catatan, atau kompensasi waktu. Tentukan **sebelum** lomba.
- **Guru ikut membantu satu kelas** (bukan orang tua). Ini yang paling sering terjadi di sekolah, dan paling sulit dideteksi. Mitigasi: pengawas per sekolah, bukan kamera.
- **Soal tidak teruji.** 30 soal yang belum pernah dicoba = bencana hari-H. Wajib gladi dengan 50–100 anak nyata.
- **Sertifikat & pengumuman telat** = reputasi panitia jatuh. Otomasi dari hari pertama.
- **Foto anak bocor.** Signed URL berumur pendek, bucket private, auto-purge 14 hari, akses admin ter-audit.
- **Baterai & kuota.** Audio + gambar harus ringan; sediakan mode "hemat data" (gambar lebih kecil) otomatis saat koneksi lambat.

---

*Dokumen ini kerja, bukan final. Update tiap ada keputusan.*
