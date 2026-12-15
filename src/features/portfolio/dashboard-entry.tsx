import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function DashboardPortfolioEntry() {
  return (
    <Link className="dashboard-portfolio-entry group" href="/portfolio">
      <span aria-hidden="true" className="dashboard-portfolio-mark">
        张
      </span>
      <span className="dashboard-portfolio-copy">
        <small>PERSONAL SPACE</small>
        <strong>Hello，张景舜</strong>
        <span>进入个人主页，查看经历、作品与照片故事。</span>
      </span>
      <span className="dashboard-portfolio-open">
        <span>进入</span>
        <ArrowUpRight aria-hidden="true" />
      </span>
    </Link>
  );
}
