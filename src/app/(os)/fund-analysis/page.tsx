import {
  baselineForecast,
  buildFundDecisionGuide,
  calculateFundMetrics,
  scoreFund,
  type FundDecisionNews,
} from "@/lib/funds/analytics";
import { FundDecisionPanel } from "@/features/funds/fund-decision-panel";
import { formatDate, formatPercentage } from "@/features/funds/format";
import { FundLineChart } from "@/features/funds/fund-line-chart";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

const horizons = [7, 30, 90] as const;

export default async function FundAnalysisPage({
  searchParams,
}: {
  searchParams?: Promise<{ fundId?: string }>;
}) {
  const session = await requireSession();
  const requestedFundId = (await searchParams)?.fundId;
  const watchlist = await prisma.userFundWatch.findMany({
    include: { fund: true },
    orderBy: { createdAt: "desc" },
    where: { userId: session.userId },
  });
  const fundId = watchlist.some((item) => item.fundId === requestedFundId)
    ? requestedFundId
    : watchlist[0]?.fundId;
  const fund = fundId
    ? await prisma.fund.findFirst({
        include: {
          analyses: { orderBy: { asOfDate: "desc" }, take: 1 },
          forecasts: { include: { evaluation: true }, orderBy: { asOfDate: "desc" }, take: 30 },
          navHistory: { orderBy: { tradeDate: "asc" }, take: 400 },
          newsImpacts: {
            include: { article: true },
            orderBy: { article: { publishedAt: "desc" } },
            take: 8,
          },
        },
        where: { id: fundId },
      })
    : null;

  const observations = fund?.navHistory.map((item) => ({
    date: item.tradeDate,
    nav: Number(item.unitNav.toString()),
  })) ?? [];
  const metrics = observations.length > 1 ? calculateFundMetrics(observations) : null;
  const baseline = metrics ? scoreFund(metrics) : null;
  const persistedAnalysis = fund?.analyses[0];
  const evaluations = fund?.forecasts.flatMap((forecast) => forecast.evaluation ? [forecast.evaluation] : []) ?? [];
  const latestNav = fund?.navHistory.at(-1) ?? null;
  const decisionNews: FundDecisionNews[] = fund?.newsImpacts.map((impact) => ({
    confidence: Number(impact.confidence.toString()),
    impactScore: impact.impactScore,
    publishedAt: impact.article.publishedAt,
    rationale: impact.rationale,
    sentiment: impact.sentiment,
    source: impact.article.source,
    title: impact.article.title,
    url: impact.article.url,
  })) ?? [];
  const decisionGuide = metrics
    ? buildFundDecisionGuide({
        latestDailyReturnPct: latestNav?.dailyReturnPct === null || latestNav?.dailyReturnPct === undefined
          ? null
          : Number(latestNav.dailyReturnPct.toString()),
        metrics,
        news: decisionNews,
        observationCount: observations.length,
      })
    : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="fundAnalysis.description" titleKey="fundAnalysis.title" />
      <FundModuleNav />
      {watchlist.length > 0 ? (
        <form className="flex gap-3 overflow-x-auto rounded-xl border border-line bg-panel p-3">
          <select className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-background px-3" defaultValue={fundId} name="fundId">
            {watchlist.map((item) => <option key={item.fundId} value={item.fundId}>{item.fund.code} {item.fund.name}</option>)}
          </select>
          <button className="min-h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" type="submit">查看</button>
        </form>
      ) : null}

      {!fund ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center"><p className="font-medium">请先关注基金</p><p className="mt-2 text-sm text-muted">AI 分析只使用你关注的真实基金和已同步历史净值。</p></div>
      ) : (
        <>
          <SectionCard>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-semibold">{fund.name}</h2><Badge>{fund.code}</Badge></div><p className="mt-2 text-sm text-muted">数据截止 {formatDate(fund.navHistory.at(-1)?.tradeDate ?? null)}</p></div>
              <Badge>{persistedAnalysis ? "AI 分析记录" : "透明基线分析"}</Badge>
            </div>
            {observations.length > 1 ? <div className="mt-5"><FundLineChart ariaLabel={`${fund.name}净值走势`} series={[{ data: observations.map((item) => [item.date.toISOString().slice(0, 10), item.nav]), name: "单位净值" }]} /></div> : <p className="mt-5 rounded-xl bg-background p-5 text-sm text-muted">历史净值不足，等待真实数据同步。</p>}
          </SectionCard>

          {metrics && decisionGuide ? (
            <FundDecisionPanel
              code={fund.code}
              dataCutoff={latestNav?.tradeDate ?? null}
              detailed
              fundId={fund.id}
              guide={decisionGuide}
              latestNav={latestNav?.unitNav.toString() ?? null}
              metrics={metrics}
              name={fund.name}
            />
          ) : null}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SectionCard><p className="text-sm text-muted">买入机会评分</p><p className="mt-2 text-3xl font-semibold">{decisionGuide?.buyScore ?? persistedAnalysis?.buyScore ?? baseline?.buyScore ?? "--"}<span className="text-sm text-muted">/100</span></p></SectionCard>
            <SectionCard><p className="text-sm text-muted">卖出风险评分</p><p className="mt-2 text-3xl font-semibold">{decisionGuide?.sellRiskScore ?? persistedAnalysis?.sellRiskScore ?? baseline?.sellRiskScore ?? "--"}<span className="text-sm text-muted">/100</span></p></SectionCard>
            <SectionCard><p className="text-sm text-muted">近 30 日收益</p><p className="mt-2 text-3xl font-semibold">{formatPercentage(metrics?.return30dPct ?? null)}</p></SectionCard>
            <SectionCard><p className="text-sm text-muted">近 90 日最大回撤</p><p className="mt-2 text-3xl font-semibold">{formatPercentage(metrics?.maxDrawdown90dPct ?? null)}</p></SectionCard>
          </section>

          <SectionCard>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div><h2 className="text-lg font-semibold">预测复盘</h2><p className="mt-1 text-sm text-muted">到期预测会自动与实际净值比较。</p></div>
              <p className="text-2xl font-semibold">{evaluations.length > 0 ? `${Math.round(evaluations.filter((item) => item.directionCorrect).length / evaluations.length * 100)}%` : "--"}<span className="ml-1 text-xs font-normal text-muted">方向命中率 / {evaluations.length} 次</span></p>
            </div>
          </SectionCard>

          <SectionCard>
            <h2 className="text-lg font-semibold">概率趋势</h2>
            <p className="mt-1 text-sm text-muted">概率由历史净值特征计算，AI 仅解释结果；这不是收益保证。</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {horizons.map((days) => {
                const stored = fund.forecasts.find((item) => item.horizon === `DAY_${days}`);
                const forecast = stored ? { confidence: Number(stored.confidence), downProbability: Number(stored.downProbability), expectedHighPct: stored.expectedHighPct === null ? null : Number(stored.expectedHighPct), expectedLowPct: stored.expectedLowPct === null ? null : Number(stored.expectedLowPct), upProbability: Number(stored.upProbability) } : metrics ? baselineForecast(metrics, days) : null;
                const range = forecast?.expectedLowPct === null || forecast?.expectedHighPct === null || forecast === null ? "--" : `${forecast.expectedLowPct.toFixed(1)}% ~ ${forecast.expectedHighPct.toFixed(1)}%`;
                return <div className="rounded-xl border border-line bg-background p-4" key={days}><p className="text-sm font-medium">未来 {days} 天</p><p className="mt-3 text-2xl font-semibold">{forecast ? `${(forecast.upProbability * 100).toFixed(0)}%` : "--"}</p><p className="text-xs text-muted">上涨概率</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${forecast ? forecast.upProbability * 100 : 0}%` }} /></div><p className="mt-3 text-xs text-muted">预计区间 {range}</p></div>;
              })}
            </div>
          </SectionCard>

          <SectionCard>
            <h2 className="text-lg font-semibold">分析依据</h2>
            <div className="mt-4 space-y-3 text-sm text-muted">
              {(persistedAnalysis?.summary.split("；") ?? baseline?.reasons ?? ["暂无足够分析数据"]).map((reason) => <p className="rounded-xl bg-background p-3" key={reason}>{reason}</p>)}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
