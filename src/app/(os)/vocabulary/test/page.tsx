import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { VocabularyTestCard } from "@/features/vocabulary/vocabulary-test-card";
import type { VocabularyReviewMode } from "@/features/vocabulary/types";
import { vocabularyReviewModes } from "@/features/vocabulary/types";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

function modeLabel(mode: VocabularyReviewMode) {
  if (mode === "EN_TO_DEFINITION") return "看英文选释义";
  if (mode === "DEFINITION_TO_EN") return "看释义选英文";
  return "拼写测试";
}

function definition(word: { lexeme: { chineseDefinition: string | null; englishDefinition: string | null }; occurrences: { context: string }[] }) {
  return word.lexeme.chineseDefinition || word.lexeme.englishDefinition || word.occurrences[0]?.context || "根据原文语境选择正确词条";
}

export default async function VocabularyTestPage({
  searchParams,
}: {
  searchParams?: Promise<{ expected?: string; mode?: string; result?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const mode = vocabularyReviewModes.includes(params?.mode as VocabularyReviewMode)
    ? (params?.mode as VocabularyReviewMode)
    : "EN_TO_DEFINITION";
  const words = await prisma.userVocabulary.findMany({
    include: { lexeme: true, occurrences: { orderBy: { frequency: "desc" }, take: 1 } },
    orderBy: [{ updatedAt: "asc" }, { createdAt: "asc" }],
    take: 8,
    where: { userId: session.userId },
  });
  const current = words[0];
  const options = current
    ? words.slice(0, 4).map((word) =>
        mode === "EN_TO_DEFINITION"
          ? { label: definition(word), value: word.id }
          : { label: word.lexeme.term, value: word.lexeme.lemma },
      )
    : [];
  const context = current?.occurrences[0]?.context ?? "";
  const escapedTerm = current?.lexeme.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") ?? "";
  const spellingPrompt = current
    ? context.replace(new RegExp(`\\b${escapedTerm}\\b`, "gi"), "________") || `请拼写：${definition(current)}`
    : "";
  const prompt = current
    ? mode === "EN_TO_DEFINITION"
      ? current.lexeme.term
      : mode === "DEFINITION_TO_EN"
        ? definition(current)
        : spellingPrompt
    : "";

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader badge={<Badge>3 种题型</Badge>} descriptionKey="vocabulary.testDescription" titleKey="vocabulary.testTitle" />
      <VocabularyModuleNav />

      <nav aria-label="测试类型" className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {vocabularyReviewModes.map((item) => <Link className={`inline-flex min-h-11 shrink-0 items-center rounded-lg border px-3 text-sm font-medium ${mode === item ? "border-accent/40 bg-accent/10" : "border-line bg-panel text-muted"}`} href={`/vocabulary/test?mode=${item}`} key={item}>{modeLabel(item)}</Link>)}
      </nav>

      {params?.result ? (
        <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${params.result === "correct" ? "border-accent/30 bg-accent/5" : "border-danger/30 bg-danger/5"}`}>
          {params.result === "correct" ? <CheckCircle2 className="h-5 w-5 shrink-0 text-accent" /> : <AlertCircle className="h-5 w-5 shrink-0 text-danger" />}
          <p>{params.result === "correct" ? "回答正确，复习计划已更新。" : `回答错误，正确答案是 ${params.expected ?? "--"}，该词会更早再次出现。`}</p>
        </div>
      ) : null}

      {current ? (
        <VocabularyTestCard mode={mode} options={options} prompt={prompt} userVocabularyId={current.id} />
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-panel/70 p-10 text-center">
          <p className="font-medium">词库还是空的</p>
          <p className="mt-1 text-sm text-muted">先导入一份 TXT 文件，再开始测试。</p>
          <Link className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/import">导入文本</Link>
        </div>
      )}
    </div>
  );
}
