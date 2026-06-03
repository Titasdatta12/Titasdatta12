/**
 * Public payment API for student checkout (hosted via /api/** rewrite).
 */

const crypto = require('crypto');
const { onRequest } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');
const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = require('./config');

const db = () => getFirestore();

function cors(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, x-razorpay-signature');
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

function verifyWebhookSignature(rawBody, signature) {
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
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
  const snap = await db().collection('students').doc(studentId).get();
  return snap.exists ? { id: snap.id, ...snap.data() } : null;
}

async function isFeePaid(studentId, month, year) {
  const snap = await db()
    .collection('fees')
    .where('studentId', '==', studentId)
    .where('month', '==', month)
    .where('year', '==', year)
    .limit(1)
    .get();
  return !snap.empty && !!snap.docs[0].data().paid;
}

async function markFeePaid(studentId, month, year, extra = {}) {
  const snap = await db()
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
    await db().collection('fees').add({ ...payload, createdAt: new Date().toISOString() });
  } else {
    await snap.docs[0].ref.set(payload, { merge: true });
  }
}

function routePath(req) {
  const p = req.path || '';
  if (p.startsWith('/api')) return p;
  const url = req.url || '/';
  const q = url.indexOf('?');
  return q >= 0 ? url.slice(0, q) : url;
}

async function handleDemoStudents(_req, res) {
  const snap = await db().collection('students').where('demo', '==', true).get();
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
  res.status(200).json({ students: list });
}

async function handleFeeStatus(req, res) {
  const { studentId, phone, month, year } = req.body || {};
  const student = await getStudent(studentId);
  if (!student || !phoneOk(student.parentPhone, phone)) {
    res.status(404).json({ error: 'Student not found or phone mismatch' });
    return;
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
}

async function handleCreateOrder(req, res) {
  const { studentId, phone, month, year } = req.body || {};
  const student = await getStudent(studentId);
  if (!student || !phoneOk(student.parentPhone, phone)) {
    res.status(403).json({ error: 'Invalid student or phone' });
    return;
  }
  const now = new Date();
  const feeMonth = Number(month) || now.getMonth() + 1;
  const feeYear = Number(year) || now.getFullYear();
  if (await isFeePaid(studentId, feeMonth, feeYear)) {
    res.status(400).json({ error: 'Already paid this month' });
    return;
  }
  const amountPaise = Math.round(Number(student.monthlyFee || 0) * 100);
  if (amountPaise < 100) {
    res.status(400).json({ error: 'No monthly fee set' });
    return;
  }

  const order = await razorpayRequest('/orders', 'POST', {
    amount: amountPaise,
    currency: 'INR',
    receipt: `fee_${Date.now()}`.slice(0, 40),
    notes: { studentId, month: String(feeMonth), year: String(feeYear) },
  });

  await db().collection('razorpay_orders').add({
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
}

async function handleConfirmPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    res.status(400).json({ error: 'Invalid signature' });
    return;
  }

  const snap = await db()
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
}

async function handleWebhook(req, res) {
  const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
  const signature = req.get('x-razorpay-signature') || '';
  if (!verifyWebhookSignature(rawBody, signature)) {
    res.status(400).send('Invalid signature');
    return;
  }
  const { event, payload } = req.body || {};
  if (event === 'payment.captured') {
    const payment = payload.payment?.entity;
    const notes = parseNotes(payment?.notes);
    if (notes.studentId && notes.month && notes.year) {
      await markFeePaid(notes.studentId, notes.month, notes.year, {
        razorpayPaymentId: payment.id,
        razorpayOrderId: payment.order_id,
      });
    }
  }
  res.status(200).json({ received: true });
}

exports.paymentsApi = onRequest(
  { cors: true, invoker: 'public', region: 'asia-south1' },
  async (req, res) => {
    cors(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    const path = routePath(req);
    try {
      if (req.method === 'GET' && path === '/api/demo/students') {
        await handleDemoStudents(req, res);
        return;
      }
      if (req.method === 'POST' && path === '/api/student/fee-status') {
        await handleFeeStatus(req, res);
        return;
      }
      if (req.method === 'POST' && path === '/api/razorpay/create-order') {
        await handleCreateOrder(req, res);
        return;
      }
      if (req.method === 'POST' && path === '/api/razorpay/confirm-payment') {
        await handleConfirmPayment(req, res);
        return;
      }
      if (req.method === 'POST' && path === '/api/razorpay/webhook') {
        await handleWebhook(req, res);
        return;
      }
      res.status(404).json({ error: 'Not found' });
    } catch (e) {
      console.error('paymentsApi', path, e);
      res.status(500).json({ error: e.message || 'Server error' });
    }
  }
);
