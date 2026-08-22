from __future__ import annotations

import argparse
import hashlib
import json
import os
import signal
import uuid
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from typing import Any, Callable, Iterator
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from zoneinfo import ZoneInfo

import akshare as ak
import feedparser
import httpx
import pandas as pd
import psycopg
from psycopg.rows import dict_row
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential


class ProviderTimeoutError(TimeoutError):
    pass


@contextmanager
def provider_timeout() -> Iterator[None]:
    """Bound blocking provider calls so one endpoint cannot stall the worker."""
    if not hasattr(signal, "SIGALRM") or not hasattr(signal, "setitimer"):
        yield
        return

    seconds = max(5, int(os.environ.get("MARKET_DATA_FETCH_TIMEOUT_SECONDS", "45")))
    previous_handler = signal.getsignal(signal.SIGALRM)

    def raise_timeout(_signum: int, _frame: Any) -> None:
        raise ProviderTimeoutError(f"Provider request exceeded {seconds} seconds")

    signal.signal(signal.SIGALRM, raise_timeout)
    signal.setitimer(signal.ITIMER_REAL, seconds)
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)
        signal.signal(signal.SIGALRM, previous_handler)


def new_id() -> str:
    return uuid.uuid4().hex


def database_url() -> str:
    raw = os.environ.get("DATABASE_URL", "")
    if not raw:
        raise RuntimeError("DATABASE_URL is required")
    parts = urlsplit(raw)
    query = [(key, value) for key, value in parse_qsl(parts.query) if key not in {"pgbouncer", "connection_limit"}]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def connect() -> psycopg.Connection:
    return psycopg.connect(database_url(), row_factory=dict_row)


def normalize_value(value: Any) -> Any:
    if value is None or (pd.api.types.is_scalar(value) and pd.isna(value)):
        return None
    if isinstance(value, (pd.Timestamp, datetime)):
        return value.to_pydatetime() if isinstance(value, pd.Timestamp) else value
    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time(), tzinfo=timezone.utc)
    if hasattr(value, "item"):
        return value.item()
    return value


def frame_value(row: pd.Series, *names: str) -> Any:
    for name in names:
        if name in row.index:
            return normalize_value(row[name])
    return None


@retry(
    retry=retry_if_exception_type(Exception),
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=20),
    reraise=True,
)
def fetch_frame(call: Callable[[], pd.DataFrame]) -> pd.DataFrame:
    with provider_timeout():
        frame = call()
    if not isinstance(frame, pd.DataFrame):
        raise RuntimeError("Provider did not return a DataFrame")
    return frame


def map_fund_type(value: str) -> tuple[str, str, str]:
    text = value.upper()
    if "ETF" in text or "LOF" in text or "场内" in value:
        return "ETF", "CN_EXCHANGE", "MEDIUM_HIGH"
    if "股票" in value:
        return "EQUITY", "CN_OTC", "HIGH"
    if "债券" in value:
        return "BOND", "CN_OTC", "MEDIUM_LOW"
    if "混合" in value:
        return "MIXED", "CN_OTC", "MEDIUM"
    if "指数" in value:
        return "INDEX", "CN_OTC", "MEDIUM_HIGH"
    if "QDII" in text:
        return "QDII", "CN_OTC", "HIGH"
    if "货币" in value:
        return "MONEY", "CN_OTC", "LOW"
    if "FOF" in text:
        return "FOF", "CN_OTC", "MEDIUM"
    return "OTHER", "CN_OTC", "UNKNOWN"


def update_provider_state(
    connection: psycopg.Connection,
    data_type: str,
    status: str,
    record_count: int,
    error: str | None = None,
) -> None:
    with connection.cursor() as cursor:
        cursor.execute(
            '''
            INSERT INTO "DataProviderState"
              ("id", "provider", "dataType", "status", "lastAttemptAt", "lastSuccessAt", "lastError", "recordCount", "createdAt", "updatedAt")
            VALUES (%s, 'akshare', %s, %s::"ProviderHealthStatus", NOW(), CASE WHEN %s = 'HEALTHY' THEN NOW() ELSE NULL END, %s, %s, NOW(), NOW())
            ON CONFLICT ("provider", "dataType") DO UPDATE SET
              "status" = EXCLUDED."status",
              "lastAttemptAt" = NOW(),
              "lastSuccessAt" = CASE WHEN EXCLUDED."status" = 'HEALTHY' THEN NOW() ELSE "DataProviderState"."lastSuccessAt" END,
              "lastError" = EXCLUDED."lastError",
              "recordCount" = EXCLUDED."recordCount",
              "updatedAt" = NOW()
            ''',
            (new_id(), data_type, status, status, error, record_count),
        )


