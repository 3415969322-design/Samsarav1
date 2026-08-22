"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function VocabularyEnrichmentRunner({ sourceId }: { sourceId?: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [state, setState] = useState<"idle" | "running" | "done" | "failed">("idle");
  const [processed, setProcessed] = useState(0);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const controller = new AbortController();

    async function run() {
      setState("running");
      let total = 0;
      try {
        for (let batch = 0; batch < 2; batch += 1) {
          const response = await fetch("/api/vocabulary/enrich", {
            body: JSON.stringify({ sourceId }),
            headers: { "Content-Type": "application/json" },
            method: "POST",
            signal: controller.signal,
          });
          if (!response.ok) throw new Error("enrichment failed");
          const result = (await response.json()) as { processed: number; remaining: number };
          total += result.processed;
          setProcessed(total);
          if (result.processed === 0 || result.remaining === 0) break;
        }
        setState("done");
        if (total > 0) router.refresh();
      } catch {
        if (!controller.signal.aborted) setState("failed");
      }
    }

    void run();
    return () => controller.abort();
  }, [router, sourceId]);

  if (state === "idle" || state === "done" && processed === 0) return null;
  return (
    <p className="inline-flex items-center gap-2 text-xs text-muted" role="status">
      <RefreshCw className={`h-3.5 w-3.5 ${state === "running" ? "animate-spin" : ""}`} />
      {state === "running" ? `正在补充词典信息，已处理 ${processed} 项…` : state === "failed" ? "词典服务暂时不可用，可稍后重试。" : `已补充 ${processed} 个词条。`}
    </p>
  );
}
