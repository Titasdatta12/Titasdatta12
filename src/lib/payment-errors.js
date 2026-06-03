/** Turn API / Razorpay failures into a readable message (never empty). */
export function paymentErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string' && err.trim()) return err.trim();
  if (err.message && String(err.message).trim()) return String(err.message).trim();
  if (err.description) return String(err.description);
  if (err.error?.description) return String(err.error.description);
  if (err.error?.reason) return String(err.error.reason);
  if (err.reason) return String(err.reason);
  return fallback;
}

export function apiResponseError(res, data, path) {
  const fromBody = data?.error || data?.message;
  if (fromBody && String(fromBody).trim()) return String(fromBody).trim();

  if (res.status === 0) {
    return 'Cannot reach payment server. Run: npm run dev:api (then npm run dev).';
  }
  if (res.status === 404) {
    return 'Payment API not found. Use localhost with npm run demo:local — live site needs Firebase Functions.';
  }
  if (res.status >= 500) {
    return `Payment server error (${res.status}). Check the terminal running npm run dev:api.`;
  }
  const status = res.statusText?.trim();
  if (status) return `${status} (${res.status}) — ${path}`;
  return `Request failed (${res.status}) — ${path}`;
}
