import Link from "next/link";
import { BookOpenText, Flag, Heart, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SectionCard } from "@/components/ui/section-card";
import { enrichVocabularyAction, updateVocabularyWordAction } from "@/features/vocabulary/actions";
import { getVocabularyLibrary } from "@/features/vocabulary/queries";
import { VocabularyEnrichmentRunner } from "@/features/vocabulary/vocabulary-enrichment-runner";
import { VocabularyModuleNav } from "@/features/vocabulary/vocabulary-module-nav";
import { requireSession } from "@/lib/auth/server";

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

const statuses = [
  ["", "全部"],
  ["NEW", "新词"],
  ["LEARNING", "学习中"],
  ["REVIEW", "复习中"],
  ["MASTERED", "已掌握"],
] as const;

export default async function VocabularyLibraryPage({
  searchParams,
}: {
  searchParams?: Promise<{ enriched?: string; imported?: string; q?: string; source?: string; status?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const { sources, words } = await getVocabularyLibrary(session.userId, params ?? {});

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        actions={<Link className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground" href="/vocabulary/import">导入文本</Link>}
        descriptionKey="vocabulary.libraryDescription"
        titleKey="vocabulary.libraryTitle"
      />
      <VocabularyModuleNav />

      {params?.imported ? <p className="rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">已导入 {params.imported} 个词条，词典信息会在后台分批补充。</p> : null}
      <VocabularyEnrichmentRunner sourceId={params?.source} />

      <SectionCard interactive={false}>
        <form className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative min-w-0">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted" />
            <input className="min-h-11 w-full rounded-lg border border-line bg-background pl-9 pr-3 text-base outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm" defaultValue={params?.q} name="q" placeholder="搜索单词、词形或个人笔记" />
          </label>
          <select className="min-h-11 min-w-0 rounded-lg border border-line bg-background px-3 text-sm" defaultValue={params?.source ?? ""} name="source">
            <option value="">全部来源</option>
            {sources.map((source) => <option key={source.id} value={source.id}>{source.filename}</option>)}
          </select>
          <Button type="submit">筛选</Button>
        </form>
        <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {statuses.map(([value, label]) => {
            const query = new URLSearchParams();
            if (params?.q) query.set("q", params.q);
            if (params?.source) query.set("source", params.source);
            if (value) query.set("status", value);
            return <Link className={`inline-flex min-h-10 shrink-0 items-center rounded-lg border px-3 text-sm ${params?.status === value || !params?.status && !value ? "border-accent/40 bg-accent/10" : "border-line text-muted"}`} href={`/vocabulary/library?${query}`} key={value}>{label}</Link>;
          })}
        </div>
      </SectionCard>

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">词库 <span className="text-sm font-normal text-muted">{words.length} 项</span></h2>
        <form action={enrichVocabularyAction}>
          {params?.source ? <input name="sourceId" type="hidden" value={params.source} /> : null}
          <button className="min-h-11 text-sm text-accent" type="submit">补充词典信息</button>
        </form>
      </div>

      {words.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-panel/70 p-8 text-center">
          <BookOpenText className="mx-auto h-7 w-7 text-muted" />
          <p className="mt-3 font-medium">当前筛选下没有词条</p>
          <p className="mt-1 text-sm text-muted">调整筛选条件，或导入一份新的 TXT 学习资料。</p>
        </div>
      ) : (
        <div className="samsara-content-list grid gap-3 xl:grid-cols-2">
          {words.map((word) => {
            const examples = stringList(word.lexeme.examplesJson);
            const parts = stringList(word.lexeme.partsOfSpeech);
            const firstOccurrence = word.occurrences[0];
            return (
              <SectionCard className="min-w-0" key={word.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="text-xl font-semibold">{word.lexeme.term}</h3>
                      <span className="text-sm text-muted">{word.lexeme.phoneticUs ?? word.lexeme.phoneticUk ?? ""}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2"><Badge>{word.status}</Badge><Badge>{word.lexeme.cefr ?? word.lexeme.difficulty}</Badge>{word.lexeme.type === "PHRASE" ? <Badge>短语</Badge> : null}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <form action={updateVocabularyWordAction}><input name="id" type="hidden" value={word.id} /><button aria-label="收藏" className={`flex h-11 w-11 items-center justify-center rounded-lg ${word.favorite ? "text-danger" : "text-muted"}`} name="action" type="submit" value="favorite"><Heart className={`h-4 w-4 ${word.favorite ? "fill-current" : ""}`} /></button></form>
                    <form action={updateVocabularyWordAction}><input name="id" type="hidden" value={word.id} /><button aria-label="标为困难" className={`flex h-11 w-11 items-center justify-center rounded-lg ${word.difficult ? "text-danger" : "text-muted"}`} name="action" type="submit" value="difficult"><Flag className={`h-4 w-4 ${word.difficult ? "fill-current" : ""}`} /></button></form>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6">{word.lexeme.chineseDefinition || word.lexeme.englishDefinition || "释义尚未补充，请结合原文语境记忆。"}</p>
                {parts.length > 0 ? <p className="mt-1 text-xs text-muted">{parts.join(" · ")}</p> : null}
                {firstOccurrence ? <blockquote className="mt-4 rounded-lg bg-background p-3 text-sm leading-6 text-muted">{firstOccurrence.context}</blockquote> : null}
                {examples[0] ? <p className="mt-3 text-sm leading-6 text-muted">例句：{examples[0]}</p> : null}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <span>掌握度 {word.mastery}% · 复习 {word.reviewCount} 次 · 错误 {word.wrongCount} 次</span>
                  <span>{firstOccurrence?.source.filename ?? "未知来源"}</span>
                </div>
                <details className="mt-4 border-t border-line pt-4">
                  <summary className="cursor-pointer text-sm font-medium">个人笔记与管理</summary>
                  <form action={updateVocabularyWordAction} className="mt-3 grid gap-3">
                    <input name="id" type="hidden" value={word.id} />
                    <textarea className="min-h-24 rounded-lg border border-line bg-background p-3 text-base sm:text-sm" defaultValue={word.personalNote ?? ""} name="personalNote" placeholder="个人笔记" />
                    <textarea className="min-h-20 rounded-lg border border-line bg-background p-3 text-base sm:text-sm" defaultValue={word.customExample ?? ""} name="customExample" placeholder="自定义例句" />
                    <div className="flex flex-wrap gap-2">
                      <Button name="action" type="submit" value="save" variant="primary">保存</Button>
                      <Button name="action" type="submit" value="mastered">标记掌握</Button>
                      <Button className="text-danger" name="action" type="submit" value="delete" variant="ghost"><Trash2 className="mr-2 h-4 w-4" />移出词库</Button>
                    </div>
                  </form>
                </details>
              </SectionCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
