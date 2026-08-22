import { z } from "zod";
import { aiService } from "@/lib/ai/service";
import { getPrompt } from "@/lib/ai/prompts";

const reportSchema = z.object({
  marketSummary: z.string().min(1),
  newsSummary: z.string().min(1),
  portfolioSummary: z.string().min(1),
  recommendationSummary: z.string().min(1),
  riskSummary: z.string().min(1),
});

const newsImpactSchema = z.array(z.object({
  confidence: z.number().min(0).max(1),
  fundCode: z.string().min(1),
  impactScore: z.number().int().min(0).max(100),
  rationale: z.string().min(1).max(500),
  sentiment: z.enum(["POSITIVE", "NEUTRAL", "NEGATIVE"]),
}));

const fundExplanationSchema = z.object({
  reasons: z.array(z.string().min(1).max(300)).min(1).max(8),
  summary: z.string().min(1).max(1000),
});

export type FundReportInput = {
  analyses: unknown[];
  holdings: unknown[];
  market: unknown[];
  news: unknown[];
};

export type FinancialNewsInput = {
  article: { summary: string | null; title: string };
  funds: Array<{ code: string; name: string; type: string }>;
};

export type FundExplanationInput = {
  code: string;
  evidence: unknown;
  name: string;
  scores: { buyScore: number; sellRiskScore: number; signal: string };
};

function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);

  return JSON.parse(candidate) as unknown;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function deterministicReport(input: FundReportInput) {
  const analyses = input.analyses.flatMap((value) => {
    const item = asRecord(value);
    const name = readString(item.name);
    const code = readString(item.code);
    const buyScore = readNumber(item.buyScore);
    const sellRiskScore = readNumber(item.sellRiskScore);
    const signal = readString(item.signal);

    return name && code && buyScore !== null && sellRiskScore !== null
      ? [{ buyScore, code, name, sellRiskScore, signal }]
      : [];
  });
  const buyCandidate = analyses
    .filter((item) => item.sellRiskScore < 65 && item.signal !== "SELL")
    .sort((left, right) => right.buyScore - left.buyScore)[0];
  const riskCandidate = [...analyses]
    .sort((left, right) => right.sellRiskScore - left.sellRiskScore)[0];
  const relatedNews = input.news.flatMap((value) => {
    const item = asRecord(value);
    const title = readString(item.title);
    const impacts = Array.isArray(item.impacts) ? item.impacts : [];

    return title && impacts.length > 0 ? [{ impacts: impacts.length, title }] : [];
  });

  return {
    marketSummary:
      input.market.length > 0
        ? `已更新 ${input.market.length} 项市场指标。请结合各指标最近更新时间判断有效性。`
        : "市场指标尚未完成同步。",
    newsSummary:
      relatedNews.length > 0
        ? `已将 ${relatedNews.length} 条资讯映射到关注基金。重点核对：${relatedNews.slice(0, 2).map((item) => item.title).join("；")}。`
        : input.news.length > 0
          ? `已收录 ${input.news.length} 条财经资讯，但暂时没有与关注基金建立可靠关联。`
        : "今日暂无已同步财经资讯。",
    portfolioSummary:
      input.holdings.length > 0
        ? `当前追踪 ${input.holdings.length} 项实际持仓，价值和收益按最新可用净值计算。`
        : "当前没有已记录持仓。",
    recommendationSummary:
      buyCandidate
        ? `${buyCandidate.name}（${buyCandidate.code}）当前买入评分最高，为 ${buyCandidate.buyScore}/100；将其列为优先观察候选，并在分析页核对回撤窗口和新闻证据后再决定是否分批入手。`
        : "分析样本不足，暂不调整定投计划。",
    riskSummary:
      riskCandidate && riskCandidate.sellRiskScore >= 65
        ? `${riskCandidate.name}（${riskCandidate.code}）卖出风险 ${riskCandidate.sellRiskScore}/100，先暂停加仓，并按分析页的单日跌幅、7 日趋势和负面新闻触发线复核减仓。基金净值可能滞后，交易前核对公告和最新确认净值。`
        : "当前没有达到 65/100 的卖出风险提醒。概率和评分仅用于辅助决策，交易前仍需核对基金公告和最新确认净值。",
  };
}

