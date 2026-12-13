# Audit Alur/Konfusi — OSSS 2027

Audit statis + verifikasi langsung terhadap kode `web/` dan definisi RPC di Postgres.
Semua temuan di bawah sudah diverifikasi ulang baris per baris (file:line) pada commit
`7d156cf` + perubahan working tree.

Legend severity:
- **P1** = pengguna terjebak / bisa salah transfer / data hilang → wajib sebelum launch
- **P2** = membingungkan tapi ada jalan keluar → perbaiki sebelum launch
- **P3** = kosmetik / polish

---

## Ringkasan

| # | Severity | Temuan | Halaman | Status |
|---|----------|--------|---------|--------|
| F-01 | P1 | Nominal transaksi bocor ke response server, tidak konsisten antar halaman | multi | ✅ fixed |
| F-02 | P1 | Alasan penolakan bukti bayar tidak pernah sampai ke orang tua | dashboard | ✅ fixed |
| F-03 | P1 | Status pembayaran tidak pernah ter-update tanpa reload manual | dashboard, daftar | ✅ fixed |
| F-04 | P1 | "Daftar" punya 2 arti berbeda (buat akun vs daftar anak) | index, auth, daftar | ✅ fixed |
| F-05 | P1 | "Tambah anak" terkunci tapi tidak ada cara ganti anak di halaman daftar | daftar, dashboard | ✅ fixed |
| F-06 | P2 | Dua label "LANGKAH 1" berbeda di halaman yang sama | daftar | ✅ fixed |
| F-07 | P2 | Sesi ujian yang dipilih tidak pernah ditampilkan lagi setelah bayar | daftar, dashboard, exam | ✅ fixed |
| F-08 | P2 | Kode peserta di-`exam.html` pre-fill dari anak pertama, bukan anak aktif | exam | ✅ fixed |
| F-09 | P2 | Papan skor sekolah: satu-satunya petunjuk adalah teks, tanpa CTA | leaderboard | ✅ fixed |
| F-10 | P2 | Picker anak di latsol hilang saat hanya 1 anak | latsol | ✅ fixed |
| F-11 | P2 | Halaman sertifikat untuk tamu tidak punya jalan keluar | sertifikat | ✅ fixed |
| F-12 | P2 | `auth.html` tidak punya nav/brand, hanya link teks "kembali" | auth | ✅ fixed |
| F-13 | P3 | Jam sesi ujian tidak pernah dicek (hanya `is_open` global) | exam | ✅ fixed (server-side) |
| F-14 | P3 | Placeholder QRIS & announcement statis | daftar, admin | ✅ fixed (isi nyata proyek) |

Semua perbaikan masuk di commit `aacbb47` + `edffcfb` dan ter-deploy ke produksi
(`dpl_2VhnfDSZMZmgnTtfm8Bt1qSgMm8B`).

---

## F-01 (P1) — Nominal hardcode vs `event_config.price`

Harga disimpan di `event_config.price` (row 1 = 30000) dan dibaca di `web/daftar.html:368-372`
via `rupiah(cfg.price)`. Tapi 9 tempat lain menulis nominal secara literal:

| File:line | Teks |
|-----------|------|
| `web/index.html:44` | "Rp30.000 per anak · sudah termasuk latihan soal, ujian resmi, dan sertifikat digital" |
| `web/index.html:134` | "Rp30.000 / peserta" |
| `web/auth.html:38` | "Biaya Rp30.000 / anak" |
| `web/auth.html:93` | "...bayar Rp30.000." (subtitle tab Daftar) |
| `web/auth.html:7` (meta) | "Biaya Rp30.000 per anak..." |
| `web/daftar.html:47` | "Biaya Rp30.000 per anak, sekali bayar." (step0) |
| `web/daftar.html:7` (meta) | "Biaya Rp30.000 per anak..." |
| `web/dashboard.html:226` | "Biaya Rp30.000 per anak. Kode peserta terbit setelah panitia verifikasi." |
| `web/dashboard.html:315` | toast "Profil dibuat. Lanjut pembayaran Rp30.000." |

`web/js/config.js:5` juga punya `price: 30000` — konstanta ketiga yang tidak dipakai halaman
mana pun (dead config).

**Dampak**: begitu panitia mengubah `event_config.price` (mis. naik ke Rp35.000), halaman
publik masih tampil Rp30.000 tapi tagihan server memakai `cfg.price`. Orang tua transfer
salah nominal, bukti ditolak, pendaftaran macet. Ini kredibilitas+HSE.

