import { deletePortfolioTransactionAction, recordPortfolioTransactionAction } from "@/features/funds/actions";
import { formatDate, formatMoney, formatPercentage } from "@/features/funds/format";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { getPortfolioHoldings, searchFunds } from "@/lib/funds/queries";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

export default async function MyAssetsPage({ searchParams }: { searchParams?: Promise<{ q?: string }> }) {
  const session = await requireSession();
  const q = (await searchParams)?.q?.trim() ?? "";
  const [holdings, funds, transactions] = await Promise.all([
    getPortfolioHoldings(session.userId),
    searchFunds(q, 100),
    prisma.portfolioTransaction.findMany({ include: { fund: true }, orderBy: { tradeDate: "desc" }, take: 30, where: { userId: session.userId } }),
  ]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="fundAssets.description" titleKey="fundAssets.title" />
      <FundModuleNav />
      <SectionCard>
        <h2 className="text-lg font-semibold">记录真实交易</h2>
        <p className="mt-1 text-sm text-muted">买入时优先使用交易日期对应净值计算份额；若净值尚未同步，请填写确认份额。</p>
        <form action={recordPortfolioTransactionAction} className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <select className="min-h-11 min-w-0 rounded-lg border border-line bg-background px-3" name="fundId" required>
            <option value="">选择基金</option>{funds.map((fund) => <option key={fund.id} value={fund.id}>{fund.code} {fund.name}</option>)}
          </select>
          <select className="min-h-11 rounded-lg border border-line bg-background px-3" defaultValue="BUY" name="type"><option value="BUY">买入</option><option value="SELL">卖出</option><option value="DIVIDEND">分红</option><option value="FEE">费用</option></select>
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" defaultValue={new Date().toISOString().slice(0, 10)} name="tradeDate" required type="date" />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" min="0" name="amount" placeholder="交易金额" required step="0.01" type="number" />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" min="0" name="units" placeholder="确认份额（可选）" step="0.00000001" type="number" />
          <Button type="submit" variant="primary">保存交易</Button>
        </form>
      </SectionCard>
      <section className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {holdings.length === 0 ? <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted lg:col-span-2 xl:col-span-3">还没有持仓。记录第一笔真实买入后，这里会按最新净值计算盈亏。</div> : holdings.map((holding) => (
          <SectionCard key={holding.fundId}>
            <p className="font-semibold">{holding.name}</p><p className="mt-1 text-xs text-muted">{holding.code} · {holding.units} 份</p>
            <div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted">当前价值</p><p className="mt-1 text-lg font-semibold">{formatMoney(holding.currentValue)}</p></div><div><p className="text-xs text-muted">累计盈亏</p><p className="mt-1 text-lg font-semibold">{formatMoney(holding.profitLoss)}</p></div></div>
            <p className="mt-3 text-sm text-muted">成本 {formatMoney(holding.cost)} · 收益率 {formatPercentage(holding.profitLossPct)}</p>
          </SectionCard>
        ))}
      </section>
      <SectionCard>
        <h2 className="text-lg font-semibold">最近交易</h2>
        <div className="mt-4 divide-y divide-line">
          {transactions.length === 0 ? <p className="py-4 text-sm text-muted">暂无交易记录。</p> : transactions.map((item) => (
            <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between" key={item.id}><div><p className="text-sm font-medium">{item.fund.name} · {item.type}</p><p className="mt-1 text-xs text-muted">{formatDate(item.tradeDate)} · {formatMoney(item.amount.toString())}</p></div><form action={deletePortfolioTransactionAction}><input name="id" type="hidden" value={item.id} /><Button className="min-h-9" type="submit" variant="ghost">删除</Button></form></div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
