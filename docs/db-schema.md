# Skema Database — OSSS 2027 (Supabase)

Project: `dtpbooievzrkjpjnwfqx` (`https://dtpbooievzrkjpjnwfqx.supabase.co`)
PostgreSQL 17.12 · role SQL = `postgres` (bukan superuser)

Semua perubahan skema lewat migration (`supabase_migrations.schema_migrations`), bukan SQL manual di Dashboard.

---

## 1. Tabel (17, schema `public`, RLS aktif semua)

### 1.1 Identitas & peserta

| Tabel | Kolom | Catatan |
|---|---|---|
| `profiles` | `id` (PK, FK→`auth.users.id` cascade), `email`, `full_name`, `phone`, `role` (`parent`/`admin`, default `parent`), `created_at`, `updated_at` | trigger `profiles_guard` BEFORE UPDATE → `prevent_role_escalation()`: role tidak bisa diubah sendiri oleh user |
| `children` | `id` (PK), `parent_id` (FK→profiles, cascade), `full_name`, `school_name`, `category` (`participant_category`), `class_label`, `birth_date`, `consent_at`, `created_at` | `school_name` NOT NULL (wajib diisi although untuk leaderboard scope sekolah) |
| `exam_sessions` | `id` (PK, text), `label`, `time_label`, `category`, `capacity` (default 2000) | 6 sesi, 2 per kelas |
| `registrations` | `id` (PK), `child_id` (FK→children, cascade, **UNIQUE** — 1 anak = 1 pendaftaran), `category`, `session_id` (FK→exam_sessions), `participant_code` (UNIQUE partial, nullable), `status` (`reg_status`, default `pending_payment`), `amount`, `unique_amount`, `verified_at`, `verified_by` (FK→profiles), `created_at` | `unique_amount` = nominal transfer unik (Rp30.0xx) |
| `payments` | `id` (PK), `registration_id` (FK→registrations, cascade), `method` (`cash`/`qris`), `amount`, `proof_path`, `sender_note`, `status` (`reg_status`, default `waiting_verification`), `reject_reason`, `submitted_at`, `reviewed_at`, `reviewed_by` (FK→profiles), `created_at` | `status` re-uses `reg_status` |
| `payment_audit_log` | `id` (PK), `created_at`, `action` (`submitted`/`approved`/`rejected`), `payment_id` (FK set null), `registration_id` (FK set null), `child_id` (FK set null), `method`, `amount`, `note`, `reason`, `actor_id`, `actor_role` (`parent`/`admin`) | jejak audit pembayaran, append-only |

### 1.2 Soal & latihan (latsol)

| Tabel | Kolom | Catatan |
|---|---|---|
| `question_packs` | `id` (PK), `title`, `category`, `description`, `milestone_size` (CHECK = 10), `release_interval_days` (CHECK 1–90, default 7), `retry_mode` (`reshuffle`/`resample`, default `reshuffle`), `status` (`pack_status`, default `draft`), `published_at`, `created_by` (FK→profiles), `created_at`, `updated_at`, `kind` (`latsol`/`exam`, default `latsol`) | `kind` memisahkan paket latihan vs paket ujian resmi |
| `questions` | `id` (PK), `pack_id` (FK→packs, cascade), `order_no` (UNIQUE per pack), `prompt`, `audio_text`, `options` (jsonb array, CHECK length = 4), `correct`, `explanation`, `art`, `needs_image` (default false), `created_at` | **SELECT hanya admin** — kunci jawaban tidak pernah masuk browser |
| `latsol_assignments` | `id` (PK), `child_id`, `pack_id`, `milestone_idx` (CHECK 1–100), `attempt_no` (CHECK 1–999), `question_ids` (uuid[]), `created_at` | UNIQUE (child, pack, milestone, attempt_no); soal diacak ulang tiap attempt |
| `latsol_attempts` | `id` (PK), `assignment_id` (FK, UNIQUE), `child_id`, `pack_id`, `milestone_idx`, `attempt_no`, `status` (`attempt_status`), `started_at`, `finished_at`, `correct`, `total`, `answers` (jsonb), `xp`, `created_at` | |
| `xp_ledger` | `id` (bigserial PK), `child_id` (FK, cascade), `source` (`xp_source`), `amount`, `ref`, `created_at` | UNIQUE (child, source, ref) → idempoten |
| `streaks` | `child_id` (PK, FK cascade), `last_day`, `days`, `best` | |
| `badges` | `code` (PK), `title`, `description`, `icon`, `sort` | seed: `first_step`, `perfect`, `milestone_4`, `streak_3`, `xp_500`, `xp_2000` |
| `child_badges` | `child_id` (FK cascade), `badge_code` (FK→badges, cascade), `earned_at` | PK komposit (child, badge) |