**Perbaikan**: satu sumber kebenaran. Render harga dari `event_config.price` di semua
halaman yang butuh nominal (index/auth/dashboard/daftar), dan hapus literal `Rp30.000`
serta `OSSS.price`.

---

## F-02 (P1) — `reject_reason` tidak pernah dibaca frontend

`admin_review_payment(p_payment, p_approve, p_reason)` menulis alasan ke
`payments.reject_reason` (`web/admin.html:198` mengambil `reason` dari `prompt()`, lalu
pass ke RPC). Tapi:

```
grep -rn "reject_reason" web/  →  0 hasil
```

Kolom `payments.reject_reason` tidak pernah di-select maupun di-render di halaman mana pun.
`web/dashboard.html:234` hanya menampilkan teks generik:

```
rejected: ['Bukti ditolak', 'Periksa catatan panitia, lalu unggah bukti baru.']
```

"Periksa catatan panitia" — **di mana?** Tidak ada tempat menampilkan catatan itu.

**Dampak**: orang tua ditolak tanpa tahu alasannya (nominal salah? bukti buram? file
bukan bukti?). Congressman akan upload ulang bukti yang sama dan ditolak lagi, atau
menelepon panitia tanpa data.

**Perbaikan**: `dashboard.html` select `payments.reject_reason` (relasi
`registrations` → `payments`) dan tampilkan di `#regText` saat status `rejected`.
Tambahkan juga `payment_audit_log` di panel admin supaya panitia bisa lihat jejak alasan.

---

## F-03 (P1) — Tidak ada polling status pembayaran

`grep -rn "setInterval" web/` → **satu** hasil, dan itu pun timer ujian
(`web/exam-play.html:185`). Tidak ada refresh/polling di dashboard maupun daftar.

Alur Worse case:
1. Orang tua kirim bukti → status `waiting_verification` (`daftar.html:326`).
2. Parent diarahkan ke dashboard.
3. Panitia menyetujui 10 menit kemudian → status DB jadi `verified`, kode terbit.
4. **Orang tua masih melihat "Menunggu verifikasi"** sampai F5 manual.

Tidak ada banner "muat ulang", tidak ada tombol refresh, tidak ada polling. Curator benar
jadi parent harus reload sendiri (dan tidak tahu harus reload).

**Damping**: `dashboard.html` `loadRegistration()` dipanggil hanya di init dan saat
ganti anak (line 268). `daftar.html` juga tidak poll.

**Perbaikan**: polling ringan (mis. `setInterval` 15 dtk, `document.hidden` aware) di
`dashboard.html` untuk `registrations.status`, atau tombol "Perbarui status" + toast saat
perubahan. Alternatif paling murah: `window.addEventListener('focus', ...)` reload status
saat tab kembali aktif — parent biasanya buka WhatsApp lalu balik ke tab.

---

## F-04 (P1) — "Daftar" = dua konsep berbeda

"DAFTAR" dipakai untuk dua hal berbeda di produk yang sama:

1. **Buat akun orang tua** — `auth.html` tab "Daftar" (`web/auth.html:23`), dipanggil dari
   nav `web/index.html:25` ("Daftar") dan hero CTA `web/index.html:40` ("Daftar Sekarang"),
   keduanya ke `auth.html#daftar`.
2. **Pendaftaran anak + bayar** — `web/daftar.html`.

Masalahnya:

- Landing "Daftar Sekarang" → user mengira sudah mendaftar, padahal cuma bikin akun.
  Setelah akun dibuat, `auth.html:144` lempar ke `daftar.html`. Dua halaman, dua bahasa.
- `daftar.html` nav hanya ada satu link "Dashboard" (`web/daftar.html:20`). Tidak ada link
  ke auth, leaderboard, latsol, atau index. Orang tua yang salah klik tidak bisa back.
- `auth.html` **tidak punya `<nav>` sama sekali** (`grep -c "<nav" auth.html` → 0).
  Cuma ada teks "← Kembali ke halaman utama" di bawah (`web/auth.html:72`).
- `web/exam.html:21-22` nav = "Dashboard" + "Sertifikat", tanpa "Latihan Soal" / "Papan Skor".

**Dampak**: parent baru salah paham "Daftar" → bikin account → balik ke daftar → bingung
"kenapa harus isi data anak lagi?" — yang sebenarnya adalah 2 langkah berbeda (akun vs
peserta).

