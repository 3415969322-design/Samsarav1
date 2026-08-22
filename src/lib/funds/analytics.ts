import Decimal from "decimal.js";
import type { FundSignal } from "@/generated/prisma/enums";

export type NavObservation = {
  date: Date;
  nav: number;
};

export type FundMetrics = {
  historicalPercentile: number | null;
  maxDrawdown90dPct: number | null;
  return7dPct: number | null;
  return30dPct: number | null;
  return90dPct: number | null;
  trendScore: number;
  volatility30dPct: number | null;
};

export type FundScore = {
  buyScore: number;
  factors: Array<{ evidence: string; label: string; score: number; weight: number }>;
  reasons: string[];
  sellRiskScore: number;
  signal: FundSignal;
};

export type FundScoreContext = {
  flowScore?: number | null;
  sentimentScore?: number | null;
  valuationScore?: number | null;
};

export type FundDecisionAction =
  | "BUY_WINDOW"
  | "WATCH_BUY"
  | "HOLD"
  | "REDUCE_REVIEW"
  | "RISK_REVIEW"
  | "DATA_INSUFFICIENT";

export type FundDecisionNews = {
  confidence: number;
  impactScore: number;
  publishedAt: Date;
  rationale: string;
  sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
  source: string;
  title: string;
  url: string;
};

export type FundDecisionGuide = {
  action: FundDecisionAction;
  buyScore: number;
  confidence: number;
  dataWarnings: string[];
  entryConditions: string[];
  headline: string;
  latestDailyReturnPct: number | null;
  negativeNewsRisk: number;
  newsDrivers: FundDecisionNews[];
  positiveNewsSupport: number;
  riskTriggers: string[];
  sellRiskScore: number;
  summary: string;
  thresholds: {
    entryPullbackPct: number;
    sevenDayReducePct: number;
    singleDayReviewPct: number;
    takeProfit30dPct: number;
  };
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits;

  return Math.round(value * factor) / factor;
}

function percentageReturn(values: NavObservation[], periods: number) {
  if (values.length <= periods) return null;
  const current = values.at(-1)?.nav ?? 0;
  const previous = values.at(-(periods + 1))?.nav ?? 0;

  return previous > 0 ? ((current / previous) - 1) * 100 : null;
}

function standardDeviation(values: number[]) {
  if (values.length < 2) return null;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    (values.length - 1);

  return Math.sqrt(variance);
}

function maxDrawdown(values: NavObservation[]) {
  if (values.length < 2) return null;
  let peak = values[0].nav;
  let worst = 0;

  for (const value of values) {
    peak = Math.max(peak, value.nav);
    worst = Math.min(worst, ((value.nav / peak) - 1) * 100);
  }

  return worst;
}

