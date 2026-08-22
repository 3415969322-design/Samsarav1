import { updateFundNotificationAction } from "@/features/funds/actions";
import { formatDate, readStringRecord } from "@/features/funds/format";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

export default async function FundReportPage() {
  const session = await requireSession();
  const [reports, preference, news] = await Promise.all([
    prisma.dailyFundReport.findMany({ orderBy: { reportDate: "desc" }, take: 10, where: { userId: session.userId } }),
    prisma.notificationPreference.findUnique({ where: { userId: session.userId } }),
    prisma.newsArticle.findMany({ orderBy: { publishedAt: "desc" }, take: 12 }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="fundReport.description" titleKey="fundReport.title" />
      <FundModuleNav />
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.6fr)]">
        <div className="samsara-content-list space-y-4">
          {reports.length === 0 ? <div className="rounded-xl border border-dashed border-line bg-panel/70 p-10 text-center"><p className="font-medium">尚未生成投资日报</p><p className="mt-2 text-sm text-muted">行情、新闻和分析任务完成后，系统会基于真实数据生成日报。</p></div> : reports.map((report) => {
            const risks = readStringRecord(report.riskAlertsJson);
            const recommendations = readStringRecord(report.recommendationsJson);
            return <SectionCard key={report.id}><p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{formatDate(report.reportDate)}</p><h2 className="mt-2 text-xl font-semibold">AI 每日投资日报</h2><div className="mt-5 space-y-4"><div><p className="text-sm font-medium">今日市场</p><p className="mt-1 text-sm leading-6 text-muted">{report.marketSummary}</p></div><div><p className="text-sm font-medium">重要新闻</p><p className="mt-1 text-sm leading-6 text-muted">{report.newsSummary}</p></div><div><p className="text-sm font-medium">我的基金</p><p className="mt-1 text-sm leading-6 text-muted">{report.portfolioSummary}</p></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-background p-4"><p className="text-xs text-muted">风险提醒</p><p className="mt-2 text-sm">{String(risks.summary ?? "暂无高风险提醒")}</p></div><div className="rounded-xl bg-background p-4"><p className="text-xs text-muted">今日建议</p><p className="mt-2 text-sm">{String(recommendations.summary ?? "维持计划，等待更多数据")}</p></div></div></div></SectionCard>;
          })}
        </div>
        <div className="space-y-4">
          <SectionCard>
            <h2 className="font-semibold">邮件提醒</h2>
            <form action={updateFundNotificationAction} className="mt-4 space-y-3">
              <label className="flex min-h-11 items-center gap-3 rounded-lg border border-line bg-background px-3 text-sm"><input defaultChecked={preference?.emailEnabled} name="emailEnabled" type="checkbox" />启用邮件提醒</label>
              <input className="min-h-11 w-full rounded-lg border border-line bg-background px-3" defaultValue={preference?.emailAddress ?? session.email} name="emailAddress" placeholder="接收邮箱" type="email" />
              <div className="grid grid-cols-2 gap-3"><input aria-label="买入评分阈值" className="min-h-11 min-w-0 rounded-lg border border-line bg-background px-3" defaultValue={preference?.minimumBuyScore ?? 80} max="100" min="0" name="minimumBuyScore" type="number" /><input aria-label="卖出风险阈值" className="min-h-11 min-w-0 rounded-lg border border-line bg-background px-3" defaultValue={preference?.minimumSellRisk ?? 80} max="100" min="0" name="minimumSellRisk" type="number" /></div>
              <Button className="w-full" type="submit" variant="primary">保存提醒设置</Button>
            </form>
          </SectionCard>
          <SectionCard>
            <h2 className="font-semibold">最新财经新闻</h2>
            <div className="mt-3 divide-y divide-line">{news.length === 0 ? <p className="py-3 text-sm text-muted">新闻 Provider 尚未同步。</p> : news.map((item) => <a className="block py-3 text-sm hover:text-accent" href={item.url} key={item.id} rel="noreferrer" target="_blank"><span className="line-clamp-2 font-medium">{item.title}</span><span className="mt-1 block text-xs text-muted">{item.source} · {formatDate(item.publishedAt)}</span></a>)}</div>
          </SectionCard>
        </div>
      </section>
    </div>
  );
}
