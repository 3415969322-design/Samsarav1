import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { VocabularyReadingView } from "@/features/vocabulary/vocabulary-reading-view";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

export default async function VocabularyReadingPage({
  searchParams,
}: {
  searchParams?: Promise<{ source?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const sources = await prisma.vocabularySource.findMany({ orderBy: { createdAt: "desc" }, select: { filename: true, id: true }, where: { status: "IMPORTED", userId: session.userId } });
  const sourceId = sources.some((source) => source.id === params?.source) ? params?.source : sources[0]?.id;
  const source = sourceId ? await prisma.vocabularySource.findFirst({
    include: { occurrences: { include: { userVocabulary: { include: { lexeme: true } } } } },
    where: { id: sourceId, userId: session.userId },
  }) : null;
  const words = source?.occurrences.flatMap((occurrence) => {
    const item = {
      definition: occurrence.userVocabulary.lexeme.chineseDefinition || occurrence.userVocabulary.lexeme.englishDefinition,
      difficult: occurrence.userVocabulary.difficult,
      mastery: occurrence.userVocabulary.mastery,
      status: occurrence.userVocabulary.status,
    };
    return [{ ...item, term: occurrence.originalForm }, { ...item, term: occurrence.userVocabulary.lexeme.term }];
  }) ?? [];

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader descriptionKey="vocabulary.readingDescription" titleKey="vocabulary.readingTitle" />
      <VocabularyModuleNav />
      {sources.length > 0 ? <div className="flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{sources.map((item) => <Link className={`inline-flex min-h-11 max-w-64 shrink-0 items-center truncate rounded-lg border px-3 text-sm ${item.id === sourceId ? "border-accent/40 bg-accent/10" : "border-line bg-panel text-muted"}`} href={`/vocabulary/reading?source=${item.id}`} key={item.id}>{item.filename}</Link>)}</div> : null}
      {source ? <VocabularyReadingView text={source.contentText} words={words} /> : <div className="rounded-xl border border-dashed border-line bg-panel/70 p-10 text-center"><p className="font-medium">还没有可阅读的原文</p><p className="mt-1 text-sm text-muted">完成一次 TXT 导入后，原文会保留在这里。</p><Link className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/import">导入文本</Link></div>}
    </div>
  );
}