def sync_fund_catalog(connection: psycopg.Connection) -> dict[str, int]:
    frame = fetch_frame(ak.fund_name_em)
    records: list[tuple[Any, ...]] = []
    for _, row in frame.iterrows():
        code = str(frame_value(row, "基金代码") or "").strip()
        name = str(frame_value(row, "基金简称", "基金名称") or "").strip()
        source_type = str(frame_value(row, "基金类型") or "")
        if not code or not name:
            continue
        fund_type, market, risk_level = map_fund_type(source_type)
        records.append(
            (
                new_id(),
                code,
                market,
                name,
                fund_type,
                risk_level,
                code,
                json.dumps({"sourceType": source_type}, ensure_ascii=False),
            )
        )

    query = '''
        INSERT INTO "Fund"
          ("id", "code", "market", "name", "type", "riskLevel", "currency", "provider", "providerId", "metadataJson", "active", "lastSyncedAt", "createdAt", "updatedAt")
        VALUES (%s, %s, %s::"FundMarket", %s, %s::"FundType", %s::"FundRiskLevel", 'CNY', 'akshare', %s, %s::jsonb, true, NOW(), NOW(), NOW())
        ON CONFLICT ("market", "code") DO UPDATE SET
          "name" = EXCLUDED."name", "type" = EXCLUDED."type", "riskLevel" = EXCLUDED."riskLevel", "provider" = EXCLUDED."provider",
          "providerId" = EXCLUDED."providerId", "metadataJson" = EXCLUDED."metadataJson",
          "active" = true, "lastSyncedAt" = NOW(), "updatedAt" = NOW()
    '''
    with connection.cursor() as cursor:
        for offset in range(0, len(records), 1000):
            cursor.executemany(query, records[offset : offset + 1000])

    count = len(records)
    update_provider_state(connection, "fund_catalog", "HEALTHY", count)
    return {"catalog": count}


def monitored_funds(connection: psycopg.Connection) -> list[dict[str, Any]]:
    with connection.cursor() as cursor:
        cursor.execute(
            '''
            SELECT DISTINCT f."id", f."code", f."market"
            FROM "Fund" f
            WHERE f."id" IN (
              SELECT "fundId" FROM "UserFundWatch"
              UNION SELECT "fundId" FROM "PortfolioTransaction"
              UNION SELECT "fundId" FROM "FundPlanAllocation"
            ) AND f."active" = true
            '''
        )
        return list(cursor.fetchall())


def fetch_fund_nav(code: str, market: str) -> pd.DataFrame:
    if market == "CN_EXCHANGE":
        try:
            return fetch_frame(lambda: ak.fund_etf_fund_info_em(fund=code, start_date="20000101", end_date="20500101"))
        except Exception:
            pass
    return fetch_frame(lambda: ak.fund_open_fund_info_em(symbol=code, indicator="单位净值走势"))


def sync_fund_profile(connection: psycopg.Connection, fund: dict[str, Any]) -> None:
    frame = fetch_frame(lambda: ak.fund_individual_basic_info_xq(symbol=fund["code"], timeout=20))
    profile = {
        str(frame_value(row, "item") or "").strip(): normalize_value(frame_value(row, "value"))
        for _, row in frame.iterrows()
    }
    company = str(profile.get("基金公司") or "").strip() or None
    with connection.cursor() as cursor:
        cursor.execute(
            '''
            UPDATE "Fund" SET
              "company" = COALESCE(%s, "company"),
              "metadataJson" = COALESCE("metadataJson", '{}'::jsonb) || %s::jsonb,
              "updatedAt" = NOW()
            WHERE "id" = %s
            ''',
            (company, json.dumps({"profile": profile}, ensure_ascii=False, default=str), fund["id"]),
        )


