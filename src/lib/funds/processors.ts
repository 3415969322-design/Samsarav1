import { Resend } from "resend";
import type { FundJobType, ForecastHorizon, NewsSentiment } from "@/generated/prisma/enums";
import { analyzeFinancialNews, explainFundAnalysis, generateFundReport } from "@/lib/ai/fund-manager";
import { calculateFundMetrics, baselineForecast, scoreFund } from "@/lib/funds/analytics";
import { getPortfolioHoldings } from "@/lib/funds/queries";
import { prisma } from "@/lib/db/prisma";

const calculationVersion = "fund-metrics-v1";
const forecastVersion = "fund-baseline-probability-v1";

const horizonDays: Record<ForecastHorizon, number> = {
  DAY_7: 7,
  DAY_30: 30,
  DAY_90: 90,
};

const riskRank = {
  HIGH: 5,
  LOW: 1,
  MEDIUM: 3,
  MEDIUM_HIGH: 4,
  MEDIUM_LOW: 2,
  UNKNOWN: 3,
} as const;

function startOfUtcDay(value = new Date()) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function jsonSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (_key, item) =>
    typeof item === "bigint" ? item.toString() : item,
  )) as T;
}

async function monitoredFundIds() {
  const [watched, held, planned] = await Promise.all([
    prisma.userFundWatch.findMany({ distinct: ["fundId"], select: { fundId: true } }),
    prisma.portfolioTransaction.findMany({ distinct: ["fundId"], select: { fundId: true } }),
    prisma.fundPlanAllocation.findMany({ distinct: ["fundId"], select: { fundId: true } }),
  ]);

  return [...new Set([...watched, ...held, ...planned].map((item) => item.fundId))];
}

async function processNewsImpacts(fundIds: string[]) {
  if (fundIds.length === 0) return { articles: 0, impacts: 0 };
  const [funds, articles] = await Promise.all([
    prisma.fund.findMany({ select: { code: true, id: true, name: true, type: true }, where: { id: { in: fundIds } } }),
    prisma.newsArticle.findMany({
      orderBy: { publishedAt: "desc" },
      take: 40,
      where: { analyzedAt: null },
    }),
  ]);
  const fundsByCode = new Map(funds.map((fund) => [fund.code, fund]));
  let impactCount = 0;

  for (const article of articles) {
    const result = await analyzeFinancialNews({
      article: { summary: article.summary, title: article.title },
      funds: funds.map((fund) => ({ code: fund.code, name: fund.name, type: fund.type })),
    });
    await prisma.$transaction([
      ...result.impacts.flatMap((impact) => {
        const fund = fundsByCode.get(impact.fundCode);
        if (!fund) return [];
        impactCount += 1;
        return [prisma.newsFundImpact.upsert({
          create: {
            aiModel: `${result.provider}/${result.model}`,
            articleId: article.id,
            confidence: impact.confidence,
            fundId: fund.id,
            impactScore: impact.impactScore,
            rationale: impact.rationale,
            sentiment: impact.sentiment as NewsSentiment,
          },
          update: {
            aiModel: `${result.provider}/${result.model}`,
            confidence: impact.confidence,
            impactScore: impact.impactScore,
            rationale: impact.rationale,
            sentiment: impact.sentiment as NewsSentiment,
          },
          where: { articleId_fundId: { articleId: article.id, fundId: fund.id } },
        })];
      }),
      prisma.newsArticle.update({ data: { analyzedAt: new Date() }, where: { id: article.id } }),
    ]);
  }

  return { articles: articles.length, impacts: impactCount };
}

