import Link from "next/link";

const links = [
  ["/fund", "基金总览"],
  ["/fund-plan", "定投计划"],
  ["/my-assets", "我的资产"],
  ["/fund-analysis", "AI 分析"],
  ["/fund-report", "投资日报"],
  ["/backtest", "策略回测"],
] as const;

export function FundModuleNav() {
  return (
    <nav aria-label="基金模块" className="flex gap-2 overflow-x-auto pb-1">
      {links.map(([href, label]) => (
        <Link
          className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-line bg-panel px-3 text-sm font-medium text-muted transition-colors hover:border-accent/40 hover:text-foreground"
          href={href}
          key={href}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