**Perbaikan**: bedakan label. "Daftar" (akun) → "Buat akun"; "Pendaftaran anak" →
"DAFTAR PESERTA". Landing hero CTA: "Mulai pendaftaran" dengan sub-teks "1. buat akun →
2. isi data anak → 3. bayar Rp30.000". Dan samakan nav di semua halaman.

---

## F-05 (P1) — Terkunci tanpa jalan keluar (dead end)

Aturan: "Tambah anak" di `dashboard.html:277-286` diblokir selama ada anak yang belum
`verified`:

```js
async function hasUnpaidChild() {
  ...
  return children.some(c => !paid.has(c.id));
}
$('#btnAddChild').onclick = async () => {
  if (await hasUnpaidChild()) {
    toast('Selesaikan pembayaran anak sebelumnya dulu.', 'err');
    location.href = 'daftar.html';
    return;
  }
```

Intentinya bagus (bayar dulu sebelum tambah anak). Tapi:

**a)** Toast muncul, lalu **langsung `location.href = 'daftar.html'`** — toast hilang
karena halaman berubah. User tidak pernah membaca pesannya.

**b)** `daftar.html` yang dibuka **tanpa parameter `?child=`**. Jadi `App.pickChild()`
mengambil anak aktif dari `localStorage` (`osss_child`) — bisa anak yang **sudah lunas**,
bukan anak yang perlu dibayar. User melihat "Anak ini sudah terdaftar" lalu harus
mengira-tekad cara ganti anak.

**c)** Di `daftar.html`, `#childList` (daftar anak yang bisa dipilih) **hanya ada di
`#step1`**, dan `pickChild()` (`web/daftar.html:207-245`) langsung menyembunyikan
`#step1` untuk status `verified` / `waiting_verification`:

```js
if (reg.status === 'verified') {
  $('#step1').classList.add('hide');
  $('#step3').classList.remove('hide');
  ...
```

Artinya **dari dalam `daftar.html` tidak ada cara ganti anak** kalau anak aktif sudah
terdaftar/verifikasi. `#childList` di-render hanya di `renderChildren()` (line 190) yang
dipanggil di init — dan element-nya di dalam `#step1` yang disembunyikan.

**Dampak**: user dengan 2 anak, anak A lunas, anak B belum bayar → klik "Tambah anak" →
dikunci →nol diarahkan ke daftar → default ke anak A (lunas) → tampil "Sudah terdaftar"
→ jalan buntu. User tidak bisa menyelesaikan pembayaran anak B dari halaman daftar.

**Perbaikan**: (1) jangan `location.href` — tampilkan toast lalu tetap di dashboard dengan
CTA yang membawa `?child=<id anak yang belum lunas>`; (2) pindahkan `#childList` ke
luar `#step1` supaya picker anak selalu terlihat; (3) `daftar.html` harus punya
mekanisme ganti anak yang eksplisit.

---

## F-06 (P2) — Dua "LANGKAH 1" di satu halaman

`web/daftar.html`:
- line 46 — `#step0`: "LANGKAH 1 · PROFIL ANAK"
- line 82 — `#step1`: "LANGKAH 1 · PESERTA"
- line 87 — `#step1`: "LANGKAH 2 · SESI UJIAN"
- line 109 — `#step2`: "LANGKAH 3 · METODE PEMBAYARAN"

Langkah 0 dan 1 sama-sama "LANGKAH 1". Karena `#step0` (buat profil anak) dan `#step1`
(pilih anak + sesi) adalah tahap berbeda secara mental, penomoran yang sama bikin user
bingung "sudah lewat langkah 1 belum?".

**Perbaikan**: skenario A (profil anak) = "LANGKAH 1 · PROFIL ANAK" / "LANGKAH 2 · PESERTA
& SESI" / "LANGKAH 3 · PEMBAYARAN". Kalau step0 dan step1 memang satu langkah (profil
lanjutan), gabung jadi satu kartu.

---

## F-07 (P2) — Sesi ujian yang dipilih hilang begitu dibayar

`exam_sessions` punya `id` + `time_label` (contoh "08.00 – 08.20 WITA"). Saat memilih sesi
di `daftar.html`, ID-nya disimpan ke `registrations.session_id` (text, mis "S3").

Setelah bayar, `session_id` **tidak pernah ditampilkan**:
- `dashboard.html:222` select `session_id` — tapi tidak pernah dirender (grep `session` di
  dashboard hanya baris 222 itu).