async function evaluateForecasts() {
  const forecasts = await prisma.fundForecast.findMany({
    orderBy: { asOfDate: "asc" },
    take: 500,
    where: { evaluation: { is: null } },
  });
  const now = new Date();
  let evaluated = 0;

  for (const forecast of forecasts) {
    const targetDate = new Date(forecast.asOfDate);
    targetDate.setUTCDate(targetDate.getUTCDate() + horizonDays[forecast.horizon]);
    if (targetDate > now) continue;
    const [start, end] = await Promise.all([
      prisma.fundNavDaily.findFirst({
        orderBy: { tradeDate: "desc" },
        where: { fundId: forecast.fundId, tradeDate: { lte: forecast.asOfDate } },
      }),
      prisma.fundNavDaily.findFirst({
        orderBy: { tradeDate: "asc" },
        where: { fundId: forecast.fundId, tradeDate: { gte: targetDate } },
      }),
    ]);
    if (!start || !end) continue;
    const startNav = Number(start.unitNav.toString());
    const realizedReturnPct = ((Number(end.unitNav.toString()) / startNav) - 1) * 100;
    const actualUp = realizedReturnPct >= 0;
    const predictedUp = Number(forecast.upProbability.toString()) >= 0.5;
    const actualSignal = realizedReturnPct > 0.25 ? "BUY" : realizedReturnPct < -0.25 ? "SELL" : "HOLD";
    const brierScore = (Number(forecast.upProbability.toString()) - (actualUp ? 1 : 0)) ** 2;

    await prisma.predictionEvaluation.create({
      data: {
        actualSignal,
        brierScore,
        directionCorrect: actualUp === predictedUp,
        evaluatedAt: end.tradeDate,
        forecastId: forecast.id,
        realizedReturnPct,
      },
    });
    evaluated += 1;
  }

  return evaluated;
}

async function sentimentScoreForFund(fundId: string) {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 7);
  const impacts = await prisma.newsFundImpact.findMany({
    where: { article: { publishedAt: { gte: since } }, fundId },
  });
  if (impacts.length === 0) return null;
  const weighted = impacts.reduce((result, impact) => {
    const sentiment = impact.sentiment === "POSITIVE" ? 100 : impact.sentiment === "NEGATIVE" ? 0 : 50;
    const weight = impact.impactScore * Number(impact.confidence.toString());
    return { score: result.score + sentiment * weight, weight: result.weight + weight };
  }, { score: 0, weight: 0 });

  return weighted.weight > 0 ? Math.round(weighted.score / weighted.weight) : null;
}

async function updatePlanRecommendations() {
  const plans = await prisma.userFundPlan.findMany({
    include: {
      user: {
        include: {
          fundWatchlist: {
            include: { fund: { include: { analyses: { orderBy: { asOfDate: "desc" }, take: 1 } } } },
          },
        },
      },
    },
    where: { active: true },
  });
  let updated = 0;

  for (const plan of plans) {
    const candidates = plan.user.fundWatchlist
      .flatMap((watch) => watch.fund.analyses.map((analysis) => ({ analysis, fund: watch.fund })))
      .filter((item) => riskRank[item.fund.riskLevel] <= riskRank[plan.riskPreference])
      .filter((item) => item.analysis.signal !== "SELL")
      .sort((left, right) => right.analysis.buyScore - left.analysis.buyScore)
      .slice(0, 3);
    if (candidates.length === 0) continue;
    const total = candidates.reduce((sum, item) => sum + Math.max(1, item.analysis.buyScore), 0);
    const monthlyAmount = Number(plan.monthlyAmount.toString());
    const allocations = candidates.map((item) => {
      const weight = Math.max(1, item.analysis.buyScore) / total;
      return {
        fundId: item.fund.id,
        reason: `买入评分 ${item.analysis.buyScore}/100，信号 ${item.analysis.signal}`,
        recommendedAmount: (monthlyAmount * weight).toFixed(2),
        targetWeight: weight.toFixed(5),
      };
    });
    const nextReviewAt = new Date();
    nextReviewAt.setUTCDate(nextReviewAt.getUTCDate() + 30);
    await prisma.$transaction([
      prisma.fundPlanAllocation.deleteMany({ where: { planId: plan.id } }),
      prisma.fundPlanAllocation.createMany({ data: allocations.map((item) => ({ ...item, planId: plan.id })) }),
      prisma.userFundPlan.update({
        data: {
          nextReviewAt,
          recommendationJson: {
            basis: "latest_fund_analysis",
            generatedAt: new Date().toISOString(),
            notice: "仅供辅助决策，不构成收益保证或自动交易指令。",
          },
        },
        where: { id: plan.id },
      }),
    ]);
    updated += 1;
  }

  return updated;
}

