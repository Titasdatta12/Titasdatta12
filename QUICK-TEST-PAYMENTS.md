# Quick test — Razorpay fees (local)

Keys are in `server/config.js` and `src/config/razorpay.js`.

## 1. Start both servers (two terminals)

```bash
npm run dev:api
```

```bash
npm run dev
```

## 2. Firestore write access for the API

The payment API updates `fees` in Firestore. Use **one** of:

- Put your Firebase service account JSON at `server/service-account.json`, or
- Run `gcloud auth application-default login` (same Google account as Firebase)

## 3. Test payment

1. Open http://localhost:3000/#/pay
2. **Student ID**: copy a document ID from Admin → Students (Firestore `students` collection)
3. **Phone**: use that student’s `parentPhone` (e.g. `9876543210`)
4. **Check fee status** → **Pay Now** → complete Razorpay test card `4111 1111 1111 1111`
5. Admin → **Fees** tab should show **✓ Paid**

## 4. Webhook (optional)

Point Razorpay webhook to ngrok URL:

`https://YOUR-NGROK.ngrok.io/api/razorpay/webhook`

Event: `payment.captured`. Signature uses `RAZORPAY_KEY_SECRET` in `server/config.js`.

`confirm-payment` already marks paid right after checkout — webhook is backup.
