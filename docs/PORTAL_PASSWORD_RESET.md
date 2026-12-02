# Portal password reset

## Why login can 401 while signup 409s

Production auth runs on Vercel **Edge** and verifies passwords with **Web Crypto PBKDF2**.
Accounts created during early testing may still store **bcrypt** (`$2b$…`) hashes. Edge cannot
verify those, so `POST /api/auth/login` returns **401** even with the correct password.
`POST /api/auth/signup` returns **409** because the username already exists. Resetting the
password replaces the hash with PBKDF2 and unlocks the account.

## User flow

1. Open https://openbentt.cogerphere.com/forgot-password
2. Enter username **or** email → always shows a generic success message
3. Open the emailed `/reset-password?token=…` link (≈1 hour, single use)
4. Choose a new password (≥10 characters) → signed in; desktop `?session=` claim still works

## Operator emergency (no mailer yet)

Prefer issuing a one-time link over learning the user’s password:

```bash
node --env-file=.env.local scripts/issue-password-reset.mjs --account yuvraj
# or
node --env-file=.env.local scripts/issue-password-reset.mjs --account yuvraj032006@gmail.com
```

Prints a single URL. Give it to the user out-of-band. Never commit or paste the token into tickets.

## Env vars

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon (already on Vercel) |
| `APP_ORIGIN` or `VITE_PUBLIC_SITE_URL` | Absolute reset links (e.g. `https://openbentt.cogerphere.com`) |
| `RESEND_API_KEY` | Send reset email via Resend |
| `RESEND_FROM_EMAIL` / `AUTH_EMAIL_FROM` | From address (verified domain) |
| `PASSWORD_RESET_LOG_TOKENS=1` | Log full reset URL in server logs when email is unavailable |

Without Resend, forgot-password still creates the token; operators use the script or Vercel logs
(when `PASSWORD_RESET_LOG_TOKENS=1`).

## Auth roadmap

- **Shipped:** signup/login, httpOnly session cookie, rate limits, password reset (PBKDF2 migrate-on-reset)
- **Next:** email verification on signup, stronger abuse controls, optional magic link / 2FA later