- `daftar.html:232` `$('#okMethod').textContent = 'Sesi: ' + (reg.session_id || '—');` —
  **menampilkan ID mentah "S3"**, bukan jam "10.00 – 10.30 WITA". Peserta lihat "Sesi: S3",
  tidak berguna.
- `exam-play.html` tidak menampilkan sesi sama sekali (`pfWho` = nama + kelas,
  `pfTime` = menit).

**Dampak**: orang tua tidak pernah tahu jam ujiannya. Anak datang ke ujian tidak tahu
bisa mulai jam berapa.

**Perbaikan**: resolve `session_id` → `time_label` (join `exam_sessions`), tampilkan di
dashboard (bukan cuma ID), di step3 daftar, dan di preflight `exam-play.html` (baris
`pfWho`/`pfTime`).

---

## F-08 (P2) — Pre-fill kode di `exam.html` pakai anak pertama, bukan anak aktif

`web/exam.html:122-131`:

```js
const kids = await App.getChildren(u.id);
if (kids.length) {
  const { data } = await sb.from('registrations')
    .select('participant_code,status').eq('child_id', kids[0].id).maybeSingle();
  if (data && data.status === 'verified' && !code) $('#code').value = data.participant_code;
}
```

`kids[0]` = anak **pertama** (urut `created_at` ascending, `core.js:63`). User dengan 2
anak aktif di anak kedua akan melihat pre-fill kode anak pertama → klik "Mulai ujian" →
kode milik anak lain. `exam_check_code` tetap menolak (memerlukan induk), jadi tidak
bocor — tapi user dapat pesan "Kode tidak ditemukan" padahal kodenya ada di halaman
sebelumnya.

**Perbaikan**: pakai `App.pickChild(kids)` (sudah ada di `core.js:74`) yang memakai anak
aktif dari localStorage, konsisten dengan dashboard/latsol.

---

## F-09 (P2) — Papan skor sekolah tanpa CTA

`web/leaderboard.html:81-88`. Tab "Sekolah saya" butuh login **dan** profil anak
(nama sekolah). Kalau belum, satu-satunya petunjuk:

```
$('#schoolNoteText').textContent = 'Masuk dan tambahkan profil anak untuk melihat peringkat sekolah.';
```

Tidak ada tombol. User yang belum login di halaman leaderboard tidak punya cara buat login
kecuali back ke beranda.

**Dampak**: scope "Sekolah saya" jadi fitur mati untuk guest.

**Perbaikan**: sisipkan `<a href="auth.html?next=leaderboard.html">Masuk</a>` dan
`<a href="dashboard.html">Tambah profil anak</a>` di dalam `#schoolNote`.

---

## F-10 (P2) — Picker anak hilang saat hanya ada 1 anak

`web/latsol.html:68-70`:

```js
if (children.length <= 1) { box.innerHTML = ''; box.classList.add('hide'); return; }
```

Ini benar secara fungsional (tidak ada yang perlu dipilih). Tapi user yang punya 2 anak
lalu menghapus satu, atau user multi-kelas (mis. anak SD1 dan SD3) akan kehilangan
kemampuan ganti anak **tanpa tahu ada functionality itu**. Bandingkan `dashboard.html`
selalu render chip anak (`renderChildren()`, line 139) walau 1 anak.

**Perbaikan**: tetap render picker dengan 1 anak sebagai label non-klik, atau
 minimally tampilkan nama anak aktif di subtitle (sudah ada: `$('#subtitle')` =
`child.full_name`). Kalau memang cukup, tambahkan hint "Ganti anak di Dashboard".

---

## F-11 (P2) — Halaman sertifikat tamu dead-end

`web/sertifikat.html:66-69`:

```html
<a class="btn btn-ghost btn-sm" href="index.html">← Beranda</a>
<a class="btn btn-ghost btn-sm" href="exam.html">Masuk ujian</a>
```

Tidak ada nav global, tidak ada link Dashboard/Auth. Orang tua yang arrive via link
sertifikat (WhatsApp) tidak bisa: login, lihat dashboard, atau cek status.

**Dampak**: guest yang punya kode tapi belum login bisa lihat sertifikat (karena
`exam_result` masih `anon=X`) — bagus — tapi begitu sudah selesai, tidak ada next step.

**Perbaikan**: tambah link "Dashboard" / "Masuk" di bar atas `sertifikat.html`.

---

## F-12 (P2) — `auth.html` tanpa identitas visual

`web/auth.html` tidak punya `<nav>` (0 hasil grep). Halaman auth kehilangan:
- brand/logo OSSS (punya, tapi hanya maskot di dalam card — lihat line 15-16)
- link ke halaman lain

