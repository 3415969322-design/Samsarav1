import Link from "next/link";
import { Activity, Database, Eye, Plus, RefreshCw, ShieldAlert } from "lucide-react";
import { addFundWatchAction, removeFundWatchAction } from "@/features/funds/actions";
import { FundDecisionPanel } from "@/features/funds/fund-decision-panel";
import { formatDate, formatPercentage } from "@/features/funds/format";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { getFundDashboard, searchFunds } from "@/lib/funds/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

export default async function FundPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; status?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const q = params?.q?.trim() ?? "";
  const [dashboard, results] = await Promise.all([
    getFundDashboard(session.userId),
    q ? searchFunds(q) : Promise.resolve([]),
  ]);
  const entryCandidates = dashboard.decisionBoard.filter((item) =>
    item.guide.action === "BUY_WINDOW" || item.guide.action === "WATCH_BUY",
  );
  const riskAlerts = dashboard.decisionBoard.filter((item) =>
    item.guide.action === "RISK_REVIEW" || item.guide.action === "REDUCE_REVIEW",
  );
  const featuredDecisions = [...entryCandidates, ...riskAlerts].slice(0, 4);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        badge={<Badge>AI Fund Manager</Badge>}
        descriptionKey="fund.description"
        titleKey="fund.title"
      />
      <FundModuleNav />

      <section>
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">今日决策</h2>
            <p className="mt-1 text-sm text-muted">先看结论，再核对净值波动、新闻依据与触发条件。</p>
          </div>
          <p className="text-xs text-muted">只对你的关注基金排序 · 不执行自动交易</p>
        </div>
        {dashboard.decisionBoard.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-panel/70 p-8 text-center">
            <ShieldAlert className="mx-auto h-7 w-7 text-muted" />
            <p className="mt-3 font-medium">还没有可分析的关注基金</p>
            <p className="mt-1 text-sm text-muted">先从真实基金目录添加关注，系统才会生成入手排序和卖出风险提醒。</p>
          </div>
        ) : featuredDecisions.length === 0 ? (
          <SectionCard interactive={false}>
            <p className="font-semibold">今天没有满足条件的入手或卖出信号</p>
            <p className="mt-1 text-sm text-muted">
              系统不会为了给出答案而强行推荐。请查看下方关注列表的数据完整性，或等待下一次真实数据同步。
            </p>
          </SectionCard>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {featuredDecisions.map((item) => (
              <FundDecisionPanel
                code={item.fund.code}
                dataCutoff={item.dataCutoff}
                fundId={item.fund.id}
                guide={item.guide}
                key={item.fund.id}
                latestNav={item.latestNav}
                metrics={item.metrics}
                name={item.fund.name}
              />
            ))}
          </div>
        )}
        {dashboard.decisionBoard.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <span>入手候选 {entryCandidates.length} 只</span>
            <span>风险提醒 {riskAlerts.length} 只</span>
            <span>其余基金保持观察或等待数据</span>
          </div>
        ) : null}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SectionCard>
          <Database className="h-5 w-5 text-accent" />
          <p className="mt-3 text-2xl font-semibold">{dashboard.fundCount}</p>
          <p className="text-sm text-muted">真实基金目录</p>
        </SectionCard>
        <SectionCard>
          <Eye className="h-5 w-5 text-accent" />
          <p className="mt-3 text-2xl font-semibold">{dashboard.watchlist.length}</p>
          <p className="text-sm text-muted">正在关注</p>
        </SectionCard>
        <SectionCard>
          <Activity className="h-5 w-5 text-accent" />
          <p className="mt-3 text-2xl font-semibold">{dashboard.holdings.length}</p>
          <p className="text-sm text-muted">持仓基金</p>
        </SectionCard>
        <SectionCard>
          <RefreshCw className="h-5 w-5 text-accent" />
          <p className="mt-3 text-sm font-semibold">
            {formatDate(dashboard.providers[0]?.lastSuccessAt ?? null)}
          </p>
          <p className="mt-1 text-sm text-muted">最近数据同步</p>
        </SectionCard>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">市场环境</h2>
          <span className="text-xs text-muted">最新可用真实数据</span>
        </div>
        {dashboard.market.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-6 text-sm text-muted">市场 Worker 尚未完成首次同步。</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {dashboard.market.map((instrument) => {
              const quote = instrument.quotes[0];
              return (
                <div className="rounded-xl border border-line bg-panel p-4 shadow-sm" key={instrument.id}>
                  <div className="flex items-start justify-between gap-3"><p className="font-medium">{instrument.name}</p><Badge>{instrument.type}</Badge></div>
                  <p className="mt-3 text-2xl font-semibold">{quote?.close.toString() ?? "--"}</p>
                  <p className="mt-1 text-xs text-muted">{formatPercentage(quote?.changePct?.toString() ?? null)} · {formatDate(quote?.tradeDate ?? null)}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <SectionCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">查找真实基金</h2>
            <p className="mt-1 text-sm text-muted">按基金代码、名称或基金公司搜索已同步目录。</p>
          </div>
          <Link className="text-sm font-medium text-accent" href="/fund-analysis">
            查看 AI 分析
          </Link>
        </div>
        <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input
            className="min-h-11 rounded-lg border border-line bg-background px-3 text-base outline-none ring-accent/20 focus:ring-4 sm:text-sm"
            defaultValue={q}
            name="q"
            placeholder="输入基金代码或名称"
          />
          <Button type="submit">搜索</Button>
        </form>
        {q ? (
          <div className="mt-4 divide-y divide-line rounded-xl border border-line">
            {results.length === 0 ? (
              <p className="p-5 text-sm text-muted">没有匹配结果。请先等待行情 Worker 同步真实基金目录。</p>
            ) : (
              results.map((fund) => (
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between" key={fund.id}>
                  <div>
                    <p className="font-medium">{fund.name}</p>
                    <p className="mt-1 text-xs text-muted">{fund.code} · {fund.type} · {fund.company ?? "基金公司待同步"}</p>
                  </div>
                  <form action={addFundWatchAction}>
                    <input name="fundId" type="hidden" value={fund.id} />
                    <Button type="submit" variant="primary"><Plus className="mr-2 h-4 w-4" />关注</Button>
                  </form>
                </div>
              ))
            )}
          </div>
        ) : null}
      </SectionCard>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">我的关注</h2>
          <span className="text-xs text-muted">数据仅供辅助决策</span>
        </div>
        {dashboard.watchlist.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-panel/70 p-8 text-center">
            <ShieldAlert className="mx-auto h-7 w-7 text-muted" />
            <p className="mt-3 font-medium">还没有关注基金</p>
            <p className="mt-1 text-sm text-muted">同步完成后搜索真实基金并加入关注列表。</p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {dashboard.watchlist.map(({ fund }) => {
              const latest = fund.navHistory[0];
              const analysis = fund.analyses[0];
              return (
                <SectionCard key={fund.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{fund.name}</p>
                      <p className="mt-1 text-xs text-muted">{fund.code} · {fund.type}</p>
                    </div>
                    <form action={removeFundWatchAction}>
                      <input name="fundId" type="hidden" value={fund.id} />
                      <Button className="min-h-9 px-3" type="submit" variant="ghost">取消关注</Button>
                    </form>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-background p-4">
                    <div><p className="text-xs text-muted">最新净值</p><p className="mt-1 font-semibold">{latest?.unitNav.toString() ?? "--"}</p></div>
                    <div><p className="text-xs text-muted">日涨跌</p><p className="mt-1 font-semibold">{formatPercentage(latest?.dailyReturnPct?.toString() ?? null)}</p></div>
                    <div><p className="text-xs text-muted">买入评分</p><p className="mt-1 font-semibold">{analysis ? `${analysis.buyScore}/100` : "待分析"}</p></div>
                  </div>
                </SectionCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
