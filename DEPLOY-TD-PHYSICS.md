# TD Physics Classes — deploy checklist

## 1. Firebase Console (project `coaching-portal-13a10` or new project)

1. **Authentication** → Sign-in method → enable **Email/Password**.
2. **Users** → Add user for Tanmoy Sir (e.g. `tanmoy@tdphysics.in` + strong password).
3. **Firestore** → Create database if needed.
4. Deploy security rules (blocks public writes to students/fees):

```bash
firebase deploy --only firestore:rules
```

## 2. Local `.env`

Copy from `.env.example` and set:

- All `VITE_FIREBASE_*` keys from Project settings → Your apps.
- `VITE_ADMIN_EMAIL` = same email as the Firebase Auth user.
- `VITE_WHATSAPP_NUMBER` = Tanmoy Sir's WhatsApp (country code, no +), e.g. `9198XXXXXXXX`.
- `VITE_PHONE_NUMBER` (optional), `VITE_YOUTUBE_URL` (channel link).

Remove old `VITE_ADMIN_PASSWORD` — no longer used.

## 3. Build & host

```bash
npm install
npm run build
firebase deploy
```

## 4. After first deploy

- Log in at `/#/admin` with the Firebase email/password.
- Replace demo students/schedule with real TD Physics data.
- Add study material PDF links (Google Drive → share → copy link).
- Share the site URL on WhatsApp status / Google Business instead of Only Justdial.

## 5. Custom domain (optional)

Firebase Hosting → Add custom domain (e.g. `tdphysicsbarasat.in`) for stronger “official site” trust.
