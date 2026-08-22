import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  Newspaper,
  ShieldCheck,
  Target,
} from "lucide-react";
import type { FundDecisionGuide, FundMetrics } from "@/lib/funds/analytics";
import { formatDate, formatPercentage } from "@/features/funds/format";
import { Badge } from "@/components/ui/badge";
import { SectionCard } from "@/components/ui/section-card";
import { cn } from "@/lib/utils";

const actionMeta: Record<
  FundDecisionGuide["action"],
  { label: string; tone: string }
> = {
  BUY_WINDOW: {
    label: "可考虑分批入手",
    tone: "border-accent/35 bg-accent/10 text-accent",
  },
  WATCH_BUY: {
    label: "候选 · 等待回撤",
    tone: "border-accent/25 bg-accent/5 text-accent",
  },
  HOLD: {
    label: "继续观察",
    tone: "border-line bg-background text-muted",
  },
  REDUCE_REVIEW: {
    label: "暂停加仓 · 减仓复核",
    tone: "border-danger/25 bg-danger/5 text-danger",
  },
  RISK_REVIEW: {
    label: "高风险 · 退出复核",
    tone: "border-danger/40 bg-danger/10 text-danger",
  },
  DATA_INSUFFICIENT: {
    label: "数据不足",
    tone: "border-line bg-background text-muted",
  },
};

export function FundDecisionPanel({
  code,
  dataCutoff,
  detailed = false,
  fundId,
  guide,
  latestNav,
  metrics,
  name,
}: {
  code: string;
  dataCutoff: Date | null;
  detailed?: boolean;
  fundId: string;
  guide: FundDecisionGuide;
  latestNav: string | null;
  metrics: FundMetrics;
  name: string;
}) {
  const meta = actionMeta[guide.action];

  return (
    <SectionCard className="flex h-full flex-col" interactive={!detailed}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold text-foreground">{name}</h2>
            <span className="text-xs text-muted">{code}</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            数据截止 {formatDate(dataCutoff)} · 结论置信度 {guide.confidence}%
          </p>
        </div>
        <Badge className={cn("shrink-0", meta.tone)}>{meta.label}</Badge>
      </div>

      <div className="mt-4">
        <p className="text-lg font-semibold text-balance">{guide.headline}</p>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">{guide.summary}</p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-y border-line py-4 sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted">买入评分</dt>
          <dd className="mt-1 font-semibold">{guide.buyScore}/100</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">卖出风险</dt>
          <dd className={cn("mt-1 font-semibold", guide.sellRiskScore >= 65 && "text-danger")}>
            {guide.sellRiskScore}/100
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">最新净值 / 日涨跌</dt>
          <dd className="mt-1 font-semibold">
            {latestNav ?? "--"} / {formatPercentage(guide.latestDailyReturnPct)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">负面新闻风险</dt>
          <dd className={cn("mt-1 font-semibold", guide.negativeNewsRisk >= 50 && "text-danger")}>
            {guide.negativeNewsRisk}/100
          </dd>
        </div>
      </dl>

      {detailed ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <section aria-labelledby={`entry-${fundId}`}>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-accent" />
              <h3 className="font-semibold" id={`entry-${fundId}`}>入手条件</h3>
            </div>
            <ul className="mt-3 space-y-3 text-sm leading-6 text-muted">
              {guide.entryConditions.map((condition) => (
                <li className="flex gap-2" key={condition}>
                  <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-accent" />
                  <span>{condition}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby={`risk-${fundId}`}>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger" />
              <h3 className="font-semibold" id={`risk-${fundId}`}>卖出与风控复核线</h3>
            </div>
            <ul className="mt-3 space-y-3 text-sm leading-6 text-muted">
              {guide.riskTriggers.map((trigger) => (
                <li className="flex gap-2" key={trigger}>
                  <ArrowDownToLine className="mt-1 h-4 w-4 shrink-0 text-danger" />
                  <span>{trigger}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg bg-accent/5 p-3">
            <p className="font-medium text-foreground">等待什么时点</p>
            <p className="mt-1 leading-5 text-muted">{guide.entryConditions[1]}</p>
          </div>
          <div className="rounded-lg bg-danger/5 p-3">
            <p className="font-medium text-foreground">什么波动要警惕</p>
            <p className="mt-1 leading-5 text-muted">{guide.riskTriggers[0]}</p>
          </div>
        </div>
      )}

      <div className="mt-5">
        <div className="flex items-center gap-2">
          <Newspaper className="h-4 w-4 text-muted" />
          <h3 className="text-sm font-semibold">最近时事依据</h3>
        </div>
        {guide.newsDrivers.length === 0 ? (
          <p className="mt-2 text-sm text-muted">近 14 天没有已映射到这只基金的新闻，结论不会假装包含新闻判断。</p>
        ) : (
          <div className="mt-2 divide-y divide-line">
            {guide.newsDrivers.slice(0, detailed ? 3 : 1).map((item) => (
              <a
                className="block py-3 text-sm transition-colors duration-150 hover:text-accent"
                href={item.url}
                key={`${item.url}-${item.title}`}
                rel="noreferrer"
                target="_blank"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{item.source}</span>
                  <span>·</span>
                  <span>{formatDate(item.publishedAt)}</span>
                  <span>·</span>
                  <span>影响 {item.impactScore}/100</span>
                </div>
                <p className="mt-1 font-medium text-foreground">{item.title}</p>
                {detailed ? <p className="mt-1 leading-5 text-muted">{item.rationale}</p> : null}
              </a>
            ))}
          </div>
        )}
      </div>

      {detailed ? (
        <div className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <div><p className="text-xs text-muted">7 日收益</p><p className="mt-1 font-medium">{formatPercentage(metrics.return7dPct)}</p></div>
          <div><p className="text-xs text-muted">30 日收益</p><p className="mt-1 font-medium">{formatPercentage(metrics.return30dPct)}</p></div>
          <div><p className="text-xs text-muted">30 日年化波动</p><p className="mt-1 font-medium">{formatPercentage(metrics.volatility30dPct)}</p></div>
        </div>
      ) : (
        <Link
          className="mt-auto pt-4 text-sm font-medium text-accent hover:underline"
          href={`/fund-analysis?fundId=${fundId}`}
        >
          查看完整依据与全部触发线
        </Link>
      )}

      {guide.dataWarnings.length > 0 ? (
        <p className="mt-4 border-t border-line pt-3 text-xs leading-5 text-muted">
          数据限制：{guide.dataWarnings.join("；")}。
        </p>
      ) : null}
    </SectionCard>
  );
}
