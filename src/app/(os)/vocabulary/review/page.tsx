import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { getVocabularyReviewQueue } from "@/features/vocabulary/queries";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { VocabularyReviewCard } from "@/features/vocabulary/vocabulary-review-card";
import { requireSession } from "@/lib/auth/server";

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export default async function VocabularyReviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ reviewed?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const { queue, settings } = await getVocabularyReviewQueue(session.userId);
  const reviewWords = queue.map((word) => ({
    audio: settings.pronunciation === "UK" ? word.lexeme.audioUk : word.lexeme.audioUs,
    context: word.occurrences[0]?.context ?? "",
    definition: settings.showChinese
      ? word.lexeme.chineseDefinition || word.lexeme.englishDefinition
      : word.lexeme.englishDefinition,
    examples: stringList(word.lexeme.examplesJson),
    id: word.id,
    memoryHint: word.lexeme.memoryHint,
    note: word.personalNote,
    partsOfSpeech: stringList(word.lexeme.partsOfSpeech),
    phonetic: settings.pronunciation === "UK" ? word.lexeme.phoneticUk : word.lexeme.phoneticUs,
    term: word.lexeme.term,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        badge={<Badge>{queue.length} 个待学习</Badge>}
        descriptionKey="vocabulary.reviewDescription"
        titleKey="vocabulary.reviewTitle"
      />
      <VocabularyModuleNav />
      {params?.reviewed ? <p className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 p-3 text-sm"><CheckCircle2 className="h-4 w-4 text-accent" />学习进度已保存，所有设备刷新后都会同步。</p> : null}

      {reviewWords.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
            <span>今日上限：新词 {settings.dailyNewWords} · 复习 {settings.dailyReviewLimit}</span>
            <Link className="text-accent" href="/vocabulary/settings">调整计划</Link>
          </div>
          <VocabularyReviewCard words={reviewWords} />
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-panel/70 p-10 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-accent" />
          <h2 className="mt-4 text-xl font-semibold">今天的学习已完成</h2>
          <p className="mt-2 text-sm leading-6 text-muted">没有到期词汇。你可以进入测试巩固，或导入新的英文文本。</p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/test">进入测试</Link>
            <Link className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-sm font-medium" href="/vocabulary/import">导入文本</Link>
          </div>
        </div>
      )}
    </div>
  );
}
