import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  await requireSession();
  const { code } = await params;
  const range = request.nextUrl.searchParams.get("range") ?? "1y";
  const rangeDays = range === "3m" ? 100 : range === "3y" ? 1100 : range === "all" ? 10000 : 370;
  const startDate = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);
  const fund = await prisma.fund.findFirst({
    include: {
      navHistory: {
        orderBy: { tradeDate: "asc" },
        where: { tradeDate: { gte: startDate } },
      },
    },
    where: { active: true, code },
  });

  if (!fund) return NextResponse.json({ error: "Fund not found." }, { status: 404 });

  return NextResponse.json({
    data: fund.navHistory.map((item) => ({
      accumulatedNav: item.accumulatedNav?.toString() ?? null,
      dailyReturnPct: item.dailyReturnPct?.toString() ?? null,
      date: item.tradeDate.toISOString().slice(0, 10),
      unitNav: item.unitNav.toString(),
    })),
    fund: { code: fund.code, market: fund.market, name: fund.name },
  });
}
