# Samsara Market Data Worker

This worker is the only component that calls AKShare. It writes real fund, index,
and RSS data into the existing PostgreSQL database and never creates fallback or
sample market records.

## Environment

- `DATABASE_URL`: existing Supabase PostgreSQL connection string
- `APP_URL`: deployed Samsara URL
- `CRON_SECRET`: same secret configured for the Samsara deployment
- `NEWS_RSS_URLS`: optional comma-separated RSS/Atom URLs; Eastmoney global
  financial news is collected through AKShare by default
- `MARKET_DATA_FETCH_TIMEOUT_SECONDS`: optional provider call limit, defaults to 45 seconds

Do not commit real values. Use a dedicated worker secret store.

## Run

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python worker.py --job FUND_SYNC
python worker.py --job MARKET_SYNC
python worker.py --job NEWS_SYNC
python worker.py --pipeline
```

For queued operation, schedule `python worker.py --once` after the corresponding
Samsara internal cron route has created a `FundJobRun` record.

`--pipeline` is the recommended daily command. It synchronizes fund NAV, market
benchmarks, and news first, then securely invokes analysis, report, and email
notification jobs in order. Schedule it on the worker host at `08:00 Asia/Shanghai`.

The worker is intentionally separate from Vercel so an upstream timeout or a
large historical backfill cannot block normal Samsara page requests.
