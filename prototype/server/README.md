# Server pembayaran OSSS (scaffold)

Backend minimal untuk Midtrans Snap. Bukan bagian dari prototipe statis —
perlu dijalankan terpisah.

## 1. Ambil kredensial sandbox

1. Daftar di https://dashboard.sandbox.midtrans.com
2. **Settings → Access Keys** → salin `Server Key` dan `Client Key`
3. Di **Settings → Payment → Notification URL** isi:
   `https://<domain-publik-atau-ngrok>/api/midtrans/webhook`

   Untuk lokal, pakai tunnel: `ngrok http 8787`

## 2. Jalankan

```bash
cd server
cp .env.example .env     # isi server key & client key
npm install
npm run dev              # http://127.0.0.1:8787
```

## 3. Endpoint

| Method | Path | Fungsi |
|---|---|---|
| `POST` | `/api/orders` | buat transaksi → balikan `token` + `redirectUrl` |
| `GET`  | `/api/orders/:id` | cek status order |
| `POST` | `/api/midtrans/webhook` | notifikasi pembayaran (verifikasi signature) |
| `GET`  | `/api/health` | cek server & mode |

Contoh:

```bash
curl -X POST http://127.0.0.1:8787/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"childName":"Aisyah Putri","category":"TK","email":"wali@osss.id","sessionId":"S1"}'
```

## 4. Pasang di frontend

```html
<script src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key="SB-Mid-client-xxxx"></script>
<script>
  const r = await fetch('http://127.0.0.1:8787/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ childName, category, email, sessionId })
  }).then(r => r.json());

  snap.pay(r.token, {
    onSuccess: () => location.href = 'dashboard.html?order=' + r.orderId,
    onPending: () => location.href = 'dashboard.html?order=' + r.orderId,
    onError:   () => alert('Pembayaran gagal, coba lagi.')
  });
</script>
```

## 5. Yang WAJIB diganti sebelum produksi

| Sekarang | Seharusnya |
|---|---|
| `Map` di memori | PostgreSQL (`orders`, `registrations`) |
| tanpa auth | JWT/session; order hanya bisa dilihat pemiliknya |
| `console.log` | WhatsApp/email + antrean (BullMQ) |
| tanpa rate limit | `express-rate-limit` di `/api/orders` |
| tanpa idempotensi | unique index `order_id`, tolak duplikat |
| harga dari `.env` | harga dari tabel `waves` (server-side, jangan dari klien) |

**Jangan pernah** menentukan harga dari body request — selalu dari database.
