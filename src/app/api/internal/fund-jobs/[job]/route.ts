import { NextResponse } from "next/server";
import type { FundJobType } from "@/generated/prisma/enums";
import { enqueueFundJob, isAuthorizedFundJobRequest } from "@/lib/funds/jobs";
import { canProcessFundJobInWeb, processFundJob } from "@/lib/funds/processors";

const jobTypes: Record<string, FundJobType> = {
  analyze: "ANALYSIS",
  backtest: "BACKTEST",
  "fund-sync": "FUND_SYNC",
  "market-sync": "MARKET_SYNC",
  "news-sync": "NEWS_SYNC",
  notify: "NOTIFICATION",
  report: "REPORT",
};

async function queue(request: Request, params: Promise<{ job: string }>) {
  if (!isAuthorizedFundJobRequest(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { job } = await params;
  const type = jobTypes[job];

  if (!type) return NextResponse.json({ error: "Unknown fund job." }, { status: 404 });
  const run = await enqueueFundJob(type);

  if (canProcessFundJobInWeb(type) && (run.status === "PENDING" || run.status === "FAILED")) {
    const stats = await processFundJob(run.id, type);
    return NextResponse.json({ id: run.id, processed: true, stats, type });
  }

  return NextResponse.json({ id: run.id, queued: true, status: run.status, type: run.type });
}

export async function GET(request: Request, { params }: { params: Promise<{ job: string }> }) {
  return queue(request, params);
}

export async function POST(request: Request, { params }: { params: Promise<{ job: string }> }) {
  return queue(request, params);
}
