import { RAZORPAY_KEY_ID } from '../config/razorpay.js';
import { paymentErrorMessage } from './payment-errors.js';

let scriptPromise = null;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Razorpay checkout script'));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Open Razorpay Checkout popup.
 */
export async function openRazorpayCheckout(opts) {
  if (!opts.orderId) {
    throw new Error('No payment order created. Start npm run dev:api and try again.');
  }

  await loadRazorpayScript();

  if (typeof window.Razorpay !== 'function') {
    throw new Error('Razorpay checkout failed to load.');
  }

  return new Promise((resolve, reject) => {
    try {
      const rzp = new window.Razorpay({
        key: RAZORPAY_KEY_ID,
        amount: opts.amount,
        currency: opts.currency || 'INR',
        name: 'TD Physics Classes',
        description: opts.description,
        order_id: opts.orderId,
        prefill: {
          name: opts.name,
          contact: opts.phone || '',
        },
        theme: { color: '#0984e3' },
        /* UPI first when enabled on your Razorpay account (Dashboard → Payment methods) */
        config: {
          display: {
            blocks: {
              upi: {
                name: 'Pay with UPI (GPay, PhonePe, Paytm)',
                instruments: [{ method: 'upi' }],
              },
            },
            sequence: ['block.upi'],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler(response) {
          opts.onSuccess?.(response);
          resolve(response);
        },
        modal: {
          ondismiss() {
            reject(new Error('Payment cancelled'));
          },
        },
      });

      rzp.on('payment.failed', (r) => {
        reject(
          new Error(
            r?.error?.description ||
              r?.error?.reason ||
              'Payment failed. Try again or use another method.'
          )
        );
      });

      rzp.open();
    } catch (e) {
      reject(
        new Error(
          paymentErrorMessage(
            e,
            'Could not open Razorpay. Check Razorpay Dashboard → Payment methods (UPI/cards).'
          )
        )
      );
    }
  });
}
