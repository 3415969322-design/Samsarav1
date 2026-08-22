import type { FundJobType } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { syncEastmoneyFinancialNews, syncMonitoredFundNav } from "@/lib/funds/eastmoney-sync";
import { processAnalysis, processNotifications, processReports } from "@/lib/funds/processors";

const staleRunMs = 30 * 60 * 1000;

function dayKey(value = new Date()) {
  return value.toISOString().slice(0, 10);
}

async function runTrackedStage<T>(type: FundJobType, handler: () => Promise<T>) {
  const now = new Date();
  const idempotencyKey = `daily:${type}:${dayKey(now)}`;
  const run = await prisma.fundJobRun.upsert({
    create: { idempotencyKey, scheduledFor: now, status: "PENDING", type },
    update: {},
    where: { idempotencyKey },
  });

  if (run.status === "COMPLETED") return { skipped: "already-completed", stats: run.statsJson };
  const staleBefore = new Date(now.getTime() - staleRunMs);
  const claim = await prisma.fundJobRun.updateMany({
    data: {
      attempts: { increment: 1 },
      errorMessage: null,
      finishedAt: null,
      startedAt: now,
      status: "RUNNING",
    },
    where: {
      id: run.id,
      OR: [
        { status: { in: ["PENDING", "FAILED"] } },
        { startedAt: { lt: staleBefore }, status: "RUNNING" },
      ],
    },
  });
  if (claim.count === 0) return { skipped: "already-running" };

  try {
    const stats = await handler();
    await prisma.fundJobRun.update({
      data: { finishedAt: new Date(), statsJson: stats as Prisma.InputJsonValue, status: "COMPLETED" },
      where: { id: run.id },
    });
    return { stats };
  } catch (error) {
    await prisma.fundJobRun.update({
      data: {
        errorMessage: error instanceof Error ? error.message.slice(0, 4000) : "Fund daily stage failed.",
        finishedAt: new Date(),
        status: "FAILED",
      },
      where: { id: run.id },
    });
    throw error;
  }
}

export async function runDailyFundPipeline() {
  const errors: Array<{ error: string; stage: string }> = [];
  const safely = async <T>(stage: string, handler: () => Promise<T>) => {
    try {
      return await handler();
    } catch (error) {
      errors.push({ error: error instanceof Error ? error.message : "Unknown daily pipeline error", stage });
      return null;
    }
  };

  const fundSync = await safely("fundSync", () => runTrackedStage("FUND_SYNC", syncMonitoredFundNav));
  const newsSync = await safely("newsSync", () => runTrackedStage("NEWS_SYNC", syncEastmoneyFinancialNews));
  const analysis = await safely("analysis", () => runTrackedStage("ANALYSIS", processAnalysis));
  const report = await safely("report", () => runTrackedStage("REPORT", processReports));
  const notification = await safely("notification", () => runTrackedStage("NOTIFICATION", processNotifications));

  return { analysis, errors, fundSync, newsSync, notification, ok: errors.length === 0, report, runDate: dayKey() };
}
