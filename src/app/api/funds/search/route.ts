import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/server";
import { searchFunds } from "@/lib/funds/queries";

export async function GET(request: NextRequest) {
  await requireSession();
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const funds = await searchFunds(query, 30);

  return NextResponse.json({
    data: funds.map((fund) => ({
      code: fund.code,
      company: fund.company,
      id: fund.id,
      market: fund.market,
      name: fund.name,
      riskLevel: fund.riskLevel,
      type: fund.type,
    })),
  });
}