Sementara semua halaman lain (`index`, `daftar`, `latsol`, `leaderboard`, `exam`) punya
nav konsisten. Saat user salah tab (`#daftar` vs login) atau mau kembali ke fitur lain,
harus pakai tombol browser.

**Perbaikan**: samakan nav `auth.html` dengan halaman lain (minimal brand + "Beranda" +
"Masuk"/"Daftar" state-aware).

---

## F-13 (P3) — Jam sesi tidak pernah divalidasi server

`exam_start` (SQL) hanya cek `event_config.is_open` — **tidak** cek apakah sekarang
dalam window `exam_sessions.time_label`. Saat ini ada 6 sesi (S1 08.00–08.20, S2 09.00–09.25,
S3 10.00–10.30, S4 13.00–13.20, S5 14.00–14.25, S6 15.00–15.30 WITA), tapi peserta
bisa mulai ujian jam 22.00 selama `is_open=true`.

Collaboratively biasanya desired: ujian bisa diakses di window sesi masing-masing
(untuk batch & pengawasan), atau minimal ditampilkan jamnya ke user.

**Perbaikan**: tampilkan `time_label` (lihat F-07) minimal untuk="
info. Jika mau ketat, tambahkan RPC check window.

---

## F-14 (P3) — Placeholder QRIS & copy statis

- `web/daftar.html:117` → `<img src="assets/qris-placeholder.svg" alt="Contoh QRIS">`.
  `event_config.qris_image_path` ada di DB tapi **tidak pernah dipakai** frontend
  (grep `qris_image_path` di `web/` = 0).-scan QRIS placeholder = file lokal, bukan
  dynamic merchant QR.
- `web/daftar.html:129-132` (pane cash) tidak menampilkan `cash_contact` — kontak
  panitia untuk bayar tunai tidak ada di mana pun. User baca "Bayar tunai ke panitia OSSS"
  tapi tidak tahu **ke mana**.
- `event_config.announcement` ada di DB, 0 pemakaian di frontend.
- `web/index.html:35` "Gelombang 1" hardcoded, padahal `event_config` punya `is_open`.

---

## Yang sudah benar (untuk konteks)

- Server-side scoring & answer keys: `questions.correct` RLS admin-only, `exam_submit`
  menghitung di DB. Tidak ada kunci jawaban di bundle.
- RLS: 17 tabel public RLS on; `profiles_guard` trigger mencegah eskalasi role.
- RPC `SECURITY DEFINER` + `search_path=public`; hanya `exam_result`, `leaderboard`,
  `level_title` yang `anon=X` (wajar: leaderboard & level_title read-only, `exam_result`
  butuh anon untuk link sertifikat).
- `exam_start` owner-scope: kode hanya bisa dipakai akun induk anak tsb atau admin.
- Foto kehadiran: bucket privat `foto-hadir`, path di-sanitasi
  (`^<uid>/<name>.jpg$`), `presence_skipped` untuk kasus tanpa kamera.
- Anti-bocor nominal: `payment_submit`/`registration_start` mengembalikan `unique_amount`
  milik registrasi itu sendiri, bukan milik anak lain.
- `payment_audit_log` sudah mencatat aksi submitted/approved/rejected + actor.
- Backup harian: `pg_cron` (`5 10 * * *` snapshot, `15 10 * * *` push) + `pg_net` +
  `vault.secrets`; 14 hari retensi.
- PUBLIC-grant leak pada `backup_snapshot`/`backup_push`/`admin_clone_as_exam` sudah
  ditutup (revoke + grant ke `service_role` saja).

---

## Prioritas perbaikan (urutan)

1. **F-01** — single source of truth untuk harga. Cegah orang tua transfer salah nominal.
2. **F-05** — ganti anak tanpa jalan keluar. Bug nyata yang memblokir pendaftaran.
3. **F-02** — tampilkan `reject_reason`. Tanpa ini rejections buta.
4. **F-03** — polling/focus-reload status pembayaran.
5. **F-04** — bedakan "Daftar" (akun) vs "Pendaftaran anak"; samakan nav.
6. **F-07** + **F-08** — tampilkan jam sesi; pre-fill dari anak aktif.
7. **F-06**, **F-09**, **F-10**, **F-11**, **F-12** — polish alur.
8. **F-13**, **F-14** — polish tambahan + isi `qris_image_path`/`cash_contact`/`announcement`.
