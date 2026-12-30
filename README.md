# HAMA ENTERPRISE NG — Store

E-commerce for **HAMA ENTERPRISE NG** physical goods.

**Stack:** Next.js · Prisma · PostgreSQL · NextAuth · Vercel Blob · OPay-ready

Live: https://hama-enterprise-store.vercel.app

## Security

- Never commit `.env` or real secrets. Use **Vercel → Environment Variables**.
- **Bootstrap is off by default.** `/api/seed-admin` only works when `ALLOW_SETUP=true` **and** `ADMIN_BOOTSTRAP_SECRET` is at least 16 characters, sent as `x-bootstrap-secret`.
- Admin authorization uses the **session cookie (JWT)** as source of truth. Client `sessionId` is optional/legacy at login only.
- Device registry is **not** wiped on every login — only when the admin checks **Reset other devices**.
- Portal SSO: `GET /api/admin/central-sso` with signed `exp` / `sig` using `ADMIN_SERVICE_KEY`.
- Portal directory: `GET /api/enterprise/users` with `Authorization: Bearer <ADMIN_SERVICE_KEY>` lists store admins.

## Local development

```bash
git clone https://github.com/WebDevNinja12/hama-enterprise-store.git
cd hama-enterprise-store
npm install
cp .env.example .env
# Fill .env on your machine only
npx prisma db push
npm run dev
```

## Environment variables

| Variable | Required | Notes |
|----------|----------|--------|
| `DATABASE_URL` | Yes | Postgres |
| `AUTH_SECRET` / `NEXTAUTH_SECRET` | Yes | Session signing |
| `NEXTAUTH_URL` | Prod | Canonical site URL |
| `ADMIN_SERVICE_KEY` | Portal | SSO + enterprise users API |
| `RESEND_API_KEY` | Email | OTP / order mail |
| `BLOB_READ_WRITE_TOKEN` | Media | Vercel Blob uploads |
| `OPAY_*` | Optional | Card / cashier + webhook verify |
| `GOOGLE_CLIENT_*` | Optional | Customer Google login |
| `ALLOW_SETUP` | No | Must stay `false` in production |
| `ADMIN_BOOTSTRAP_SECRET` | Emergency | Min 16 chars with ALLOW_SETUP |

## Checkout & payments

- Prices and stock are taken from the **database** (client prices ignored).
- Stock is decremented in a **transaction** with `stock >= quantity` (anti-oversell).
- Optional `Idempotency-Key` header prevents duplicate orders.
- OPay webhook: `/api/webhooks/opay` — signature verified when `OPAY_SECRET_KEY` is set; already-paid orders are idempotent.

## Admin

- Sign-in: `/admin/login` (separate from customer `/login`).
- Settings: password + email.
- Security: device list, revoke, block; password via Settings.
- Gallery / products: upload via Blob (`https://` only).

## Design

Unified enterprise **navy / gold** design tokens for storefront, account, and admin, with **light and dark** mode.

© HAMA ENTERPRISE NG
