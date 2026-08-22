import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

const provider = "eastmoney-direct";
const fundNavEndpoint = "https://api.fund.eastmoney.com/f10/lsjz";
const financialNewsEndpoint = "https://np-weblist.eastmoney.com/comm/web/getFastNewsList";
const requestHeaders = {
  Referer: "https://fundf10.eastmoney.com/",
  "User-Agent": "Samsara/1.0 (+https://samsara.cyou)",
};

type EastmoneyNavRow = {
  FSRQ?: unknown;
  DWJZ?: unknown;
  LJJZ?: unknown;
  JZZZL?: unknown;
  [key: string]: unknown;
};

type EastmoneyFastNews = {
  code?: unknown;
  showTime?: unknown;
  summary?: unknown;
  title?: unknown;
};

export type ParsedFundNav = {
  accumulatedNav: string | null;
  dailyReturnPct: string | null;
  raw: EastmoneyNavRow;
  tradeDate: Date;
  unitNav: string;
};

function asFiniteNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function parseEastmoneyNavRows(input: unknown): ParsedFundNav[] {
  if (!Array.isArray(input)) return [];

  return input.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as EastmoneyNavRow;
    const date = typeof row.FSRQ === "string" ? row.FSRQ : "";
    const unitNav = asFiniteNumber(row.DWJZ);
    const accumulatedNav = asFiniteNumber(row.LJJZ);
    const dailyReturnPct = asFiniteNumber(row.JZZZL);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || unitNav === null || unitNav <= 0) return [];

    return [{
      accumulatedNav: accumulatedNav === null ? null : String(accumulatedNav),
      dailyReturnPct: dailyReturnPct === null ? null : String(dailyReturnPct),
      raw: row,
      tradeDate: new Date(`${date}T00:00:00.000Z`),
      unitNav: String(unitNav),
    }];
  });
}