export function calculateFundMetrics(input: NavObservation[]): FundMetrics {
  const values = [...input]
    .filter((item) => Number.isFinite(item.nav) && item.nav > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const dailyReturns = values.slice(-31).flatMap((item, index, recent) => {
    if (index === 0 || recent[index - 1].nav <= 0) return [];
    return [((item.nav / recent[index - 1].nav) - 1) * 100];
  });
  const return30dPct = percentageReturn(values, 30);
  const return90dPct = percentageReturn(values, 90);
  const volatility = standardDeviation(dailyReturns);
  const recent = values.slice(-365);
  const current = recent.at(-1)?.nav ?? null;
  const min = recent.length > 0 ? Math.min(...recent.map((item) => item.nav)) : null;
  const max = recent.length > 0 ? Math.max(...recent.map((item) => item.nav)) : null;
  const historicalPercentile =
    current !== null && min !== null && max !== null && max > min
      ? clamp((current - min) / (max - min), 0, 1)
      : null;
  const trendScore = Math.round(
    clamp(
      50 +
        (percentageReturn(values, 7) ?? 0) * 2.5 +
        (return30dPct ?? 0) * 1.2 +
        (return90dPct ?? 0) * 0.4 -
        (volatility ?? 0) * 3,
      0,
      100,
    ),
  );

  return {
    historicalPercentile,
    maxDrawdown90dPct: maxDrawdown(values.slice(-91)),
    return7dPct: percentageReturn(values, 7),
    return30dPct,
    return90dPct,
    trendScore,
    volatility30dPct: volatility === null ? null : volatility * Math.sqrt(252),
  };
}

export function scoreFund(metrics: FundMetrics, context: FundScoreContext = {}): FundScore {
  const factors = [
    { evidence: `趋势强度 ${metrics.trendScore}/100`, label: "净值趋势", score: metrics.trendScore, weight: 0.35 },
    { evidence: `近 30 日收益 ${formatPercent(metrics.return30dPct)}`, label: "近期回撤机会", score: clamp(50 - (metrics.return30dPct ?? 0) * 4, 0, 100), weight: 0.2 },
    { evidence: `近 90 日最大回撤 ${formatPercent(metrics.maxDrawdown90dPct)}`, label: "回撤空间", score: clamp(Math.abs(metrics.maxDrawdown90dPct ?? 0) * 5, 0, 100), weight: 0.15 },
    ...(metrics.historicalPercentile === null ? [] : [{ evidence: `近一年净值位置 ${(metrics.historicalPercentile * 100).toFixed(0)}%`, label: "历史位置", score: (1 - metrics.historicalPercentile) * 100, weight: 0.2 }]),
    ...(context.valuationScore === null || context.valuationScore === undefined ? [] : [{ evidence: `估值因子 ${context.valuationScore}/100`, label: "估值", score: context.valuationScore, weight: 0.1 }]),
    ...(context.sentimentScore === null || context.sentimentScore === undefined ? [] : [{ evidence: `新闻情绪 ${context.sentimentScore}/100`, label: "新闻情绪", score: context.sentimentScore, weight: 0.1 }]),
    ...(context.flowScore === null || context.flowScore === undefined ? [] : [{ evidence: `资金流因子 ${context.flowScore}/100`, label: "资金流", score: context.flowScore, weight: 0.1 }]),
  ];
  const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const buyScore = Math.round(
    clamp(factors.reduce((sum, factor) => sum + factor.score * factor.weight, 0) / totalWeight, 0, 100),
  );
  const sellFactors = [
    { score: clamp(50 + (metrics.return30dPct ?? 0) * 4, 0, 100), weight: 0.35 },
    { score: 100 - metrics.trendScore, weight: 0.3 },
    ...(metrics.historicalPercentile === null ? [] : [{ score: metrics.historicalPercentile * 100, weight: 0.25 }]),
    ...(context.sentimentScore === null || context.sentimentScore === undefined ? [] : [{ score: 100 - context.sentimentScore, weight: 0.1 }]),
  ];
  const sellWeight = sellFactors.reduce((sum, factor) => sum + factor.weight, 0);
  const sellRiskScore = Math.round(
    clamp(sellFactors.reduce((sum, factor) => sum + factor.score * factor.weight, 0) / sellWeight, 0, 100),
  );
  const signal: FundSignal =
    sellRiskScore >= 80
      ? "SELL"
      : sellRiskScore >= 65
        ? "REDUCE"
        : buyScore >= 85
          ? "STRONG_BUY"
          : buyScore >= 70
            ? "BUY"
            : "HOLD";
  const reasons = factors.map((factor) => `${factor.label}：${factor.evidence}`);

  return { buyScore, factors, reasons, sellRiskScore, signal };
}

export function calculateNewsSentimentScore(news: FundDecisionNews[]) {
  const weighted = news.reduce((result, item) => {
    const sentiment = item.sentiment === "POSITIVE" ? 100 : item.sentiment === "NEGATIVE" ? 0 : 50;
    const weight = item.impactScore * item.confidence;

    return { score: result.score + sentiment * weight, weight: result.weight + weight };
  }, { score: 0, weight: 0 });

  return weighted.weight > 0 ? Math.round(weighted.score / weighted.weight) : null;
}

export function buildFundDecisionGuide(input: {
  asOf?: Date;
  latestDailyReturnPct: number | null;
  metrics: FundMetrics;
  news: FundDecisionNews[];
  observationCount: number;
  score?: FundScore;
}): FundDecisionGuide {
  const asOf = input.asOf ?? new Date();
  const newsCutoff = new Date(asOf);
  newsCutoff.setUTCDate(newsCutoff.getUTCDate() - 14);
  const recentNews = input.news
    .filter((item) => item.publishedAt >= newsCutoff && item.publishedAt <= asOf)
    .sort((left, right) => {
      const strengthDifference = right.impactScore * right.confidence - left.impactScore * left.confidence;
      return strengthDifference || right.publishedAt.getTime() - left.publishedAt.getTime();
    });
  const newsSentimentScore = calculateNewsSentimentScore(recentNews);
  const score = input.score ?? scoreFund(input.metrics, { sentimentScore: newsSentimentScore });
  const negativeNewsRisk = round(Math.max(
    0,
    ...recentNews
      .filter((item) => item.sentiment === "NEGATIVE")
      .map((item) => item.impactScore * item.confidence),
  ));
  const positiveNewsSupport = round(Math.max(
    0,
    ...recentNews
      .filter((item) => item.sentiment === "POSITIVE")
      .map((item) => item.impactScore * item.confidence),
  ));
  const dailyVolatility = Math.max(0.6, (input.metrics.volatility30dPct ?? 12) / Math.sqrt(252));
  const thresholds = {
    entryPullbackPct: round(clamp(dailyVolatility * 0.8, 0.8, 3.5)),
    sevenDayReducePct: round(clamp(dailyVolatility * 3.2, 4, 12)),
    singleDayReviewPct: round(clamp(dailyVolatility * 1.8, 2, 6)),
    takeProfit30dPct: round(clamp(dailyVolatility * 6, 6, 20)),
  };
  const sufficientHistory = input.observationCount >= 31;
  const entryWindowOpen =
    input.latestDailyReturnPct !== null &&
    input.latestDailyReturnPct <= -thresholds.entryPullbackPct &&
    input.latestDailyReturnPct > -thresholds.singleDayReviewPct;
  let action: FundDecisionAction = "HOLD";

  if (!sufficientHistory || input.latestDailyReturnPct === null) {
    action = "DATA_INSUFFICIENT";
  } else if (score.sellRiskScore >= 80 || (negativeNewsRisk >= 65 && input.metrics.trendScore < 40)) {
    action = "RISK_REVIEW";
  } else if (
    score.sellRiskScore >= 65 ||
    (negativeNewsRisk >= 55 && (input.metrics.return7dPct ?? 0) < 0)
  ) {
    action = "REDUCE_REVIEW";
  } else if (score.buyScore >= 75 && input.metrics.trendScore >= 45 && negativeNewsRisk < 50) {
    action = entryWindowOpen ? "BUY_WINDOW" : "WATCH_BUY";
  }

  const actionCopy: Record<FundDecisionAction, { headline: string; summary: string }> = {
    BUY_WINDOW: {
      headline: "可考虑分批入手，避免一次性重仓",
      summary: `评分与趋势仍具支撑，最新单日回撤已进入约 ${thresholds.entryPullbackPct}% 的观察窗口。`,
    },
    WATCH_BUY: {
      headline: "候选优先级较高，等待更合适回撤",
      summary: `买入评分较高，但当前尚未出现约 ${thresholds.entryPullbackPct}% 的温和回撤，不建议追涨。`,
    },
    HOLD: {
      headline: "暂无清晰入手优势，继续观察",
      summary: "当前评分、趋势或新闻证据尚未形成一致方向。",
    },
    REDUCE_REVIEW: {
      headline: "风险正在上升，暂停加仓并复核减仓",
      summary: "卖出风险或负面新闻已达到警戒区间，需要结合持仓成本重新评估仓位。",
    },
    RISK_REVIEW: {
      headline: "高风险预警，优先复核退出或降低仓位",
      summary: "高卖出风险与趋势或事件风险出现共振，不应只依赖短期反弹继续持有。",
    },
    DATA_INSUFFICIENT: {
      headline: "数据不足，暂不生成买卖结论",
      summary: "至少需要 31 个有效净值点、最新日涨跌和可核验的数据截止时间。",
    },
  };
  const dataWarnings = [
    ...(input.observationCount < 31 ? [`历史净值仅 ${input.observationCount} 个有效点`] : []),
    ...(input.observationCount < 90 ? ["不足 90 个净值点，回撤判断可信度有限"] : []),
    ...(input.latestDailyReturnPct === null ? ["缺少最新日涨跌"] : []),
    ...(recentNews.length === 0 ? ["近 14 天没有已映射的基金相关新闻"] : []),
    ...(input.metrics.historicalPercentile === null ? ["缺少近一年历史位置"] : []),
  ];
  const confidence = Math.round(clamp(
    25 +
      Math.min(40, input.observationCount / 4.5) +
      (input.latestDailyReturnPct === null ? 0 : 10) +
      (recentNews.length > 0 ? 15 : 0) +
      (input.metrics.historicalPercentile === null ? 0 : 10),
    25,
    90,
  ));
  const entryConditions = [
    `入手候选：买入评分至少 75，趋势评分至少 45；当前为 ${score.buyScore} / ${input.metrics.trendScore}`,
    `价格条件：单日回撤约 ${thresholds.entryPullbackPct}% 至 ${thresholds.singleDayReviewPct}% 之间，且 7 日趋势未破坏`,
    `事件条件：负面新闻风险低于 50/100；当前 ${negativeNewsRisk}/100`,
  ];
  const riskTriggers = [
    `单日跌幅达到 ${thresholds.singleDayReviewPct}%：先暂停加仓，核查公告和相关市场事件`,
    `7 日跌幅达到 ${thresholds.sevenDayReducePct}% 且趋势评分低于 40：进入减仓复核`,
    `30 日涨幅达到 ${thresholds.takeProfit30dPct}% 且历史位置高于 85%：进入分批止盈复核`,
    "高影响负面新闻风险达到 60/100 且趋势同步转弱：提高卖出优先级",
  ];

  return {
    action,
    buyScore: score.buyScore,
    confidence,
    dataWarnings,
    entryConditions,
    headline: actionCopy[action].headline,
    latestDailyReturnPct: input.latestDailyReturnPct,
    negativeNewsRisk,
    newsDrivers: recentNews.slice(0, 3),
    positiveNewsSupport,
    riskTriggers,
    sellRiskScore: score.sellRiskScore,
    summary: actionCopy[action].summary,
    thresholds,
  };
}

export function baselineForecast(metrics: FundMetrics, horizonDays: 7 | 30 | 90) {
  const horizonScale = Math.sqrt(horizonDays / 30);
  const trendAdjustment = (metrics.trendScore - 50) / 250;
  const upProbability = clamp(0.5 + trendAdjustment / horizonScale, 0.2, 0.8);
  const volatility = Math.max(1, metrics.volatility30dPct ?? 10);
  const expectedRange = (volatility / Math.sqrt(252)) * Math.sqrt(horizonDays);

  return {
    confidence: clamp(0.35 + Math.abs(metrics.trendScore - 50) / 200, 0.35, 0.65),
    downProbability: 1 - upProbability,
    expectedHighPct: expectedRange,
    expectedLowPct: -expectedRange,
    upProbability,
  };
}

export function formatPercent(value: number | null) {
  return value === null || !Number.isFinite(value) ? "--" : `${value.toFixed(2)}%`;
}

export function calculateMonthlyBacktest(input: {
  monthlyAmount: string;
  navHistory: NavObservation[];
}) {
  const observations = [...input.navHistory]
    .filter((item) => Number.isFinite(item.nav) && item.nav > 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const amount = new Decimal(input.monthlyAmount);
  let units = new Decimal(0);
  let invested = new Decimal(0);
  let lastMonth = "";
  let peakValue = new Decimal(0);
  let maximumDrawdown = 0;
  const curve: Array<{ date: string; invested: string; value: string }> = [];

  for (const point of observations) {
    const month = `${point.date.getUTCFullYear()}-${String(point.date.getUTCMonth() + 1).padStart(2, "0")}`;
    if (month !== lastMonth) {
      units = units.plus(amount.div(point.nav));
      invested = invested.plus(amount);
      lastMonth = month;
    }
    const currentValue = units.mul(point.nav);
    peakValue = Decimal.max(peakValue, currentValue);
    if (peakValue.greaterThan(0)) {
      maximumDrawdown = Math.min(
        maximumDrawdown,
        currentValue.minus(peakValue).div(peakValue).mul(100).toNumber(),
      );
    }
    curve.push({
      date: point.date.toISOString().slice(0, 10),
      invested: invested.toFixed(2),
      value: currentValue.toFixed(2),
    });
  }

  const finalValue = curve.at(-1)?.value ?? "0.00";
  const returnPct = invested.greaterThan(0)
    ? new Decimal(finalValue).minus(invested).div(invested).mul(100)
    : new Decimal(0);

  return {
    curve,
    finalValue,
    maximumDrawdownPct: maximumDrawdown.toFixed(2),
    returnPct: returnPct.toFixed(2),
    totalInvested: invested.toFixed(2),
  };
}
