/**
 * OSSS 2027 — backend pembayaran (scaffold)
 *
 * Yang nyata di sini:
 *  - pembuatan transaksi Midtrans Snap
 *  - verifikasi signature webhook
 *  - transisi status order
 *
 * Yang masih disederhanakan (ganti sebelum produksi):
 *  - penyimpanan: Map di memori  → ganti PostgreSQL/Prisma
 *  - auth:          tanpa token   → ganti JWT/session
 *  - idempotensi:   tanpa unique  → ganti unique index order_id
 *  - notifikasi:    console.log   → ganti WhatsApp/email
 *
 * Jalankan:
 *   cp .env.example .env      # isi server key sandbox
 *   npm install
 *   npm run dev
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import midtransClient from 'midtrans-client';

const {
  MIDTRANS_SERVER_KEY,
  MIDTRANS_CLIENT_KEY,
  MIDTRANS_IS_PRODUCTION = 'false',
  PORT = 8787,
  CORS_ORIGIN = 'http://127.0.0.1:8765',
  PRICE = '20000',
} = process.env;

if (!MIDTRANS_SERVER_KEY || !MIDTRANS_CLIENT_KEY) {
  console.error('\n✗ MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY belum diisi di .env\n');
  process.exit(1);
}

const snap = new midtransClient.Snap({
  isProduction: MIDTRANS_IS_PRODUCTION === 'true',
  serverKey: MIDTRANS_SERVER_KEY,
  clientKey: MIDTRANS_CLIENT_KEY,
});

const app = express();
app.use(cors({ origin: CORS_ORIGIN.split(',').map(s => s.trim()) }));
app.use(express.json());

/** @type {Map<string, any>} */
const orders = new Map();

const RUPIAH = Number(PRICE);
const uniqueCode = () => 100 + Math.floor(Math.random() * 900);

function newOrderId() {
  // OSSS-<timestamp base36>-<3 digit unik>
  return `OSSS-${Date.now().toString(36).toUpperCase()}-${uniqueCode()}`;
}

/* ------------------------------------------------------------------ */
/* 1. Buat transaksi                                                   */
/* ------------------------------------------------------------------ */
app.post('/api/orders', async (req, res) => {
  try {
    const { childName, category, email, phone, sessionId } = req.body || {};

    if (!childName || !category) {
      return res.status(400).json({ error: 'childName dan category wajib diisi' });
    }
    if (!['TK', 'SD1'].includes(category)) {
      return res.status(400).json({ error: 'category harus TK atau SD1' });
    }

    const orderId = newOrderId();
    const gross = RUPIAH; // flat Rp20.000

    const params = {
      transaction_details: { order_id: orderId, gross_amount: gross },
      item_details: [{
        id: `OSSS-${category}`,
        price: gross,
        quantity: 1,
        name: `OSSS 2027 - ${category} - ${String(childName).slice(0, 30)}`,
      }],
      customer_details: {
        first_name: String(childName).slice(0, 50),
        email: email || undefined,
        phone: phone || undefined,
      },
      custom_field1: category,
      custom_field2: sessionId || '',
      callbacks: { finish: `${CORS_ORIGIN.split(',')[0]}/dashboard.html?order=${orderId}` },
    };

    const tx = await snap.createTransaction(params);

    const order = {
      id: orderId,
      status: 'pending',
      amount: gross,
      childName,
      category,
      email,
      phone,
      sessionId: sessionId || null,
      snapToken: tx.token,
      redirectUrl: tx.redirect_url,
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    orders.set(orderId, order);

    res.json({
      orderId,
      token: tx.token,
      redirectUrl: tx.redirect_url,
      amount: gross,
    });
  } catch (err) {
    console.error('[orders] gagal:', err?.message || err);
    res.status(500).json({ error: 'gagal membuat transaksi' });
  }
});

/* ------------------------------------------------------------------ */
/* 2. Cek status order                                                 */
/* ------------------------------------------------------------------ */
app.get('/api/orders/:id', (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).json({ error: 'order tidak ditemukan' });
  // jangan bocorkan token ke publik
  const { snapToken, ...safe } = order;
  res.json(safe);
});

/* ------------------------------------------------------------------ */
/* 3. Webhook Midtrans                                                 */
/* ------------------------------------------------------------------ */
function verifySignature({ order_id, status_code, gross_amount, signature_key }) {
  const raw = `${order_id}${status_code}${gross_amount}${MIDTRANS_SERVER_KEY}`;
  const expected = crypto.createHash('sha512').update(raw).digest('hex');
  // perbandingan waktu-konstan
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature_key || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/api/midtrans/webhook', (req, res) => {
  const body = req.body || {};

  if (!verifySignature(body)) {
    console.warn('[webhook] signature tidak valid:', body.order_id);
    return res.status(401).json({ error: 'invalid signature' });
  }

  const order = orders.get(body.order_id);
  if (!order) {
    // Midtrans tetap harus dapat 200, kalau tidak akan retry terus
    console.warn('[webhook] order tidak dikenal:', body.order_id);
    return res.status(200).json({ ok: true, note: 'unknown order' });
  }

  const map = {
    settlement: 'paid',
    capture: 'paid',
    pending: 'pending',
    deny: 'failed',
    cancel: 'cancelled',
    expire: 'expired',
    refund: 'refunded',
    partial_refund: 'refunded',
  };
  const next = map[body.transaction_status] || order.status;

  // idempoten: jangan turunkan status yang sudah paid
  if (order.status === 'paid' && next !== 'refunded') {
    return res.status(200).json({ ok: true, note: 'already paid' });
  }

  order.status = next;
  if (next === 'paid') order.paidAt = new Date().toISOString();
  order.midtrans = {
    transaction_id: body.transaction_id,
    payment_type: body.payment_type,
    transaction_status: body.transaction_status,
    fraud_status: body.fraud_status,
  };
  orders.set(order.id, order);

  console.log(`[webhook] ${order.id} → ${next} (${body.payment_type || '-'})`);

  // Di produksi: di sini terbitkan kode peserta + kirim WhatsApp/email.
  res.status(200).json({ ok: true, status: next });
});

/* ------------------------------------------------------------------ */
app.get('/api/health', (_req, res) => res.json({ ok: true, env: MIDTRANS_IS_PRODUCTION === 'true' ? 'production' : 'sandbox' }));

app.listen(PORT, () => {
  console.log(`\nOSSS payment server → http://127.0.0.1:${PORT}`);
  console.log(`Mode Midtrans: ${MIDTRANS_IS_PRODUCTION === 'true' ? 'PRODUCTION' : 'sandbox'}`);
  console.log(`Harga: Rp${RUPIAH.toLocaleString('id-ID')}\n`);
});