export async function processAnalysis() {
  const fundIds = await monitoredFundIds();
  const news = await processNewsImpacts(fundIds);
  const evaluatedForecasts = await evaluateForecasts();
  let processed = 0;

  for (const fundId of fundIds) {
    const fund = await prisma.fund.findUnique({
      include: { navHistory: { orderBy: { tradeDate: "desc" }, take: 400 } },
      where: { id: fundId },
    });
    if (!fund || fund.navHistory.length < 8) continue;
    const observations = fund.navHistory
      .map((item) => ({ date: item.tradeDate, nav: Number(item.unitNav.toString()) }))
      .reverse();
    const metrics = calculateFundMetrics(observations);
    const sentimentScore = await sentimentScoreForFund(fundId);
    const score = scoreFund(metrics, { sentimentScore });
    const asOfDate = startOfUtcDay(observations.at(-1)?.date);
    const evidence = {
      factors: score.factors,
      missingFactors: ["valuation", "fundFlow"],
      metrics,
      reasons: score.reasons,
      source: "FundNavDaily + NewsFundImpact",
    };
    const explanation = await explainFundAnalysis({
      code: fund.code,
      evidence,
      name: fund.name,
      scores: { buyScore: score.buyScore, sellRiskScore: score.sellRiskScore, signal: score.signal },
    });
    const metric = await prisma.fundMetricSnapshot.upsert({
      create: {
        asOfDate,
        calculationVersion,
        evidenceJson: evidence,
        fundId,
        historicalPercentile: metrics.historicalPercentile,
        maxDrawdown90dPct: metrics.maxDrawdown90dPct,
        return7dPct: metrics.return7dPct,
        return30dPct: metrics.return30dPct,
        return90dPct: metrics.return90dPct,
        sentimentScore,
        trendScore: metrics.trendScore,
        volatility30dPct: metrics.volatility30dPct,
      },
      update: {
        evidenceJson: evidence,
        historicalPercentile: metrics.historicalPercentile,
        maxDrawdown90dPct: metrics.maxDrawdown90dPct,
        return7dPct: metrics.return7dPct,
        return30dPct: metrics.return30dPct,
        return90dPct: metrics.return90dPct,
        sentimentScore,
        trendScore: metrics.trendScore,
        volatility30dPct: metrics.volatility30dPct,
      },
      where: { fundId_asOfDate_calculationVersion: { asOfDate, calculationVersion, fundId } },
    });

    await prisma.fundAnalysis.upsert({
      create: {
        asOfDate,
        buyScore: score.buyScore,
        dataCutoff: observations.at(-1)?.date ?? asOfDate,
        evidenceJson: evidence,
        fundId,
        model: explanation.model,
        modelVersion: calculationVersion,
        provider: explanation.provider,
        rationaleJson: { reasons: explanation.explanation.reasons },
        riskLevel: fund.riskLevel,
        sellRiskScore: score.sellRiskScore,
        signal: score.signal,
        summary: explanation.explanation.summary,
        trendScore: metrics.trendScore,
      },
      update: {
        buyScore: score.buyScore,
        dataCutoff: observations.at(-1)?.date ?? asOfDate,
        evidenceJson: evidence,
        model: explanation.model,
        provider: explanation.provider,
        rationaleJson: { reasons: explanation.explanation.reasons },
        sellRiskScore: score.sellRiskScore,
        signal: score.signal,
        summary: explanation.explanation.summary,
        trendScore: metrics.trendScore,
      },
      where: { fundId_asOfDate_modelVersion: { asOfDate, fundId, modelVersion: calculationVersion } },
    });

    for (const [days, horizon] of [[7, "DAY_7"], [30, "DAY_30"], [90, "DAY_90"]] as const) {
      const forecast = baselineForecast(metrics, days);
      await prisma.fundForecast.upsert({
        create: {
          asOfDate,
          confidence: forecast.confidence,
          downProbability: forecast.downProbability,
          expectedHighPct: forecast.expectedHighPct,
          expectedLowPct: forecast.expectedLowPct,
          fundId,
          horizon: horizon as ForecastHorizon,
          metricSnapshotId: metric.id,
          modelVersion: forecastVersion,
          signal: score.signal,
          upProbability: forecast.upProbability,
        },
        update: {
          confidence: forecast.confidence,
          downProbability: forecast.downProbability,
          expectedHighPct: forecast.expectedHighPct,
          expectedLowPct: forecast.expectedLowPct,
          metricSnapshotId: metric.id,
          signal: score.signal,
          upProbability: forecast.upProbability,
        },
        where: { fundId_asOfDate_horizon_modelVersion: { asOfDate, fundId, horizon: horizon as ForecastHorizon, modelVersion: forecastVersion } },
      });
    }
    processed += 1;
  }

  const updatedPlans = await updatePlanRecommendations();
  return { evaluatedForecasts, news, processed, updatedPlans };
}

