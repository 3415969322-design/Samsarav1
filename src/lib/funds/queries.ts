import Decimal from "decimal.js";
import {
  buildFundDecisionGuide,
  calculateFundMetrics,
  type FundDecisionNews,
} from "@/lib/funds/analytics";
import { prisma } from "@/lib/db/prisma";

export async function searchFunds(query: string, limit = 30) {
  const q = query.trim();

  return prisma.fund.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    take: Math.min(100, Math.max(1, limit)),
    where: {
      active: true,
      ...(q
        ? {
            OR: [
              { code: { contains: q, mode: "insensitive" as const } },
              { name: { contains: q, mode: "insensitive" as const } },
              { company: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
  });
}

export async function getWatchedFunds(userId: string) {
  return prisma.userFundWatch.findMany({
    include: {
      fund: {
        include: {
          analyses: { orderBy: { asOfDate: "desc" }, take: 1 },
          forecasts: { orderBy: { asOfDate: "desc" }, take: 3 },
          navHistory: { orderBy: { tradeDate: "desc" }, take: 400 },
          newsImpacts: {
            include: { article: true },
            orderBy: { article: { publishedAt: "desc" } },
            take: 12,
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    where: { userId },
  });
}

function decisionPriority(action: ReturnType<typeof buildFundDecisionGuide>["action"]) {
  return {
    BUY_WINDOW: 6,
    WATCH_BUY: 5,
    RISK_REVIEW: 4,
    REDUCE_REVIEW: 3,
    HOLD: 2,
    DATA_INSUFFICIENT: 1,
  }[action];
}

function buildDecisionBoard(watchlist: Awaited<ReturnType<typeof getWatchedFunds>>) {
  return watchlist
    .map(({ fund }) => {
      const observations = fund.navHistory
        .map((item) => ({ date: item.tradeDate, nav: Number(item.unitNav.toString()) }))
        .reverse();
      const metrics = calculateFundMetrics(observations);
      const latest = fund.navHistory[0] ?? null;
      const news: FundDecisionNews[] = fund.newsImpacts.map((impact) => ({
        confidence: Number(impact.confidence.toString()),
        impactScore: impact.impactScore,
        publishedAt: impact.article.publishedAt,
        rationale: impact.rationale,
        sentiment: impact.sentiment,
        source: impact.article.source,
        title: impact.article.title,
        url: impact.article.url,
      }));
      const guide = buildFundDecisionGuide({
        latestDailyReturnPct: latest?.dailyReturnPct === null || latest?.dailyReturnPct === undefined
          ? null
          : Number(latest.dailyReturnPct.toString()),
        metrics,
        news,
        observationCount: observations.length,
      });

      return {
        dataCutoff: latest?.tradeDate ?? null,
        fund: {
          code: fund.code,
          id: fund.id,
          name: fund.name,
          riskLevel: fund.riskLevel,
          type: fund.type,
        },
        guide,
        latestNav: latest?.unitNav.toString() ?? null,
        metrics,
      };
    })
    .sort((left, right) =>
      decisionPriority(right.guide.action) - decisionPriority(left.guide.action) ||
      right.guide.buyScore - left.guide.buyScore,
    );
}

export async function getPortfolioHoldings(userId: string) {
  const transactions = await prisma.portfolioTransaction.findMany({
    include: {
      fund: {
        include: { navHistory: { orderBy: { tradeDate: "desc" }, take: 1 } },
      },
    },
    orderBy: { tradeDate: "asc" },
    where: { userId },
  });
  const holdings = new Map<
    string,
    {
      code: string;
      cost: Decimal;
      fundId: string;
      latestNav: Decimal | null;
      name: string;
      units: Decimal;
    }
  >();

  for (const transaction of transactions) {
    const existing = holdings.get(transaction.fundId) ?? {
      code: transaction.fund.code,
      cost: new Decimal(0),
      fundId: transaction.fundId,
      latestNav: transaction.fund.navHistory[0]
        ? new Decimal(transaction.fund.navHistory[0].unitNav.toString())
        : null,
      name: transaction.fund.name,
      units: new Decimal(0),
    };
    const units = new Decimal(transaction.units?.toString() ?? 0);
    const amount = new Decimal(transaction.amount.toString());
    const fee = new Decimal(transaction.fee.toString());

    if (transaction.type === "BUY") {
      existing.units = existing.units.plus(units);
      existing.cost = existing.cost.plus(amount).plus(fee);
    } else if (transaction.type === "SELL" && existing.units.greaterThan(0)) {
      const soldUnits = Decimal.min(units, existing.units);
      const costReduction = existing.cost.mul(soldUnits.div(existing.units));
      existing.units = existing.units.minus(soldUnits);
      existing.cost = existing.cost.minus(costReduction);
    } else if (transaction.type === "FEE") {
      existing.cost = existing.cost.plus(amount).plus(fee);
    }

    holdings.set(transaction.fundId, existing);
  }

  return [...holdings.values()]
    .filter((holding) => holding.units.greaterThan(0))
    .map((holding) => {
      const currentValue = holding.latestNav
        ? holding.units.mul(holding.latestNav)
        : null;
      const profitLoss = currentValue ? currentValue.minus(holding.cost) : null;

      return {
        code: holding.code,
        cost: holding.cost.toFixed(2),
        currentValue: currentValue?.toFixed(2) ?? null,
        fundId: holding.fundId,
        latestNav: holding.latestNav?.toString() ?? null,
        name: holding.name,
        profitLoss: profitLoss?.toFixed(2) ?? null,
        profitLossPct:
          profitLoss && holding.cost.greaterThan(0)
            ? profitLoss.div(holding.cost).mul(100).toFixed(2)
            : null,
        units: holding.units.toFixed(8),
      };
    });
}

export async function getFundDashboard(userId: string) {
  const [watchlist, holdings, latestReport, providers, fundCount, market] = await Promise.all([
    getWatchedFunds(userId),
    getPortfolioHoldings(userId),
    prisma.dailyFundReport.findFirst({ orderBy: { reportDate: "desc" }, where: { userId } }),
    prisma.dataProviderState.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.fund.count({ where: { active: true } }),
    prisma.marketInstrument.findMany({
      include: { quotes: { orderBy: { tradeDate: "desc" }, take: 1 } },
      orderBy: { symbol: "asc" },
      where: { active: true },
    }),
  ]);

  return {
    decisionBoard: buildDecisionBoard(watchlist),
    fundCount,
    holdings,
    latestReport,
    market,
    providers,
    watchlist,
  };
}
