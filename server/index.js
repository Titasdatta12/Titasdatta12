/**
 * Local Razorpay API — hardcoded test keys in config.js
 * Run: npm run dev:api
 */

import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import 'dotenv/config';
import {
  RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET,
  FIREBASE_PROJECT_ID,
} from './config.js';

const PORT = 8787;

function webhookSecret() {
  return RAZORPAY_WEBHOOK_SECRET || RAZORPAY_KEY_SECRET;
}

function verifyWebhookSignature(rawBody, signature) {
  if (!signature) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret())
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

function getDb() {
  if (!getApps().length) {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const saPath = path.join(__dirname, 'service-account.json');
    if (fs.existsSync(saPath)) {
      const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
      initializeApp({ credential: cert(sa), projectId: sa.project_id || FIREBASE_PROJECT_ID });
    } else {
      initializeApp({ projectId: FIREBASE_PROJECT_ID });
    }
  }
  return getFirestore();
}

async function razorpayRequest(pathname, method, body) {
  const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch(`https://api.razorpay.com/v1${pathname}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.description || res.statusText);
  return data;
}

async function getStudent(studentId) {
  const snap = await getDb().collection('students').doc(studentId).get();
  return snap.exists ? { id: snap.id, ...snap.data() } : null;
}

async function isFeePaid(studentId, month, year) {
  const snap = await getDb()
    .collection('fees')
    .where('studentId', '==', studentId)
    .where('month', '==', month)
    .where('year', '==', year)
    .limit(1)
    .get();
  return !snap.empty && !!snap.docs[0].data().paid;
}

async function markFeePaid(studentId, month, year, extra = {}) {
  const db = getDb();
  const snap = await db
    .collection('fees')
    .where('studentId', '==', studentId)
    .where('month', '==', month)
    .where('year', '==', year)
    .limit(1)
    .get();

  const payload = {
    studentId,
    month: Number(month),
    year: Number(year),
    paid: true,
    paidDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'razorpay',
    updatedAt: new Date().toISOString(),
    ...extra,
  };

  if (snap.empty) {
    await db.collection('fees').add({ ...payload, createdAt: new Date().toISOString() });
  } else {
    await snap.docs[0].ref.set(payload, { merge: true });
  }
}

function phoneOk(studentPhone, input) {
  const a = String(studentPhone || '').replace(/\D/g, '');
  const b = String(input || '').replace(/\D/g, '');
  return a && b && (a === b || a.endsWith(b.slice(-10)) || b.endsWith(a.slice(-10)));
}

function parseNotes(notes) {
  if (!notes) return {};
  return {
    studentId: notes.studentId,
    month: Number(notes.month),
    year: Number(notes.year),
  };
}

const app = express();
app.use(cors());
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'td-physics-payments-api' });
});

app.get('/api/demo/students', async (_req, res) => {
  try {
    const snap = await getDb().collection('students').where('demo', '==', true).get();
    const list = snap.docs.map((d) => {
      const s = d.data();
      return {
        id: d.id,
        name: s.name,
        class: s.class,
        parentPhone: s.parentPhone,
        monthlyFee: s.monthlyFee || 0,
        branch_location: s.branch_location || 'Barasat', // Barasat | Dum Dum | Madhyamgram
      };
    });
    list.sort((a, b) => a.name.localeCompare(b.name));
    res.json({ students: list });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/student/fee-status', async (req, res) => {
  try {
    const { studentId, phone, month, year } = req.body || {};
    const student = await getStudent(studentId);
    if (!student || !phoneOk(student.parentPhone, phone)) {
      return res.status(404).json({ error: 'Student not found or phone mismatch' });
    }
    const now = new Date();
    const m = Number(month) || now.getMonth() + 1;
    const y = Number(year) || now.getFullYear();
    const paid = await isFeePaid(studentId, m, y);
    res.json({
      studentId,
      name: student.name,
      class: student.class,
      monthlyFee: student.monthlyFee || 0,
      month: m,
      year: y,
      paid,
      keyId: RAZORPAY_KEY_ID,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/razorpay/create-order', async (req, res) => {
  try {
    const { studentId, phone, month, year } = req.body || {};
    const student = await getStudent(studentId);
    if (!student || !phoneOk(student.parentPhone, phone)) {
      return res.status(403).json({ error: 'Invalid student or phone' });
    }
    const now = new Date();
    const feeMonth = Number(month) || now.getMonth() + 1;
    const feeYear = Number(year) || now.getFullYear();
    if (await isFeePaid(studentId, feeMonth, feeYear)) {
      return res.status(400).json({ error: 'Already paid this month' });
    }
    const amountPaise = Math.round(Number(student.monthlyFee || 0) * 100);
    if (amountPaise < 100) return res.status(400).json({ error: 'No monthly fee set' });

    const order = await razorpayRequest('/orders', 'POST', {
      amount: amountPaise,
      currency: 'INR',
      receipt: `fee_${Date.now()}`.slice(0, 40),
      notes: { studentId, month: String(feeMonth), year: String(feeYear) },
    });

    await getDb().collection('razorpay_orders').add({
      orderId: order.id,
      studentId,
      month: feeMonth,
      year: feeYear,
      amountPaise,
      status: 'created',
      createdAt: new Date().toISOString(),
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      studentName: student.name,
      description: `${student.name} — ${feeMonth}/${feeYear} fee`,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/razorpay/confirm-payment', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const snap = await getDb()
      .collection('razorpay_orders')
      .where('orderId', '==', razorpay_order_id)
      .limit(1)
      .get();

    let notes = {};
    if (!snap.empty) {
      const row = snap.docs[0].data();
      notes = { studentId: row.studentId, month: row.month, year: row.year };
      await snap.docs[0].ref.update({
        status: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        paidAt: new Date().toISOString(),
      });
    } else {
      const order = await razorpayRequest(`/orders/${razorpay_order_id}`, 'GET');
      notes = parseNotes(order.notes);
    }

    if (notes.studentId && notes.month && notes.year) {
      await markFeePaid(notes.studentId, notes.month, notes.year, {
        razorpayPaymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
      });
    }

    res.json({ ok: true, paid: true, ...notes });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/razorpay/webhook', async (req, res) => {
  try {
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
    const signature = req.get('x-razorpay-signature') || '';
    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).send('Invalid signature');
    }
    const { event, payload } = req.body || {};
    if (event === 'payment.captured') {
      const payment = payload.payment?.entity;
      let notes = parseNotes(payment?.notes);
      if ((!notes.studentId || !notes.month) && payment?.order_id) {
        const order = await razorpayRequest(`/orders/${payment.order_id}`, 'GET');
        notes = parseNotes(order.notes);
      }
      if (notes.studentId && notes.month && notes.year) {
        await markFeePaid(notes.studentId, notes.month, notes.year, {
          razorpayPaymentId: payment.id,
          razorpayOrderId: payment.order_id,
        });
        console.log('webhook: fee marked paid', notes.studentId, notes.month, notes.year);
      }
    }
    res.status(200).json({ received: true });
  } catch (e) {
    console.error('webhook', e);
    res.status(500).send('Webhook failed');
  }
});

app.listen(PORT, () => {
  console.log('');
  console.log('  TD Physics — local payments API');
  console.log(`  http://127.0.0.1:${PORT}/api/health`);
  console.log('  Demo: keep this running, then npm run dev (frontend on :3000)');
  console.log('  Pay flow: /api/razorpay/confirm-payment (no tunnel needed)');
  if (RAZORPAY_WEBHOOK_SECRET) {
    console.log('  Webhook secret: loaded from server/.env');
  } else {
    console.log('  Webhook: set RAZORPAY_WEBHOOK_SECRET in server/.env + npm run demo:ngrok');
  }
  console.log('');
});
