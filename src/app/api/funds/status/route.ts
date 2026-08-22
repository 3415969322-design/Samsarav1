import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/server";
import { getFundSystemStatus } from "@/lib/funds/jobs";

export async function GET() {
  await requireSession();
  return NextResponse.json(await getFundSystemStatus());
}