export async function processReports() {
  const users = await prisma.user.findMany({ select: { id: true } });
  const reportDate = startOfUtcDay();
  const [news, instruments] = await Promise.all([
    prisma.newsArticle.findMany({
      include: { fundImpacts: { include: { fund: { select: { code: true, name: true } } } } },
      orderBy: { publishedAt: "desc" },
      take: 20,
    }),
    prisma.marketInstrument.findMany({ include: { quotes: { orderBy: { tradeDate: "desc" }, take: 1 } }, where: { active: true } }),
  ]);
  let processed = 0;

  for (const user of users) {
    const [holdings, watchlist] = await Promise.all([
      getPortfolioHoldings(user.id),
      prisma.userFundWatch.findMany({
        include: { fund: { include: { analyses: { orderBy: { asOfDate: "desc" }, take: 1 } } } },
        where: { userId: user.id },
      }),
    ]);
    const relevantFundIds = new Set([
      ...holdings.map((holding) => holding.fundId),
      ...watchlist.map((item) => item.fundId),
    ]);
    const input = jsonSafe({
      analyses: watchlist.flatMap((item) => item.fund.analyses.map((analysis) => ({
        buyScore: analysis.buyScore,
        code: item.fund.code,
        name: item.fund.name,
        sellRiskScore: analysis.sellRiskScore,
        signal: analysis.signal,
        summary: analysis.summary,
      }))),
      holdings,
      market: instruments.flatMap((instrument) => instrument.quotes.map((quote) => ({
        changePct: quote.changePct?.toString() ?? null,
        close: quote.close.toString(),
        date: quote.tradeDate,
        name: instrument.name,
        symbol: instrument.symbol,
      }))),
      news: news.map((article) => ({
        impacts: article.fundImpacts
          .filter((impact) => relevantFundIds.has(impact.fundId))
          .map((impact) => ({
            confidence: impact.confidence,
            fundCode: impact.fund.code,
            fundName: impact.fund.name,
            impactScore: impact.impactScore,
            rationale: impact.rationale,
            sentiment: impact.sentiment,
          })),
        publishedAt: article.publishedAt,
        source: article.source,
        title: article.title,
      })),
    });
    const output = await generateFundReport(input);
    const report = await prisma.dailyFundReport.upsert({
      create: {
        marketSummary: output.report.marketSummary,
        model: output.model,
        newsSummary: output.report.newsSummary,
        portfolioSummary: output.report.portfolioSummary,
        provider: output.provider,
        recommendationsJson: { summary: output.report.recommendationSummary },
        reportDate,
        riskAlertsJson: { summary: output.report.riskSummary },
        userId: user.id,
      },
      update: {
        marketSummary: output.report.marketSummary,
        model: output.model,
        newsSummary: output.report.newsSummary,
        portfolioSummary: output.report.portfolioSummary,
        provider: output.provider,
        recommendationsJson: { summary: output.report.recommendationSummary },
        riskAlertsJson: { summary: output.report.riskSummary },
      },
      where: { userId_reportDate: { reportDate, userId: user.id } },
    });
    const existingHistory = await prisma.aIHistory.findFirst({
      where: {
        createdAt: { gte: reportDate },
        intent: "GENERATE_FUND_REPORT",
        module: "FUNDS",
        userId: user.id,
      },
    });
    if (!existingHistory) {
      await prisma.aIHistory.create({
        data: {
          inputJson: input,
          intent: "GENERATE_FUND_REPORT",
          model: output.model,
          module: "FUNDS",
          outputJson: { reportId: report.id, ...output.report },
          status: "COMPLETED",
          userId: user.id,
        },
      });
    }
    processed += 1;
  }

  return { processed };
}