### 1.3 Ujian resmi

| Tabel | Kolom | Catatan |
|---|---|---|
| `exam_attempts` | `id` (PK), `registration_id` (FK, **UNIQUE** — 1 registrasi = 1 attempt), `child_id`, `pack_id`, `question_ids` (uuid[]), `started_at`, `deadline_at`, `finished_at`, `correct`, `total`, `answers` (jsonb), `status` (`attempt_status`), `created_at`, `presence_photo_path`, `presence_skipped` (bool, default false) | `deadline_at` = batas waktu server. `presence_photo_path` = path ke bucket privat `foto-hadir` |

### 1.4 Konfigurasi & operasional

| Tabel | Kolom | Catatan |
|---|---|---|
| `event_config` | `id` (PK, CHECK id = 1), `price` (default 20000 → **di-update ke 30000**), `is_open`, `is_published`, `announcement`, `qris_image_path`, `cash_contact`, `updated_at` | `is_open` gerbang mulai ujian; `is_published` gerbang tampilnya hasil & sertifikat |
| `backup_snapshots` | `id` (PK), `day` (date, UNIQUE), `created_at`, `tables_list` (text[]), `row_count`, `payload` (jsonb) | retensi 14 hari (dihapus otomatis oleh `backup_snapshot()`) |

---

## 2. Enum

| Enum | Nilai |
|---|---|
| `participant_category` | `TK`, `SD1`, `SD2`, `SD3` |
| `reg_status` | `pending_payment`, `waiting_verification`, `verified`, `rejected` |
| `payment_method` | `cash`, `qris` |
| `pack_status` | `draft`, `published`, `archived` |
| `attempt_status` | `in_progress`, `submitted`, `expired` |
| `xp_source` | `latsol_correct`, `milestone_complete`, `perfect_milestone`, `daily_streak`, `badge`, `exam` |
| `user_role` | `parent`, `admin` |

Kategori aktif: `SD1` (Kelas 1), `SD2` (Kelas 2), `SD3` (Kelas 3). `TK` arsip.

---

## 3. RLS

RLS aktif di 17/17 tabel. Policy per tabel:

| Tabel | Policy (cmd) |
|---|---|
| `profiles` | `profiles_select` (r), `profiles_update` (w) |
| `children` | `children_select` (r), `children_insert` (a), `children_update` (w), `children_delete` (d) |
| `exam_sessions` | `sessions_read` (r), `sessions_insert` (a), `sessions_update` (w), `sessions_delete` (d) |
| `registrations` | `reg_select` (r), `reg_insert` (a), `reg_update` (w), `reg_delete` (d) |
| `payments` | `pay_select` (r), `pay_insert` (a), `pay_update` (w), `pay_delete` (d) |
| `payment_audit_log` | `pal_admin_read` (r) — **hanya admin** |
| `question_packs` | `packs_select` (r), `packs_insert` (a), `packs_update` (w), `packs_delete` (d) |
| `questions` | `questions_select` (r) — **hanya admin**, + insert/update/delete |
| `latsol_assignments` | `assign_select` (r) |
| `latsol_attempts` | `attempts_select` (r) |
| `xp_ledger` | `xp_select` (r) |
| `streaks` | `streaks_select` (r) |
| `badges` | `badges_read` (r) |
| `child_badges` | `child_badges_select` (r) |
| `exam_attempts` | `exam_attempt_select` (r) |
| `event_config` | `event_read` (r), `event_update` (w) |
| `backup_snapshots` | `bsn_admin_read` (r) — **hanya admin** |

> Semua operasi tulis sensitif (pendaftaran, pembayaran, nilai) lewat RPC `SECURITY DEFINER`, bukan insert langsung dari browser. Policy `*_insert`/`*_update` hanya untuk jalur admin.

---

## 4. RPC publik (21 fungsi)

