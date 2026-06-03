/** Razorpay test keys + Firebase project (hardcoded for quick local testing) */
export const RAZORPAY_KEY_ID = 'rzp_test_SthzbYSJm880rR';
export const RAZORPAY_KEY_SECRET = 'tN3MQYrGo4xymTTuNif7LPch';
export const FIREBASE_PROJECT_ID = 'coaching-portal-13a10';

/** From Razorpay Dashboard → Webhooks (not the API key secret). Set in server/.env */
export const RAZORPAY_WEBHOOK_SECRET = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
