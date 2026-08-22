# AI Fund Manager

The fund manager is an evidence-first decision-support module. It does not place
orders and does not promise returns.

## Architecture

1. The Python worker uses AKShare and configured RSS/Atom feeds to collect real
   fund NAV, market, commodity, FX, rate, and financial-news data.
2. PostgreSQL stores normalized source records, provider health, and job runs.
3. The Next.js analysis job calculates deterministic metrics, maps news impact,
   creates probability forecasts, evaluates matured forecasts, and refreshes
   plan allocations.
4. `AIService` explains supplied evidence and builds each user's daily report.
   Business modules never call a model provider directly.
5. Resend delivers optional email reports after preferences and duplicate-send
   checks pass.

## Real Data Coverage

- Fund catalog and NAV: Eastmoney/Tiantian Fund through AKShare
- Indexes: CSI 300, Shanghai Composite, Nasdaq Composite, S&P 500
- Commodities: Shanghai Gold Au99.99 and NYMEX WTI crude oil
- FX: USD/CNH
- Rates: China 1-year and 5-year LPR
- News: Eastmoney global financial news through AKShare, plus optional trusted
  RSS/Atom URLs supplied through `NEWS_RSS_URLS`

Provider failures are retried three times and recorded in `DataProviderState`.
No sample or fallback market rows are inserted.

## Environment

Web deployment:

- `DATABASE_URL`
- `CRON_SECRET` (random, at least 16 characters)
- `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` for model-backed reports
- `RESEND_API_KEY` and `EMAIL_FROM` for email

Worker deployment:

- `DATABASE_URL`
- `APP_URL=https://samsara.cyou`
- `CRON_SECRET` (the same value as the web deployment)
- `NEWS_RSS_URLS` (optional comma-separated trusted feeds)

Never commit real values.

## Database Deployment

The migration is additive. Review it, back up production, then run exactly once:

```bash
pnpm db:generate
pnpm exec prisma migrate deploy
```

Do not use `prisma migrate reset` or `prisma db push` against production.

## Scheduling

Build the worker image from `workers/market-data/Dockerfile` and schedule one
daily invocation at 08:00 Asia/Shanghai:

```bash
python worker.py --pipeline
```

The pipeline commits source data first and then invokes these authenticated web
jobs in order:

1. `/api/internal/fund-jobs/analyze`
2. `/api/internal/fund-jobs/report`
3. `/api/internal/fund-jobs/notify`

For independent schedules, call `--job FUND_SYNC`, `--job MARKET_SYNC`, and
`--job NEWS_SYNC`, or enqueue the equivalent internal routes and run
`python worker.py --once`. The recommended pipeline avoids stale reports.

## Operations

- `/api/funds/status` shows provider timestamps, record counts, and recent jobs
  to authenticated users.
- Failed external calls mark a provider `DEGRADED` and retain prior good data.
- Job idempotency prevents duplicate work inside the same scheduled minute.
- Predictions are probabilities with confidence and expected ranges. Matured
  predictions are compared with realized NAV and stored for review.

## Daily production refresh

The production deployment exposes a lightweight, authenticated pipeline at
`/api/internal/fund-daily`. Vercel Cron invokes it at `00:00 UTC` (`08:00
Asia/Shanghai`) and sends `CRON_SECRET` as a bearer token. It refreshes only
funds present in a watchlist, portfolio, or fund plan, then runs analysis,
report generation, and notifications in order.

Daily stages use date-based idempotency keys, so duplicate cron delivery does
not duplicate records. The Vercel path uses Eastmoney's public fund NAV and
financial-news interfaces; the Python AKShare worker remains available for
catalog and broader market-index backfills.
