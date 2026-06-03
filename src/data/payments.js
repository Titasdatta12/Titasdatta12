import { PAYMENTS_API } from '../config/razorpay.js';
import { DEMO_STUDENTS } from '../config/demo-students.js';
import { apiResponseError } from '../lib/payment-errors.js';

async function parseJsonResponse(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    if (text.includes('<!DOCTYPE') || text.includes('<html')) {
      throw new Error(
        'Payment server returned a web page instead of JSON. Start the API: npm run dev:api (or npm run demo:local).'
      );
    }
    throw new Error('Invalid response from payment server.');
  }
}

async function get(path) {
  let res;
  try {
    res = await fetch(`${PAYMENTS_API}${path}`);
  } catch {
    throw new Error(
      'Cannot connect to payment server. Run in project folder: npm run demo:local'
    );
  }
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(apiResponseError(res, data, path));
  return data;
}

async function post(path, body) {
  let res;
  try {
    res = await fetch(`${PAYMENTS_API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Cannot connect to payment server. Run in project folder: npm run demo:local'
    );
  }
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(apiResponseError(res, data, path));
  return data;
}

export async function fetchDemoStudents() {
  try {
    const data = await get('/demo/students');
    return data.students || [];
  } catch {
    return DEMO_STUDENTS;
  }
}

export function fetchStudentFeeStatus(studentId, phone, month, year) {
  return post('/student/fee-status', { studentId, phone, month, year });
}

export function createRazorpayOrder(studentId, phone, month, year) {
  return post('/razorpay/create-order', { studentId, phone, month, year });
}

export function confirmRazorpayPayment(response) {
  return post('/razorpay/confirm-payment', {
    razorpay_order_id: response.razorpay_order_id,
    razorpay_payment_id: response.razorpay_payment_id,
    razorpay_signature: response.razorpay_signature,
  });
}
