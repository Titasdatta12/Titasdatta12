# Local demo (client presentation) — no Firebase Functions needed

Everything runs on your laptop.

| Flow | Needs ngrok? |
|------|----------------|
| Pay Now → **✓ Paid** on screen + Admin Fees tick | **No** (uses `confirm-payment`) |
| Razorpay **webhook** hits your PC (optional extra test) | **Yes** (ngrok below) |

---

## One-time setup

```powershell
cd "c:\Users\datta\OneDrive\Desktop\Prototype\tuition-app"
npm run demo:install
```

| Item | Location |
|------|----------|
| Firebase web config | `.env` with `VITE_FIREBASE_*` |
| Admin Firestore | `server/service-account.json` |
| Webhook secret (optional) | `server/.env` — copy from `server/env.example` |

```powershell
copy server\env.example server\.env
# Edit server\.env — add RAZORPAY_WEBHOOK_SECRET after creating webhook in Razorpay (see below)
```

**ngrok account (once):** https://dashboard.ngrok.com/get-started/setup

```powershell
npx ngrok config add-authtoken YOUR_NGROK_AUTHTOKEN
```

---

## Run the demo

### Main demo (site + payments API)

```powershell
cd "c:\Users\datta\OneDrive\Desktop\Prototype\tuition-app"
npm run demo:local
```

- API → http://127.0.0.1:8787/api/health
- Site → http://localhost:3000/ (Vite also prints a **Network** URL)

**iPhone cannot use `localhost`** — that points at the phone, not your laptop.

```powershell
npm run demo:urls
```

Open the `http://192.168.x.x:3000` or `http://172.20.10.x:3000` link on iPhone.

**iPhone personal hotspot:** Connect the laptop to the phone’s hotspot (same as “same network”). Run `npm run demo:urls` — you’ll usually see `172.20.10.x`. Open that URL in Safari on the **same iPhone** (not `localhost`).

**Different Wi‑Fi or mobile data?** Keep `demo:local` running, then:

```powershell
npm run demo:tunnel
```

Open the `https://….ngrok-free.app` link on iPhone.

### Everything including ngrok (3 processes)

```powershell
npm run demo:full
```

Then **in a 4th terminal** (after ngrok shows “online”):

```powershell
npm run demo:webhook-url
```

Copy the printed URL into Razorpay (steps below).

---

## Optional: Razorpay webhook + ngrok

### Step 1 — Start API + ngrok

**Option A** — all-in-one:

```powershell
npm run demo:full
```

**Option B** — separate terminal for tunnel only:

```powershell
# API must already run on port 8787
npm run demo:ngrok
```

### Step 2 — Get your public webhook URL

```powershell
npm run demo:webhook-url
```

Example output:

`https://abc123.ngrok-free.app/api/razorpay/webhook`

### Step 3 — Razorpay Dashboard (Test mode)

1. https://dashboard.razorpay.com/app/website/webhooks
2. **+ Add New Webhook**
3. **URL:** paste from `demo:webhook-url`
4. **Events:** enable **`payment.captured`**
5. **Secret:** Razorpay shows a secret → paste into `server/.env`:

   ```
   RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxx
   ```

6. Save webhook.

### Step 4 — Restart API so it loads the secret

Stop API (`Ctrl+C`) and start again:

```powershell
npm run dev:api
```

(or restart `demo:local` / `demo:full`)

### Step 5 — Test webhook delivery

1. Pay a fee on http://localhost:3000/#/pay (test card below).
2. In Razorpay Dashboard → Webhooks → your webhook → **Recent deliveries** → should show **200**.
3. API terminal may log: `webhook: fee marked paid ...`

**Note:** Pay flow still works without webhook via `confirm-payment`. Webhook is a backup / dashboard test.

---

## Client demo script (✅ tick mark)

1. http://localhost:3000/#/pay
2. Pick student → **Check fee & pay** → **Pay Now**
3. Pay:
   - **Laptop:** test card `4111 1111 1111 1111` · `12/30` · CVV `123` — or scan UPI QR with phone (see `RAZORPAY-UPI.md`)
   - **iPhone (via Wi‑Fi IP or ngrok):** UPI ID `success@razorpay` when that field appears
4. **✓ Paid** on Pay page
5. http://localhost:3000/#/admin → `tnmyds.inc@gmail.com` → **Fees** → same month → **✓ Paid**

---

## Terminal cheat sheet (PowerShell)

| Terminal | Command |
|----------|---------|
| 1 | `npm run demo:local` **or** `npm run demo:full` |
| 2 (optional) | `npm run demo:ngrok` if not using `demo:full` |
| 3 (optional) | `npm run demo:webhook-url` after ngrok is up |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Pay “Failed to fetch” | API running? http://127.0.0.1:8787/api/health |
| Webhook **400 Invalid signature** | `RAZORPAY_WEBHOOK_SECRET` in `server/.env` must match Razorpay webhook secret; restart API |
| `demo:webhook-url` fails | Start ngrok first (`demo:ngrok` or `demo:full`) |
| ngrok “authentication required” | `npx ngrok config add-authtoken ...` |
| Port 8787 busy | Close old API terminal |

---

## URLs

| What | URL |
|------|-----|
| Website | http://localhost:3000/ |
| Pay fees | http://localhost:3000/#/pay |
| Admin | http://localhost:3000/#/admin |
| API health | http://127.0.0.1:8787/api/health |
| ngrok inspector | http://127.0.0.1:4040/ |

Stop: `Ctrl+C` in each terminal.
