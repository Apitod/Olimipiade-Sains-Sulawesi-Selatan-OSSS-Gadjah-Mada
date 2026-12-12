# Skema Database — OSSS 2027 (Supabase)

Project: `dtpbooievzrkjpjnwfqx` (`https://dtpbooievzrkjpjnwfqx.supabase.co`)

Semua perubahan skema diterapkan lewat migration, bukan SQL manual di dashboard.

## Migration yang sudah jalan

| # | Nama | Isi |
|---|---|---|
| 1 | `core_schema` | enum, `profiles`, `children`, `event_config`, `exam_sessions`, `registrations`, `payments`, trigger profil otomatis |
| 2 | `latsol_engine_tables` | `question_packs`, `questions`, `latsol_assignments`, `latsol_attempts`, `xp_ledger`, `streaks`, `badges`, `child_badges` |
| 3 | `latsol_engine_functions` | `latsol_milestones`, `latsol_start`, `latsol_submit`, `leaderboard`, `child_progress`, `admin_review_payment`, guard role |
| 4 | `rls_policies_and_grants` | RLS semua tabel + grant fungsi |
| 5 | `seed_latsol_draft_packs` | seed awal (arsip: TK + SD1 versi lama) |
| 6 | `harden_function_privileges` | `search_path` dikunci, cabut grant `anon` yang tidak perlu |
| 7 | `rls_initplan_optimization` | policy pakai `(select auth.uid())`, index FK |
| 8 | `category_sd1_sd2_sd3` | tambah kategori `SD2`, `SD3` |
| 9 | `sessions_and_leaderboard_by_category` | 6 sesi (2 per kelas), leaderboard terima filter kategori |
| 10 | `seed_kelas_1_2_3` | 3 paket draft, 120 soal (40 per kelas) |
| 11 | `archive_old_sd1_pack` | paket SD1 versi lama diarsipkan |
| 12 | `payments_rpc_and_storage` | bucket `bukti-bayar` + policy, `registration_start`, `payment_submit`, harga 30.000 |
| 13 | `seed_demo_children_v2` | 10 akun demo + riwayat latihan untuk papan skor |
| 14 | `publish_packs_for_demo_review` | 3 paket dipublish dengan tanggal 21 hari ke belakang (uji coba) |

Kategori aktif: `SD1` (Kelas 1), `SD2` (Kelas 2), `SD3` (Kelas 3). `TK` disimpan sebagai arsip.

## Sesi ujian

| Sesi | Waktu | Kategori |
|---|---|---|
| S1 | 08.00 – 08.20 WITA | Kelas 1 |
| S2 | 09.00 – 09.25 WITA | Kelas 2 |
| S3 | 10.00 – 10.30 WITA | Kelas 3 |
| S4 | 13.00 – 13.20 WITA | Kelas 1 |
| S5 | 14.00 – 14.25 WITA | Kelas 2 |
| S6 | 15.00 – 15.30 WITA | Kelas 3 |

## Aturan main

- **Soal tidak pernah dikirim ke browser lengkap dengan kunci jawaban.** Tabel `questions` hanya bisa dibaca admin; peserta mengambil soal lewat RPC `latsol_start` yang membuang kolom `correct`.
- **Penilaian di server.** `latsol_submit` yang menghitung benar/salah, XP, streak, dan badge.
- **Kode peserta terbit setelah pembayaran diverifikasi** (`admin_review_payment`), bukan saat mendaftar.
- Nominal unik (`unique_amount`) dipakai untuk mencocokkan transfer.

## RPC untuk frontend

| RPC | Untuk | Akses |
|---|---|---|
| `latsol_milestones(child, pack)` | kartu milestone + status kunci + bintang | pemilik anak |
| `latsol_start(child, pack, idx)` | mulai/lanjutkan milestone → 10 soal acak | pemilik anak |
| `latsol_submit(attempt, answers)` | kirim jawaban → skor, XP, bintang, pembahasan | pemilik anak |
| `child_progress(child)` | XP, level, streak, badge | pemilik anak |
| `leaderboard(scope, school, limit, category)` | peringkat latsol (`national` / `school`, filter kategori opsional) | publik |
| `admin_review_payment(payment, approve, reason)` | verifikasi bayar → kode peserta | admin |
| `registration_start(child, session)` | buat pendaftaran + nominal unik | pemilik anak |
| `payment_submit(reg, method, proof, note)` | kirim pembayaran (qris wajib bukti) | pemilik anak |

## Publikasi paket soal (dilakukan panitia)

Paket seed sengaja **draft**. Saat siap:

```sql
update public.question_packs
   set status = 'published', published_at = now()
 where id = '33333333-3333-4333-8333-333333333331';  -- Kelas 1
-- Kelas 2: 33333333-3333-4333-8333-333333333332
-- Kelas 3: 33333333-3333-4333-8333-333333333333
```

`published_at` + `release_interval_days` (default 7) menentukan kapan milestone 2, 3, 4 terbuka.
Milestone tetap terkunci kalau milestone sebelumnya belum diselesaikan.

## Catatan operasional

- Free tier: project pause setelah 7 hari tanpa aktivitas → upgrade Pro sebelum lomba.
- Email konfirmasi Supabase default ±2 email/jam → pasang SMTP sendiri (Resend/Brevo) **atau** matikan konfirmasi email sebelum pendaftaran dibuka.
- Backup: free tier tidak punya PITR, jadwalkan `pg_dump` harian.
- Audio soal tetap di Vercel/CDN, jangan pindah ke Storage Supabase.