def sync_fund_nav(connection: psycopg.Connection) -> dict[str, int]:
    points = 0
    failures: list[str] = []
    profile_failures: list[str] = []
    profiles = 0
    for fund in monitored_funds(connection):
        try:
            frame = fetch_fund_nav(fund["code"], fund["market"])
            records: list[tuple[Any, ...]] = []
            for _, row in frame.iterrows():
                trade_date = frame_value(row, "净值日期", "日期")
                unit_nav = frame_value(row, "单位净值", "净值")
                if trade_date is None or unit_nav is None:
                    continue
                records.append(
                    (
                        new_id(),
                        fund["id"],
                        trade_date,
                        unit_nav,
                        frame_value(row, "累计净值"),
                        frame_value(row, "日增长率", "日增长率%"),
                        json.dumps(
                            {key: normalize_value(value) for key, value in row.items()},
                            ensure_ascii=False,
                            default=str,
                        ),
                    )
                )
            with connection.cursor() as cursor:
                query = '''
                        INSERT INTO "FundNavDaily"
                          ("id", "fundId", "tradeDate", "unitNav", "accumulatedNav", "dailyReturnPct", "source", "rawJson", "fetchedAt", "createdAt", "updatedAt")
                        VALUES (%s, %s, %s, %s, %s, %s, 'akshare', %s::jsonb, NOW(), NOW(), NOW())
                        ON CONFLICT ("fundId", "tradeDate") DO UPDATE SET
                          "unitNav" = EXCLUDED."unitNav", "accumulatedNav" = EXCLUDED."accumulatedNav",
                          "dailyReturnPct" = EXCLUDED."dailyReturnPct", "rawJson" = EXCLUDED."rawJson",
                          "fetchedAt" = NOW(), "updatedAt" = NOW()
                        '''
                for offset in range(0, len(records), 500):
                    cursor.executemany(query, records[offset : offset + 500])
                points += len(records)
                cursor.execute(
                    '''
                    WITH calculated AS (
                      SELECT "id", "unitNav",
                        LAG("unitNav", 5) OVER (ORDER BY "tradeDate") AS week_nav,
                        LAG("unitNav", 21) OVER (ORDER BY "tradeDate") AS month_nav,
                        LAG("unitNav", 252) OVER (ORDER BY "tradeDate") AS year_nav
                      FROM "FundNavDaily" WHERE "fundId" = %s
                    )
                    UPDATE "FundNavDaily" AS target SET
                      "weeklyReturnPct" = CASE WHEN calculated.week_nav > 0 THEN (calculated."unitNav" / calculated.week_nav - 1) * 100 ELSE NULL END,
                      "monthlyReturnPct" = CASE WHEN calculated.month_nav > 0 THEN (calculated."unitNav" / calculated.month_nav - 1) * 100 ELSE NULL END,
                      "yearlyReturnPct" = CASE WHEN calculated.year_nav > 0 THEN (calculated."unitNav" / calculated.year_nav - 1) * 100 ELSE NULL END,
                      "updatedAt" = NOW()
                    FROM calculated WHERE target."id" = calculated."id"
                    ''',
                    (fund["id"],),
                )
            connection.commit()
        except Exception as error:
            connection.rollback()
            failures.append(f"{fund['code']}: {error}")
            continue
        try:
            sync_fund_profile(connection, fund)
            connection.commit()
            profiles += 1
        except Exception as error:
            connection.rollback()
            profile_failures.append(f"{fund['code']}: {error}")
    status = "HEALTHY" if not failures else "DEGRADED"
    update_provider_state(connection, "fund_nav", status, points, "; ".join(failures)[:4000] or None)
    update_provider_state(connection, "fund_profile", "HEALTHY" if not profile_failures else "DEGRADED", profiles, "; ".join(profile_failures)[:4000] or None)
    return {"failedFunds": len(failures), "failedProfiles": len(profile_failures), "navPoints": points, "profiles": profiles}