const themes = ["科技", "半导体", "人工智能", "黄金", "原油", "油气", "银行", "证券", "医药", "医疗", "新能源", "消费", "军工", "债券", "纳斯达克", "美国"];
const positiveWords = ["增长", "利好", "上调", "降息", "回暖", "突破", "增持", "改善"];
const negativeWords = ["下跌", "利空", "下调", "加息", "衰退", "风险", "减持", "恶化"];

function deterministicNewsImpacts(input: FinancialNewsInput) {
  const text = `${input.article.title} ${input.article.summary ?? ""}`;
  const positive = positiveWords.filter((word) => text.includes(word)).length;
  const negative = negativeWords.filter((word) => text.includes(word)).length;
  const sentiment = positive > negative ? "POSITIVE" : negative > positive ? "NEGATIVE" : "NEUTRAL";

  return input.funds.flatMap((fund) => {
    const matchedThemes = themes.filter((theme) => text.includes(theme) && fund.name.includes(theme));
    const codeMatched = text.includes(fund.code);
    if (!codeMatched && matchedThemes.length === 0) return [];
    const confidence = codeMatched ? 0.85 : Math.min(0.75, 0.45 + matchedThemes.length * 0.1);

    return [{
      confidence,
      fundCode: fund.code,
      impactScore: Math.min(100, 35 + matchedThemes.length * 15 + (codeMatched ? 25 : 0)),
      rationale: codeMatched ? "新闻直接提及该基金代码。" : `新闻与基金共同涉及：${matchedThemes.join("、")}。`,
      sentiment,
    }];
  });
}

export async function analyzeFinancialNews(input: FinancialNewsInput) {
  const allowedCodes = new Set(input.funds.map((fund) => fund.code));
  const fallback = deterministicNewsImpacts(input);

  if (aiService.providerName === "local") {
    return { impacts: fallback, model: "fund-news-rules-v1", provider: "local-rules" };
  }

  try {
    const response = await aiService.complete({
      messages: [{ content: JSON.stringify(input), role: "user" }],
      systemPrompt: `${getPrompt("analyzeFinancialNews").systemPrompt}\nReturn only a JSON array. Each item must contain fundCode, sentiment (POSITIVE, NEUTRAL, or NEGATIVE), impactScore (0-100), confidence (0-1), and rationale. Omit funds without a defensible connection.`,
      temperature: 0.1,
    });
    const impacts = newsImpactSchema.parse(extractJson(response.content)).filter((item) => allowedCodes.has(item.fundCode));

    return { impacts, model: response.model, provider: response.provider };
  } catch {
    return { impacts: fallback, model: "fund-news-rules-v1", provider: "local-rules" };
  }
}

export async function explainFundAnalysis(input: FundExplanationInput) {
  const evidenceRecord = input.evidence as { reasons?: unknown };
  const fallbackReasons = Array.isArray(evidenceRecord.reasons)
    ? evidenceRecord.reasons.filter((item): item is string => typeof item === "string")
    : [];
  const fallback = {
    reasons: fallbackReasons.length > 0 ? fallbackReasons : ["当前可用证据不足，未给出扩展解释。"],
    summary: fallbackReasons.join("；") || "当前可用证据不足，维持观察。",
  };

  if (aiService.providerName === "local") {
    return { explanation: fallback, model: "fund-explanation-rules-v1", provider: "local-rules" };
  }

  try {
    const response = await aiService.complete({
      messages: [{ content: JSON.stringify(input), role: "user" }],
      systemPrompt: `${getPrompt("analyzeFund").systemPrompt}\nReturn only JSON with a concise summary string and a reasons string array. Do not change or recalculate the supplied scores.`,
      temperature: 0.1,
    });
    const explanation = fundExplanationSchema.parse(extractJson(response.content));

    return { explanation, model: response.model, provider: response.provider };
  } catch {
    return { explanation: fallback, model: "fund-explanation-rules-v1", provider: "local-rules" };
  }
}

export async function generateFundReport(input: FundReportInput) {
  const fallback = deterministicReport(input);

  if (aiService.providerName === "local") {
    return { model: "fund-report-rules-v1", provider: "local-rules", report: fallback };
  }

  try {
    const response = await aiService.complete({
      messages: [{ content: JSON.stringify(input), role: "user" }],
      systemPrompt: getPrompt("generateFundReport").systemPrompt,
      temperature: 0.15,
    });
    const report = reportSchema.parse(extractJson(response.content));

    return { model: response.model, provider: response.provider, report };
  } catch {
    return { model: "fund-report-rules-v1", provider: "local-rules", report: fallback };
  }
}
