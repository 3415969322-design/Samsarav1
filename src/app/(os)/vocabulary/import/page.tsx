import Link from "next/link";
import { AlertCircle, CheckCircle2, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { CandidatePreview } from "@/features/vocabulary/candidate-preview";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { VocabularyUploadForm } from "@/features/vocabulary/vocabulary-upload-form";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

function formatSize(value: bigint) {
  return value < 1024 ? `${value} B` : `${(Number(value) / 1024).toFixed(1)} KB`;
}

export default async function VocabularyImportPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; source?: string; status?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const [source, history] = await Promise.all([
    params?.source
      ? prisma.vocabularySource.findFirst({
          include: { candidates: { orderBy: [{ frequency: "desc" }, { term: "asc" }], take: 500 } },
          where: { id: params.source, userId: session.userId },
        })
      : null,
    prisma.vocabularySource.findMany({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true, filename: true, id: true, size: true, status: true, uniqueTermCount: true },
      take: 8,
      where: { userId: session.userId },
    }),
  ]);

  const existingKeys = source
    ? new Set(
        (
          await prisma.vocabularyLexeme.findMany({
            select: { normalizedKey: true },
            where: {
              normalizedKey: { in: source.candidates.map((candidate) => candidate.normalizedKey) },
              userWords: { some: { userId: session.userId } },
            },
          })
        ).map((lexeme) => lexeme.normalizedKey),
      )
    : new Set<string>();

  const error = params?.error ? decodeURIComponent(params.error) : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="vocabulary.importDescription" titleKey="vocabulary.importTitle" />
      <VocabularyModuleNav />

      {error ? (
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error === "missing-file" ? "请选择一个 TXT 文件。" : error === "no-selection" ? "至少选择一个词条后再导入。" : error}</p>
        </div>
      ) : null}
      {params?.status === "duplicate" ? (
        <div className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <p>这份文本已经上传过，已为你打开之前的识别结果，不会重复创建资料。</p>
        </div>
      ) : null}

      {!source ? (
        <SectionCard interactive={false}>
          <h2 className="text-lg font-semibold">上传英文文本</h2>
          <p className="mt-1 text-sm leading-6 text-muted">系统在服务端完成编码识别、文本清洗、词频统计、词形归并和短语提取。</p>
          <div className="mt-5"><VocabularyUploadForm /></div>
        </SectionCard>
      ) : (
        <>
          <SectionCard interactive={false}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><FileText className="h-5 w-5 text-accent" /><h2 className="truncate text-lg font-semibold">{source.filename}</h2></div>
                <p className="mt-2 text-sm text-muted">{formatSize(source.size)} · {source.encoding} · 原始词数 {source.rawTokenCount}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>{source.uniqueTermCount} 个候选</Badge>
                <Badge>{source.phraseCount} 个短语</Badge>
              </div>
            </div>
            <details className="mt-4 rounded-lg border border-line bg-background p-3">
              <summary className="cursor-pointer text-sm font-medium">查看原文片段</summary>
              <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap break-words text-sm leading-6 text-muted">{source.contentText.slice(0, 5000)}</pre>
            </details>
          </SectionCard>

          <SectionCard interactive={false}>
            <div className="mb-4">
              <h2 className="text-lg font-semibold">确认识别结果</h2>
              <p className="mt-1 text-sm leading-6 text-muted">基础词和可能的专有名词默认不选；你可以搜索、筛选并调整选择。</p>
            </div>
            <CandidatePreview
              candidates={source.candidates.map((candidate) => ({ ...candidate, existing: existingKeys.has(candidate.normalizedKey) }))}
              sourceId={source.id}
            />
          </SectionCard>
        </>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">导入记录</h2><Link className="text-sm text-accent" href="/vocabulary/library">打开词库</Link></div>
        {history.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">还没有导入记录。</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {history.map((item) => (
              <Link className="flex min-w-0 items-center justify-between gap-4 rounded-xl border border-line bg-panel p-4 shadow-sm hover:shadow-md" href={`/vocabulary/import?source=${item.id}`} key={item.id}>
                <div className="min-w-0"><p className="truncate font-medium">{item.filename}</p><p className="mt-1 text-xs text-muted">{formatSize(item.size)} · {item.uniqueTermCount} 个候选</p></div>
                <Badge>{item.status === "IMPORTED" ? "已导入" : "待确认"}</Badge>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
