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
| 5 | `seed_latsol_draft_packs` | 2 paket draft, 80 soal |
| 6 | `harden_function_privileges` | `search_path` dikunci, cabut grant `anon` yang tidak perlu |
| 7 | `rls_initplan_optimization` | policy pakai `(select auth.uid())`, index FK |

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
| `leaderboard(scope, school, limit)` | peringkat latsol (`national` / `school`) | publik |
| `admin_review_payment(payment, approve, reason)` | verifikasi bayar → kode peserta | admin |

## Publikasi paket soal (dilakukan panitia)

Paket seed sengaja **draft**. Saat siap:

```sql
update public.question_packs
   set status = 'published', published_at = now()
 where id = '11111111-1111-4111-8111-111111111111';  -- TK/RA
-- SD/MI Kelas 1: 22222222-2222-4222-8222-222222222222
```

`published_at` + `release_interval_days` (default 7) menentukan kapan milestone 2, 3, 4 terbuka.
Milestone tetap terkunci kalau milestone sebelumnya belum diselesaikan.

## Catatan operasional

- Free tier: project pause setelah 7 hari tanpa aktivitas → upgrade Pro sebelum lomba.
- Email konfirmasi Supabase default ±2 email/jam → pasang SMTP sendiri (Resend/Brevo) **atau** matikan konfirmasi email sebelum pendaftaran dibuka.
- Backup: free tier tidak punya PITR, jadwalkan `pg_dump` harian.
- Audio soal tetap di Vercel/CDN, jangan pindah ke Storage Supabase.
