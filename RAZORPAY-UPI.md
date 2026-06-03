# UPI on Razorpay Checkout — why it might be missing & how to fix

**Yes, Razorpay supports UPI.** Your app code now **enables UPI and shows it first** in the checkout popup. If you still only see cards, the limit is almost always your **Razorpay account settings**, not the website code.

---

## Why UPI might not appear

| Cause | What to do |
|--------|------------|
| **UPI not enabled** for your merchant ID (MID) | Razorpay Dashboard → **Account & Settings** → **Payment Methods** → turn on **UPI** (Collect + Intent if listed) |
| **KYC not submitted** | Complete business KYC; **Payment Methods** tab often appears only after KYC is filed (verification can still be pending) |
| **Test mode on desktop** | UPI **Collect** test: enter `success@razorpay` as UPI ID. On **mobile**, UPI apps (Intent) show when enabled for your MID |
| **Live keys without UPI Intent** | For live: raise a ticket in Dashboard → UPI Intent is enabled per account |

---

## Dashboard checklist (Tanmoy Sir / you)

1. Log in: https://dashboard.razorpay.com/ (use **Test mode** toggle for current test keys).
2. **Account & Settings** → **Payment methods** → enable **UPI**.
3. If there is no UPI section → complete **KYC** under Account & Settings.
4. Save, wait a few minutes, hard-refresh the site and try **Pay Now** again.

---

## Desktop vs phone (why it looks different)

| Device | What Razorpay usually shows |
|--------|-----------------------------|
| **Desktop / laptop** | UPI **QR code** — scan with PhonePe/GPay on your phone |
| **iPhone / Android browser** | UPI **apps** or **UPI ID** field (`success@razorpay` in test mode) |

There is **no separate demo UPI app**. On desktop, Razorpay often **does not** show a UPI ID box — only QR. That is normal.

**Test mode on desktop:**

- **Easiest:** pay with test card `4111 1111 1111 1111`
- **Or:** scan the QR with your real PhonePe/GPay (test QR may be flaky; card is more reliable for demo)

**Test mode on phone** (open site via Wi‑Fi IP or ngrok — see `LOCAL-DEMO.md`):

- UPI ID: `success@razorpay` when the ID field appears

Docs: https://razorpay.com/docs/payments/payments/test-upi-details/

---

## What we changed in code

File: `src/lib/razorpay-checkout.js`

- `config.display` — **“Pay with UPI”** block listed **before** cards/netbanking (when your Dashboard has UPI on)

No server/API key changes needed when you enable UPI in the Dashboard — only refresh the site after pulling latest code.

---

## Still no UPI?

1. Confirm the **Key ID** in `server/config.js` / `src/config/razorpay.js` matches the Dashboard account where UPI is enabled.
2. Razorpay Dashboard → **Support** → ticket: “Enable UPI Intent and Collect for MID `rzp_test_…`”.
3. Try the same payment link on a **phone** (UPI Intent is mobile-first).
