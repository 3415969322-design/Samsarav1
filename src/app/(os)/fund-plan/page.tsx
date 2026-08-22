import { Trash2 } from "lucide-react";
import { createFundPlanAction, deleteFundPlanAction } from "@/features/funds/actions";
import { formatMoney } from "@/features/funds/format";
import { FundModuleNav } from "@/features/funds/fund-module-nav";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";

export default async function FundPlanPage() {
  const session = await requireSession();
  const plans = await prisma.userFundPlan.findMany({
    include: { allocations: { include: { fund: true } } },
    orderBy: { createdAt: "desc" },
    where: { userId: session.userId },
  });

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="fundPlan.description" titleKey="fundPlan.title" />
      <FundModuleNav />
      <SectionCard>
        <h2 className="text-lg font-semibold">新建定投计划</h2>
        <form action={createFundPlanAction} className="mt-4 grid gap-3 md:grid-cols-2">
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" name="name" placeholder="计划名称" required />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" min="1" name="monthlyAmount" placeholder="每月投入金额" required step="0.01" type="number" />
          <input className="min-h-11 rounded-lg border border-line bg-background px-3" defaultValue="60" min="1" name="investmentCycleMonths" required type="number" />
          <select className="min-h-11 rounded-lg border border-line bg-background px-3" defaultValue="MEDIUM" name="riskPreference">
            <option value="LOW">低风险</option><option value="MEDIUM_LOW">中低风险</option><option value="MEDIUM">中等风险</option><option value="MEDIUM_HIGH">中高风险</option><option value="HIGH">高风险</option>
          </select>
          <Button className="md:col-span-2 md:w-fit" type="submit" variant="primary">创建计划</Button>
        </form>
      </SectionCard>
      {plans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">还没有定投计划。可先建立每月 100 元或 500 元计划。</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <SectionCard key={plan.id}>
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="font-semibold">{plan.name}</h2><p className="mt-1 text-sm text-muted">{plan.investmentCycleMonths} 个月 · {plan.riskPreference}</p></div>
                <form action={deleteFundPlanAction}><input name="id" type="hidden" value={plan.id} /><Button aria-label="删除计划" className="min-h-9 px-3" type="submit" variant="ghost"><Trash2 className="h-4 w-4" /></Button></form>
              </div>
              <p className="mt-5 text-3xl font-semibold">{formatMoney(plan.monthlyAmount.toString())}<span className="ml-1 text-sm font-normal text-muted">/ 月</span></p>
              <div className="mt-4 rounded-xl bg-background p-4 text-sm text-muted">
                {plan.allocations.length === 0 ? "等待 AI 根据风险、周期和市场状态生成基金比例。" : plan.allocations.map((item) => `${item.fund.name} ${(Number(item.targetWeight) * 100).toFixed(0)}%`).join(" · ")}
              </div>
            </SectionCard>
          ))}
        </div>
      )}
    </div>
  );
}
