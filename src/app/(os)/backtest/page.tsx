import { createFundBacktestAction } from "@/features/funds/actions";
import { FundLineChart } from "@/features/funds/fund-line-chart";
import { formatMoney, readStringRecord } from "@/features/funds/format";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { searchFunds } from "@/lib/funds/queries";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

function asCurve(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const record = readStringRecord(item);
    return typeof record.date === "string" && typeof record.value === "string"
      ? [{ date: record.date, invested: String(record.invested ?? 0), value: record.value }]
      : [];
  });
}

export default async function BacktestPage() {
  const session = await requireSession();
  const [funds, backtests] = await Promise.all([
    searchFunds("", 100),
    prisma.fundBacktest.findMany({ include: { allocations: { include: { fund: true } } }, orderBy: { createdAt: "desc" }, take: 10, where: { userId: session.userId } }),
  ]);
  const latest = backtests[0];
  const result = readStringRecord(latest?.resultJson);
  const curve = asCurve(result.curve);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="fundBacktest.description" titleKey="fundBacktest.title" />
      <FundModuleNav />
      <SectionCard>
        <h2 className="text-lg font-semibold">定投历史回测</h2>
        <p className="mt-1 text-sm text-muted">仅使用数据库中的真实历史净值，按每月首个可用净值执行，不包含申购费、赎回费和税费。</p>
        <form action={createFundBacktestAction} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <select className="min-h-11 min-w-0 rounded-lg border border-line bg-background px-3 xl:col-span-2" name="fundId" required><option value="">选择基金</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.code} {fund.name}</option>)}</select>
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" min="1" name="monthlyAmount" placeholder="每月金额" required step="0.01" type="number" />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" name="startDate" required type="date" />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" name="endDate" required type="date" />
          <Button className="xl:col-span-5 xl:w-fit" type="submit" variant="primary">运行回测</Button>
        </form>
      </SectionCard>
      {latest ? <SectionCard><div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-lg font-semibold">{latest.name}</h2><p className="mt-1 text-sm text-muted">{latest.allocations[0]?.fund.name ?? "基金"}</p></div><span className="text-xs text-muted">{latest.status}</span></div><div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"><div><p className="text-xs text-muted">总投入</p><p className="mt-1 text-xl font-semibold">{formatMoney(String(result.totalInvested ?? ""))}</p></div><div><p className="text-xs text-muted">期末价值</p><p className="mt-1 text-xl font-semibold">{formatMoney(String(result.finalValue ?? ""))}</p></div><div><p className="text-xs text-muted">累计收益率</p><p className="mt-1 text-xl font-semibold">{String(result.returnPct ?? "--")}%</p></div><div><p className="text-xs text-muted">最大回撤</p><p className="mt-1 text-xl font-semibold">{String(result.maximumDrawdownPct ?? "--")}%</p></div></div>{curve.length > 1 ? <div className="mt-5"><FundLineChart ariaLabel="回测收益曲线" series={[{ data: curve.map((item) => [item.date, Number(item.value)]), name: "组合价值" }, { data: curve.map((item) => [item.date, Number(item.invested)]), name: "累计投入" }]} /></div> : null}</SectionCard> : <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">还没有回测记录。需要先同步目标基金的真实历史净值。</div>}
    </div>
  );
}