Semua `SECURITY DEFINER` + `SET search_path TO 'public'` kecuali `gen_participant_code` dan `level_title` (keduanya `IMMUTABLE`/`SQL` dan dikunci `search_path = ''`).

### 4.1 Data publik (tanpa login)

| RPC | Signature | Akses | Fungsi |
|---|---|---|---|
| `leaderboard` | `(p_scope text, p_school text, p_limit int, p_category text)` | `anon`, `authenticated`, `service_role` | Papan skor latsol. `points = correct×10 + milestones×50`. Scope `national`/`school` (case-insensitive `lower(school_name)`), filter kategori opsional, max 500 baris |
| `exam_result` | `(p_code text)` | `anon`, `authenticated`, `service_role` | Hasil + peringkat resmi. `published=false` → skor disembunyikan. `award`: Juara 1/2/3 atau Peserta |
| `level_title` | `(p_level int)` | `anon`, `authenticated`, `service_role` | Label level (lookup murni, tanpa akses data) |

### 4.2 Peserta (butuh login)

| RPC | Signature | Fungsi |
|---|---|---|
| `latsol_milestones` | `(p_child uuid, p_pack uuid)` | Kartu milestone: release time, terkunci, selesai, bintang, tries, attempt berikutnya |
| `latsol_start` | `(p_child uuid, p_pack uuid, p_idx int)` | Mulai/lanjut milestone → 10 soal acak (tanpa kunci jawaban) |
| `latsol_submit` | `(p_attempt uuid, p_answers jsonb)` | Server hitung benar/salah, XP, streak, badge, bintang, pembahasan. Retry attempt >1 → XP dipotong 75% |
| `child_progress` | `(p_child uuid)` | XP total, level, streak, badge |
| `registration_start` | `(p_child uuid, p_session text)` | Buat pendaftaran + `unique_amount`, cek sesi & kapasitas |
| `payment_submit` | `(p_reg uuid, p_method payment_method, p_proof_path text, p_note text)` | Kunci baris registrasi (`for update`), wajib bukti kalau `qris`, insert payment `waiting_verification`, tulis audit log `submitted` |
| `exam_check_code` | `(p_code text)` | **Preflight** — validasi kode TANPA membuat attempt. Return nama anak, kategori, durasi, jumlah soal. Butuh pemilik anak (atau admin) |
| `exam_start` | `(p_code text, p_photo_path text)` | Buat attempt (satu kali), `deadline_at = now() + durasi`, soal acak 20/25/30 sesuai kategori, sanitasi `p_photo_path` harus cocok `^<auth.uid()>/<nama>.jpg$` else null |
| `exam_submit` | `(p_attempt uuid, p_answers jsonb)` | Server hitung skor, `status='submitted'`, `finished_at` |

### 4.3 Admin

| RPC | Signature | Fungsi |
|---|---|---|
| `is_admin` | `()` | Cek role admin |
| `admin_review_payment` | `(p_payment uuid, p_approve bool, p_reason text)` | Verifikasi bayar → terbit kode peserta (`gen_participant_code` dengan loop anti-tabrakan) atau tolak + balikin registrasi ke `pending_payment`. Tulis audit log `approved`/`rejected` |
| `admin_clone_as_exam` | `(p_pack uuid)` | Duplikasi paket latsol → paket `kind='exam'` status `draft` (soalnya wajib diganti panitia sebelum publish) |

### 4.4 Internal / trigger / service

