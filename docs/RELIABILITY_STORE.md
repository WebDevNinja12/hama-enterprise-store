# Store reliability notes

## Changes (reliability pass)

1. **Prisma singleton** — client is always cached on `globalThis` in production so serverless does not open a new pool per request.
2. **`apiError` / `validationError`** — use from API routes for consistent JSON + `errorId` in logs (`src/lib/api-error.ts`).
3. **`fetchWithTimeout`** — wrap outbound Paystack/Opay/email calls (default 15s).
4. **Health** — `GET /api/health` always up; `GET /api/health?db=1` pings Postgres (503 if down).
5. **UI** — `error.tsx` + `not-found.tsx` with clear recovery links (including clear-cookies).

## Ops checklist

- [ ] `DATABASE_URL` is the **pooled** connection string on Vercel
- [ ] Upstash Redis set for rate limits (search/login)
- [ ] Uptime monitor hits `/api/health?db=1` every 1–5 minutes
- [ ] Vercel **Pro** before commercial traffic (Hobby is non-commercial)
- [ ] External error tracking (logs only last ~1h on Hobby)

## Incident quick steps

1. Open Vercel → Runtime Logs; search `errorId` or `[api-error]`.
2. Hit `/api/health?db=1`. If 503, fix DB/pooler first.
3. If cookie/431 issues: send users to `/api/clear-cookies`.
4. Rollback: Vercel → Deployments → Promote previous production deployment.

## Remaining risks

- Payment provider paths must call `fetchWithTimeout` (adopt route-by-route).
- Dual product models (`Product` / `StoreProduct`) can still confuse stock.
- Without Redis, rate limits are process-local and weak under multi-instance load.
