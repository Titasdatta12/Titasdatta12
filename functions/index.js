/**
 * TD Physics — server-side payments & WhatsApp (foundational)
 * - Razorpay Payment Links (hosted checkout) + webhook → mark fee paid
 * - WhatsApp Cloud API template messages for unpaid fee reminders
 *
 * No custom checkout UI. Configure secrets in Firebase before deploy.
 */

const crypto = require('crypto');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onRequest, onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');

initializeApp();
const db = getFirestore();

setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function env(name) {
  return (process.env[name] || '').trim();
}

function requireEnv(name) {
  const v = env(name);
  if (!v) throw new HttpsError('failed-precondition', `Server missing config: ${name}`);
  return v;
}

function normalizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 10 ? digits : '';
}

function verifyRazorpaySignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}

async function getStudent(studentId) {
  const snap = await db.collection('students').doc(studentId).get();
  if (!snap.exists) return null;
  return { id: snap.id, ...snap.data() };
}

/** Upsert fee record as paid (Razorpay or manual metadata). */
async function markFeePaid(studentId, month, year, extra = {}) {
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
    paymentMethod: extra.paymentMethod || 'razorpay',
    updatedAt: new Date().toISOString(),
    ...extra,
  };

  if (snap.empty) {
    await db.collection('fees').add({
      ...payload,
      createdAt: new Date().toISOString(),
    });
  } else {
    await snap.docs[0].ref.set(payload, { merge: true });
  }
}

async function listUnpaidForMonth(month, year) {
  const [studentsSnap, feesSnap] = await Promise.all([
    db.collection('students').get(),
    db
      .collection('fees')
      .where('month', '==', month)
      .where('year', '==', year)
      .get(),
  ]);

  const paidIds = new Set();
  feesSnap.docs.forEach((d) => {
    const f = d.data();
    if (f.paid) paidIds.add(f.studentId);
  });

  return studentsSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((s) => !paidIds.has(s.id))
    .filter((s) => normalizePhone(s.parentPhone));
}

async function razorpayRequest(path, method, body) {
  const keyId = requireEnv('RAZORPAY_KEY_ID');
  const keySecret = requireEnv('RAZORPAY_KEY_SECRET');
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error?.description || data.error?.reason || res.statusText;
    throw new HttpsError('internal', `Razorpay: ${msg}`);
  }
  return data;
}

async function sendWhatsAppTemplate(toPhone, templateName, bodyParams) {
  const token = requireEnv('WHATSAPP_ACCESS_TOKEN');
  const phoneNumberId = requireEnv('WHATSAPP_PHONE_NUMBER_ID');
  const to = normalizePhone(toPhone);
  if (!to) throw new Error('Invalid phone');

  const components = bodyParams?.length
    ? [
        {
          type: 'body',
          parameters: bodyParams.map((text) => ({
            type: 'text',
            text: String(text),
          })),
        },
      ]
    : [];

  const res = await fetch(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en' },
          ...(components.length ? { components } : {}),
        },
      }),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error?.message || res.statusText;
    throw new Error(msg);
  }
  return data;
}

function assertAdmin(request) {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in as staff first.');
  }
}

function parseNotes(notes) {
  if (!notes) return {};
  return {
    studentId: notes.studentId || notes.student_id,
    month: Number(notes.month),
    year: Number(notes.year),
  };
}

// ─── Student checkout API (/api/* via Hosting rewrite) ───────────────────────
const { paymentsApi } = require('./payments-api');
exports.paymentsApi = paymentsApi;

// ─── Razorpay webhook (hosted checkout / payment link paid) ───────────────────
exports.razorpayWebhook = onRequest(
  { cors: false, invoker: 'public' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method not allowed');
      return;
    }

    const webhookSecret = env('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.error('RAZORPAY_WEBHOOK_SECRET not set');
      res.status(500).send('Webhook not configured');
      return;
    }

    const rawBody =
      req.rawBody?.toString('utf8') || JSON.stringify(req.body || {});
    const signature = req.get('x-razorpay-signature') || '';

    if (!verifyRazorpaySignature(rawBody, signature, webhookSecret)) {
      res.status(400).send('Invalid signature');
      return;
    }

    const event = req.body?.event;
    const payload = req.body?.payload || {};

    try {
      if (event === 'payment_link.paid') {
        const link = payload.payment_link?.entity;
        const notes = parseNotes(link?.notes);
        if (notes.studentId && notes.month && notes.year) {
          await markFeePaid(notes.studentId, notes.month, notes.year, {
            paymentMethod: 'razorpay',
            razorpayPaymentLinkId: link.id,
            razorpayPaymentId: link.payments?.[0]?.payment_id || null,
          });
        }
      } else if (event === 'payment.captured') {
        const payment = payload.payment?.entity;
        const notes = parseNotes(payment?.notes);
        if (notes.studentId && notes.month && notes.year) {
          await markFeePaid(notes.studentId, notes.month, notes.year, {
            paymentMethod: 'razorpay',
            razorpayPaymentId: payment.id,
            razorpayOrderId: payment.order_id || null,
          });
        }
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error('razorpayWebhook error', err);
      res.status(500).send('Webhook handler failed');
    }
  }
);

