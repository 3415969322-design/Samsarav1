import { isAuthorizedFundJobRequest } from "@/lib/funds/jobs";
import { runDailyFundPipeline } from "@/lib/funds/daily-pipeline";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isAuthorizedFundJobRequest(request)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const result = await runDailyFundPipeline();
    return Response.json(result, { status: result.ok ? 200 : 500 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Daily fund update failed.", ok: false },
      { status: 500 },
    );
  }
}