MARKET_FEEDS = [
    {"symbol": "CSI300", "name": "沪深300", "type": "INDEX", "currency": "CNY", "fetcher": lambda: ak.stock_zh_index_daily_em(symbol="sh000300"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ("volume", "成交量")},
    {"symbol": "SSE", "name": "上证指数", "type": "INDEX", "currency": "CNY", "fetcher": lambda: ak.stock_zh_index_daily_em(symbol="sh000001"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ("volume", "成交量")},
    {"symbol": "NASDAQ", "name": "纳斯达克综合指数", "type": "INDEX", "currency": "USD", "fetcher": lambda: ak.index_us_stock_sina(symbol=".IXIC"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ("volume", "成交量")},
    {"symbol": "SP500", "name": "标普500", "type": "INDEX", "currency": "USD", "fetcher": lambda: ak.index_us_stock_sina(symbol=".INX"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ("volume", "成交量")},
    {"symbol": "GOLD_CNY", "name": "上海金 Au99.99", "type": "COMMODITY", "currency": "CNY", "fetcher": lambda: ak.spot_hist_sge(symbol="Au99.99"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ()},
    {"symbol": "WTI_USD", "name": "NYMEX 原油", "type": "COMMODITY", "currency": "USD", "fetcher": lambda: ak.futures_foreign_hist(symbol="CL"), "date": ("date", "日期"), "open": ("open", "开盘"), "high": ("high", "最高"), "low": ("low", "最低"), "close": ("close", "收盘"), "volume": ("volume", "成交量")},
    {"symbol": "USDCNH", "name": "美元兑离岸人民币", "type": "FX", "currency": "CNY", "fetcher": lambda: ak.forex_hist_em(symbol="USDCNH"), "date": ("日期", "date"), "open": ("今开", "open"), "high": ("最高", "high"), "low": ("最低", "low"), "close": ("最新价", "close"), "volume": ()},
    {"symbol": "LPR1Y", "name": "1年期贷款市场报价利率", "type": "RATE", "currency": "PCT", "fetcher": ak.macro_china_lpr, "date": ("TRADE_DATE", "日期"), "open": (), "high": (), "low": (), "close": ("LPR1Y",), "volume": ()},
    {"symbol": "LPR5Y", "name": "5年期以上贷款市场报价利率", "type": "RATE", "currency": "PCT", "fetcher": ak.macro_china_lpr, "date": ("TRADE_DATE", "日期"), "open": (), "high": (), "low": (), "close": ("LPR5Y",), "volume": ()},
]


def sync_market(connection: psycopg.Connection) -> dict[str, int]:
    points = 0
    failures: list[str] = []
    for feed in MARKET_FEEDS:
        symbol = feed["symbol"]
        try:
            frame = fetch_frame(feed["fetcher"])
            with connection.cursor() as cursor:
                cursor.execute(
                    '''
                    INSERT INTO "MarketInstrument" ("id", "symbol", "name", "type", "currency", "provider", "providerId", "active", "createdAt", "updatedAt")
                    VALUES (%s, %s, %s, %s::"MarketInstrumentType", %s, 'akshare', %s, true, NOW(), NOW())
                    ON CONFLICT ("symbol") DO UPDATE SET "name" = EXCLUDED."name", "type" = EXCLUDED."type", "currency" = EXCLUDED."currency", "provider" = EXCLUDED."provider", "active" = true, "updatedAt" = NOW()
                    RETURNING "id"
                    ''',
                    (new_id(), symbol, feed["name"], feed["type"], feed["currency"], symbol),
                )
                instrument_id = cursor.fetchone()["id"]
                previous_close: float | None = None
                records: list[tuple[Any, ...]] = []
                for _, row in frame.tail(4000).iterrows():
                    trade_date = frame_value(row, *feed["date"])
                    close = frame_value(row, *feed["close"])
                    if trade_date is None or close is None:
                        continue
                    change_pct = ((float(close) / previous_close) - 1) * 100 if previous_close else None
                    previous_close = float(close)
                    records.append(
                        (
                            new_id(),
                            instrument_id,
                            trade_date,
                            frame_value(row, *feed["open"]),
                            frame_value(row, *feed["high"]),
                            frame_value(row, *feed["low"]),
                            close,
                            change_pct,
                            frame_value(row, *feed["volume"]),
                            json.dumps(
                                {key: normalize_value(value) for key, value in row.items()},
                                ensure_ascii=False,
                                default=str,
                            ),
                        )
                    )
                query = '''
                        INSERT INTO "MarketQuoteDaily"
                          ("id", "instrumentId", "tradeDate", "open", "high", "low", "close", "changePct", "volume", "source", "rawJson", "fetchedAt", "createdAt", "updatedAt")
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'akshare', %s::jsonb, NOW(), NOW(), NOW())
                        ON CONFLICT ("instrumentId", "tradeDate") DO UPDATE SET
                          "open" = EXCLUDED."open", "high" = EXCLUDED."high", "low" = EXCLUDED."low",
                          "close" = EXCLUDED."close", "changePct" = EXCLUDED."changePct", "volume" = EXCLUDED."volume",
                          "rawJson" = EXCLUDED."rawJson", "fetchedAt" = NOW(), "updatedAt" = NOW()
                        '''
                for offset in range(0, len(records), 500):
                    cursor.executemany(query, records[offset : offset + 500])
                points += len(records)
            connection.commit()
        except Exception as error:
            connection.rollback()
            failures.append(f"{symbol}: {error}")
    update_provider_state(connection, "market_index", "HEALTHY" if not failures else "DEGRADED", points, "; ".join(failures) or None)
    return {"failedInstruments": len(failures), "marketPoints": points}


def normalize_published_at(value: Any) -> datetime:
    normalized = normalize_value(value)
    if not isinstance(normalized, datetime):
        return datetime.now(timezone.utc)
    if normalized.tzinfo is None:
        normalized = normalized.replace(tzinfo=ZoneInfo("Asia/Shanghai"))
    return normalized.astimezone(timezone.utc)


def upsert_news_article(
    connection: psycopg.Connection,
    *,
    external_id: str,
    link: str,
    published_at: datetime,
    source: str,
    summary: str,
    title: str,
) -> None:
    content_hash = hashlib.sha256(f"{source}|{link}|{title}".encode()).hexdigest()
    with connection.cursor() as cursor:
        cursor.execute(
            '''
            INSERT INTO "NewsArticle"
              ("id", "source", "externalId", "url", "title", "summary", "language", "publishedAt", "contentHash", "fetchedAt", "createdAt", "updatedAt")
            VALUES (%s, %s, %s, %s, %s, %s, 'zh-CN', %s, %s, NOW(), NOW(), NOW())
            ON CONFLICT ("contentHash") DO UPDATE SET "summary" = EXCLUDED."summary", "fetchedAt" = NOW(), "updatedAt" = NOW()
            ''',
            (new_id(), source, external_id, link, title, summary, published_at, content_hash),
        )


def sync_news(connection: psycopg.Connection) -> dict[str, int]:
    urls = [item.strip() for item in os.environ.get("NEWS_RSS_URLS", "").split(",") if item.strip()]
    count = 0
    failures: list[str] = []

    try:
        frame = fetch_frame(ak.stock_info_global_em)
        for _, row in frame.head(200).iterrows():
            title = str(frame_value(row, "标题") or "").strip()
            link = str(frame_value(row, "链接") or "").strip()
            if not title or not link:
                continue
            upsert_news_article(
                connection,
                external_id=link,
                link=link,
                published_at=normalize_published_at(frame_value(row, "发布时间")),
                source="东方财富全球财经",
                summary=str(frame_value(row, "摘要") or "").strip(),
                title=title,
            )
            count += 1
        connection.commit()
    except Exception as error:
        connection.rollback()
        failures.append(f"eastmoney-global: {error}")

    for url in urls:
        try:
            feed = feedparser.parse(url)
            if getattr(feed, "bozo", False) and not feed.entries:
                raise RuntimeError(str(getattr(feed, "bozo_exception", "Invalid feed")))
            source = str(feed.feed.get("title") or url)
            for entry in feed.entries[:100]:
                title = str(entry.get("title") or "").strip()
                link = str(entry.get("link") or "").strip()
                if not title or not link:
                    continue
                published_struct = entry.get("published_parsed") or entry.get("updated_parsed")
                published_at = datetime(*published_struct[:6], tzinfo=timezone.utc) if published_struct else datetime.now(timezone.utc)
                upsert_news_article(
                    connection,
                    external_id=str(entry.get("id") or link),
                    link=link,
                    published_at=published_at,
                    source=source,
                    summary=str(entry.get("summary") or "").strip(),
                    title=title,
                )
                count += 1
            connection.commit()
        except Exception as error:
            connection.rollback()
            failures.append(f"{url}: {error}")
    update_provider_state(connection, "financial_news", "HEALTHY" if not failures else "DEGRADED", count, "; ".join(failures)[:4000] or None)
    return {"failedSources": len(failures), "news": count}


def execute_job(connection: psycopg.Connection, job_type: str) -> dict[str, int]:
    if job_type == "FUND_SYNC":
        catalog = sync_fund_catalog(connection)
        connection.commit()
        return {**catalog, **sync_fund_nav(connection)}
    if job_type == "MARKET_SYNC":
        return sync_market(connection)
    if job_type == "NEWS_SYNC":
        return sync_news(connection)
    raise RuntimeError(f"Job {job_type} must be processed by the Samsara web service")


def trigger_web_job(job: str) -> dict[str, Any]:
    app_url = os.environ.get("APP_URL", "").rstrip("/")
    secret = os.environ.get("CRON_SECRET", "")
    if not app_url or not secret:
        raise RuntimeError("APP_URL and CRON_SECRET are required for the full pipeline")
    response = httpx.post(
        f"{app_url}/api/internal/fund-jobs/{job}",
        headers={"Authorization": f"Bearer {secret}"},
        timeout=300,
    )
    response.raise_for_status()
    return response.json()


def run_pipeline(connection: psycopg.Connection) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for web_job in ("fund-sync", "market-sync", "news-sync"):
        result[f"enqueue:{web_job}"] = trigger_web_job(web_job)
    processed_data_jobs = 0
    while True:
        job = claim_job(connection)
        if not job:
            break
        process_claimed_job(connection, job)
        processed_data_jobs += 1
    result["processedDataJobs"] = processed_data_jobs
    for web_job in ("analyze", "report", "notify"):
        result[web_job] = trigger_web_job(web_job)
    return result


def claim_job(connection: psycopg.Connection) -> dict[str, Any] | None:
    with connection.cursor() as cursor:
        cursor.execute(
            '''
            SELECT "id", "type" FROM "FundJobRun"
            WHERE "status" = 'PENDING' AND "type" IN ('FUND_SYNC', 'MARKET_SYNC', 'NEWS_SYNC')
            ORDER BY "scheduledFor" ASC
            FOR UPDATE SKIP LOCKED LIMIT 1
            '''
        )
        job = cursor.fetchone()
        if job:
            cursor.execute(
                '''UPDATE "FundJobRun" SET "status" = 'RUNNING', "startedAt" = NOW(), "attempts" = "attempts" + 1, "updatedAt" = NOW() WHERE "id" = %s''',
                (job["id"],),
            )
    connection.commit()
    return job


def process_claimed_job(connection: psycopg.Connection, job: dict[str, Any]) -> None:
    try:
        stats = execute_job(connection, job["type"])
        with connection.cursor() as cursor:
            cursor.execute(
                '''UPDATE "FundJobRun" SET "status" = 'COMPLETED', "finishedAt" = NOW(), "statsJson" = %s::jsonb, "updatedAt" = NOW() WHERE "id" = %s''',
                (json.dumps(stats), job["id"]),
            )
        connection.commit()
    except Exception as error:
        connection.rollback()
        with connection.cursor() as cursor:
            cursor.execute(
                '''UPDATE "FundJobRun" SET "status" = 'FAILED', "finishedAt" = NOW(), "errorMessage" = %s, "updatedAt" = NOW() WHERE "id" = %s''',
                (str(error)[:4000], job["id"]),
            )
        connection.commit()
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description="Samsara real market data worker")
    parser.add_argument("--job", choices=["FUND_SYNC", "MARKET_SYNC", "NEWS_SYNC"])
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--pipeline", action="store_true")
    args = parser.parse_args()
    with connect() as connection:
        if args.pipeline:
            print(json.dumps(run_pipeline(connection), ensure_ascii=False, default=str))
            return
        if args.job:
            stats = execute_job(connection, args.job)
            connection.commit()
            print(json.dumps(stats, ensure_ascii=False))
            return
        processed = 0
        while True:
            job = claim_job(connection)
            if not job:
                break
            process_claimed_job(connection, job)
            processed += 1
            if args.once:
                break
        print(json.dumps({"processedJobs": processed}))


if __name__ == "__main__":
    main()