async function fetchJson(url: URL, attempts = 3): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        cache: "no-store",
        headers: requestHeaders,
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`Upstream request failed with HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** (attempt - 1)));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Upstream request failed.");
}

async function fetchFundPage(code: string, pageIndex: number) {
  const url = new URL(fundNavEndpoint);
  url.searchParams.set("fundCode", code);
  url.searchParams.set("pageIndex", String(pageIndex));
  url.searchParams.set("pageSize", "20");
  const payload = await fetchJson(url) as {
    Data?: { LSJZList?: unknown } | null;
    ErrCode?: unknown;
    ErrMsg?: unknown;
  };

  if (payload.ErrCode !== 0 || !payload.Data) {
    throw new Error(typeof payload.ErrMsg === "string" ? payload.ErrMsg : `No NAV data returned for ${code}`);
  }

  return parseEastmoneyNavRows(payload.Data.LSJZList);
}

async function fetchFundHistory(code: string, pages: number) {
  const rows: ParsedFundNav[] = [];
  for (let page = 1; page <= pages; page += 4) {
    const pageNumbers = Array.from({ length: Math.min(4, pages - page + 1) }, (_, index) => page + index);
    const batches = await Promise.all(pageNumbers.map((pageIndex) => fetchFundPage(code, pageIndex)));
    rows.push(...batches.flat());
    if (batches.some((batch) => batch.length === 0)) break;
  }

  return [...new Map(rows.map((row) => [row.tradeDate.toISOString(), row])).values()];
}

async function updateReturnWindows(fundId: string) {
  await prisma.$executeRaw`
    WITH calculated AS (
      SELECT "id", "unitNav",
        LAG("unitNav", 5) OVER (ORDER BY "tradeDate") AS week_nav,
        LAG("unitNav", 21) OVER (ORDER BY "tradeDate") AS month_nav,
        LAG("unitNav", 252) OVER (ORDER BY "tradeDate") AS year_nav
      FROM "FundNavDaily" WHERE "fundId" = ${fundId}
    )
    UPDATE "FundNavDaily" AS target SET
      "weeklyReturnPct" = CASE WHEN calculated.week_nav > 0 THEN (calculated."unitNav" / calculated.week_nav - 1) * 100 ELSE NULL END,
      "monthlyReturnPct" = CASE WHEN calculated.month_nav > 0 THEN (calculated."unitNav" / calculated.month_nav - 1) * 100 ELSE NULL END,
      "yearlyReturnPct" = CASE WHEN calculated.year_nav > 0 THEN (calculated."unitNav" / calculated.year_nav - 1) * 100 ELSE NULL END,
      "updatedAt" = NOW()
    FROM calculated WHERE target."id" = calculated."id"
  `;
}

async function recordProviderState(
  dataType: string,
  status: "HEALTHY" | "DEGRADED" | "FAILED",
  recordCount: number,
  lastError: string | null,
) {
  const now = new Date();
  await prisma.dataProviderState.upsert({
    create: {
      dataType,
      lastAttemptAt: now,
      lastError,
      lastSuccessAt: status === "HEALTHY" ? now : null,
      provider,
      recordCount,
      status,
    },
    update: {
      lastAttemptAt: now,
      lastError,
      ...(status === "HEALTHY" ? { lastSuccessAt: now } : {}),
      recordCount,
      status,
    },
    where: { provider_dataType: { dataType, provider } },
  });
}

export async function syncMonitoredFundNav() {
  const funds = await prisma.fund.findMany({
    include: { _count: { select: { navHistory: true } } },
    where: {
      active: true,
      OR: [
        { watchers: { some: {} } },
        { transactions: { some: {} } },
        { planAllocations: { some: {} } },
      ],
    },
  });
  const failures: Array<{ code: string; error: string }> = [];
  let fetchedPoints = 0;
  let insertedPoints = 0;

  for (const fund of funds) {
    try {
      const pages = fund._count.navHistory < 260 ? 20 : 2;
      const rows = await fetchFundHistory(fund.code, pages);
      if (rows.length === 0) throw new Error("No valid NAV rows returned.");
      const created = await prisma.fundNavDaily.createMany({
        data: rows.map((row) => ({
          accumulatedNav: row.accumulatedNav,
          dailyReturnPct: row.dailyReturnPct,
          fetchedAt: new Date(),
          fundId: fund.id,
          rawJson: row.raw as Prisma.InputJsonValue,
          source: provider,
          tradeDate: row.tradeDate,
          unitNav: row.unitNav,
        })),
        skipDuplicates: true,
      });
      const latest = rows[0];
      await prisma.fundNavDaily.upsert({
        create: {
          accumulatedNav: latest.accumulatedNav,
          dailyReturnPct: latest.dailyReturnPct,
          fetchedAt: new Date(),
          fundId: fund.id,
          rawJson: latest.raw as Prisma.InputJsonValue,
          source: provider,
          tradeDate: latest.tradeDate,
          unitNav: latest.unitNav,
        },
        update: {
          accumulatedNav: latest.accumulatedNav,
          dailyReturnPct: latest.dailyReturnPct,
          fetchedAt: new Date(),
          rawJson: latest.raw as Prisma.InputJsonValue,
          source: provider,
          unitNav: latest.unitNav,
        },
        where: { fundId_tradeDate: { fundId: fund.id, tradeDate: latest.tradeDate } },
      });
      await updateReturnWindows(fund.id);
      await prisma.fund.update({ data: { lastSyncedAt: new Date() }, where: { id: fund.id } });
      fetchedPoints += rows.length;
      insertedPoints += created.count;
    } catch (error) {
      failures.push({ code: fund.code, error: error instanceof Error ? error.message : "Unknown sync error" });
    }
  }

  const status = failures.length === 0 ? "HEALTHY" : fetchedPoints > 0 ? "DEGRADED" : "FAILED";
  await recordProviderState("fund_nav", status, fetchedPoints, failures.length > 0 ? JSON.stringify(failures).slice(0, 4000) : null);
  return { failedFunds: failures, fetchedPoints, funds: funds.length, insertedPoints, provider };
}

function parseShanghaiDate(value: unknown) {
  if (typeof value !== "string" || value.trim() === "") return new Date();
  const normalized = value.trim().replace(" ", "T");
  const date = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized) ? normalized : `${normalized}+08:00`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export async function syncEastmoneyFinancialNews() {
  const url = new URL(financialNewsEndpoint);
  url.searchParams.set("client", "web");
  url.searchParams.set("biz", "web_724");
  url.searchParams.set("fastColumn", "102");
  url.searchParams.set("pageSize", "200");
  url.searchParams.set("req_trace", String(Date.now()));
  url.searchParams.set("sortEnd", "");
  const payload = await fetchJson(url) as { data?: { fastNewsList?: unknown } };
  const sourceRows = payload.data?.fastNewsList;
  const rows = Array.isArray(sourceRows) ? sourceRows as EastmoneyFastNews[] : [];
  const articles = rows.flatMap((row) => {
    const title = typeof row.title === "string" ? row.title.trim() : "";
    const code = typeof row.code === "string" || typeof row.code === "number" ? String(row.code) : "";
    if (!title || !code) return [];
    const articleUrl = code.startsWith("http") ? code : `https://finance.eastmoney.com/a/${code}.html`;
    return [{
      contentHash: createHash("sha256").update(`${provider}|${articleUrl}|${title}`).digest("hex"),
      externalId: code,
      fetchedAt: new Date(),
      language: "zh-CN",
      metadataJson: { upstream: "eastmoney-fast-news" },
      publishedAt: parseShanghaiDate(row.showTime),
      source: "东方财富全球财经",
      summary: typeof row.summary === "string" ? row.summary.trim() || null : null,
      title,
      url: articleUrl,
    }];
  });

  if (articles.length === 0) {
    await recordProviderState("financial_news", "FAILED", 0, "No valid financial news returned.");
    throw new Error("No valid financial news returned.");
  }
  const result = await prisma.newsArticle.createMany({ data: articles, skipDuplicates: true });
  await recordProviderState("financial_news", "HEALTHY", articles.length, null);
  return { fetchedArticles: articles.length, insertedArticles: result.count, provider };
}
