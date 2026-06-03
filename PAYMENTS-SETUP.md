# Fee payments & WhatsApp — setup (TD Physics)

**What exists in the app today**

| Feature | Status |
|--------|--------|
| Manual fee ✅ / ✕ in Admin → Fees | Already worked |
| Auto ✅ when Razorpay payment succeeds | **New** — `razorpayWebhook` Cloud Function |
| Razorpay hosted pay page (Payment Link) | **New** — Admin → Fees → **Pay link** per student |
| WhatsApp reminders to unpaid parents | **New** — Admin → Fees → **WhatsApp unpaid reminders** |
| Cash marked paid → optional thank-you template | **New** — fires when you tick paid (if WhatsApp configured) |

No custom checkout UI — only Razorpay’s hosted page and server webhooks.

---

## 1. Deploy Cloud Functions

```bash
cd functions
npm install
cd ..
firebase deploy --only functions,firestore:rules
```

Set environment variables (Firebase Console → Functions → your function → Environment variables, or CLI):

| Variable | Purpose |
|----------|---------|
| `RAZORPAY_KEY_ID` | Razorpay Dashboard → API Keys |
| `RAZORPAY_KEY_SECRET` | Same |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay → Webhooks → secret |
| `WHATSAPP_ACCESS_TOKEN` | Meta Developer → WhatsApp → token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Business phone number ID |
| `WHATSAPP_TEMPLATE_FEE_REMINDER` | Template name (default: `fee_payment_reminder`) |
| `WHATSAPP_TEMPLATE_CASH_RECEIVED` | Template name (default: `fee_payment_received`) |
| `CENTER_NAME` | Optional, e.g. `TD PHYSICS CLASSES` |

---

## 2. Razorpay webhook

1. Razorpay Dashboard → **Webhooks** → Add endpoint
2. URL: `https://asia-south1-<PROJECT_ID>.cloudfunctions.net/razorpayWebhook`
3. Events: **`payment_link.paid`** and **`payment.captured`**
4. Paste the webhook secret into `RAZORPAY_WEBHOOK_SECRET`

When a parent pays via a **Pay link**, Razorpay calls the webhook → Firestore `fees` doc is set to **paid** with `paymentMethod: 'razorpay'`.

---

## 3. WhatsApp templates (Meta Business)

Create and **approve** two templates in Meta Business Manager (English):

**`fee_payment_reminder`** (body example):

```
Hello {{1}}, your fee for {{2}} ({{3}}) is pending at {{4}}. Please pay at the center or use the payment link shared by us. Thank you.
```

**`fee_payment_received`** (body example):

```
Hello {{1}}, we have received your fee for {{2}} at {{3}}. Thank you!
```

Parameter order must match the function in `functions/index.js`.

---

## 4. Admin usage

1. Sign in at `/#/admin` → **Fees** tab
2. **Pay link** — opens Razorpay hosted page; after payment, status becomes ✅ automatically
3. **WhatsApp unpaid reminders** — sends the reminder template to every unpaid student with a valid `parentPhone`
4. Ticking **paid** manually sets `paymentMethod: 'cash'` and tries the thank-you template (ignored if WhatsApp is not configured)

---

## 5. Student data

Each student needs **`parentPhone`** (10-digit Indian mobile) and **`monthlyFee`** for payment links and WhatsApp to work.