| RPC | Signature | Akses | Fungsi |
|---|---|---|---|
| `assert_child_owner` | `(p_child uuid)` | `authenticated`, `service_role` | Guard: anak harus milik caller (raise `AKSES_DITOLAK`) |
| `prevent_role_escalation` | `()` | `service_role` | Trigger `profiles_guard` — cegah user ubah role sendiri |
| `handle_new_user` | `()` | `service_role` | Trigger auth → buat `profiles` otomatis |
| `gen_participant_code` | `()` | `service_role` | Kode 6 karakter dari alfabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` |
| `backup_snapshot` | `()` | `service_role` | Snapshot 16 tabel → `backup_snapshots` (upsert per hari, retensi 14 hari) |
| `backup_push` | `()` | `service_role` | Kirim snapshot ke URL di `vault.secrets` (`backup_target_url`, opsional `backup_target_token`) via `net.http_post` |

> **Penting:** `backup_snapshot` & `backup_push` sempat punya grant `PUBLIC` — diperbaiki di migration `revoke_public_function_grants`. Semua fungsi `SECURITY DEFINER` yang bocor ke `anon` sudah dicabut kecuali `leaderboard`, `exam_result`, `level_title` (aman: data publik/lookup).

---

## 5. Storage

| Bucket | Public | Limit | MIME | Policy |
|---|---|---|---|---|
| `bukti-bayar` | ❌ private | 5 MB | `image/png`, `image/jpeg`, `image/webp`, `application/pdf` | `bukti_read_own` (SELECT), `bukti_upload_own` (INSERT), `bukti_admin_all` (ALL) |
| `foto-hadir` | ❌ private | 5 MB | `image/jpeg`, `image/png`, `image/webp` | `hadir_upload_own` (INSERT), `hadir_read_admin` (SELECT), `hadir_delete_own` (DELETE), `hadir_admin_all` (ALL) |

Path bukti bayar: `<user_id>/<reg_id>-<timestamp>.<ext>`.
Path foto hadir: `<user_id>/<code>-<timestamp>.jpg`. Admin buka lewat signed URL 300 detik.

Audio MP3 **tidak** di Supabase Storage — served sebagai asset statis dari `web/assets/audio/` (320 file, 8 MB) via Vercel CDN.

---

## 6. Cron & backup harian

Ekstensi: `pg_cron` 1.6.4, `pg_net` 0.20.4, `supabase_vault` 0.3.2, `pgcrypto`, `uuid-ossp`.

| Job | Schedule (UTC) | WIB | Status |
|---|---|---|---|
| `osss_daily_backup` (jobid 4) | `5 10 * * *` | 18:05 | `active=true` |
| `osss_backup_push` (jobid 5) | `15 10 * * *` | 18:15 | `active=true` |

> DB timezone = UTC, `cron.timezone` = GMT → jam cron dihitung UTC. Snapshot hari Ini dipakai timezone `Asia/Makassar` (WITA) supaya label hari lokal benar.

`backup_push` butuh `vault.secrets` berisi `backup_target_url`. Kalau kosong → return `{"ok":false,"skipped":true}` (tidak error).

---

## 7. Index penting

- `registrations_child_id_key` — UNIQUE (child) → 1 anak tidak bisa daftar 2×.
- `registrations_code_key` — UNIQUE partial `participant_code IS NOT NULL`.
- `exam_attempts_registration_id_key` — UNIQUE → 1 registrasi = 1 attempt ujian.
- `payments_queue_idx` — partial index `WHERE status='waiting_verification'` (antrean verifikasi admin).
- `children_school_idx` — `lower(school_name)` untuk scope leaderboard sekolah.
- `latsol_assignments_child_id_pack_id_milestone_idx_attempt_n_key` — UNIQUE → soal diacak per attempt.
- `xp_ledger_child_id_source_ref_key` — UNIQUE → XP idempoten.
- `backup_snapshots_day_key` — UNIQUE (day).

---

## 8. Sesi ujian

| Sesi | Waktu | Kategori | Kapasitas |
|---|---|---|---|
| S1 | 08.00 – 08.20 WITA | SD1 | 2000 |
| S2 | 09.00 – 09.25 WITA | SD2 | 2000 |
| S3 | 10.00 – 10.30 WITA | SD3 | 2000 |
| S4 | 13.00 – 13.20 WITA | SD1 | 2000 |
| S5 | 14.00 – 14.25 WITA | SD2 | 2000 |
| S6 | 15.00 – 15.30 WITA | SD3 | 2000 |

Durasi ujian = jumlah soal per kategori: SD1 20 menit/20 soal, SD2 25/25, SD3 30/30.

---

## 9. Aturan main (tidak bisa dilanggar)

- **Kunci jawaban tidak pernah sampai ke browser.** `questions` hanya bisa dibaca admin; peserta ambil soal lewat `latsol_start` / `exam_start` yang membuang kolom `correct`.
- **Penilaian di server.** `latsol_submit` dan `exam_submit` yang menghitung skor, XP, streak, badge.
- **Kode peserta terbit setelah pembayaran diverifikasi** (`admin_review_payment`), bukan saat mendaftar.
- **Nominal unik** (`registrations.unique_amount`) dipakai untuk mencocokkan transfer manual.
- **Kode ujian hanya bisa dipakai pemilik anak** (atau admin) — dicek di `exam_check_code` dan `exam_start` (migration `exam_code_owner_scope`).
- **Ujian satu kali.** UNIQUE pada `exam_attempts.registration_id`.
- **Bukti bayar wajib** kalau metode `qris`.
- **Hasil ujian tidak tampil** sebelum `event_config.is_published = true`.
- **Semua jejak pembayaran** tercatat di `payment_audit_log` (submitted / approved / rejected + actor).

---

## 10. Publikasi paket soal (dilakukan panitia)

Paket seed sengaja **draft**. Saat siap:

```sql
update public.question_packs
   set status = 'published', published_at = now()
 where id = '33333333-3333-4333-8333-333333333331';  -- Kelas 1 (latsol)