// ─── Create Razorpay Payment Link (hosted page URL) — admin only ─────────────
exports.createRazorpayPaymentLink = onCall(async (request) => {
  assertAdmin(request);

  const { studentId, month, year } = request.data || {};
  if (!studentId || !month || !year) {
    throw new HttpsError('invalid-argument', 'studentId, month, and year are required.');
  }

  const student = await getStudent(studentId);
  if (!student) throw new HttpsError('not-found', 'Student not found.');

  const amountPaise = Math.round(Number(student.monthlyFee || 0) * 100);
  if (amountPaise < 100) {
    throw new HttpsError('failed-precondition', 'Set a valid monthly fee for this student first.');
  }

  const monthLabel = MONTH_NAMES[month - 1] || `Month ${month}`;
  const description = `${student.name} — ${monthLabel} ${year} fee`;

  const link = await razorpayRequest('/payment_links', 'POST', {
    amount: amountPaise,
    currency: 'INR',
    description,
    customer: {
      name: student.name,
      contact: normalizePhone(student.parentPhone) || undefined,
    },
    notify: { sms: false, email: false },
    reminder_enable: false,
    notes: {
      studentId,
      month: String(month),
      year: String(year),
    },
  });

  await db.collection('payment_links').add({
    studentId,
    month: Number(month),
    year: Number(year),
    razorpayPaymentLinkId: link.id,
    shortUrl: link.short_url,
    amountPaise,
    status: link.status || 'created',
    createdAt: new Date().toISOString(),
    createdBy: request.auth.uid,
  });

  return {
    url: link.short_url,
    paymentLinkId: link.id,
    amountInr: amountPaise / 100,
  };
});

// ─── WhatsApp template: unpaid fee reminders — admin only ─────────────────────
exports.sendUnpaidFeeReminders = onCall(async (request) => {
  assertAdmin(request);

  const now = new Date();
  const month = Number(request.data?.month) || now.getMonth() + 1;
  const year = Number(request.data?.year) || now.getFullYear();
  const templateName =
    env('WHATSAPP_TEMPLATE_FEE_REMINDER') || 'fee_payment_reminder';

  if (!env('WHATSAPP_ACCESS_TOKEN') || !env('WHATSAPP_PHONE_NUMBER_ID')) {
    throw new HttpsError(
      'failed-precondition',
      'WhatsApp API not configured (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID).'
    );
  }

  const unpaid = await listUnpaidForMonth(month, year);
  if (unpaid.length === 0) {
    return { sent: 0, failed: 0, message: 'No unpaid students with valid phone numbers.' };
  }

  const monthLabel = MONTH_NAMES[month - 1] || `Month ${month}`;
  const centerName = env('CENTER_NAME') || 'TD PHYSICS CLASSES';
  let sent = 0;
  let failed = 0;
  const errors = [];

  for (const student of unpaid) {
    const feeInr = student.monthlyFee ? `₹${student.monthlyFee}` : 'your monthly fee';
    try {
      // Template body: {{1}} student name, {{2}} month year, {{3}} amount, {{4}} center
      // Create matching template in Meta Business Manager (see PAYMENTS-SETUP.md).
      await sendWhatsAppTemplate(student.parentPhone, templateName, [
        student.name,
        `${monthLabel} ${year}`,
        feeInr,
        centerName,
      ]);
      sent += 1;
    } catch (err) {
      failed += 1;
      errors.push({ student: student.name, error: err.message });
      console.error('WhatsApp failed', student.name, err.message);
    }
  }

  await db.collection('notification_logs').add({
    type: 'unpaid_fee_reminder',
    month,
    year,
    sent,
    failed,
    createdAt: new Date().toISOString(),
    createdBy: request.auth.uid,
  });

  return { sent, failed, total: unpaid.length, errors: errors.slice(0, 5) };
});

// ─── Optional: thank-you template after cash payment (admin marks paid) ───────
exports.sendCashPaymentThanks = onCall(async (request) => {
  assertAdmin(request);

  const { studentId, month, year } = request.data || {};
  if (!studentId) throw new HttpsError('invalid-argument', 'studentId required.');

  const student = await getStudent(studentId);
  if (!student) throw new HttpsError('not-found', 'Student not found.');

  const templateName =
    env('WHATSAPP_TEMPLATE_CASH_RECEIVED') || 'fee_payment_received';
  const monthLabel = MONTH_NAMES[(month || 1) - 1] || 'this month';
  const centerName = env('CENTER_NAME') || 'TD PHYSICS CLASSES';

  await sendWhatsAppTemplate(student.parentPhone, templateName, [
    student.name,
    `${monthLabel} ${year || new Date().getFullYear()}`,
    centerName,
  ]);

  return { ok: true };
});