function escapeHtml(input: string) {
  return input.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export async function processNotifications() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { processed: 0, skipped: "email-provider-not-configured" };
  const resend = new Resend(apiKey);
  const preferences = await prisma.notificationPreference.findMany({
    include: { user: true },
    where: { dailyReportEnabled: true, emailEnabled: true },
  });
  let processed = 0;

  for (const preference of preferences) {
    const report = await prisma.dailyFundReport.findFirst({
      orderBy: { reportDate: "desc" },
      where: { userId: preference.userId },
    });
    if (!report) continue;
    const recipient = preference.emailAddress ?? preference.user.email;
    const existing = await prisma.notificationDelivery.findFirst({
      where: { channel: "EMAIL", reportId: report.id, userId: preference.userId },
    });
    if (existing?.status === "SENT") continue;
    const subject = `Samsara AI 投资日报 ${report.reportDate.toISOString().slice(0, 10)}`;
    const watchlist = await prisma.userFundWatch.findMany({
      include: { fund: { include: { analyses: { orderBy: { asOfDate: "desc" }, take: 1 } } } },
      where: { userId: preference.userId },
    });
    const alerts = watchlist.flatMap((watch) => watch.fund.analyses.flatMap((analysis) => {
      if (analysis.buyScore >= preference.minimumBuyScore) return [`${watch.fund.name} 买入机会评分 ${analysis.buyScore}/100`];
      if (analysis.sellRiskScore >= preference.minimumSellRisk) return [`${watch.fund.name} 卖出风险评分 ${analysis.sellRiskScore}/100`];
      return [];
    }));
    const delivery = existing ?? await prisma.notificationDelivery.create({
      data: { channel: "EMAIL", recipient, reportId: report.id, status: "PENDING", subject, userId: preference.userId },
    });

    try {
      const result = await resend.emails.send({
        from,
        html: `<h1>${escapeHtml(subject)}</h1><h2>今日市场</h2><p>${escapeHtml(report.marketSummary)}</p><h2>重要新闻</h2><p>${escapeHtml(report.newsSummary)}</p><h2>我的基金</h2><p>${escapeHtml(report.portfolioSummary)}</p>${alerts.length > 0 ? `<h2>评分提醒</h2><ul>${alerts.map((alert) => `<li>${escapeHtml(alert)}</li>`).join("")}</ul>` : ""}<p><small>本报告仅供辅助决策，不构成收益保证或自动交易指令。</small></p>`,
        subject,
        to: recipient,
      });
      if (result.error) throw new Error(result.error.message);
      await prisma.notificationDelivery.update({ data: { sentAt: new Date(), status: "SENT" }, where: { id: delivery.id } });
      processed += 1;
    } catch (error) {
      await prisma.notificationDelivery.update({
        data: { errorMessage: error instanceof Error ? error.message : "Email delivery failed.", status: "FAILED" },
        where: { id: delivery.id },
      });
    }
  }

  return { processed };
}

export function canProcessFundJobInWeb(type: FundJobType) {
  return type === "ANALYSIS" || type === "REPORT" || type === "NOTIFICATION";
}

export async function processFundJob(runId: string, type: FundJobType) {
  await prisma.fundJobRun.update({
    data: { attempts: { increment: 1 }, startedAt: new Date(), status: "RUNNING" },
    where: { id: runId },
  });

  try {
    const stats =
      type === "ANALYSIS"
        ? await processAnalysis()
        : type === "REPORT"
          ? await processReports()
          : await processNotifications();
    await prisma.fundJobRun.update({
      data: { finishedAt: new Date(), statsJson: stats, status: "COMPLETED" },
      where: { id: runId },
    });
    return stats;
  } catch (error) {
    await prisma.fundJobRun.update({
      data: {
        errorMessage: error instanceof Error ? error.message : "Fund job failed.",
        finishedAt: new Date(),
        status: "FAILED",
      },
      where: { id: runId },
    });
    throw error;
  }
}