-- Kelas 2: ...333333333332
-- Kelas 3: ...333333333333
```

Paket ujian (`kind='exam'`) harus **dipublish terpisah** setelah soalnya diganti panitia — saat ini masih salinan paket latsol.

`published_at` + `release_interval_days` (default 7) menentukan kapan milestone 2, 3, 4 terbuka. Milestone tetap terkunci kalau milestone sebelumnya belum diselesaikan.

---

## 11. Migration (30, applied)

| # | Version | Nama |
|---|---|---|
| 1 | 20261212153556 | `core_schema` |
| 2 | 20261212153706 | `latsol_engine_tables` |
| 3 | 20261212153810 | `latsol_engine_functions` |
| 4 | 20261212153853 | `rls_policies_and_grants` |
| 5 | 20261212154006 | `seed_latsol_draft_packs` |
| 6 | 20261212154035 | `harden_function_privileges` |
| 7 | 20261212154148 | `rls_initplan_optimization` |
| 8 | 20261212155348 | `category_sd1_sd2_sd3` |
| 9 | 20261212155357 | `sessions_and_leaderboard_by_category` |
| 10 | 20261212155454 | `seed_kelas_1_2_3` |
| 11 | 20261212155519 | `archive_old_sd1_pack` |
| 12 | 20261212161335 | `temp_publish_kelas1_for_test` |
| 13 | 20261212161552 | `allow_server_role_change` |
| 14 | 20261212161637 | `revert_kelas1_to_draft_and_clean_test_child` |
| 15 | 20261212162220 | `seed_demo_leaderboard` |
| 16 | 20261212162401 | `seed_demo_children_v2` |
| 17 | 20261212162459 | `publish_packs_for_demo_review` |
| 18 | 20261212164144 | `payments_rpc_and_storage` |
| 19 | 20261212165506 | `exam_engine_and_results` |
| 20 | 20261212165520 | `seed_exam_packs_from_latsol` |
| 21 | 20261212174503 | `exam_presence_photo_and_preflight` |
| 22 | 20261212174521 | `exam_rpc_grants` |
| 23 | 20261212174654 | `exam_start_photo_path_scope` |
| 24 | 20261212174727 | `exam_code_owner_scope` |
| 25 | 20261212174845 | `foto_hadir_delete_admin_policies` |
| 26 | 20261213010808 | `payment_audit_log` |
| 27 | 20261213010825 | `payment_audit_log_submit` |
| 28 | 20261213010859 | `daily_backup_cron` |
| 29 | 20261213010931 | `backup_snapshot_fix_grants` |
| 30 | 20261213010953 | `revoke_public_function_grants` |

---

## 12. Catatan operasional

- Free tier: project pause setelah 7 hari tanpa aktivitas → upgrade Pro sebelum lomba.
- Email konfirmasi Supabase default ±2 email/jam → pasang SMTP sendiri (Resend/Brevo) **atau** matikan konfirmasi email sebelum pendaftaran dibuka.
- Rate limit login: pakai rate limit bawaan Supabase Auth (Dashboard → Authentication → Rate Limits). Tidak ada kode kustom di app.
- Backup: snapshot harian otomatis (`pg_cron`); push ke storage eksternal butuh `vault.secrets.backup_target_url`.
- Audio soal tetap di Vercel/CDN, jangan pindah ke Storage Supabase.
- Audio soal: `scripts/gen-audio.py` (edge-tts, suara `id-ID-ArdiNeural` / `id-ID-GadisNeural`).
