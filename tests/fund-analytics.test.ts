import assert from "node:assert/strict";
import test from "node:test";
import {
  baselineForecast,
  buildFundDecisionGuide,
  calculateFundMetrics,
  calculateMonthlyBacktest,
  scoreFund,
  type FundMetrics,
  type FundScore,
} from "../src/lib/funds/analytics";

function observations(values: number[]) {
  return values.map((nav, index) => ({
    date: new Date(Date.UTC(2025, 0, index + 1)),
    nav,
  }));
}

test("fund metrics and probabilities remain bounded", () => {
  const metrics = calculateFundMetrics(observations(Array.from({ length: 120 }, (_, index) => 1 + index * 0.002)));
  const score = scoreFund(metrics, { sentimentScore: 65 });
  const forecast = baselineForecast(metrics, 30);

  assert.ok(score.buyScore >= 0 && score.buyScore <= 100);
  assert.ok(score.sellRiskScore >= 0 && score.sellRiskScore <= 100);
  assert.ok(forecast.upProbability >= 0 && forecast.upProbability <= 1);
  assert.ok(Math.abs(forecast.upProbability + forecast.downProbability - 1) < 1e-10);
  assert.ok(metrics.historicalPercentile !== null);
});

test("monthly backtest invests once per calendar month", () => {
  const result = calculateMonthlyBacktest({
    monthlyAmount: "500",
    navHistory: [
      { date: new Date("2025-01-02T00:00:00Z"), nav: 1 },
      { date: new Date("2025-01-20T00:00:00Z"), nav: 1.1 },
      { date: new Date("2025-02-03T00:00:00Z"), nav: 1.2 },
      { date: new Date("2025-03-03T00:00:00Z"), nav: 1.3 },
    ],
  });

  assert.equal(result.totalInvested, "1500.00");
  assert.equal(result.curve.length, 4);
  assert.ok(Number(result.finalValue) > 0);
});

const decisionMetrics: FundMetrics = {
  historicalPercentile: 0.42,
  maxDrawdown90dPct: -8,
  return7dPct: 1.2,
  return30dPct: 3.5,
  return90dPct: 8.2,
  trendScore: 68,
  volatility30dPct: 18,
};

function decisionScore(overrides: Partial<FundScore> = {}): FundScore {
  return {
    buyScore: 82,
    factors: [],
    reasons: [],
    sellRiskScore: 34,
    signal: "BUY",
    ...overrides,
  };
}

test("decision guide opens a staged entry window only on a controlled pullback", () => {
  const guide = buildFundDecisionGuide({
    asOf: new Date("2026-07-24T00:00:00Z"),
    latestDailyReturnPct: -1.1,
    metrics: decisionMetrics,
    news: [{
      confidence: 0.8,
      impactScore: 70,
      publishedAt: new Date("2026-07-23T00:00:00Z"),
      rationale: "行业需求改善。",
      sentiment: "POSITIVE",
      source: "official",
      title: "行业数据改善",
      url: "https://example.com/positive",
    }],
    observationCount: 260,
    score: decisionScore(),
  });

  assert.equal(guide.action, "BUY_WINDOW");
  assert.ok(guide.positiveNewsSupport > 0);
  assert.ok(guide.thresholds.singleDayReviewPct > guide.thresholds.entryPullbackPct);
});

test("strong negative news and weak trend override a high buy score", () => {
  const guide = buildFundDecisionGuide({
    asOf: new Date("2026-07-24T00:00:00Z"),
    latestDailyReturnPct: -2.2,
    metrics: { ...decisionMetrics, return7dPct: -6, trendScore: 32 },
    news: [{
      confidence: 0.95,
      impactScore: 85,
      publishedAt: new Date("2026-07-24T00:00:00Z"),
      rationale: "政策风险直接影响相关行业。",
      sentiment: "NEGATIVE",
      source: "official",
      title: "行业政策风险上升",
      url: "https://example.com/negative",
    }],
    observationCount: 260,
    score: decisionScore({ sellRiskScore: 68 }),
  });

  assert.equal(guide.action, "RISK_REVIEW");
  assert.ok(guide.negativeNewsRisk >= 65);
});

test("decision guide refuses a recommendation when NAV history is insufficient", () => {
  const guide = buildFundDecisionGuide({
    latestDailyReturnPct: -1,
    metrics: decisionMetrics,
    news: [],
    observationCount: 12,
    score: decisionScore(),
  });

  assert.equal(guide.action, "DATA_INSUFFICIENT");
  assert.ok(guide.dataWarnings.some((warning) => warning.includes("12")));
});
