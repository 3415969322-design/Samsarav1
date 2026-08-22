import { timingSafeEqual } from "node:crypto";
import type { FundJobType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db/prisma";

function safeEquals(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function isAuthorizedFundJobRequest(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";

  return Boolean(secret && safeEquals(header, `Bearer ${secret}`));
}

export async function enqueueFundJob(type: FundJobType, scheduledFor = new Date()) {
  const dateKey = scheduledFor.toISOString().slice(0, 16);
  const idempotencyKey = `${type}:${dateKey}`;

  return prisma.fundJobRun.upsert({
    create: {
      idempotencyKey,
      scheduledFor,
      status: "PENDING",
      type,
    },
    update: {},
    where: { idempotencyKey },
  });
}

export async function getFundSystemStatus() {
  const [providers, jobs, fundCount, navCount, newsCount] = await Promise.all([
    prisma.dataProviderState.findMany({ orderBy: [{ provider: "asc" }, { dataType: "asc" }] }),
    prisma.fundJobRun.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    prisma.fund.count(),
    prisma.fundNavDaily.count(),
    prisma.newsArticle.count(),
  ]);

  return {
    counts: { funds: fundCount, navPoints: navCount, news: newsCount },
    jobs,
    providers,
  };
}
